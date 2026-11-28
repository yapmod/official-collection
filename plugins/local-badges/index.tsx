import { createSignal, For, onCleanup } from 'solid-js';
import { Button, Icon, Input, Panel, Section, SettingsPage } from '@yapmod/ui';

import { badgePng } from './png';

interface Badge {
  id: string;
  name: string;
  icon: string;
  png?: string;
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
    && (badge.png === undefined || (typeof badge.png === 'string' && badge.png.length <= 32768
      && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(badge.png)))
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
      if (badge.png) {
        const image = document.createElement('img');
        image.alt = '';
        image.src = badge.png;
        chip.append(image);
      } else {
        chip.textContent = badge.icon;
      }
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
    const [imageMode, setImageMode] = createSignal(false);
    const [png, setPng] = createSignal<string>();
    const [loading, setLoading] = createSignal(false);
    const [error, setError] = createSignal('');
    let uploadVersion = 0;
    let fileInput: HTMLInputElement | undefined;
    onCleanup(() => { uploadVersion++; });

    function switchMode(image: boolean) {
      uploadVersion++;
      setLoading(false);
      setError('');
      setImageMode(image);
    }

    async function upload(file: File) {
      const version = ++uploadVersion;
      setError('');
      setLoading(true);
      try {
        const image = await badgePng(file);
        if (version === uploadVersion) setPng(image);
      } catch (err) {
        if (version === uploadVersion) setError(err instanceof Error && !(err instanceof DOMException)
          ? err.message : 'Could not read this PNG. Choose another image.');
      } finally {
        if (version === uploadVersion) setLoading(false);
      }
    }

    function edit(badge?: Badge) {
      switchMode(!!badge?.png);
      setPng(badge?.png);
      setEditing(badge?.id);
      setName(badge?.name ?? '');
      setIcon(badge?.icon ?? '★');
      setColor(badge?.color ?? initialColor);
    }
    const ready = () => !!name().trim() && !loading() && !error() && (imageMode() ? !!png() : !!icon().trim());
    function submit() {
      if (!ready()) return;
      const id = editing();
      const item = { id: id ?? crypto.randomUUID(), name: name().trim(), icon: icon().trim() || '★', color: color(), ...(imageMode() && { png: png() }) };
      if (!isBadge(item)) return;
      save(id ? badges().map(badge => badge.id === id ? item : badge) : [...badges(), item]);
      edit();
    }
    return <SettingsPage title="Local Badges" description="Personal badges for your profile, visible only in this browser.">
      <div class="yp-lb-settings">
        <Section label={editing() ? 'Edit badge' : 'Create a badge'}>
          <Panel class="yp-lb-editor">
            <div class="yp-lb-fields">
              <label>Name<Input aria-label="Badge name" placeholder="Badge name" maxlength={40} value={name()} onChange={setName} /></label>
              <label>Color<Input type="color" aria-label="Badge color" value={color()} onChange={setColor} /></label>
            </div>
            <div class="yp-lb-controls" role="group" aria-label="Icon source">
              <Button size="small" variant={imageMode() ? 'ghost' : 'secondary'} aria-pressed={!imageMode()} onClick={() => switchMode(false)}>Emoji</Button>
              <Button size="small" variant={imageMode() ? 'secondary' : 'ghost'} aria-pressed={imageMode()} onClick={() => switchMode(true)}>PNG image</Button>
            </div>
            {imageMode() ? <div>
              <input hidden ref={fileInput} type="file" accept="image/png,.png" onChange={e => {
                const file = e.currentTarget.files?.[0];
                e.currentTarget.value = '';
                if (file) void upload(file);
              }} />
              <Button size="small" variant="secondary" onClick={() => fileInput?.click()}>
                <Icon name="upload" size={14} /> {loading() ? 'Reading PNG…' : png() ? 'Replace PNG' : 'Choose PNG'}
              </Button>
              {error() && <div class="yp-lb-error" role="alert">{error()}</div>}
            </div> : <Input class="yp-lb-emoji" aria-label="Badge emoji" maxlength={16} value={icon()} onChange={setIcon} />}
            <div class="yp-lb-footer">
              <span class="yp-lb-sample" aria-label="Badge preview" style={{color: color()}}>
                {imageMode() ? png() && <img src={png()} alt="" /> : icon()}
              </span>
              <div class="yp-lb-controls">
                {editing() && <Button size="small" variant="ghost" onClick={() => edit()}>Cancel</Button>}
                <Button size="small" variant="primary" disabled={!ready()} onClick={submit}>{editing() ? 'Save changes' : 'Add badge'}</Button>
              </div>
            </div>
          </Panel>
        </Section>
        <Section label="Your badges">
          <For each={badges()} fallback={<span class="hint">No local badges yet.</span>}>{badge =>
            <div class="yp-lb-item">
              <span class="yp-lb-sample" style={{color: badge.color}}>{badge.png ? <img src={badge.png} alt="" /> : badge.icon}</span>
              <span class="yp-lb-name">{badge.name}</span>
              <Button size="small" variant="ghost" aria-label={'Edit ' + badge.name} title="Edit" onClick={() => edit(badge)}><Icon name="pencil" size={15} /></Button>
              <Button size="small" variant="ghost" aria-label={'Remove ' + badge.name} title="Remove" onClick={() => {
                save(badges().filter(item => item.id !== badge.id));
                if (editing() === badge.id) edit();
              }}><Icon name="trash" size={15} /></Button>
            </div>
          }</For>
        </Section>
      </div>
    </SettingsPage>;
  }

  return {
    onLoad() {
      yapmod.ui.injectCss(`
        .yp-lb-settings { width: min(100%, 28rem); }
        .yp-lb-editor { display: grid; gap: 12px; padding: 14px; }
        .yp-lb-fields { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 12px; }
        .yp-lb-fields label { display: grid; gap: 5px; font-size: 13px; }
        .yp-lb-fields .yp-input { min-width: 0; width: 100%; height: 32px; box-sizing: border-box; }
        .yp-lb-fields input[type=color] { width: 42px; padding: 2px; cursor: pointer; }
        .yp-lb-editor .yp-lb-emoji { width: 5rem; height: 32px; text-align: center; box-sizing: border-box; }
        .yp-lb-controls, .yp-lb-footer, .yp-lb-item { display: flex; align-items: center; gap: 6px; }
        .yp-lb-footer, .yp-lb-item { border-top: 1px solid var(--border, #8884); padding-top: 10px; }
        .yp-lb-footer { justify-content: space-between; }
        .yp-lb-item { padding: 6px 2px; }
        .yp-lb-name { flex: 1; min-width: 0; overflow-wrap: anywhere; }
        .yp-lb-sample { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 8px;
          background: color-mix(in srgb, currentColor 12%, transparent); overflow: hidden; }
        .yp-local-badge img, .yp-lb-sample img { width: 20px; height: 20px; object-fit: contain; }
        .yp-lb-error { margin-top: 6px; color: var(--danger, #e77676); font-size: 13px; }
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
