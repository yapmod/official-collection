export interface Design {
  id: string;
  name: string;
  image: string;
}

function isThumbnail(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= 120000 &&
    /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(value)
  );
}

export function isDesign(item: unknown): item is Design {
  if (!item || typeof item !== "object") return false;
  const design = item as Partial<Design>;
  return (
    typeof design.id === "string" && typeof design.name === "string" && isThumbnail(design.image)
  );
}

export function thumbnail(file: File) {
  return yapmod.assets.importImage(file, {
    accept: ["image/png", "image/jpeg", "image/webp"],
    format: "image/webp",
    maxEdge: 384,
    maxOutputBytes: 120000,
  });
}
