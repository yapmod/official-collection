import { createSignal, For, Show } from 'solid-js';
import { SettingsPage } from '@yapmod/ui';
import { blank, capture, decorationAt, effects, readLook, thumbnail } from './looks';
import type { Look } from './looks';

const profileSelector = '.pv2.pv-preview';
const pickerSelector = '.modal.deco-dialog';
const css = `
.ym-studio { display:grid; gap:16px; color:var(--text,inherit) }
.ym-studio .looks { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px }
.ym-studio article { min-width:0; border:1px solid var(--border,#6666); border-radius:12px; overflow:hidden }
.ym-studio .banner-sample { height:88px; background-size:cover; background-position:center }
.ym-studio .summary { position:relative; display:grid; justify-items:start; gap:4px; padding:0 12px 12px; margin-top:-24px }
.ym-studio .avatar { width:58px; height:58px; font-size:22px; background:var(--bg-rail,#383c49) }
.ym-studio .controls,.ym-studio .library { display:grid; gap:10px; padding:12px }
.ym-studio .controls { border-top:1px solid var(--border,#6666) }
.ym-studio label { display:grid; gap:3px; font-size:.85rem }
.ym-studio :is(input,select) { min-width:0; max-width:100%; font:inherit; color:inherit }
.ym-studio :is(select,input[type=text]) { width:100%; border:1px solid var(--border,#6666); border-radius:6px; background:var(--bg-rail,#303442); padding:5px }
.ym-studio input[type=color] { width:100% }
.ym-studio .favorite,.ym-studio .media { display:flex; align-items:center; flex-wrap:wrap; gap:6px }
.ym-studio .favorite strong { margin-right:auto; overflow-wrap:anywhere }
.ym-studio .media label { flex:1; min-width:0 }
.ym-studio .library { padding-inline:0 }
.ym-studio-entry { margin:6px }
@media(max-width:440px) { .ym-studio .looks { gap:5px } .ym-studio .controls { padding:6px } }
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
    yapmod.showSettings();
  }

  function addEntry(root: Element) {
    if (root.querySelector('.ym-studio-entry')) return;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn small ghost ym-studio-entry';
    button.textContent = 'Open Profile Studio';
    button.onclick = openFromPreview;
    root.append(button);
  }

  function Card(props: { side: Side }) {
    const side = props.side;
    const look = () => looks()[side];
    const [name, setName] = createSignal('');
    const [notice, setNotice] = createSignal('');

    function save() {
      const saved = favorites();
      if (saved.length >= 12) return setNotice('Remove a favorite to make room for another.');
      const label = name().trim() || 'Look ' + side;
      yapmod.storage.favorites = [...saved, { id: crypto.randomUUID(), name: label, look: look() }];
      setNotice('Saved ' + label + '.');
    }

    function Media(props: { asset: Asset; label: string }) {
      const asset = props.asset;
      return <div class="media"><label>{props.label}
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" aria-label={props.label + ' for ' + side}
          onChange={async event => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            if (!file) return;
            input.value = '';
            const version = ++imageVersions[side][asset];
            try {
              const data = await thumbnail(file, asset === 'avatar' ? 160 : 400);
              if (input.isConnected && version === imageVersions[side][asset]) change(side, { [asset]: data });
            } catch { if (input.isConnected) setNotice('Could not read that image. Try a smaller PNG, JPEG or WebP.'); }
          }} /></label>
        <Show when={look()[asset]}><button type="button" class="btn small ghost" aria-label={'Clear ' + asset + ' for ' + side}
          onClick={() => change(side, { [asset]: '' })}>Clear</button></Show>
      </div>;
    }

    return <article aria-label={'Look ' + side}>
      <div class="banner-sample" style={{ 'background-color': look().color }}>
        <Show when={look().banner}>{url => <img src={url()} alt="" style={{ width:'100%', height:'100%', 'object-fit':'cover' }} />}</Show>
      </div>
      <div class="summary">
        <div class={'avatar' + (look().decoration ? ' decorated' : '') + (look().effect ? ' fx fx-' + look().effect : '')}>
          <span class="avatar-clip"><Show when={look().avatar} fallback={side}>{url => <img src={url()} alt="" />}</Show></span>
          <Show when={look().decoration}>{url => <img src={url()} class={'avatar-deco ' + look().decorationClass} alt="" />}</Show>
        </div><strong>Look {side}</strong>
      </div>
      <div class="controls">
        <Show when={source()}>{value => <button class="btn small ghost" onClick={() => change(side, value())}>Use captured preview</button>}</Show>
        <Media asset="avatar" label="Avatar image" /><Media asset="banner" label="Banner image" />
        <label>Banner color<input type="color" value={look().color} onInput={event => change(side, { color: event.currentTarget.value, banner: '' })} /></label>
        <label>Decoration<select value={look().decoration} onChange={event => {
          const decoration = event.currentTarget.value;
          change(side, { decoration, decorationClass: options().get(decoration)?.decorationClass ?? '' });
        }}>
          <option value="" selected={!look().decoration}>None</option>
          <For each={Array.from(options())}>{([url, entry]) => <option value={url} selected={look().decoration === url}>{entry.label}</option>}</For>
          <Show when={look().decoration && !options().has(look().decoration)}><option value={look().decoration} selected>Saved decoration</option></Show>
        </select></label>
        <label>Avatar effect<select value={look().effect} onChange={event => change(side, { effect: event.currentTarget.value })}>
          <option value="">None</option>{effects.map(effect => <option value={effect}>{effect[0]!.toUpperCase() + effect.slice(1)}</option>)}
        </select></label>
        <label>Favorite name<input type="text" maxlength={48} value={name()} placeholder={'Look ' + side} onInput={event => setName(event.currentTarget.value)} /></label>
        <button class="btn small" onClick={save}>Save look {side}</button>
        <Show when={notice()}><small role="status">{notice()}</small></Show>
      </div>
    </article>;
  }

  return {
    onLoad() {
      yapmod.ui.injectCss(css);
      yapmod.observe(profileSelector + ', ' + pickerSelector + ' .modal-foot', addEntry);
      yapmod.onDispose(() => document.querySelectorAll('.ym-studio-entry').forEach(button => button.remove()));
      yapmod.settings.registerSection({
        id: 'studio', label: 'Profile Studio',
        render: () => <SettingsPage title="Profile Studio" description="Compare looks locally. Open the studio from My Profile or its decoration picker to capture a preview and its available decorations.">
          <div class="ym-studio"><div class="looks"><Card side="A" /><Card side="B" /></div>
            <section class="library" aria-label="Local favorites"><strong>Local favorites</strong>
              <For each={favorites()} fallback={<small>Save a look to reopen it on either side.</small>}>{item =>
                <div class="favorite"><strong>{item.name}</strong>
                  {(['A','B'] as const).map(side => <button class="btn small ghost" onClick={() => change(side, item.look)}>Open in {side}</button>)}
                  <button class="btn small ghost" aria-label={'Remove ' + item.name} onClick={() => {
                    yapmod.storage.favorites = favorites().filter(entry => entry.id !== item.id);
                  }}>Remove</button>
                </div>
              }</For>
            </section>
          </div>
        </SettingsPage>,
      });
    },
  };
}
