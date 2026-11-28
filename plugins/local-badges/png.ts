export function badgePng(file: File) {
  return yapmod.assets.importImage(file, {
    accept: ["image/png"],
    format: "image/png",
    maxEdge: 64,
    maxOutputBytes: 32768,
  });
}
