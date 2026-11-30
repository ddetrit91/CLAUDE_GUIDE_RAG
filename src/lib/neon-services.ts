import {
  GetObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { functionBaseUrl } from "@neon/env";

export const NEON_BUCKET_NAME = "uploads";
export const NEON_RAG_FUNCTION_SLUG = "rag";

let cachedS3Client: S3Client | null = null;

export function isNeonObjectStorageConfigured(): boolean {
  return Boolean(
    process.env.AWS_ACCESS_KEY_ID?.trim() &&
      process.env.AWS_SECRET_ACCESS_KEY?.trim() &&
      process.env.AWS_ENDPOINT_URL_S3?.trim() &&
      process.env.AWS_REGION?.trim(),
  );
}

export function getNeonS3Client(): S3Client {
  if (!isNeonObjectStorageConfigured()) {
    throw new Error(
      "Neon Object Storage env vars (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_ENDPOINT_URL_S3, AWS_REGION) are not configured.",
    );
  }
  if (!cachedS3Client) {
    cachedS3Client = new S3Client({
      forcePathStyle: true, // required by Neon Object Storage
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    });
  }
  return cachedS3Client;
}

export async function uploadToNeonBucket(params: {
  key: string;
  body: string | Uint8Array;
  contentType: string;
}): Promise<{ key: string; url: string }> {
  const s3 = getNeonS3Client();
  await s3.send(
    new PutObjectCommand({
      Bucket: NEON_BUCKET_NAME,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    }),
  );
  const url = await getPresignedNeonObjectUrl(params.key, 3600);
  return { key: params.key, url };
}

export async function downloadFromNeonBucket(key: string): Promise<string> {
  const s3 = getNeonS3Client();
  const res = await s3.send(
    new GetObjectCommand({
      Bucket: NEON_BUCKET_NAME,
      Key: key,
    }),
  );
  const text = await res.Body?.transformToString("utf8");
  if (text === undefined) {
    throw new Error(`Empty response downloading ${key} from Neon Object Storage`);
  }
  return text;
}

export async function listNeonBucketObjects(prefix?: string) {
  const s3 = getNeonS3Client();
  const res = await s3.send(
    new ListObjectsV2Command({
      Bucket: NEON_BUCKET_NAME,
      Prefix: prefix,
      MaxKeys: 50,
    }),
  );
  return (res.Contents ?? []).map((item) => ({
    key: item.Key ?? "",
    size: Number(item.Size ?? 0),
    lastModified: item.LastModified ? item.LastModified.toISOString() : null,
    etag: item.ETag ?? null,
  }));
}

export async function getPresignedNeonObjectUrl(key: string, expiresIn = 3600): Promise<string> {
  const s3 = getNeonS3Client();
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: NEON_BUCKET_NAME,
      Key: key,
    }),
    { expiresIn },
  );
}

export function isNeonFunctionConfigured(): boolean {
  return Boolean(
    process.env.NEON_BRANCH_ID?.trim() &&
      process.env.NEON_FUNCTION_HOST_SUFFIX?.trim() &&
      process.env.ORIGIN_SECRET?.trim(),
  );
}

export function getNeonFunctionUrl(subpath = ""): string {
  const base = functionBaseUrl(NEON_RAG_FUNCTION_SLUG);
  if (!subpath) return base;
  const clean = subpath.startsWith("/") ? subpath.slice(1) : subpath;
  return new URL(clean, `${base}/`).toString();
}

export async function callNeonRagFunction<T = unknown>(
  subpath: string,
  init?: RequestInit,
): Promise<{ ok: boolean; status: number; data: T | null; url: string; error?: string }> {
  if (!isNeonFunctionConfigured()) {
    return {
      ok: false,
      status: 0,
      data: null,
      url: "",
      error: "Neon Function env vars (NEON_BRANCH_ID, NEON_FUNCTION_HOST_SUFFIX, ORIGIN_SECRET) missing",
    };
  }

  const url = getNeonFunctionUrl(subpath);
  const originSecret = process.env.ORIGIN_SECRET!;
  const headers = new Headers(init?.headers);
  headers.set("x-secret", originSecret);
  if (init?.body && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  try {
    const res = await fetch(url, {
      ...init,
      headers,
      redirect: "manual",
      signal: init?.signal ?? AbortSignal.timeout(10_000),
    });
    const text = await res.text();
    let parsed: T | null = null;
    try {
      parsed = JSON.parse(text) as T;
    } catch {
      // non-JSON response
    }
    return {
      ok: res.ok,
      status: res.status,
      data: parsed,
      url,
      error: res.ok ? undefined : text || `HTTP ${res.status}`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      data: null,
      url,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}
