import { createSignal, For } from 'solid-js';
import { Button, Input, Section, SettingRow, SettingsPage } from '@yapmod/ui';

interface Badge {
  id: string;
  name: string;
  icon: string;
  color: string;
}

const profile = '.profile-editor .pv-preview, .pv2-modal .pv-full';
const groupClass = 'yp-local-badges';
const initialColor = '#7986ee';

function isBadge(value: unknown): value is Badge {
  if (!value || typeof value !== 'object') return false;
  const badge = value as Partial<Badge>;
  return typeof badge.id === 'string'
    && typeof badge.name === 'string' && !!badge.name.trim() && badge.name.length <= 40
    && typeof badge.icon === 'string' && !!badge.icon.trim() && badge.icon.length <= 16
    && typeof badge.color === 'string' && /^#[0-9a-f]{6}$/i.test(badge.color);
}

export default function () {
  const badges = (): Badge[] => {
    const stored = yapmod.storage.badges;
    return Array.isArray(stored) ? stored.filter(isBadge) : [];
  };

  function refresh(card: Element) {
    const chips = card.querySelector('.pv-chips');
    if (!chips) return;
    const existing = chips.querySelector('.' + groupClass);
    // The editor is self-only. A full profile must also expose the owner's edit action.
    const own = card.matches('.profile-editor .pv-preview') ||
      Array.from(card.querySelectorAll('.pv-actions button')).some(button =>
        button.textContent?.trim() === 'Edit profile');
    const items = own ? badges() : [];
    if (!items.length) {
      existing?.remove();
      return;
    }
    const group = document.createElement('span');
    group.className = groupClass;
    group.title = 'Personal badges visible only in this browser. Created locally, without verification.';
    const label = document.createElement('span');
    label.textContent = 'Local only';
    group.append(label);
    for (const badge of items) {
      const chip = document.createElement('span');
      chip.className = 'yp-local-badge';
      chip.style.borderColor = badge.color;
      chip.textContent = badge.icon + ' ' + badge.name;
      group.append(chip);
    }
    if (existing) existing.replaceWith(group);
    else chips.append(group);
  }

  function save(items: Badge[]) {
    yapmod.storage.badges = items;
    document.querySelectorAll(profile).forEach(refresh);
  }

  function Settings() {
    const [editing, setEditing] = createSignal<string>();
    const [name, setName] = createSignal('');
    const [icon, setIcon] = createSignal('★');
    const [color, setColor] = createSignal(initialColor);
    function edit(badge?: Badge) {
      setEditing(badge?.id);
      setName(badge?.name ?? '');
      setIcon(badge?.icon ?? '★');
      setColor(badge?.color ?? initialColor);
    }
    function submit() {
      const id = editing();
      const item = { id: id ?? crypto.randomUUID(), name: name().trim(), icon: icon().trim(), color: color() };
      if (!isBadge(item)) return;
      save(id ? badges().map(badge => badge.id === id ? item : badge) : [...badges(), item]);
      edit();
    }
    return <SettingsPage title="Local Badges" description="These personal decorations appear on your own profile in this browser. They are private and carry no verification status.">
      <Section label={editing() ? 'Edit badge' : 'Create a badge'}>
        <SettingRow label="Name"><Input aria-label="Badge name" maxlength={40} value={name()} onChange={setName} /></SettingRow>
        <SettingRow label="Icon" hint="Use an emoji or a short symbol."><Input aria-label="Badge icon" maxlength={16} value={icon()} onChange={setIcon} /></SettingRow>
        <SettingRow label="Border color"><input type="color" aria-label="Badge color" value={color()} onInput={e => setColor(e.currentTarget.value)} /></SettingRow>
        <Button disabled={!name().trim() || !icon().trim()} onClick={submit}>{editing() ? 'Save changes' : 'Add badge'}</Button>
        {editing() && <Button onClick={() => edit()}>Cancel</Button>}
      </Section>
      <Section label="Your badges">
        <For each={badges()} fallback={<p>No local badges yet.</p>}>{badge =>
          <SettingRow label={badge.icon + ' ' + badge.name}>
            <Button onClick={() => edit(badge)}>Edit</Button>
            <Button onClick={() => {
              save(badges().filter(item => item.id !== badge.id));
              if (editing() === badge.id) edit();
            }}>Remove</Button>
          </SettingRow>
        }</For>
      </Section>
    </SettingsPage>;
  }

  return {
    onLoad() {
      yapmod.ui.injectCss(`
        .yp-local-badges { display: inline-flex; align-items: center; flex-wrap: wrap; gap: 5px; font-size: 12px; }
        .yp-local-badge { border: 2px solid; border-radius: 1em; padding: 1px 7px; overflow-wrap: anywhere; }
      `);
      yapmod.settings.registerSection({ id: 'local-badges', label: 'Local Badges', render: Settings });
      yapmod.observe(profile, refresh);
      // Navigation can reuse a mounted card while replacing its owner or actions.
      const observer = new MutationObserver(records => {
        const changed = new Set<Element>();
        for (const record of records) {
          const target = record.target instanceof Element ? record.target : record.target.parentElement;
          const card = target?.closest(profile);
          if (!card) continue;
          const nodes = [...record.addedNodes, ...record.removedNodes];
          if (nodes.length && nodes.every(node => node instanceof Element && node.classList.contains(groupClass))) continue;
          changed.add(card);
        }
        changed.forEach(refresh);
      });
      observer.observe(document.body, { subtree: true, childList: true, characterData: true });
      yapmod.onDispose(() => observer.disconnect());
    },
    onUnload() {
      document.querySelectorAll('.' + groupClass).forEach(group => group.remove());
    },
  };
}
