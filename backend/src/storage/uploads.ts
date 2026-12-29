/**
 * Uploaded photos and videos, stored on disk in UPLOAD_DIR and served from
 * /uploads. The type is decided from the file's first bytes, not from its name.
 */
import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import type { Readable } from "stream";
import { env } from "../config/env";
import { HttpError } from "../utils/errors";

export type MediaKind = "image" | "video";

const MB = 1024 * 1024;
const LIMITS: Record<MediaKind, number> = { image: 8 * MB, video: 300 * MB };

export function detectType(head: Buffer): { ext: string; kind: MediaKind } | null {
  const ascii = (start: number, end: number) => head.toString("latin1", start, end);
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return { ext: "jpg", kind: "image" };
  if (ascii(0, 8) === "\x89PNG\r\n\x1a\n") return { ext: "png", kind: "image" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", kind: "image" };
  if (ascii(4, 8) === "ftyp" && !/^(heic|heix|mif1|avif)/.test(ascii(8, 12))) {
    return { ext: "mp4", kind: "video" };
  }
  if (head.readUInt32BE(0) === 0x1a45dfa3) return { ext: "webm", kind: "video" };
  return null;
}

const tooLarge = (kind: MediaKind) =>
  new HttpError(413, `The file is larger than ${LIMITS[kind] / MB} MB`, "TOO_LARGE");

export async function storeUpload(
  stream: Readable,
  kind: MediaKind,
  declaredSize = 0
): Promise<string> {
  if (declaredSize > LIMITS[kind]) throw tooLarge(kind);
  await fsp.mkdir(env.uploadDir, { recursive: true });
  const id = randomUUID();
  const temp = path.join(env.uploadDir, `${id}.part`);
  const file = await fsp.open(temp, "wx");
  let size = 0;
  let head = Buffer.alloc(0);
  try {
    // Destroying the request on an error would also cut off the error response.
    for await (const chunk of stream.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
      size += chunk.length;
      if (size > LIMITS[kind]) throw tooLarge(kind);
      if (head.length < 16) head = Buffer.concat([head, chunk]).subarray(0, 16);
      await file.write(chunk);
    }
    const type = head.length >= 16 ? detectType(head) : null;
    if (!type || type.kind !== kind) {
      throw new HttpError(
        415,
        kind === "image" ? "Use a JPG, PNG or WebP photo" : "Use an MP4 or WebM video",
        "BAD_TYPE"
      );
    }
    await file.close();
    const name = `${id}.${type.ext}`;
    await fsp.rename(temp, path.join(env.uploadDir, name));
    return `/uploads/${name}`;
  } catch (error) {
    await file.close().catch(() => undefined);
    await fsp.rm(temp, { force: true });
    throw error;
  }
}

/** Removes one of our own uploads. Any other URL is ignored. */
export async function deleteUpload(url: string): Promise<void> {
  const match = /^\/uploads\/([0-9a-f-]{36}\.(?:jpg|png|webp|mp4|webm))$/.exec(url);
  if (match) await fsp.rm(path.join(env.uploadDir, match[1]), { force: true });
}

export function isUploadDirWritable(): boolean {
  try {
    fs.mkdirSync(env.uploadDir, { recursive: true });
    fs.accessSync(env.uploadDir, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}
