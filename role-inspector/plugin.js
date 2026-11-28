(() => { if (!["roleMenus","sharedControls"].every(key => yapmod.capabilities?.includes(key))) throw new Error("Update Yapmod to use this plugin."); return ((function () {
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

  // plugins/role-inspector/index.tsx
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });
  var {
    template: _$template
  } = yapmod.solidWeb;
  var {
    memo: _$memo
  } = yapmod.solidWeb;
  var {
    createComponent: _$createComponent
  } = yapmod.solidWeb;
  var {
    insert: _$insert
  } = yapmod.solidWeb;
  var {
    setAttribute: _$setAttribute
  } = yapmod.solidWeb;
  var _tmpl$ = /* @__PURE__ */ _$template(`<ul>`);
  var _tmpl$2 = /* @__PURE__ */ _$template(`<section>`);
  var _tmpl$3 = /* @__PURE__ */ _$template(`<li>`);
  var _tmpl$4 = /* @__PURE__ */ _$template(`<strong>`);
  var _tmpl$5 = /* @__PURE__ */ _$template(`<div class=ym-role-permissions>`);
  var {
    Button,
    Disclosure,
    ColorSwatch,
    Hint,
    Panel,
    Section
  } = yapmod.ui;
  function Permissions(props) {
    const entries = props.role.permissions;
    const enabled = entries.filter((entry) => entry.granted);
    const disabled = entries.filter((entry) => !entry.granted);
    const color = typeof props.role.color === "string" && /^#[\da-f]{6}$/i.test(props.role.color) ? props.role.color : "var(--accent, currentColor)";
    function list(items) {
      return [...new Set(items.map((item) => item.group))].map((group) => (() => {
        var _el$ = _tmpl$2();
        _$setAttribute(_el$, "aria-label", group);
        _$insert(_el$, _$createComponent(Section, {
          label: group,
          get children() {
            var _el$2 = _tmpl$();
            _$insert(_el$2, () => items.filter((item) => item.group === group).map((item) => (() => {
              var _el$3 = _tmpl$3();
              _$insert(_el$3, () => item.label);
              return _el$3;
            })()));
            return _el$2;
          }
        }));
        return _el$;
      })());
    }
    return (() => {
      var _el$4 = _tmpl$5();
      _$insert(_el$4, _$createComponent(Panel, {
        "class": "ym-role-summary",
        get children() {
          return [(() => {
            var _el$5 = _tmpl$4();
            _$insert(_el$5, _$createComponent(ColorSwatch, {
              value: color
            }), null);
            _$insert(_el$5, () => props.role.name, null);
            return _el$5;
          })(), _$createComponent(Hint, {
            get children() {
              return [_$memo(() => enabled.length), " of ", _$memo(() => entries.length), " permissions granted"];
            }
          })];
        }
      }), null);
      _$insert(_el$4, (() => {
        var _c$ = _$memo(() => !!enabled.length);
        return () => _c$() ? list(enabled) : _$createComponent(Hint, {
          children: "This role grants no permissions."
        });
      })(), null);
      _$insert(_el$4, (() => {
        var _c$2 = _$memo(() => disabled.length > 0);
        return () => _c$2() && _$createComponent(Disclosure, {
          get summary() {
            return "Not granted (" + disabled.length + ")";
          },
          get children() {
            return list(disabled);
          }
        });
      })(), null);
      _$insert(_el$4, _$createComponent(Hint, {
        children: "Other roles and channel overrides can change a member\u2019s access."
      }), null);
      return _el$4;
    })();
  }
  function index_default() {
    return {
      onLoad() {
        yapmod.ui.injectCss(`
        .ym-role-permissions { display:grid; gap:.75rem; min-width:0; overflow-wrap:anywhere }
        .ym-role-permissions .section-label { margin:.15rem 0 .45rem }
        .ym-role-summary { padding:.8rem 1rem; display:grid; gap:.25rem }
        .ym-role-summary strong { display:flex; align-items:center; gap:.5rem; font-size:1.1rem }
        .ym-role-summary strong span { width:.75rem; height:.75rem; border-radius:50%; flex:none }
        .ym-role-permissions ul { display:flex; flex-wrap:wrap; gap:.4rem; list-style:none; padding:0; margin:0 }
        .ym-role-permissions li { background:var(--bg-elev,transparent); border:1px solid var(--border,currentColor); border-radius:.45rem; padding:.25rem .5rem }
        .ym-role-permissions summary { cursor:pointer; font-weight:600; padding:.4rem 0 }
        .ym-role-permissions details[open] .section-label { margin-top:.75rem }
      `);
        yapmod.contextMenus.registerAction("role", {
          id: "permissions",
          label: "View permissions",
          onSelect(role) {
            yapmod.ui.openModal({
              owner: role,
              title: "Role permissions",
              content: () => _$createComponent(Permissions, {
                role
              }),
              footer: (close) => _$createComponent(Button, {
                variant: "secondary",
                onClick: close,
                children: "Done"
              }),
              returnFocus: role.restoreFocus
            });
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