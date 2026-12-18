#!/usr/bin/env node
// Validates every workflows/*/workflow.json in this repo. Node 20+, no dependencies.
// Exits with code 1 if any workflow fails.
//
// Checks:
//   - the file parses as JSON
//   - top level has name, nodes, connections, settings (executionOrder "v1")
//   - "active" is false, pinData is empty, no instance ID in meta
//   - settings.errorWorkflow is set (except for 05, the error handler itself)
//   - every node has id, name, type, typeVersion, position, parameters
//   - node names and IDs are unique; every connection points to an existing node
//   - credentials are empty (pick your own after importing)
//   - parameters containing {{ }} start with "=" (otherwise n8n treats them as text)
//   - no secret-looking strings: API keys, tokens, Gmail addresses, phone numbers,
//     Google Docs/Sheets links with a real document ID, webhook URLs with IDs
// Other .json files inside workflow folders are scanned for secrets too.

import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WORKFLOWS_DIR = join(ROOT, 'workflows');

// Reserved fictional numbers (US 555-01xx, UK Ofcom drama ranges) and public emergency lines are allowed.
const ALLOWED_NUMBERS = [
  /^\+?1?[\s.-]?\(?\d{3}\)?[\s.-]?555[\s.-]?01\d\d$/, // US 555-0100 to 555-0199 (any area code)
  /^\+?1?555\d{3}01\d\d$/,
  /^\+?1?\d{3}55501\d\d$/,
  /^(\+44\s?|0)7700\s?900\s?\d{3}$/, // UK mobile drama range
  /^(\+44\s?|0)(113|114|115|116|117|118|121|131|141|151|161)\s?496\s?0\d{3}$/, // UK geographic drama ranges
  /^(\+44\s?|0)20\s?7946\s?0\d{3}$/,
  /^0800\s?111\s?999$/, // UK gas emergency line
];
const isAllowedNumber = (s) => ALLOWED_NUMBERS.some((re) => re.test(s.trim()));

const SECRET_PATTERNS = [
  { name: 'API key (sk-)', re: /\bsk-[A-Za-z0-9_-]{10,}/g },
  { name: 'Slack token (xox?-)', re: /\bxox[abposr]-[A-Za-z0-9-]{10,}/g },
  { name: 'AWS access key (AKIA)', re: /\bAKIA[0-9A-Z]{16}\b/g },
  { name: 'GitHub token', re: /\bgh[pousr]_[A-Za-z0-9]{20,}/g },
  { name: 'Bearer token', re: /Bearer\s+[A-Za-z0-9._~+/=-]{20,}/g },
  { name: 'JWT', re: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g },
  { name: 'Gmail address', re: /[A-Za-z0-9._%+-]+@gmail\.com/gi },
  { name: 'Google Docs/Sheets link with a real ID', re: /docs\.google\.com\/[a-z]+\/d\/(?!YOUR_|PLACEHOLDER|e\/)[A-Za-z0-9_-]{25,}/g },
  { name: 'Google Drive link with a real ID', re: /drive\.google\.com\/(?:file\/d\/|open\?id=)[A-Za-z0-9_-]{25,}/g },
  { name: 'Slack incoming webhook URL', re: /hooks\.slack\.com\/services\/[A-Za-z0-9/]+/g },
  { name: 'Discord webhook URL', re: /discord(?:app)?\.com\/api\/webhooks\/\d+/g },
  { name: 'n8n webhook URL with ID', re: /https?:\/\/[^\s"']+\/webhook(?:-test)?\/[0-9a-f]{8}-[0-9a-f]{4}-/gi },
  { name: 'Phone number (US style)', re: /(?<![\w.])(?:\+\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}(?![\w])/g, phone: true },
  { name: 'Phone number (UK style)', re: /(?<![\w.+])(?:\+44\s?|0)\d{2,4}\s?\d{3,4}\s?\d{3,4}(?![\w])/g, phone: true },
];
const REQUIRED_NODE_KEYS = ['id', 'name', 'type', 'typeVersion', 'position', 'parameters'];

function findSecrets(value, path, out) {
  if (typeof value === 'string') {
    for (const { name, re, phone } of SECRET_PATTERNS) {
      for (const m of value.matchAll(re)) {
        if (phone) {
          const digits = m[0].replace(/\D/g, '');
          if (digits.length < 10 || digits.length > 13 || isAllowedNumber(m[0])) continue;
        }
        out.push(`${name} at ${path}: "${m[0]}"`);
      }
    }
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => findSecrets(v, `${path}[${i}]`, out));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) findSecrets(v, `${path}.${k}`, out);
  }
}

function findBareExpressions(value, path, out) {
  if (typeof value === 'string') {
    if (value.includes('{{') && !value.startsWith('=')) out.push(`${path} has {{ }} but is missing the leading "="`);
  } else if (Array.isArray(value)) {
    value.forEach((v, i) => findBareExpressions(v, `${path}[${i}]`, out));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) findBareExpressions(v, `${path}.${k}`, out);
  }
}

function readJson(file, errors) {
  try {
    return JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch (e) {
    errors.push(`invalid JSON: ${e.message}`);
    return null;
  }
}

function validate(folder, file) {
  const errors = [];
  const wf = readJson(file, errors);
  if (!wf) return { errors, nodeCount: 0 };

  for (const key of ['name', 'nodes', 'connections', 'settings']) {
    if (!(key in wf)) errors.push(`missing top-level "${key}"`);
  }
  if (!Array.isArray(wf.nodes)) errors.push('"nodes" is not an array');
  if (!wf.connections || typeof wf.connections !== 'object') errors.push('"connections" is not an object');
  if (wf.active !== false) errors.push('"active" must be false');
  if (wf.pinData && Object.keys(wf.pinData).length > 0) errors.push('pinData must be empty');
  if (wf.meta?.instanceId) errors.push('meta.instanceId must be removed');
  if (wf.settings?.executionOrder !== 'v1') errors.push('settings.executionOrder must be "v1"');
  const isErrorHandler = folder.startsWith('05-');
  if (!isErrorHandler && !wf.settings?.errorWorkflow) errors.push('settings.errorWorkflow must point to workflow 05');

  const nodes = Array.isArray(wf.nodes) ? wf.nodes : [];
  const names = new Set();
  const ids = new Set();
  nodes.forEach((node, i) => {
    const label = node?.name ?? `nodes[${i}]`;
    for (const key of REQUIRED_NODE_KEYS) {
      if (!(key in (node ?? {}))) errors.push(`node "${label}" missing "${key}"`);
    }
    if (!Array.isArray(node.position) || node.position.length !== 2 || !node.position.every(Number.isFinite)) {
      errors.push(`node "${label}" position must be [x, y]`);
    }
    if (typeof node.typeVersion !== 'number') errors.push(`node "${label}" typeVersion must be a number`);
    if (names.has(node.name)) errors.push(`duplicate node name "${node.name}"`);
    if (ids.has(node.id)) errors.push(`duplicate node id "${node.id}"`);
    names.add(node.name);
    ids.add(node.id);
    if (node.credentials && Object.keys(node.credentials).length > 0) {
      errors.push(`node "${label}" has credentials (leave them empty)`);
    }
    if (!['n8n-nodes-base.stickyNote', 'n8n-nodes-base.code'].includes(node.type)) {
      findBareExpressions(node.parameters, `node "${label}"`, errors);
    }
  });

  for (const [source, outputs] of Object.entries(wf.connections ?? {})) {
    if (!names.has(source)) errors.push(`connection from unknown node "${source}"`);
    for (const [type, branches] of Object.entries(outputs ?? {})) {
      (branches ?? []).forEach((branch, bi) => {
        (branch ?? []).forEach((conn) => {
          if (!names.has(conn?.node)) errors.push(`connection ${source} -> "${conn?.node}" (${type}[${bi}]) targets unknown node`);
        });
      });
    }
  }

  findSecrets(wf, '$', errors);

  // other JSON files in the folder (for example an optional companion workflow)
  for (const extra of readdirSync(join(WORKFLOWS_DIR, folder)).filter((f) => f.endsWith('.json') && f !== 'workflow.json')) {
    const extraErrors = [];
    const data = readJson(join(WORKFLOWS_DIR, folder, extra), extraErrors);
    if (data) findSecrets(data, extra, extraErrors);
    for (const node of data?.nodes ?? []) {
      if (node.credentials && Object.keys(node.credentials).length > 0) extraErrors.push(`${extra}: node "${node.name}" has credentials`);
    }
    errors.push(...extraErrors.map((e) => `${extra}: ${e}`));
  }
  return { errors, nodeCount: nodes.length };
}

if (!existsSync(WORKFLOWS_DIR)) {
  console.error('No workflows/ folder found.');
  process.exit(1);
}

const folders = readdirSync(WORKFLOWS_DIR, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
const rows = folders.map((folder) => {
  const file = join(WORKFLOWS_DIR, folder, 'workflow.json');
  if (!existsSync(file)) return { folder, nodeCount: 0, errors: ['workflow.json not found'] };
  return { folder, ...validate(folder, file) };
});

const w = Math.max(8, ...rows.map((r) => r.folder.length));
console.log(`${'Workflow'.padEnd(w)}  Nodes  Result`);
console.log(`${'-'.repeat(w)}  -----  ------`);
for (const r of rows) console.log(`${r.folder.padEnd(w)}  ${String(r.nodeCount).padStart(5)}  ${r.errors.length ? 'FAIL' : 'PASS'}`);

const failed = rows.filter((r) => r.errors.length);
if (failed.length) {
  console.log('\nProblems:');
  for (const r of failed) for (const e of r.errors) console.log(`  ${r.folder}: ${e}`);
}
console.log(`\n${rows.length - failed.length}/${rows.length} passed`);
process.exit(failed.length || rows.length === 0 ? 1 : 0);
