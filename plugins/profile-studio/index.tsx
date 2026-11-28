import { createSignal, For, Show } from 'solid-js';
import { Button, Hint, Icon, Input, Panel, Section, Select, SettingsPage } from '@yapmod/ui';
import { blank, capture, decorationAt, effects, readLook, thumbnail } from './looks';
import type { Look } from './looks';

const effectOptions = [
  { value: '', label: 'None' },
  ...effects.map(value => ({ value, label: value[0]!.toUpperCase() + value.slice(1) })),
];
const profileSelector = '.pv2.pv-preview';
const pickerSelector = '.modal.deco-dialog';
const css = `
.ym-studio, .ym-studio .controls { display:grid; gap:10px }
.ym-studio .looks { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px }
.ym-studio .look { min-width:0 }
.ym-studio .banner-sample { height:88px; border-radius:inherit; overflow:hidden }
.ym-studio .banner-sample img { width:100%; height:100%; object-fit:cover }
.ym-studio .summary { position:relative; display:grid; justify-items:start; gap:4px; margin:-24px 10px 12px }
.ym-studio .avatar { width:58px; height:58px; font-size:22px; background:var(--bg-rail) }
.ym-studio .field { display:grid; min-width:0; gap:4px }
.ym-studio .media,.ym-studio .favorite { display:flex; flex-wrap:wrap; align-items:center; gap:6px }
.ym-studio .favorite strong { margin-right:auto; overflow-wrap:anywhere }
.ym-studio-entry { margin:6px }
@media(max-width:440px) { .ym-studio .looks { gap:5px } }
`;

type Side = 'A' | 'B';
type Asset = 'avatar' | 'banner';
interface Favorite { id: string; name: string; look: Look }

function favorites(): Favorite[] {
  const saved = yapmod.storage.favorites;
  if (!Array.isArray(saved)) return [];
  return saved.flatMap(item => {
    if (!item || typeof item.id !== 'string' || typeof item.name !== 'string') return [];
    const look = readLook(item.look);
    return look ? [{ id: item.id, name: item.name.slice(0, 48), look }] : [];
  });
}

export default function () {
  const [looks, setLooks] = createSignal<Record<Side, Look>>({ A: blank, B: blank });
  const [source, setSource] = createSignal<Look>();
  const [options, setOptions] = createSignal(new Map<string, { label: string; decorationClass: string }>());
  let initialized = false;
  const imageVersions = { A: { avatar: 0, banner: 0 }, B: { avatar: 0, banner: 0 } };

  function change(side: Side, patch: Partial<Look>) {
    initialized = true;
    if ('avatar' in patch) imageVersions[side].avatar++;
    if ('banner' in patch) imageVersions[side].banner++;
    setLooks(previous => ({ ...previous, [side]: { ...previous[side], ...patch } }));
  }

  function openFromPreview() {
    const profile = document.querySelector(profileSelector);
    const picker = document.querySelector(pickerSelector);
    const current = capture(profile, picker?.querySelector('.deco-stage') ?? null);
    setSource(current);
    const next = new Map(options());
    for (const tile of picker?.querySelectorAll('.fx-pick-opt') ?? []) {
      const { decoration, decorationClass } = decorationAt(tile);
      if (decoration) next.set(decoration, { label: tile.textContent?.trim() || 'Decoration', decorationClass });
    }
    if (current.decoration && !next.has(current.decoration)) {
      next.set(current.decoration, { label: 'Preview decoration', decorationClass: current.decorationClass });
    }
    setOptions(next);
    if (!initialized) {
      setLooks({ A: current, B: current });
      initialized = true;
    }
    yapmod.ui.openModal({ title: 'Profile Studio', wide: true, content: () => <Studio /> });
  }

  function addEntry(root: Element) {
    if (root.querySelector('.ym-studio-entry')) return;
    const button = <Button class="ym-studio-entry" size="small" variant="ghost" onClick={openFromPreview}>Open Profile Studio</Button>;
    if (button instanceof HTMLElement) root.append(button);
  }

  function Card(props: { side: Side }) {
    const side = props.side;
    const look = () => looks()[side];
    const [name, setName] = createSignal('');
    const decorationOptions = () => {
      const items = [{ value: '', label: 'None' }, ...Array.from(options(), ([value, entry]) => ({ value, label: entry.label }))];
      if (look().decoration && !options().has(look().decoration)) items.push({ value: look().decoration, label: 'Saved decoration' });
      return items;
    };

    function save() {
      const saved = favorites();
      if (saved.length >= 12) return yapmod.ui.showToast('Remove a favorite to make room for another.', 'error');
      const label = name().trim() || 'Look ' + side;
      yapmod.storage.favorites = [...saved, { id: crypto.randomUUID(), name: label, look: look() }];
      yapmod.ui.showToast('Saved ' + label + '.', 'success');
    }

    function Media(props: { asset: Asset; label: string }) {
      const asset = props.asset;
      let picker!: HTMLInputElement;
      return <div class="media">
        <Button size="small" variant="secondary" aria-label={'Choose ' + asset + ' for ' + side} onClick={() => picker.click()}>
          <Icon name="upload" size={14} /> {props.label}
        </Button>
        <input ref={picker} hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label={props.label + ' for ' + side}
          onChange={async event => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            if (!file) return;
            input.value = '';
            const version = ++imageVersions[side][asset];
            try {
              const data = await thumbnail(file, asset === 'avatar' ? 160 : 400);
              if (input.isConnected && version === imageVersions[side][asset]) change(side, { [asset]: data });
            } catch { if (input.isConnected) yapmod.ui.showToast('Could not read that image. Try a smaller PNG, JPEG or WebP.', 'error'); }
          }} />
        <Show when={look()[asset]}><Button size="small" variant="ghost" aria-label={'Clear ' + asset + ' for ' + side}
          onClick={() => change(side, { [asset]: '' })}>Clear</Button></Show>
      </div>;
    }

    return <Panel class="look" role="group" aria-label={'Look ' + side}>
      <div class="banner-sample" style={{ 'background-color': look().color }}>
        <Show when={look().banner}>{url => <img src={url()} alt="" />}</Show>
      </div>
      <div class="summary">
        <div class={'avatar' + (look().decoration ? ' decorated' : '') + (look().effect ? ' fx fx-' + look().effect : '')}>
          <span class="avatar-clip"><Show when={look().avatar} fallback={side}>{url => <img src={url()} alt="" />}</Show></span>
          <Show when={look().decoration}>{url => <img src={url()} class={'avatar-deco ' + look().decorationClass} alt="" />}</Show>
        </div><strong>Look {side}</strong>
      </div>
      <div class="controls">
        <Show when={source()}>{value => <Button size="small" variant="ghost" onClick={() => change(side, value())}>Use captured preview</Button>}</Show>
        <Media asset="avatar" label="Avatar image" /><Media asset="banner" label="Banner image" />
        <label class="field">Banner color<Input type="color" value={look().color} onChange={color => change(side, { color, banner: '' })} /></label>
        <div class="field">Decoration<Select aria-label={'Decoration for ' + side} value={look().decoration} options={decorationOptions()}
          onChange={decoration => change(side, { decoration, decorationClass: options().get(decoration)?.decorationClass ?? '' })} /></div>
        <div class="field">Avatar effect<Select aria-label={'Avatar effect for ' + side} value={look().effect} options={effectOptions}
          onChange={effect => change(side, { effect })} /></div>
        <label class="field">Favorite name<Input maxlength={48} value={name()} placeholder={'Look ' + side} onChange={setName} /></label>
        <Button size="small" variant="primary" onClick={save}>Save look {side}</Button>
      </div>
    </Panel>;
  }

  function Studio() {
    return <div class="ym-studio"><div class="looks"><Card side="A" /><Card side="B" /></div>
      <Section label="Local favorites">
        <For each={favorites()} fallback={<Hint>Save a look to reopen it on either side.</Hint>}>{item =>
          <div class="favorite"><strong>{item.name}</strong>
            {(['A','B'] as const).map(side => <Button size="small" variant="ghost" onClick={() => change(side, item.look)}>Open in {side}</Button>)}
            <Button size="small" variant="ghost" aria-label={'Remove ' + item.name} onClick={() => {
              yapmod.storage.favorites = favorites().filter(entry => entry.id !== item.id);
            }}>Remove</Button>
          </div>
        }</For>
      </Section>
    </div>;
  }

  return {
    onLoad() {
      yapmod.ui.injectCss(css);
      yapmod.observe(profileSelector + ', ' + pickerSelector + ' .modal-foot', addEntry);
      yapmod.onDispose(() => document.querySelectorAll('.ym-studio-entry').forEach(button => button.remove()));
      yapmod.settings.registerSection({
        id: 'studio', label: 'Profile Studio',
        render: () => <SettingsPage title="Profile Studio" description="Compare looks locally. Open the studio from My Profile or its decoration picker to capture a preview and its available decorations.">
          <Studio />
        </SettingsPage>,
      });
    },
  };
}
