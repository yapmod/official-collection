interface Snapshot {
  name: string;
  permissions: Map<string, boolean>;
}

const trigger = 'ym-role-inspector-trigger';

function readPermissions(editor: Element) {
  const permissions = new Map<string, boolean>();
  for (const row of editor.querySelectorAll('.perm-group label.toggle-row')) {
    const name = row.querySelector('.toggle-label')?.textContent?.trim();
    const input = row.querySelector<HTMLInputElement>('input[type="checkbox"]');
    if (!name || !input || permissions.has(name)) return;
    permissions.set(name, input.checked);
  }
  return permissions.size ? permissions : undefined;
}

function Inspector(props: { current: Snapshot; others: Snapshot[] }) {
  const { current, others } = props;
  const roles = [current, ...others];
  const names = [...new Set(roles.flatMap(role => [...role.permissions.keys()]))].sort();
  const grants = names.filter(name => current.permissions.get(name));
  const [compareIndex, setCompareIndex] = yapmod.solid.createSignal('');
  const [permission, setPermission] = yapmod.solid.createSignal('');
  const comparison = () => {
    const other = others[Number(compareIndex())];
    if (!compareIndex() || !other) return null;
    const differences = names.filter(name => current.permissions.get(name) !== other.permissions.get(name));
    const status = (value?: boolean) => value === undefined ? 'Unlisted' : value ? 'Granted' : 'Off';
    return differences.length ? <table>
      <thead><tr><th>Permission</th><th>{current.name}</th><th>{other.name}</th></tr></thead>
      <tbody>{differences.map(name => <tr><td>{name}</td>
        <td>{status(current.permissions.get(name))}</td><td>{status(other.permissions.get(name))}</td></tr>)}</tbody>
    </table> : <p>Both roles show the same grants.</p>;
  };
  const matches = () => {
    const found = roles.filter(role => role.permissions.get(permission()));
    return found.length ? <ul>{found.map(role => <li>{role.name}</li>)}</ul> : <p>No inspected role grants this permission.</p>;
  };
  return <div class="ym-role-inspector">
    <p>Values come from the role editor at inspection time and may include unsaved edits.
      Channel overrides and grants from other roles can change effective access.</p>
    <section><h3>{current.name} · {grants.length} of {current.permissions.size} granted</h3>
      {grants.length ? <ul>{grants.map(name => <li>{name}</li>)}</ul> : <p>No permissions granted.</p>}
    </section>
    <section><h3>Compare roles</h3>
      {others.length ? <><label>Compare {current.name} with
        <select onChange={event => setCompareIndex(event.currentTarget.value)}>
          <option value="">Choose a role</option>
          {others.map((role, index) => <option value={String(index)}>{role.name}</option>)}
        </select></label>{comparison()}</> : <p>Inspect another role in this editor to compare grants.</p>}
    </section>
    <section><h3>Find roles by permission</h3>
      <label>Permission<select onChange={event => setPermission(event.currentTarget.value)}>
        <option value="">Choose a permission</option>{names.map(name => <option>{name}</option>)}
      </select></label>
      <p>{roles.length} inspected in this editor. Open a role’s Permissions tab and select Inspect grants to include it.</p>
      {permission() && matches()}
    </section>
  </div>;
}

export default function () {
  // The layout and its role buttons survive role switches but are replaced when the editor closes.
  // Use node identity so equal role names and separate editor sessions cannot merge snapshots.
  const sessions = new WeakMap<Element, Map<Element, Snapshot>>();
  function inspect(editor: Element) {
    const layout = editor.closest('.roles-layout');
    const active = layout?.querySelector('.role-item.active');
    const name = active?.querySelector('.role-item-name')?.textContent?.trim();
    const search = editor.querySelector<HTMLInputElement>('.search-field input');
    if (search?.value) {
      yapmod.ui.showToast('Clear the permission search to inspect the full list.');
      return;
    }
    const permissions = readPermissions(editor);
    if (!layout || !active || !name || !permissions) {
      yapmod.ui.showToast('The role or its permissions could not be read.', 'error');
      return;
    }
    const session = sessions.get(layout) ?? new Map<Element, Snapshot>();
    sessions.set(layout, session);
    for (const [item, saved] of session) {
      if (!layout.contains(item) || item.querySelector('.role-item-name')?.textContent?.trim() !== saved.name) session.delete(item);
    }
    const current = { name, permissions };
    session.set(active, current);
    const others = [...session.values()].filter(role => role !== current);
    yapmod.ui.openModal({ title: 'Role Inspector', content: () => <Inspector current={current} others={others} /> });
  }
  return {
    onLoad() {
      yapmod.ui.injectCss(`
        .ym-role-inspector { display:grid; gap:1rem; overflow-wrap:anywhere }
        .ym-role-inspector :is(p,h3,ul) { margin:.3rem 0 }
        .ym-role-inspector ul { padding-inline-start:1.4rem; list-style:disc }
        .ym-role-inspector label { display:grid; gap:.3rem }
        .ym-role-inspector select { max-width:100%; color:inherit; background:var(--bg-elev,#242630); padding:.4rem }
        .ym-role-inspector table { width:100%; text-align:start; margin-top:.5rem }
        .ym-role-inspector :is(th,td) { padding:.25rem; text-align:start }
      `);
      yapmod.observe('.roles-layout .role-editor .perm-group-head', head => {
        const editor = head.closest('.role-editor');
        if (!editor || editor.querySelector('.perm-group-head') !== head || head.querySelector('.' + trigger)) return;
        const button = document.createElement('button');
        button.className = 'btn small ghost ' + trigger;
        button.type = 'button';
        button.textContent = 'Inspect grants';
        button.onclick = () => inspect(editor);
        head.append(button);
      });
      yapmod.onDispose(() => document.querySelectorAll('.' + trigger).forEach(button => button.remove()));
    },
  };
}
