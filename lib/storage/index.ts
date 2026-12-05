import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import sharp from 'sharp';

const imageTypes: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};
const videoTypes: Record<string, string> = { 'video/mp4': 'mp4', 'video/webm': 'webm' };

async function saveBuffer(
  bytes: Buffer,
  subpath: string,
  contentType: string
) {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import('@vercel/blob');
    const blob = await put(`uploads/${subpath}`, bytes, {
      access: 'public',
      contentType,
      token: process.env.BLOB_READ_WRITE_TOKEN,
    });
    return blob.url;
  }
  const safePath = path.join(process.cwd(), 'public', 'uploads', subpath);
  await mkdir(path.dirname(safePath), { recursive: true });
  await writeFile(safePath, bytes);
  return `/api/media/${subpath.replace(/\\/g, '/')}`;
}

async function saveFile(file: File, extension: string) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const name = `${randomUUID()}.${extension}`;
  return saveBuffer(bytes, name, file.type);
}

async function validateImageSignature(file: File, extension: string) {
  const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const isJpeg = signature[0] === 0xff && signature[1] === 0xd8 && signature[2] === 0xff;
  const isPng =
    signature[0] === 0x89 && signature[1] === 0x50 && signature[2] === 0x4e && signature[3] === 0x47;
  const isWebp =
    String.fromCharCode(...signature.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...signature.slice(8, 12)) === 'WEBP';
  const isAvif = String.fromCharCode(...signature.slice(4, 8)) === 'ftyp';

  if (
    (extension === 'jpg' && !isJpeg) ||
    (extension === 'png' && !isPng) ||
    (extension === 'webp' && !isWebp) ||
    (extension === 'avif' && !isAvif)
  ) {
    throw new Error('The selected file does not match its image type. Choose a valid JPG, PNG, WebP, or AVIF image.');
  }
}

export async function saveImage(file: File) {
  const extension = imageTypes[file.type];
  if (!extension) throw new Error('Please upload a JPG, PNG, WebP, or AVIF image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Images must be 5 MB or smaller.');
  await validateImageSignature(file, extension);
  return saveFile(file, extension);
}

/** Optimize and convert uploaded animation sequence frames to WebP using Sharp. */
export async function saveSequenceFrame(file: File, sectionKey: string) {
  const extension = imageTypes[file.type];
  if (!extension) throw new Error(`Unsupported file "${file.name}". Use JPG, PNG, WebP, or AVIF.`);
  if (file.size > 8 * 1024 * 1024) {
    throw new Error(`Frame "${file.name}" exceeds the 8 MB limit.`);
  }
  await validateImageSignature(file, extension);

  const rawBuffer = Buffer.from(await file.arrayBuffer());
  const optimized = await sharp(rawBuffer)
    .rotate()
    .resize({ width: 1080, height: 1080, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84, effort: 4 })
    .toBuffer({ resolveWithObject: true });

  const safeSection = sectionKey.replace(/[^a-z0-9-]/g, '') || 'sequence';
  const filename = `${randomUUID()}.webp`;
  const url = await saveBuffer(optimized.data, path.join('sequences', safeSection, filename), 'image/webp');

  return {
    url,
    width: optimized.info.width,
    height: optimized.info.height,
    sizeBytes: optimized.data.length,
  };
}

export async function saveLessonVideo(file: File) {
  const extension = videoTypes[file.type];
  if (!extension) throw new Error('Please upload an MP4 or WebM video.');
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Local video uploads must be 12 MB or smaller. Add Vercel Blob for larger hosted videos.');
  }
  return saveFile(file, extension);
}
