import { prisma } from '@/lib/db';

let schemaReadyPromise: Promise<{ hasPgVector: boolean }> | null = null;

export async function ensureRagSchema(): Promise<{ hasPgVector: boolean }> {
  if (schemaReadyPromise) return schemaReadyPromise;

  schemaReadyPromise = (async () => {
    let hasPgVector = false;
    try {
      await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS vector;`);
      hasPgVector = true;
    } catch {
      hasPgVector = false;
    }

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS chatbot_conversations (
        id TEXT PRIMARY KEY,
        candidate_account_id TEXT NOT NULL,
        title TEXT NOT NULL DEFAULT 'GoJobSync Career Assistant',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS idx_chatbot_conv_candidate
      ON chatbot_conversations (candidate_account_id, updated_at DESC);
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS chatbot_messages (
        id TEXT PRIMARY KEY,
        conversation_id TEXT NOT NULL REFERENCES chatbot_conversations(id) ON DELETE CASCADE,
        candidate_account_id TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
        content TEXT NOT NULL,
        category TEXT,
        sources JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS idx_chatbot_msg_conv
      ON chatbot_messages (conversation_id, created_at ASC);
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS knowledge_documents (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        source_type TEXT NOT NULL DEFAULT 'official_doc',
        content TEXT NOT NULL,
        is_approved BOOLEAN NOT NULL DEFAULT TRUE,
        created_by TEXT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS knowledge_chunks (
        id TEXT PRIMARY KEY,
        document_id TEXT NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
        chunk_index INTEGER NOT NULL,
        content TEXT NOT NULL,
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_doc
      ON knowledge_chunks (document_id, chunk_index);
    `);

    if (hasPgVector) {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS document_embeddings (
          id TEXT PRIMARY KEY,
          chunk_id TEXT NOT NULL REFERENCES knowledge_chunks(id) ON DELETE CASCADE,
          document_id TEXT NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
          embedding vector(768),
          embedding_json JSONB,
          model TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    } else {
      await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS document_embeddings (
          id TEXT PRIMARY KEY,
          chunk_id TEXT NOT NULL REFERENCES knowledge_chunks(id) ON DELETE CASCADE,
          document_id TEXT NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
          embedding_json JSONB NOT NULL DEFAULT '[]'::jsonb,
          model TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    }

    // Apply Row Level Security (idempotent)
    const rlsTables = [
      'chatbot_conversations',
      'chatbot_messages',
      'knowledge_documents',
      'knowledge_chunks',
      'document_embeddings',
    ];
    for (const tbl of rlsTables) {
      await prisma.$executeRawUnsafe(`ALTER TABLE ${tbl} ENABLE ROW LEVEL SECURITY;`).catch(() => {});
    }

    await prisma.$executeRawUnsafe(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_policies WHERE tablename = 'chatbot_conversations' AND policyname = 'candidate_own_conversations'
        ) THEN
          CREATE POLICY candidate_own_conversations ON chatbot_conversations
            FOR ALL USING (candidate_account_id = current_setting('request.jwt.claim.sub', true));
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM pg_policies WHERE tablename = 'chatbot_messages' AND policyname = 'candidate_own_messages'
        ) THEN
          CREATE POLICY candidate_own_messages ON chatbot_messages
            FOR ALL USING (candidate_account_id = current_setting('request.jwt.claim.sub', true));
        END IF;
        IF NOT EXISTS (
          SELECT 1 FROM pg_policies WHERE tablename = 'knowledge_documents' AND policyname = 'approved_knowledge_read'
        ) THEN
          CREATE POLICY approved_knowledge_read ON knowledge_documents
            FOR SELECT USING (is_approved = TRUE);
        END IF;
      END $$;
    `).catch(() => {});

    return { hasPgVector };
  })().catch((err) => {
    schemaReadyPromise = null;
    throw err;
  });

  return schemaReadyPromise;
}

