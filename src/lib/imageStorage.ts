import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import sharp from "sharp";
import { NextResponse } from "next/server";
import { getUserNoCache, updateUser } from "@/lib/db/repositories/user.repository";

const UPLOAD_ROOT = path.join(process.cwd(), "data");
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;
const ID_PATTERN = /^[\w-]{1,128}$/;
const MIME_BY_EXTENSION: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};
const EXTENSIONS = Object.keys(MIME_BY_EXTENSION);

export class ImageUploadError extends Error {}

export interface ImageStoreOptions {
  subDirectory: string;
  publicUrlPrefix: string;
  maxSizeBytes?: number;
}

const sha256 = (buffer: Buffer) => crypto.createHash("sha256").update(buffer).digest("hex");

const exists = (filePath: string) =>
  fs.access(filePath).then(
    () => true,
    () => false
  );

/** Validate size/format and strip EXIF/GPS metadata via sharp. */
async function parseImage(input: File | Buffer, maxSizeBytes: number) {
  const rawBuffer = input instanceof File ? Buffer.from(await input.arrayBuffer()) : input;

  if (rawBuffer.length > maxSizeBytes)
    throw new ImageUploadError(`The size limit is ${maxSizeBytes / 1024 / 1024}MB`);

  const extension = detectExtension(rawBuffer);
  if (!extension) throw new ImageUploadError("Only JPG, JPEG, PNG, WEBP image formats are allowed");

  try {
    const pipeline = sharp(rawBuffer).rotate();
    const buffer =
      extension === ".png"
        ? await pipeline.png().toBuffer()
        : extension === ".webp"
          ? await pipeline.webp({ quality: 90 }).toBuffer()
          : await pipeline.jpeg({ quality: 90 }).toBuffer();
    return { buffer, extension };
  } catch {
    throw new ImageUploadError("Invalid or corrupted image file");
  }
}

/**
 * Detects the file extension from magic bytes in the buffer header.
 *
 * @param buffer - raw image buffer
 * @returns file extension with leading dot (`.jpg`, `.png`, `.webp`), or `null`
 */
export function detectExtension(buffer: Buffer): string | null {
  if (buffer.toString("hex", 0, 3) === "ffd8ff") return ".jpg";
  if (buffer.toString("hex", 0, 8) === "89504e470d0a1a0a") return ".png";
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP")
    return ".webp";
  return null;
}

/**
 * Sanitizes and validates an ID or file path.
 *
 * @param input - raw ID, path, or URL string
 * @returns safe ID string, or `null`
 */
export function safeId(input: string): string | null {
  const name = path
    .basename(input.split(/[?#]/)[0])
    .trim()
    .replace(/\.(png|jpe?g|webp)$/i, "");
  return ID_PATTERN.test(name) ? name : null;
}

/**
 * Gets an existing image on disk by UUID.
 *
 * @param subDirectory - folder relative to `UPLOAD_ROOT`
 * @param id - UUID correspondent to the image
 * @returns object with absolute path and file extension, or `null` if not found
 */
export async function findFileById(
  subDirectory: string,
  id: string
): Promise<{ fullPath: string; ext: string } | null> {
  const cleanId = safeId(id);
  if (!cleanId) return null;

  const matches = await Promise.all(
    EXTENSIONS.map(async (ext) => {
      const fullPath = path.join(UPLOAD_ROOT, subDirectory, `${cleanId}${ext}`);
      return (await exists(fullPath)) ? { fullPath, ext } : null;
    })
  );
  return matches.find(Boolean) ?? null;
}

/**
 * Serves an image file from disk as a Next.js response.
 *
 * @param subDirectory - folder relative to `UPLOAD_ROOT`
 * @param id - UUID correspondent to the image
 * @param cacheControl - cache-control header value, defaults to 1 year immutable
 * @returns Next.js response with the image binary and headers
 */
export async function serveImage(
  subDirectory: string,
  id: string,
  cacheControl = "public, max-age=31536000, immutable"
): Promise<NextResponse> {
  const notFound = () => new NextResponse("Image not found", { status: 404 });

  const found = await findFileById(subDirectory, id);
  if (!found) return notFound();

  try {
    const data = await fs.readFile(found.fullPath);
    return new NextResponse(new Uint8Array(data), {
      headers: { "Content-Type": MIME_BY_EXTENSION[found.ext], "Cache-Control": cacheControl },
    });
  } catch {
    return notFound();
  }
}

/**
 * Creates an image storage manager.
 *
 * @param options - configuration options for directory, public URLs, and size limits
 * @returns store methods (`find`, `url`, `save`, `remove`, `serve`)
 */
export function createImageStore({
  subDirectory,
  publicUrlPrefix,
  maxSizeBytes = DEFAULT_MAX_BYTES,
}: ImageStoreOptions) {
  const dir = path.join(UPLOAD_ROOT, subDirectory);

  const find = (id: string) => findFileById(subDirectory, id);

  function url(id: string): string {
    const clean = safeId(id);
    return clean ? `${publicUrlPrefix}/${clean}` : "";
  }

  async function save(input: File | Buffer, customId?: string) {
    const { buffer, extension } = await parseImage(input, maxSizeBytes);

    const id = safeId(customId ?? crypto.randomUUID());
    if (!id) throw new ImageUploadError("Image ID is invalid");

    await fs.mkdir(dir, { recursive: true });

    const existing = await find(id);
    const hash = sha256(buffer);
    if (existing?.ext === extension) {
      const existingBuf = await fs.readFile(existing.fullPath).catch(() => null);
      if (existingBuf && sha256(existingBuf) === hash) return { id, url: url(id), hash };
    }

    const newPath = path.join(dir, `${id}${extension}`);
    const tmpPath = `${newPath}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(tmpPath, buffer);
    await fs.rename(tmpPath, newPath);

    if (existing && existing.fullPath !== newPath) await fs.rm(existing.fullPath, { force: true });

    return { id, url: url(id), hash };
  }

  async function remove(idOrUrl: string): Promise<void> {
    const found = await find(idOrUrl);
    if (!found) return;
    await fs.rm(found.fullPath, { force: true });
  }

  const serve = (id: string, cacheControl?: string) => serveImage(subDirectory, id, cacheControl);

  return { find, url, save, remove, serve };
}

export const productImages = createImageStore({
  subDirectory: "products",
  publicUrlPrefix: "/api/shop/photo",
});

export const votingImages = createImageStore({
  subDirectory: "voting",
  publicUrlPrefix: "/api/voting/photo",
});

const USER_PHOTO_PREFIX = "/api/user/photo";
const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";

const userPhotoFiles = createImageStore({
  subDirectory: "user_photos",
  publicUrlPrefix: USER_PHOTO_PREFIX,
});

const fenixPhotoFiles = createImageStore({
  subDirectory: "fenix_cache",
  publicUrlPrefix: USER_PHOTO_PREFIX,
});

/** Finds the photo that is served for a user: custom upload first, then the Fenix cache. */
async function resolveUserPhoto(userId: string) {
  for (const store of [userPhotoFiles, fenixPhotoFiles]) {
    const found = await store.find(userId);
    if (found) return found;
  }
  return null;
}

async function syncUserPhoto(userId: string, nextPhoto: string | null): Promise<void> {
  const existing = await getUserNoCache(userId);
  if (!existing) return;
  const changed = nextPhoto ? existing.photo !== nextPhoto : existing.photo.includes("?v=");
  if (changed) await updateUser(userId, { photo: nextPhoto ?? "" });
}

export const userPhotos = {
  ...userPhotoFiles,
  async save(input: File | Buffer, userId: string) {
    const result = await userPhotoFiles.save(input, userId);
    const url = `${USER_PHOTO_PREFIX}/${result.id}?v=${result.hash}`;
    await syncUserPhoto(result.id, url);
    return { id: result.id, url };
  },
  async remove(idOrUrl: string) {
    await userPhotoFiles.remove(idOrUrl);
    const id = safeId(idOrUrl);
    if (!id) return;
    const fallback = await resolveUserPhoto(id);
    const fallbackHash = fallback ? sha256(await fs.readFile(fallback.fullPath)) : null;
    await syncUserPhoto(id, fallbackHash ? `${USER_PHOTO_PREFIX}/${id}?v=${fallbackHash}` : null);
  },
};

export const fenixPhotos = {
  ...fenixPhotoFiles,
  async save(input: File | Buffer, userId: string) {
    const result = await fenixPhotoFiles.save(input, userId);
    const url = `${USER_PHOTO_PREFIX}/${result.id}?v=${result.hash}`;
    if (!(await userPhotoFiles.find(result.id))) await syncUserPhoto(result.id, url);

    return { id: result.id, url };
  },
  async remove(idOrUrl: string) {
    await fenixPhotoFiles.remove(idOrUrl);
    const id = safeId(idOrUrl);
    if (!id || (await userPhotoFiles.find(id))) return;
    await syncUserPhoto(id, null);
  },
};

/**
 * Serves a user photo (custom upload first, then Fénix cache), or redirects to the default avatar.
 *
 * @param userId - user istid
 * @param version - optional `?v=` content hash; serves as immutable when it matches the current file
 * @param cacheControl - cache-control header for unversioned or stale requests
 * @returns Next.js response with the image binary and headers
 */
export async function serveUserPhoto(
  userId: string,
  version?: string | null,
  cacheControl = "public, max-age=3600, stale-while-revalidate=86400"
): Promise<NextResponse> {
  const resolved = await resolveUserPhoto(userId);
  if (resolved) {
    try {
      const data = await fs.readFile(resolved.fullPath);
      const isCurrent = Boolean(version && sha256(data) === version);
      return new NextResponse(new Uint8Array(data), {
        headers: {
          "Content-Type": MIME_BY_EXTENSION[resolved.ext],
          "Cache-Control": isCurrent ? IMMUTABLE_CACHE : cacheControl,
        },
      });
    } catch {
      return new NextResponse("Image not found", { status: 404 });
    }
  }

  const base = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
  const response = NextResponse.redirect(new URL("/default_user.png", base), 307);
  response.headers.set("Cache-Control", cacheControl);
  return response;
}
