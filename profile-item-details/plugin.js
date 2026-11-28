(() => { if (!["profiles","sharedControls"].every(key => yapmod.capabilities?.includes(key))) throw new Error("Update Yapmod to use this plugin."); return ((function () {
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

  // plugins/profile-item-details/index.tsx
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });
  var {
    template: _$template
  } = yapmod.solidWeb;
  var {
    setAttribute: _$setAttribute
  } = yapmod.solidWeb;
  var {
    effect: _$effect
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
  var _tmpl$ = /* @__PURE__ */ _$template(`<div class=ym-profile-items>`);
  var _tmpl$2 = /* @__PURE__ */ _$template(`<section aria-label="Profile artwork"><figure>`);
  var _tmpl$3 = /* @__PURE__ */ _$template(`<div class=art-stage>`);
  var _tmpl$4 = /* @__PURE__ */ _$template(`<figcaption><strong>`);
  var _tmpl$5 = /* @__PURE__ */ _$template(`<section><h3>Roles</h3><ul>`);
  var _tmpl$6 = /* @__PURE__ */ _$template(`<li><strong>`);
  var _tmpl$7 = /* @__PURE__ */ _$template(`<img alt="Role icon">`);
  var _tmpl$8 = /* @__PURE__ */ _$template(`<code>`);
  var _tmpl$9 = /* @__PURE__ */ _$template(`<p>No artwork or roles are visible on this profile.`);
  var {
    createSignal
  } = yapmod.solid;
  var {
    Button,
    CopyButton,
    ColorSwatch,
    ArtworkPreview,
    SelectionGrid
  } = yapmod.ui;
  var css = `
.ym-profile-items { display:grid; gap:18px; min-width:0; --line:var(--border, #7775) }
.ym-profile-items figure { border:1px solid var(--line); border-radius:14px; margin:0; overflow:hidden }
.ym-profile-items .art-stage { height:clamp(9rem,28vh,16rem); display:grid; place-items:center; padding:14px;
  background-color:var(--bg-elev, #242630);
  background-image:repeating-conic-gradient(from 45deg,currentColor 0 25%,transparent 0 50%);
  background-size:14px 14px; color:color-mix(in srgb,var(--text, #888) 5%,transparent) }
.ym-profile-items .art-stage :is(img, canvas) { width:100%; height:100%; min-height:0; object-fit:contain }
.ym-profile-items figcaption { padding:10px 14px; display:flex; align-items:baseline; flex-wrap:wrap; gap:8px }
.ym-profile-items figcaption { overflow-wrap:anywhere }
.ym-profile-items h3 { margin:0; font-size:.95rem }
.ym-profile-items ul { list-style:none; padding:0; margin:8px 0 0; border:1px solid var(--line); border-radius:12px }
.ym-profile-items li { display:flex; align-items:center; flex-wrap:wrap; gap:9px; padding:9px 12px; overflow-wrap:anywhere }
.ym-profile-items li + li { border-top:1px solid var(--line) }
.ym-profile-items li strong { flex:1; min-width:4rem }
.ym-profile-items li img { width:3rem; height:3rem; object-fit:contain }
`;
  function inspect(target) {
    const {
      artwork,
      roles
    } = target.appearance;
    const picker = target.openDecorationPicker;
    const [selected, select] = createSignal(0);
    const current = () => artwork[selected()];
    yapmod.ui.openModal({
      title: "Profile item details",
      owner: target,
      returnFocus: target.restoreFocus,
      content: (close) => (() => {
        var _el$ = _tmpl$();
        _$insert(_el$, (() => {
          var _c$ = _$memo(() => artwork.length > 0);
          return () => _c$() && (() => {
            var _el$2 = _tmpl$2(), _el$3 = _el$2.firstChild;
            _$insert(_el$3, (() => {
              var _c$4 = _$memo(() => !!(current().src || current().renderPreview));
              return () => _c$4() && (() => {
                var _el$4 = _tmpl$3();
                _$insert(_el$4, () => current().renderPreview?.() ?? _$createComponent(ArtworkPreview, {
                  get src() {
                    return current().src;
                  },
                  get srcset() {
                    return current().srcset;
                  },
                  get label() {
                    return current().kind;
                  }
                }));
                return _el$4;
              })();
            })(), null);
            _$insert(_el$3, (() => {
              var _c$5 = _$memo(() => !!(artwork.length === 1 || current().label));
              return () => _c$5() && (() => {
                var _el$5 = _tmpl$4(), _el$6 = _el$5.firstChild;
                _$insert(_el$6, () => current().label || current().kind);
                return _el$5;
              })();
            })(), null);
            _$insert(_el$2, (() => {
              var _c$6 = _$memo(() => artwork.length > 1);
              return () => _c$6() && _$createComponent(SelectionGrid, {
                label: "Choose artwork",
                get value() {
                  return String(selected());
                },
                get items() {
                  return artwork.map((item, index) => ({
                    id: String(index),
                    label: item.kind
                  }));
                },
                onChange: (id) => select(Number(id))
              });
            })(), null);
            return _el$2;
          })();
        })(), null);
        _$insert(_el$, (() => {
          var _c$2 = _$memo(() => roles.length > 0);
          return () => _c$2() && (() => {
            var _el$7 = _tmpl$5(), _el$8 = _el$7.firstChild, _el$9 = _el$8.nextSibling;
            _$insert(_el$9, () => roles.map((role) => (() => {
              var _el$0 = _tmpl$6(), _el$1 = _el$0.firstChild;
              _$insert(_el$0, (() => {
                var _c$7 = _$memo(() => !!role.iconSrc);
                return () => _c$7() ? (() => {
                  var _el$10 = _tmpl$7();
                  _$effect(() => _$setAttribute(_el$10, "src", role.iconSrc));
                  return _el$10;
                })() : role.iconText;
              })(), _el$1);
              _$insert(_el$1, () => role.name);
              _$insert(_el$0, (() => {
                var _c$8 = _$memo(() => !!role.color);
                return () => _c$8() && [_$createComponent(ColorSwatch, {
                  get value() {
                    return role.color;
                  }
                }), (() => {
                  var _el$11 = _tmpl$8();
                  _$insert(_el$11, () => role.color);
                  return _el$11;
                })(), _$createComponent(CopyButton, {
                  get value() {
                    return role.color;
                  },
                  get label() {
                    return "Copy color for " + role.name;
                  }
                })];
              })(), null);
              return _el$0;
            })()));
            return _el$7;
          })();
        })(), null);
        _$insert(_el$, (() => {
          var _c$3 = _$memo(() => !!(!artwork.length && !roles.length));
          return () => _c$3() && _tmpl$9();
        })(), null);
        _$insert(_el$, picker && _$createComponent(Button, {
          type: "button",
          onClick: () => {
            close();
            target.openDecorationPicker?.();
          },
          children: "Preview decorations"
        }), null);
        return _el$;
      })()
    });
  }
  function index_default() {
    return {
      onLoad() {
        yapmod.ui.injectCss(css);
        yapmod.profiles.registerAction({
          id: "item-details",
          label: "Item details",
          surfaces: ["full", "popover", "editor-preview"],
          onSelect: inspect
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