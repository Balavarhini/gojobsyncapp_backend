import { loadEnvConfig } from '@next/env';

loadEnvConfig(process.cwd());

const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

if (!supabaseUrl || !serviceKey) {
  throw new Error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the backend .env first.');
}

const buckets = [
  {
    id: 'resumes',
    name: 'resumes',
    public: false,
    file_size_limit: 5 * 1024 * 1024,
    allowed_mime_types: ['application/pdf'],
  },
  {
    id: 'avatars',
    name: 'avatars',
    public: true,
    file_size_limit: 5 * 1024 * 1024,
    allowed_mime_types: ['image/jpeg'],
  },
];

async function request(path: string, method: string, body?: unknown) {
  const res = await fetch(`${supabaseUrl}/storage/v1${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': 'application/json',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Storage setup failed (${res.status}) for ${path}: ${text}`);
  }
}

async function main() {
  for (const bucket of buckets) {
    const existing = await fetch(`${supabaseUrl}/storage/v1/bucket/${bucket.id}`, {
      headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey },
    });

    if (existing.status === 404) {
      await request('/bucket', 'POST', bucket);
    } else if (existing.ok) {
      await request(`/bucket/${bucket.id}`, 'PUT', bucket);
    } else {
      const text = await existing.text();
      throw new Error(`Could not inspect Storage bucket ${bucket.id} (${existing.status}): ${text}`);
    }

    console.log(`Configured Storage bucket "${bucket.id}" (public=${bucket.public}).`);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Storage setup failed.');
  process.exitCode = 1;
});
