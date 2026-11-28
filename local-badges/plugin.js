(() => { if (!["profiles","assets","sharedControls"].every(key => yapmod.capabilities?.includes(key))) throw new Error("Update Yapmod to use this plugin."); return ((function () {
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

  // plugins/local-badges/index.tsx
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });

  // plugins/local-badges/png.ts
  function badgePng(file) {
    return yapmod.assets.importImage(file, {
      accept: ["image/png"],
      format: "image/png",
      maxEdge: 64,
      maxOutputBytes: 32768
    });
  }

  // plugins/local-badges/index.tsx
  var {
    template: _$template
  } = yapmod.solidWeb;
  var {
    mergeProps: _$mergeProps
  } = yapmod.solidWeb;
  var {
    createComponent: _$createComponent
  } = yapmod.solidWeb;
  var {
    insert: _$insert
  } = yapmod.solidWeb;
  var {
    memo: _$memo
  } = yapmod.solidWeb;
  var _tmpl$ = /* @__PURE__ */ _$template(`<div class=yp-lb-settings>`);
  var _tmpl$2 = /* @__PURE__ */ _$template(`<form><div class=yp-lb-appearance><label>Color </label></div><div class=yp-lb-actions>`);
  var _tmpl$3 = /* @__PURE__ */ _$template(`<div>`);
  var _tmpl$4 = /* @__PURE__ */ _$template(`<div class=yp-lb-error role=alert>`);
  var _tmpl$5 = /* @__PURE__ */ _$template(`<p class=hint>No local badges yet.`);
  var {
    createSignal,
    For,
    onCleanup
  } = yapmod.solid;
  var {
    Button,
    FormField,
    ImageUploadField,
    ItemRow,
    LocalBadgeChip,
    Icon,
    IconButton,
    Input,
    Section,
    SettingsPage,
    Tabs
  } = yapmod.ui;
  var initialColor = "#7986ee";
  function isBadge(value) {
    if (!value || typeof value !== "object") return false;
    const badge = value;
    return typeof badge.id === "string" && typeof badge.name === "string" && !!badge.name.trim() && badge.name.length <= 40 && (badge.description === void 0 || typeof badge.description === "string" && badge.description.length <= 160) && typeof badge.icon === "string" && !!badge.icon.trim() && badge.icon.length <= 16 && (badge.png === void 0 || typeof badge.png === "string" && badge.png.length <= 32768 && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(badge.png)) && typeof badge.color === "string" && /^#[0-9a-f]{6}$/i.test(badge.color);
  }
  function index_default() {
    let library;
    const badges = () => library.items();
    function Settings() {
      const [editing, setEditing] = createSignal();
      const [editorOpen, setEditorOpen] = createSignal(false);
      const [description, setDescription] = createSignal("");
      const [name, setName] = createSignal("");
      const [icon, setIcon] = createSignal("\u2605");
      const [color, setColor] = createSignal(initialColor);
      const [imageMode, setImageMode] = createSignal(false);
      const [png, setPng] = createSignal();
      const [saving, setSaving] = createSignal(false);
      const [loading, setLoading] = createSignal(false);
      const [error, setError] = createSignal("");
      let uploadVersion = 0;
      onCleanup(() => {
        uploadVersion++;
      });
      function switchMode(image) {
        uploadVersion++;
        setLoading(false);
        setError("");
        setImageMode(image);
      }
      async function upload(file) {
        const version = ++uploadVersion;
        setError("");
        setLoading(true);
        try {
          const image = await badgePng(file);
          if (version === uploadVersion) setPng(image);
        } catch (err) {
          if (version === uploadVersion) setError(err instanceof Error && !(err instanceof DOMException) ? err.message : "Could not read this PNG. Choose another image.");
        } finally {
          if (version === uploadVersion) setLoading(false);
        }
      }
      function edit(badge) {
        setEditorOpen(true);
        setDescription(badge?.description ?? "");
        switchMode(!!badge?.png);
        setPng(badge?.png);
        setEditing(badge?.id);
        setName(badge?.name ?? "");
        setIcon(badge?.icon ?? "\u2605");
        setColor(badge?.color ?? initialColor);
      }
      const ready = () => !!name().trim() && !saving() && !loading() && !error() && (imageMode() ? !!png() : !!icon().trim());
      async function submit() {
        if (!ready()) return;
        const id = editing();
        const item = {
          id: id ?? crypto.randomUUID(),
          name: name().trim(),
          description: description().trim(),
          icon: icon().trim() || "\u2605",
          color: color(),
          ...imageMode() && {
            png: png()
          }
        };
        if (!isBadge(item)) return;
        setSaving(true);
        try {
          await library.update((items) => id ? items.map((badge) => badge.id === id ? item : badge) : [...items, item]);
        } catch {
          yapmod.ui.showToast("Could not save this badge.", "error");
          return;
        } finally {
          setSaving(false);
        }
        setEditorOpen(false);
      }
      return _$createComponent(SettingsPage, {
        title: "Local Badges",
        description: "Personal badges for your profile, visible only in this browser.",
        get children() {
          var _el$ = _tmpl$();
          _$insert(_el$, (() => {
            var _c$ = _$memo(() => !!editorOpen());
            return () => _c$() ? _$createComponent(Section, {
              get label() {
                return editing() ? "Edit badge" : "Create a badge";
              },
              get children() {
                var _el$2 = _tmpl$2(), _el$3 = _el$2.firstChild, _el$4 = _el$3.firstChild, _el$5 = _el$4.firstChild, _el$7 = _el$3.nextSibling;
                _el$2.addEventListener("submit", (e) => {
                  e.preventDefault();
                  submit();
                });
                _$insert(_el$2, _$createComponent(FormField, {
                  label: "Name",
                  control: (attrs) => _$createComponent(Input, _$mergeProps(attrs, {
                    maxlength: 40,
                    get value() {
                      return name();
                    },
                    onChange: setName
                  }))
                }), _el$3);
                _$insert(_el$2, _$createComponent(FormField, {
                  label: "Description",
                  control: (attrs) => _$createComponent(Input, _$mergeProps(attrs, {
                    placeholder: "Shown when you hover over the badge",
                    maxlength: 160,
                    get value() {
                      return description();
                    },
                    onChange: setDescription
                  }))
                }), _el$3);
                _$insert(_el$2, _$createComponent(Tabs, {
                  label: "Badge artwork",
                  get value() {
                    return imageMode() ? "png" : "emoji";
                  },
                  options: [{
                    value: "emoji",
                    label: "Emoji"
                  }, {
                    value: "png",
                    label: "PNG image"
                  }],
                  onChange: (value) => switchMode(value === "png"),
                  get children() {
                    return _$memo(() => !!imageMode())() ? (() => {
                      var _el$8 = _tmpl$3();
                      _$insert(_el$8, _$createComponent(ImageUploadField, {
                        accept: "image/png",
                        get label() {
                          return _$memo(() => !!loading())() ? "Reading PNG\u2026" : png() ? "Replace PNG" : "Choose PNG";
                        },
                        onFile: upload,
                        onError: () => setError("Could not read this PNG.")
                      }), null);
                      _$insert(_el$8, (() => {
                        var _c$2 = _$memo(() => !!error());
                        return () => _c$2() && (() => {
                          var _el$9 = _tmpl$4();
                          _$insert(_el$9, error);
                          return _el$9;
                        })();
                      })(), null);
                      return _el$8;
                    })() : _$createComponent(Input, {
                      "class": "yp-lb-emoji",
                      "aria-label": "Badge emoji",
                      maxlength: 16,
                      get value() {
                        return icon();
                      },
                      onChange: setIcon
                    });
                  }
                }), _el$3);
                _$insert(_el$4, _$createComponent(Input, {
                  type: "color",
                  "aria-label": "Badge color",
                  get value() {
                    return color();
                  },
                  onChange: setColor
                }), null);
                _$insert(_el$3, _$createComponent(LocalBadgeChip, {
                  get label() {
                    return name() || "Badge preview";
                  },
                  get description() {
                    return description();
                  },
                  get color() {
                    return color();
                  },
                  get emoji() {
                    return icon();
                  },
                  get image() {
                    return _$memo(() => !!imageMode())() ? png() : void 0;
                  }
                }), null);
                _$insert(_el$7, _$createComponent(Button, {
                  type: "submit",
                  size: "small",
                  get disabled() {
                    return !ready();
                  },
                  get children() {
                    return editing() ? "Save changes" : "Add badge";
                  }
                }), null);
                _$insert(_el$7, _$createComponent(Button, {
                  type: "button",
                  size: "small",
                  variant: "ghost",
                  get disabled() {
                    return saving();
                  },
                  onClick: () => setEditorOpen(false),
                  children: "Cancel"
                }), null);
                return _el$2;
              }
            }) : _$createComponent(Section, {
              label: "Your badges",
              get children() {
                return [_$createComponent(Button, {
                  size: "small",
                  onClick: () => edit(),
                  get children() {
                    return [_$createComponent(Icon, {
                      name: "plus",
                      size: 14
                    }), " Add badge"];
                  }
                }), _$createComponent(For, {
                  get each() {
                    return badges();
                  },
                  get fallback() {
                    return _tmpl$5();
                  },
                  children: (badge) => _$createComponent(ItemRow, {
                    get title() {
                      return badge.name;
                    },
                    get description() {
                      return badge.description;
                    },
                    get leading() {
                      return _$createComponent(LocalBadgeChip, {
                        get label() {
                          return badge.name;
                        },
                        get color() {
                          return badge.color;
                        },
                        get emoji() {
                          return badge.icon;
                        },
                        get image() {
                          return badge.png;
                        }
                      });
                    },
                    get actions() {
                      return [_$createComponent(IconButton, {
                        get ["aria-label"]() {
                          return "Edit " + badge.name;
                        },
                        title: "Edit",
                        onClick: () => edit(badge),
                        get children() {
                          return _$createComponent(Icon, {
                            name: "pencil",
                            size: 15
                          });
                        }
                      }), _$createComponent(IconButton, {
                        get ["aria-label"]() {
                          return "Remove " + badge.name;
                        },
                        title: "Remove",
                        onClick: () => {
                          void library.update((items) => items.filter((item) => item.id !== badge.id)).catch(() => yapmod.ui.showToast("Could not remove badge.", "error"));
                        },
                        get children() {
                          return _$createComponent(Icon, {
                            name: "trash",
                            size: 15
                          });
                        }
                      })];
                    }
                  })
                })];
              }
            });
          })());
          return _el$;
        }
      });
    }
    return {
      async onLoad() {
        library = await yapmod.assets.openLibrary({
          key: "badges",
          imageField: "png",
          validate: isBadge
        });
        yapmod.ui.injectCss(`
        .yp-lb-settings form { max-width: 27rem; }
        .yp-lb-settings .yp-lb-emoji { width: 5rem; text-align: center; }
        .yp-lb-appearance, .yp-lb-appearance label, .yp-lb-actions, .yp-lb-item { display: flex; align-items: center; gap: 8px; }
        .yp-lb-appearance { margin: 12px 0; }
        .yp-lb-appearance input[type=color] { width: 38px; height: 30px; padding: 2px; cursor: pointer; }
        .yp-lb-error { color: var(--danger,#e77676); }
      `);
        yapmod.settings.registerSection({
          id: "local-badges",
          label: "Local Badges",
          icon: "palette",
          render: Settings
        });
        yapmod.profiles.registerLocalBadges(badges);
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