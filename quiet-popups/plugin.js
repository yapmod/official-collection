(() => { if (!["prompts","sharedControls"].every(key => yapmod.capabilities?.includes(key))) throw new Error("Update Yapmod to use this plugin."); return ((function () {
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

  // plugins/quiet-popups/index.tsx
  var index_exports = {};
  __export(index_exports, {
    default: () => index_default
  });
  var {
    createComponent: _$createComponent
  } = yapmod.solidWeb;
  var {
    Section,
    SwitchRow,
    SettingsPage
  } = yapmod.ui;
  var groups = [{
    key: "install",
    label: "App installation",
    hint: "Desktop app promotions and mobile Add to Home Screen invitations."
  }, {
    key: "push",
    label: "Notification invitations",
    hint: "Desktop, mobile web and native push invitations, including the iPhone setup tip."
  }, {
    key: "offers",
    label: "Plus and Creator Program offers",
    hint: "Upgrade pitches and invitations to join the Creator Program."
  }, {
    key: "return",
    label: "Welcome-back cards",
    hint: "The activity recap and \u201CFind your people\u201D server recommendations."
  }, {
    key: "tips",
    label: "Discovery tips",
    hint: "\u201CDid you know?\u201D cards and the empty-server invitation reminder."
  }, {
    key: "onboarding",
    label: "Getting started checklist",
    hint: "The floating checklist, its launcher and its completion celebration."
  }, {
    key: "shards",
    label: "Shard announcements",
    hint: "Reward popups and timed Shard event banners."
  }];
  function index_default() {
    const enabled = (key) => yapmod.storage[key] !== false;
    return {
      onLoad() {
        yapmod.prompts.registerPolicy(() => groups.filter((group) => enabled(group.key)).map((group) => group.key));
        yapmod.settings.registerSection({
          id: "quiet-popups",
          label: "Quiet Popups",
          render: () => _$createComponent(SettingsPage, {
            title: "Quiet Popups",
            description: "Choose which interruptions to silence. Yapin\u2019 remembers its usual dismissals and snoozes.",
            get children() {
              return _$createComponent(Section, {
                label: "Silence these popups",
                get children() {
                  return groups.map((group) => _$createComponent(SwitchRow, {
                    get label() {
                      return group.label;
                    },
                    get hint() {
                      return group.hint;
                    },
                    get checked() {
                      return enabled(group.key);
                    },
                    onChange: (value) => {
                      yapmod.storage[group.key] = value;
                    }
                  }));
                }
              });
            }
          })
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