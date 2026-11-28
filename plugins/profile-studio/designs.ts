export interface Design { id: string; name: string; image: string }

function isThumbnail(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 120000 && /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(value);
}

export function designs(): Design[] {
  const saved = yapmod.storage.decorations;
  if (!Array.isArray(saved)) return [];
  return saved.filter((item): item is Design => item && typeof item.id === 'string' &&
    typeof item.name === 'string' && isThumbnail(item.image));
}

// Only the resized thumbnail enters plugin storage. The source stays on the device.
export async function thumbnail(file: File): Promise<string> {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const scale = Math.min(1, 384 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL('image/webp', 0.72);
    if (!isThumbnail(result)) throw new Error('Thumbnail too large');
    return result;
  } finally {
    URL.revokeObjectURL(src);
  }
}
