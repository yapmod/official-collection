export const effects = ['glow', 'rainbow', 'fire', 'ice', 'gold', 'sparkle', 'galaxy', 'neon', 'hearts', 'toxic'] as const;

export interface Look {
  avatar: string;
  banner: string;
  color: string;
  decoration: string;
  decorationClass: string;
  effect: string;
}

export const blank: Look = {
  avatar: '', banner: '', color: '#536482', decoration: '', decorationClass: '', effect: '',
};

function image(value: unknown, local = true): string {
  if (typeof value !== 'string') return '';
  if (local && value.length <= 90000 && /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(value)) return value;
  if (value.length <= 4096 && value.startsWith('https://')) {
    try {
      const url = new URL(value);
      if (!url.username && !url.password) return url.href;
    } catch { /* Ignore invalid or expired preview inputs. */ }
  }
  return '';
}

export function readLook(value: unknown): Look | undefined {
  if (!value || typeof value !== 'object' || !('avatar' in value)) return;
  const obj = value as Partial<Record<keyof Look, unknown>>;
  return {
    avatar: image(obj.avatar), banner: image(obj.banner),
    color: typeof obj.color === 'string' && /^#[a-f0-9]{6}$/i.test(obj.color) ? obj.color : blank.color,
    decoration: image(obj.decoration, false),
    decorationClass: typeof obj.decorationClass === 'string' && /^(community|deco-[a-z-]+)$/.test(obj.decorationClass) ? obj.decorationClass : '',
    effect: effects.find(item => item === obj.effect) ?? '',
  };
}

export function decorationAt(root: Element | null) {
  const img = root?.querySelector<HTMLImageElement>('img.avatar-deco');
  return {
    decoration: image(img?.src, false),
    decorationClass: Array.from(img?.classList ?? []).find(name => name === 'community' || /^deco-[a-z-]+$/.test(name)) ?? '',
  };
}

export function capture(profile: Element | null, stage: Element | null): Look {
  const avatar = stage?.querySelector('.avatar') ?? profile?.querySelector('.pv-avatar .avatar') ?? null;
  return {
    ...blank,
    avatar: image(avatar?.querySelector<HTMLImageElement>('.avatar-clip img')?.src),
    banner: image(profile?.querySelector<HTMLImageElement>('.pv-banner .banner img')?.src),
    ...decorationAt(avatar),
    effect: effects.find(effect => avatar?.classList.contains('fx-' + effect)) ?? '',
  };
}

// Only the resized thumbnail enters plugin storage. The source stays on the device.
export async function thumbnail(file: File, width: number): Promise<string> {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const scale = Math.min(1, width / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL('image/webp', 0.72);
    if (!image(result)) throw new Error('Thumbnail too large');
    return result;
  } finally {
    URL.revokeObjectURL(src);
  }
}
