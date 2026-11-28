import { isDesign, thumbnail } from "./designs";

function assignments(): Record<string, string> {
  const value = yapmod.storage.appliedDecorations;
  return value && typeof value === "object"
    ? Object.fromEntries(Object.entries(value).filter(([, id]) => typeof id === "string"))
    : {};
}
export default function () {
  return {
    async onLoad() {
      const library = await yapmod.assets.openLibrary({
        key: "decorations",
        imageField: "image",
        validate: isDesign,
      });
      yapmod.appearance.registerDecorationSource({
        id: "designs",
        label: "Local",
        items: library.items,
        applied: (account) => assignments()[account],
        apply(account, id) {
          const next = assignments();
          if (id) next[account] = id;
          else delete next[account];
          yapmod.storage.appliedDecorations = next;
          yapmod.ui.showToast(
            id ? "Decoration applied on this device." : "Account decoration restored.",
            "success",
          );
        },
        async import(file) {
          const image = await thumbnail(file);
          const design = {
            id: crypto.randomUUID(),
            name: file.name.replace(/\.[^.]+$/, "").slice(0, 64) || "Local design",
            image,
          };
          await library.update((items) => {
            if (items.reduce((total, item) => total + item.image.length, image.length) > 1800000)
              throw new Error("Local collection is full.");
            return [...items, design];
          });
          return design.id;
        },
        async remove(id) {
          await library.update((items) => items.filter((item) => item.id !== id));
          const next = Object.fromEntries(
            Object.entries(assignments()).filter(([, selected]) => selected !== id),
          );
          yapmod.storage.appliedDecorations = next;
        },
      });
    },
  };
}
