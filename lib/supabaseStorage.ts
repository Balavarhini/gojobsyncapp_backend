const RESUME_BUCKET = (process.env.STORAGE_BUCKET_RESUMES || 'resumes').trim();
const AVATAR_BUCKET = (process.env.STORAGE_BUCKET_AVATARS || 'avatars').trim();
const LOGO_BUCKET = (process.env.STORAGE_BUCKET_LOGOS || 'logos').trim();
const RESUME_MAX_BYTES = 5 * 1024 * 1024;
const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
const LOGO_MAX_BYTES = 2 * 1024 * 1024;

export const AVATAR_SIGNED_URL_TTL_SECONDS = 24 * 60 * 60;
export const RESUME_SIGNED_URL_TTL_SECONDS = 10 * 60;

export function isSupabaseStorageConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.STORAGE_BUCKET_RESUMES &&
      process.env.STORAGE_BUCKET_AVATARS
  );
}

if (
  !process.env.SUPABASE_URL ||
  !process.env.SUPABASE_SERVICE_ROLE_KEY ||
  !process.env.STORAGE_BUCKET_RESUMES ||
  !process.env.STORAGE_BUCKET_AVATARS
) {
  console.error(
    'Supabase Storage is not configured: set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, STORAGE_BUCKET_RESUMES, and STORAGE_BUCKET_AVATARS in .env'
  );
}

function getStorageConfig() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !serviceKey) {
    throw new Error(
      'Supabase Storage is not configured. Set SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, STORAGE_BUCKET_RESUMES, and STORAGE_BUCKET_AVATARS in the backend .env.'
    );
  }
  return { url, serviceKey };
}

function encodedPath(path: string) {
  return path.split('/').map(encodeURIComponent).join('/');
}

function storageObjectUrl(bucket: string, path: string) {
  const { url } = getStorageConfig();
  return `${url}/storage/v1/object/${bucket}/${encodedPath(path)}`;
}

/** Ensures private buckets exist when Storage is configured. */
export async function ensurePrivateStorageBuckets(): Promise<void> {
  const { url, serviceKey } = getStorageConfig();
  for (const name of [RESUME_BUCKET, AVATAR_BUCKET]) {
    const check = await fetch(`${url}/storage/v1/bucket/${encodeURIComponent(name)}`, {
      headers: { Authorization: `Bearer ${serviceKey}`, apikey: serviceKey },
    });
    if (check.status === 404 || check.status === 400) {
      const createRes = await fetch(`${url}/storage/v1/bucket`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id: name, name, public: false }),
      });
      if (!createRes.ok && createRes.status !== 409) {
        const errText = await createRes.text();
        throw new Error(`Could not create private bucket "${name}": ${errText}`);
      }
    }
  }
}

export async function uploadStorageObject(
  bucket: string,
  objectPath: string,
  contentType: string,
  buffer: Buffer,
  maxBytes: number
): Promise<void> {
  if (buffer.byteLength > maxBytes) {
    throw new Error(`Uploaded file exceeds the ${maxBytes} byte storage limit.`);
  }

  const { serviceKey } = getStorageConfig();
  const res = await fetch(storageObjectUrl(bucket, objectPath), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': contentType,
      'x-upsert': 'true',
    },
    body: new Uint8Array(buffer),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase Storage upload failed (${res.status}): ${errText}`);
  }
}

export async function uploadPdfToSupabaseStorage(
  candidateId: string,
  _fileName: string,
  buffer: Buffer,
  timestamp = Date.now()
): Promise<{ storageKey: string }> {
  const objectPath = `${candidateId}/resume_${timestamp}.pdf`;
  const storageKey = `${RESUME_BUCKET}/${objectPath}`;
  await uploadStorageObject(RESUME_BUCKET, objectPath, 'application/pdf', buffer, RESUME_MAX_BYTES);
  return { storageKey };
}

export async function uploadAvatarToSupabaseStorage(
  candidateId: string,
  buffer: Buffer,
  mimeType: 'image/jpeg' | 'image/png' = 'image/jpeg',
  timestamp = Date.now()
): Promise<{ storagePath: string; signedUrl: string }> {
  const ext = mimeType === 'image/png' ? 'png' : 'jpg';
  const objectPath = `${candidateId}/avatar_${timestamp}.${ext}`;
  const storagePath = `${AVATAR_BUCKET}/${objectPath}`;
  await uploadStorageObject(AVATAR_BUCKET, objectPath, mimeType, buffer, AVATAR_MAX_BYTES);
  const signedUrl = await createSignedAvatarUrl(storagePath, AVATAR_SIGNED_URL_TTL_SECONDS);
  return { storagePath, signedUrl };
}

export async function uploadCompanyLogoToSupabaseStorage(
  companyId: string,
  buffer: Buffer,
  timestamp = Date.now()
): Promise<{ storagePath: string }> {
  const objectPath = `${companyId}/logo_${timestamp}.png`;
  const storagePath = `${LOGO_BUCKET}/${objectPath}`;
  await uploadStorageObject(LOGO_BUCKET, objectPath, 'image/png', buffer, LOGO_MAX_BYTES);
  return { storagePath };
}

function parseStorageKey(storageKey: string): { bucket: string; path: string } | null {
  if (storageKey.startsWith('supabase://')) {
    const value = storageKey.slice('supabase://'.length);
    const slashIndex = value.indexOf('/');
    if (slashIndex <= 0) return null;
    return { bucket: value.slice(0, slashIndex), path: value.slice(slashIndex + 1) };
  }
  for (const bucket of [RESUME_BUCKET, AVATAR_BUCKET, LOGO_BUCKET]) {
    if (storageKey.startsWith(`${bucket}/`)) {
      return { bucket, path: storageKey.slice(bucket.length + 1) };
    }
  }
  return null;
}

export async function createSignedBucketUrl(
  bucket: string,
  objectPath: string,
  expiresIn: number,
  download?: boolean | string
): Promise<string> {
  const { serviceKey, url } = getStorageConfig();
  const cleanObjectPath = objectPath.replace(new RegExp(`^${bucket}/`), '');
  const res = await fetch(`${url}/storage/v1/object/sign/${bucket}/${encodedPath(cleanObjectPath)}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ expiresIn, ...(download ? { download } : {}) }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Supabase Storage signed URL failed (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { signedURL?: string; signedUrl?: string };
  const signedUrl = data.signedURL || data.signedUrl;
  if (!signedUrl) throw new Error('Supabase Storage did not return a signed URL.');
  if (/^https?:\/\//i.test(signedUrl)) return new URL(signedUrl).toString();
  if (signedUrl.startsWith('/storage/v1/')) return `${url}${signedUrl}`;
  return `${url}/storage/v1${signedUrl.startsWith('/') ? '' : '/'}${signedUrl}`;
}

export async function createSignedResumeUrl(
  storagePath: string,
  expiresIn = RESUME_SIGNED_URL_TTL_SECONDS,
  download?: boolean | string
): Promise<string> {
  return createSignedBucketUrl(RESUME_BUCKET, storagePath, expiresIn, download);
}

export async function createSignedAvatarUrl(
  storagePath: string,
  expiresIn = AVATAR_SIGNED_URL_TTL_SECONDS
): Promise<string> {
  return createSignedBucketUrl(AVATAR_BUCKET, storagePath, expiresIn);
}

export async function downloadPdfFromSupabaseStorage(storageKey: string): Promise<Buffer | null> {
  const object = parseStorageKey(storageKey);
  if (!object) return null;
  const { serviceKey } = getStorageConfig();
  const res = await fetch(storageObjectUrl(object.bucket, object.path), {
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
    },
  });
  if (!res.ok) return null;
  return Buffer.from(await res.arrayBuffer());
}

export async function deleteStorageObject(bucket: string, objectPath: string): Promise<void> {
  const { serviceKey } = getStorageConfig();
  const cleanObjectPath = objectPath.replace(new RegExp(`^${bucket}/`), '');
  const res = await fetch(storageObjectUrl(bucket, cleanObjectPath), {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${serviceKey}`,
      apikey: serviceKey,
    },
  });
  if (!res.ok && res.status !== 404) {
    const errText = await res.text();
    throw new Error(`Supabase Storage delete failed (${res.status}): ${errText}`);
  }
}

export async function deletePdfFromSupabaseStorage(storageKey: string): Promise<void> {
  const object = parseStorageKey(storageKey);
  if (object) await deleteStorageObject(object.bucket, object.path);
}

export async function deleteAvatarFromSupabaseStorage(storagePath: string): Promise<void> {
  const clean = storagePath.replace(/^local:/, '');
  const object = parseStorageKey(clean);
  if (object) {
    await deleteStorageObject(object.bucket, object.path);
  } else {
    await deleteStorageObject(AVATAR_BUCKET, clean);
  }
}
