import { formatBytes, MAX_UPLOAD_BYTES, prepareImageForUpload } from "@/lib/image-compress"

/** Shrink an image in the browser, then store it in the media library. Returns its public URL. */
export async function uploadMediaImage(original: File): Promise<string> {
  // Files the browser can't decode (e.g. HEIC outside Safari) go up as they are.
  // Covers must not become WebP: the share-image generator can't read it.
  const file = await prepareImageForUpload(original, { webp: false }).then(
    (prepared) => prepared.file,
    () => original
  )
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`${original.name} is ${formatBytes(file.size)}, max ${formatBytes(MAX_UPLOAD_BYTES)}`)
  }

  const ext = file.name.split(".").pop()
  const fd = new FormData()
  fd.append("file", file)
  fd.append("name", `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`)
  const res = await fetch("/api/admin/media", { method: "POST", body: fd })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error ?? "Upload failed")
  return data.url as string
}
