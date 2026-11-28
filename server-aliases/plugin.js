(() => { if (!["members","scopedRecords","sharedControls"].every(key => yapmod.capabilities?.includes(key))) throw new Error("Update Yapmod to use this plugin."); return ((function () {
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

  // plugins/server-aliases/index.tsx
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });
  var {
    template: _$template
  } = yapmod.solidWeb;
  var {
    setStyleProperty: _$setStyleProperty
  } = yapmod.solidWeb;
  var {
    effect: _$effect
  } = yapmod.solidWeb;
  var {
    memo: _$memo
  } = yapmod.solidWeb;
  var {
    insert: _$insert
  } = yapmod.solidWeb;
  var {
    createComponent: _$createComponent
  } = yapmod.solidWeb;
  var _tmpl$ = /* @__PURE__ */ _$template(`<form style=display:grid;gap:0.75rem><label>Alias</label><label>Label color</label><label>Private note</label><div style=display:flex;gap:0.5rem;margin-top:1rem>`);
  var _tmpl$2 = /* @__PURE__ */ _$template(`<span>`);
  var {
    Button,
    Input,
    Section,
    Select,
    SwitchRow,
    SettingsPage,
    Textarea
  } = yapmod.ui;
  var colors = [{
    value: "",
    label: "Default"
  }, {
    value: "#80baff",
    label: "Blue"
  }, {
    value: "#91db9c",
    label: "Green"
  }, {
    value: "#f1ba77",
    label: "Amber"
  }, {
    value: "#d5adff",
    label: "Purple"
  }, {
    value: "#ffa4bd",
    label: "Pink"
  }];
  function readAlias(value) {
    const entry = value && typeof value === "object" ? value : {};
    return {
      alias: typeof entry.alias === "string" ? entry.alias.trim().slice(0, 48) : "",
      color: colors.find((item) => item.value === entry.color)?.value ?? "",
      note: typeof entry.note === "string" ? entry.note.trim().slice(0, 500) : ""
    };
  }
  function records(member) {
    return yapmod.records.open(member, {
      name: "aliases",
      version: 1,
      decode: readAlias,
      legacyKey: JSON.stringify([member.accountId, member.serverId])
    });
  }
  function index_default() {
    function openEditor(member) {
      const store = records(member);
      const entry = store.get(member.userId);
      const draft = readAlias(entry);
      function save(value) {
        if (member.signal.aborted) return;
        store.update(member.userId, () => value && (value.alias || value.color || value.note) ? value : void 0);
        closeEditor();
      }
      const closeEditor = yapmod.ui.openModal({
        owner: member,
        title: "Private member alias",
        description: "Member " + member.userId + " \xB7 Saved on this device for this server.",
        content: () => (() => {
          var _el$ = _tmpl$(), _el$2 = _el$.firstChild, _el$3 = _el$2.firstChild, _el$4 = _el$2.nextSibling, _el$5 = _el$4.firstChild, _el$6 = _el$4.nextSibling, _el$7 = _el$6.firstChild, _el$8 = _el$6.nextSibling;
          _el$.addEventListener("submit", (event) => {
            event.preventDefault();
            save(readAlias(draft));
          });
          _$insert(_el$2, _$createComponent(Input, {
            get defaultValue() {
              return draft.alias;
            },
            maxLength: 48,
            onChange: (v) => {
              draft.alias = v;
            }
          }), null);
          _$insert(_el$4, _$createComponent(Select, {
            options: colors,
            get defaultValue() {
              return draft.color;
            },
            onChange: (v) => {
              draft.color = v;
            }
          }), null);
          _$insert(_el$6, _$createComponent(Textarea, {
            get defaultValue() {
              return draft.note;
            },
            maxLength: 500,
            onChange: (v) => {
              draft.note = v;
            }
          }), null);
          _$insert(_el$8, _$createComponent(Button, {
            type: "submit",
            variant: "primary",
            children: "Save"
          }), null);
          _$insert(_el$8, _$createComponent(Button, {
            type: "button",
            onClick: () => closeEditor?.(),
            children: "Cancel"
          }), null);
          _$insert(_el$8, entry && _$createComponent(Button, {
            type: "button",
            variant: "danger",
            onClick: () => save(),
            children: "Remove"
          }), null);
          return _el$;
        })()
      });
    }
    return {
      onLoad() {
        yapmod.members.registerAnnotation({
          id: "alias",
          render: (member) => {
            const entry = () => records(member).get(member.userId);
            return (() => {
              var _el$9 = _tmpl$2();
              _$insert(_el$9, (() => {
                var _c$ = _$memo(() => yapmod.storage.showLabels !== false);
                return () => _c$() && (entry()?.alias || (entry()?.color ? "\u25CF" : ""));
              })());
              _$effect((_$p) => _$setStyleProperty(_el$9, "color", entry()?.color || void 0));
              return _el$9;
            })();
          }
        });
        yapmod.settings.registerSection({
          id: "aliases",
          label: "Server Aliases",
          render: () => _$createComponent(SettingsPage, {
            title: "Server Aliases",
            description: "Right-click a server member to edit their private alias, color and note.",
            get children() {
              return _$createComponent(Section, {
                label: "Member list",
                get children() {
                  return _$createComponent(SwitchRow, {
                    label: "Show alias labels",
                    hint: "Private notes are available in the member\u2019s alias editor.",
                    get checked() {
                      return yapmod.storage.showLabels !== false;
                    },
                    onChange: (enabled) => {
                      yapmod.storage.showLabels = enabled;
                    }
                  });
                }
              });
            }
          })
        });
        yapmod.members.registerAction({
          id: "edit",
          label: "Edit private alias",
          icon: "pencil",
          onSelect: openEditor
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