/**
 * URL rules shared by the API (validation) and the site (rendering), so a value
 * that is accepted is also one that the pages can show.
 */

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

/** A path on this site, or an https:// address. Rejects javascript:, data:, blob: and //host. */
export function isSafeUrl(value: string): boolean {
  if (/[\s\\<>"]/.test(value)) return false;
  if (value.startsWith("/")) return !value.startsWith("//");
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

/** True for a file the browser plays itself, false for an embedded player. */
export function isDirectVideo(url: string): boolean {
  return /\.(mp4|webm|mov|m4v)$/i.test(url.split(/[?#]/)[0]);
}

/**
 * Turns any usual YouTube or Vimeo link into its embeddable form. Returns null
 * when the link is neither an embeddable player nor a video file.
 */
export function normalizeVideoUrl(input: string): string | null {
  const value = input.trim();
  if (!isSafeUrl(value)) return null;
  if (isDirectVideo(value)) return value;
  if (value.startsWith("/")) return null;

  const url = new URL(value);
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  let youtubeId: string | null = null;
  if (host === "youtu.be") youtubeId = parts[0] ?? null;
  if (host === "youtube.com" || host === "youtube-nocookie.com") {
    youtubeId = ["embed", "shorts", "live", "v"].includes(parts[0])
      ? parts[1]
      : url.searchParams.get("v");
  }
  if (youtubeId && YOUTUBE_ID.test(youtubeId)) {
    return `https://www.youtube.com/embed/${youtubeId}`;
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const id = parts.find((part) => /^\d+$/.test(part));
    if (id) return `https://player.vimeo.com/video/${id}`;
  }
  return null;
}

/** The file to offer for download, or null for embedded players, which have none. */
export function getDownloadUrl(item: { videoUrl?: string; downloadUrl?: string }): string | null {
  for (const url of [item.downloadUrl, item.videoUrl]) {
    if (url && url.startsWith("/") && isDirectVideo(url)) return url;
  }
  return null;
}
