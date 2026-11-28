import { Button, Hint, Panel, Section } from '@yapmod/ui';
import { rolePermissions, type RoleGrants } from './permissions';

interface MenuRole extends RoleGrants {
  id: string;
  server_id: string;
  name: string;
  color?: string;
}
interface Fiber {
  return?: Fiber;
  alternate?: Fiber;
  memoizedProps?: { role?: unknown; anchor?: unknown; onClose?: unknown };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function isRole(value: unknown): value is MenuRole {
  return isRecord(value) && typeof value.id === 'string' && typeof value.server_id === 'string'
    && typeof value.name === 'string' && typeof value.manage_server === 'boolean'
    && typeof value.manage_messages === 'boolean' && (value.perms === null ||
      (isRecord(value.perms) && Object.values(value.perms).every(flag => typeof flag === 'boolean')));
}

// Yapmod has no role-menu API. Use only the mounted menu owner's role and profile chip.
// React keeps two fiber trees; the host node's current props identify its committed side.
function selectedRole(menu: HTMLElement) {
  const keys = Object.keys(menu);
  const fiberKey = keys.find(key => key.startsWith('__reactFiber$'));
  const propsKey = keys.find(key => key.startsWith('__reactProps$'));
  if (!fiberKey || !propsKey) return;
  let fiber = Reflect.get(menu, fiberKey) as Fiber | undefined;
  const props = Reflect.get(menu, propsKey);
  if (fiber?.memoizedProps !== props) fiber = fiber?.alternate;
  if (!fiber || fiber.memoizedProps !== props) return;
  for (let depth = 0; fiber && depth < 8; depth++, fiber = fiber.return) {
    const { role, anchor, onClose } = fiber.memoizedProps ?? {};
    if (isRole(role) && anchor instanceof HTMLElement && anchor.isConnected
      && anchor.closest('.pc-roles') && role.name === menu.querySelector('.role-chip-menu-name')?.textContent?.trim()
      && typeof onClose === 'function') return { role, anchor, closeMenu: () => onClose() };
  }
}

function Permissions(props: { role: MenuRole }) {
  const entries = rolePermissions(props.role);
  const enabled = entries.filter(entry => entry.granted);
  const disabled = entries.filter(entry => !entry.granted);
  const color = typeof props.role.color === 'string' && /^#[\da-f]{6}$/i.test(props.role.color)
    ? props.role.color : 'var(--accent, currentColor)';
  function list(items: typeof entries) {
    return [...new Set(items.map(item => item.group))].map(group =>
      <section aria-label={group}><Section label={group}><ul>{items.filter(item => item.group === group).map(item => <li>{item.label}</li>)}</ul></Section></section>);
  }
  return <div class="ym-role-permissions">
    <Panel class="ym-role-summary">
      <strong><span aria-hidden="true" style={{ background: color }} />{props.role.name}</strong>
      <Hint>{enabled.length} of {entries.length} permissions granted</Hint>
    </Panel>
    {enabled.length ? list(enabled) : <Hint>This role grants no permissions.</Hint>}
    {disabled.length > 0 && <details><summary>Not granted ({disabled.length})</summary>{list(disabled)}</details>}
    <Hint>Other roles and channel overrides can change a member’s access.</Hint>
  </div>;
}

const actionClass = 'ym-view-role-permissions';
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
        .role-chip-menu:has(.${actionClass}) { overflow-y:auto; overscroll-behavior:contain; max-height:var(--ym-role-space) }
      `);
      yapmod.observe('.role-chip-menu[role="menu"]', node => {
        if (!(node instanceof HTMLElement) || node.querySelector('.' + actionClass)) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = actionClass;
        button.setAttribute('role', 'menuitem');
        button.textContent = 'View permissions';
        button.onclick = () => {
          const selection = selectedRole(node);
          if (!selection) {
            yapmod.ui.showToast('Permissions are unavailable for this role.', 'error');
            return;
          }
          selection.closeMenu();
          yapmod.ui.openModal({
            title: 'Role permissions',
            content: () => <Permissions role={selection.role} />,
            footer: close => <Button variant="secondary" onClick={close}>Done</Button>,
            onClose: () => { if (selection.anchor.isConnected) selection.anchor.focus({ preventScroll: true }); },
          });
        };
        node.style.setProperty('--ym-role-space', `calc(100dvh - ${node.offsetTop}px - 4px)`);
        node.append(button);
      });
      yapmod.onDispose(() => document.querySelectorAll('.' + actionClass).forEach(button => {
        button.parentElement?.style.removeProperty('--ym-role-space');
        button.remove();
      }));
    },
  };
}
