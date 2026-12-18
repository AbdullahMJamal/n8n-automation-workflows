-- Run once in the Supabase SQL editor before using workflows 06 and 07.
-- Creates the table and search function the n8n Supabase Vector Store node expects.

-- 1. Enable pgvector
create extension if not exists vector;

-- 2. Table for document chunks (1536 = OpenAI text-embedding-3-small)
create table if not exists documents (
  id bigserial primary key,
  content text,
  metadata jsonb,
  embedding vector(1536)
);

-- 3. Similarity search used by the vector store (name must match "Query Name": match_documents)
create or replace function match_documents (
  query_embedding vector(1536),
  match_count int default null,
  filter jsonb default '{}'
) returns table (
  id bigint,
  content text,
  metadata jsonb,
  similarity float
)
language plpgsql
as $$
#variable_conflict use_column
begin
  return query
  select
    id,
    content,
    metadata,
    1 - (documents.embedding <=> query_embedding) as similarity
  from documents
  where metadata @> filter
  order by documents.embedding <=> query_embedding
  limit match_count;
end;
$$;

-- 4. Faster search once you have many chunks
create index if not exists documents_embedding_idx
  on documents using hnsw (embedding vector_cosine_ops);

-- 5. Keep the table private: with RLS on and no policies, only the service role
--    key (used by the n8n Supabase credential) can read or write it.
alter table documents enable row level security;
