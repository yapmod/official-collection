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

  let activeChip: HTMLElement | undefined;
  let tooltip: HTMLElement | undefined;

  function hideTooltip() {
    tooltip?.remove();
    tooltip = undefined;
    activeChip = undefined;
  }

  function showTooltip(chip: HTMLElement, name: string) {
    hideTooltip();
    const tip = document.createElement('div');
    tip.className = 'badge-tip yp-local-badge-tip';
    tip.setAttribute('aria-hidden', 'true'); // The chip already exposes this text to screen readers.
    const title = document.createElement('b');
    title.textContent = name;
    const description = document.createElement('span');
    description.textContent = 'Local badge';
    tip.append(title, description);
    document.body.append(tip);
    activeChip = chip;
    tooltip = tip;
    const rect = chip.getBoundingClientRect();
    const left = rect.left + (rect.width - tip.offsetWidth) / 2;
    tip.style.left = Math.max(6, Math.min(left, document.documentElement.clientWidth - tip.offsetWidth - 6)) + 'px';
    const above = rect.top - tip.offsetHeight - 6;
    tip.style.top = (above >= 6 ? above : rect.bottom + 6) + 'px';
  }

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
    const row = chips.querySelector('.badge-row:not(.' + groupClass + ')');
    const group = document.createElement('span');
    group.className = row ? groupClass : 'badge-row ' + groupClass;
    for (const badge of items) {
      const chip = document.createElement('span');
      chip.className = 'ubadge row yp-local-badge';
      chip.tabIndex = 0;
      chip.setAttribute('role', 'img');
      chip.setAttribute('aria-label', badge.name + ' · Local badge');
      chip.onpointerenter = chip.onfocus = () => showTooltip(chip, badge.name);
      chip.onpointerleave = chip.onblur = () => {
        if (activeChip === chip) hideTooltip();
      };
      chip.onkeydown = event => {
        if (event.key === 'Escape') hideTooltip();
      };
      chip.style.setProperty('--yp-badge-color', badge.color);
      chip.textContent = badge.icon;
      group.append(chip);
    }
    const parent = row ?? chips;
    if (existing?.parentElement === parent && existing.isEqualNode(group)) return;
    existing?.remove();
    parent.append(group);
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
        <SettingRow label="Badge color"><Input type="color" aria-label="Badge color" value={color()} onChange={setColor} /></SettingRow>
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
        .yp-local-badge-tip { max-width: min(240px, calc(100vw - 12px)); }
        .badge-row > .yp-local-badges { display: contents; }
        .yp-local-badge { color: var(--yp-badge-color); font-size: 16px; justify-content: center; }
        .yp-local-badge { background: radial-gradient(circle, color-mix(in srgb, var(--yp-badge-color) 22%, transparent), transparent 72%); }
      `);
      yapmod.settings.registerSection({ id: 'local-badges', label: 'Local Badges', icon: 'palette', render: Settings });
      yapmod.observe(profile, refresh);
      // Navigation can reuse a mounted card while replacing its owner or actions.
      const observer = new MutationObserver(records => {
        if (activeChip && !activeChip.isConnected) hideTooltip();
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
      window.addEventListener('scroll', hideTooltip, true);
      window.addEventListener('resize', hideTooltip);
      yapmod.onDispose(() => {
        window.removeEventListener('scroll', hideTooltip, true);
        window.removeEventListener('resize', hideTooltip);
        observer.disconnect();
        hideTooltip();
      });
    },
    onUnload() {
      document.querySelectorAll('.' + groupClass).forEach(group => group.remove());
    },
  };
}
