import type { AppContextState } from '@yapmod/types';
import { Button, Input, Section, Select, SettingRow, SettingsPage, Switch, Textarea } from '@yapmod/ui';

const colors = [
  { value: '', label: 'Default' },
  { value: '#80baff', label: 'Blue' },
  { value: '#91db9c', label: 'Green' },
  { value: '#f1ba77', label: 'Amber' },
  { value: '#d5adff', label: 'Purple' },
  { value: '#ffa4bd', label: 'Pink' },
];
type Alias = { alias: string; color: string; note: string };

function readAlias(value: unknown): Alias {
  const entry = value && typeof value === 'object' ? value as Partial<Alias> : {};
  return {
    alias: typeof entry.alias === 'string' ? entry.alias.trim().slice(0, 48) : '',
    color: colors.find(item => item.value === entry.color)?.value ?? '',
    note: typeof entry.note === 'string' ? entry.note.trim().slice(0, 500) : '',
  };
}

function scopeKey(state: AppContextState) {
  return state.available && state.user && state.server
    ? JSON.stringify([state.user.id, state.server.id]) : undefined;
}

export default function () {
  let scope: string | undefined;
  let closeEditor: (() => void) | undefined;
  let clearLabels: (() => void) | undefined;
  let active = true;

  function entries(key: string) {
    const value = yapmod.storage[key];
    return new Map(Object.entries(value && typeof value === 'object' && !Array.isArray(value) ? value : {})
      .map(([id, record]) => [id, readAlias(record)] as const));
  }

  function refresh() {
    clearLabels?.();
    clearLabels = undefined;
    if (!scope || yapmod.storage.showLabels === false) return;
    const rules: string[] = [];
    for (const [id, entry] of entries(scope)) {
      if (!entry.alias && !entry.color) continue;
      // Generated content follows virtualized rows without touching the host's name or badges.
      const row = '.members-panel [data-vkey="member:' + CSS.escape(id) + '"] > button.pick-row';
      rules.push(row + '::after { content: "' + CSS.escape(entry.alias || '●') + '"; color: ' +
        (entry.color || 'inherit') + '; flex: 0 1 auto; max-width: 38%; overflow: hidden; ' +
        'text-overflow: ellipsis; white-space: nowrap; font-size: .85em; pointer-events: none; }');
    }
    if (rules.length) clearLabels = yapmod.ui.injectCss(rules.join('\n'));
  }

  function openEditor(key: string, member: string) {
    closeEditor?.();
    const entry = entries(key).get(member);
    const draft = readAlias(entry);
    function save(value?: Alias) {
      if (!active || scope !== key) return;
      const records = entries(key);
      if (value && (value.alias || value.color || value.note)) records.set(member, value);
      else records.delete(member);
      if (records.size) yapmod.storage[key] = Object.fromEntries(records);
      else delete yapmod.storage[key];
      refresh();
      closeEditor?.();
    }
    closeEditor = yapmod.ui.openModal({
      title: 'Private member alias',
      description: 'Member ' + member + ' · Saved on this device for this server.',
      onClose: () => { closeEditor = undefined; },
      content: () => (
        <form style={{ display: 'grid', gap: '0.75rem' }} onSubmit={event => { event.preventDefault(); save(readAlias(draft)); }}>
          <label>Alias<Input defaultValue={draft.alias} maxLength={48} onChange={v => { draft.alias = v; }} /></label>
          <label>Label color<Select options={colors} defaultValue={draft.color} onChange={v => { draft.color = v; }} /></label>
          <label>Private note<Textarea defaultValue={draft.note} maxLength={500} onChange={v => { draft.note = v; }} /></label>
          <div style={{ display: 'flex', gap: '0.5rem', 'margin-top': '1rem' }}>
            <Button type="submit" variant="primary">Save</Button>
            <Button type="button" onClick={() => closeEditor?.()}>Cancel</Button>
            {entry && <Button type="button" variant="danger" onClick={() => save()}>Remove</Button>}
          </div>
        </form>
      ),
    });
  }

  return {
    onLoad() {
      yapmod.settings.registerSection({
        id: 'aliases', label: 'Server Aliases',
        render: () => <SettingsPage title="Server Aliases" description="Right-click a server member to edit their private alias, color and note.">
          <Section label="Member list">
            <SettingRow label="Show alias labels" hint="Private notes are available in the member’s alias editor.">
              <Switch aria-label="Show alias labels" checked={yapmod.storage.showLabels !== false} onChange={enabled => {
                yapmod.storage.showLabels = enabled;
                refresh();
              }} />
            </SettingRow>
          </Section>
        </SettingsPage>,
      });
      if (!yapmod.context?.subscribe || !yapmod.contextMenus?.registerAction) {
        yapmod.ui.showToast('Update Yapmod to use Server Aliases.', 'error');
        return;
      }
      // Re-register on scope changes so an already-open menu cannot move between accounts or servers.
      let unregister: (() => void) | undefined;
      void yapmod.context.subscribe(state => {
        const key = scopeKey(state);
        if (!active || scope === key) return;
        unregister?.();
        closeEditor?.();
        scope = key;
        refresh();
        if (key) unregister = yapmod.contextMenus.registerAction('user', {
          id: 'edit', label: 'Edit private alias', icon: 'pencil',
          onSelect: async ({ userId }) => {
            const current = await yapmod.context.getCurrent();
            if (active && scope === key && scopeKey(current) === key) openEditor(key, userId);
          },
        });
      }).catch(() => {
        if (active) yapmod.ui.showToast('Server Aliases could not read the current server. Reload the plugin to retry.', 'error');
      });
    },
    onUnload() {
      active = false;
      closeEditor?.();
      clearLabels?.();
    },
  };
}
