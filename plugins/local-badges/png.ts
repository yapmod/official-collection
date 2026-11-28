// Keep only a small transparent thumbnail in the plugin's browser storage.
export async function badgePng(file: File): Promise<string> {
  const header = new DataView(await file.slice(0, 24).arrayBuffer());
  if (header.byteLength < 24 || header.getUint32(0) !== 0x89504e47 ||
      header.getUint32(4) !== 0x0d0a1a0a || header.getUint32(12) !== 0x49484452) {
    throw new Error('Choose a valid PNG image.');
  }
  const width = header.getUint32(16);
  const height = header.getUint32(20);
  if (width * height > 16_777_216 || file.size > 16 * 1024 * 1024) {
    throw new Error('Choose a PNG under 16 megapixels and 16 MB.');
  }
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 64 / bitmap.width, 64 / bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image preview is unavailable.');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png');
  } finally {
    bitmap.close();
  }
}
