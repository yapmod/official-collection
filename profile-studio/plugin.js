(() => { if (!["decorations","assets"].every(key => yapmod.capabilities?.includes(key))) throw new Error("Update Yapmod to use this plugin."); return ((function () {
"use strict";
var yapmodPlugin = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // plugins/profile-studio/index.tsx
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });

  // plugins/profile-studio/designs.ts
  function isThumbnail(value) {
    return typeof value === "string" && value.length <= 12e4 && /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/.test(value);
  }
  function isDesign(item) {
    if (!item || typeof item !== "object") return false;
    const design = item;
    return typeof design.id === "string" && typeof design.name === "string" && isThumbnail(design.image);
  }
  function thumbnail(file) {
    return yapmod.assets.importImage(file, {
      accept: ["image/png", "image/jpeg", "image/webp"],
      format: "image/webp",
      maxEdge: 384,
      maxOutputBytes: 12e4
    });
  }

  // plugins/profile-studio/index.tsx
  function assignments() {
    const value = yapmod.storage.appliedDecorations;
    return value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([, id]) => typeof id === "string")) : {};
  }
  function index_default() {
    return {
      async onLoad() {
        const library = await yapmod.assets.openLibrary({
          key: "decorations",
          imageField: "image",
          validate: isDesign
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
            yapmod.ui.showToast(id ? "Decoration applied on this device." : "Account decoration restored.", "success");
          },
          async import(file) {
            const image = await thumbnail(file);
            const design = {
              id: crypto.randomUUID(),
              name: file.name.replace(/\.[^.]+$/, "").slice(0, 64) || "Local design",
              image
            };
            await library.update((items) => {
              if (items.reduce((total, item) => total + item.image.length, image.length) > 18e5) throw new Error("Local collection is full.");
              return [...items, design];
            });
            return design.id;
          },
          async remove(id) {
            await library.update((items) => items.filter((item) => item.id !== id));
            const next = Object.fromEntries(Object.entries(assignments()).filter(([, selected]) => selected !== id));
            yapmod.storage.appliedDecorations = next;
          }
        });
      }
    };
  }
  return __toCommonJS(index_exports);
})();

;const plugin = typeof yapmodPlugin !== 'undefined'
  ? yapmodPlugin.default ?? yapmodPlugin
  : undefined;
if (plugin === undefined) {
  throw new Error(
    'yapmod: bundle has no default export; export the plugin with `export default`.',
  );
}
return plugin;
})()); })()