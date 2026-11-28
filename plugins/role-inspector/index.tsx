import { Button, Disclosure, ColorSwatch, Hint, Panel, Section } from "@yapmod/ui";
import type { RoleMenuContext } from "@yapmod/types";

function Permissions(props: { role: RoleMenuContext }) {
  const entries = props.role.permissions;
  const enabled = entries.filter((entry) => entry.granted);
  const disabled = entries.filter((entry) => !entry.granted);
  const color =
    typeof props.role.color === "string" && /^#[\da-f]{6}$/i.test(props.role.color)
      ? props.role.color
      : "var(--accent, currentColor)";
  function list(items: typeof entries) {
    return [...new Set(items.map((item) => item.group))].map((group) => (
      <section aria-label={group}>
        <Section label={group}>
          <ul>
            {items
              .filter((item) => item.group === group)
              .map((item) => (
                <li>{item.label}</li>
              ))}
          </ul>
        </Section>
      </section>
    ));
  }
  return (
    <div class="ym-role-permissions">
      <Panel class="ym-role-summary">
        <strong>
          <ColorSwatch value={color} />
          {props.role.name}
        </strong>
        <Hint>
          {enabled.length} of {entries.length} permissions granted
        </Hint>
      </Panel>
      {enabled.length ? list(enabled) : <Hint>This role grants no permissions.</Hint>}
      {disabled.length > 0 && (
        <Disclosure summary={"Not granted (" + disabled.length + ")"}>{list(disabled)}</Disclosure>
      )}
      <Hint>Other roles and channel overrides can change a member’s access.</Hint>
    </div>
  );
}

export default function () {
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
            content: () => <Permissions role={role} />,
            footer: (close) => (
              <Button variant="secondary" onClick={close}>
                Done
              </Button>
            ),
            returnFocus: role.restoreFocus,
          });
        },
      });
    },
  };
}
