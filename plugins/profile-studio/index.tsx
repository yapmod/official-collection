import { createEffect, createRoot, createSignal, For, onCleanup, Show } from 'solid-js';
import { Button, Icon } from '@yapmod/ui';
import { designs, thumbnail } from './designs';

import { localAppearance, overlayCss } from './applied';

const dialogSelector = '.modal.deco-dialog';
const css = `
.deco-dialog .ym-local-only[hidden],
.deco-dialog:not(.ym-local-active) .ym-local-only,
.ym-local-active .deco-scroll:not(.ym-local-only),
.ym-local-active .deco-meta:not(.ym-local-only),
.ym-local-active .modal-foot > button:not(.ghost,.ym-local-only) { display:none !important }
${overlayCss('.ym-local-active .deco-right .avatar', 'var(--ym-local-image,none)')}
.deco-dialog .ym-local-art { width:40px; height:40px; object-fit:contain }
.deco-dialog .ym-local-actions { display:flex; flex-wrap:wrap; justify-content:center; gap:6px }
.deco-dialog .ym-local-tile { overflow-wrap:anywhere }
`;

function attach(dialog: Element, dispose: () => void, appearance: ReturnType<typeof localAppearance>) {
  const tabs = dialog.querySelector('.deco-tabs');
  const left = dialog.querySelector('.deco-left');
  const right = dialog.querySelector<HTMLElement>('.deco-right');
  const footer = dialog.querySelector('.modal-foot');
  if (!tabs || !left || !right || !footer) return;

  const [active, setActive] = createSignal(false);
  const [id, setId] = createSignal(appearance.applied());
  const [busy, setBusy] = createSignal(false);
  const selected = () => designs().find(item => item.id === id());
  let previousTab: Element | null = null;
  let picker!: HTMLInputElement;
  let alive = true;

  function enter() {
    if (!active()) {
      previousTab = tabs!.querySelector('button.on');
      previousTab?.classList.remove('on');
    }
    setActive(true);
  }

  function leave() {
    if (!active()) return;
    previousTab?.classList.add('on');
    previousTab = null;
    setActive(false);
  }

  function onNativeClick(event: Event) {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (button && !button.classList.contains('ym-local-tab') &&
        (tabs!.contains(button) || button.matches('.deco-make-btn'))) leave();
  }

  async function upload(file?: File) {
    if (!file || busy()) return;
    setBusy(true);
    try {
      const image = await thumbnail(file);
      if (!alive) return;
      const items = designs();
      if (items.reduce((total, item) => total + item.image.length, image.length) > 1800000) {
        yapmod.ui.showToast('Local collection is full. Remove a design and try again.', 'error');
        return;
      }
      const design = { id: crypto.randomUUID(), name: file.name.replace(/\.[^.]+$/, '').slice(0, 64) || 'Local design', image };
      yapmod.storage.decorations = [...items, design];
      setId(design.id);
    } catch {
      if (alive) yapmod.ui.showToast('Could not import that image. Try a smaller PNG or WebP.', 'error');
    } finally {
      if (alive) setBusy(false);
    }
  }

  const save = <Button class="ym-local-only" disabled={!selected() || id() === appearance.applied()}
    onClick={() => appearance.apply(id())}>{selected() && id() === appearance.applied() ? 'Applied locally' : 'Apply locally'}</Button> as HTMLButtonElement;
  const reset = <Button class="ym-local-only" variant="ghost" hidden={!appearance.applied()}
    onClick={() => { appearance.apply(''); setId(''); }}>Use account decoration</Button> as HTMLButtonElement;
  const tab = <button type="button" class="ym-local-tab" classList={{ on: active() }} aria-pressed={active()} onClick={enter}>Local</button> as HTMLButtonElement;
  const shortcut = <button type="button" class="fx-pick-opt ym-local-tile" onClick={enter}>
    <Icon name="upload" size={32} />Local
  </button> as HTMLButtonElement;
  const library = <div class="deco-scroll ym-local-only"><div class="fx-pick">
    <button type="button" class="fx-pick-opt" classList={{ on: !selected() }} aria-pressed={!selected()} onClick={() => setId('')}>
      <Icon name="upload" size={32} />Local design
    </button>
    <For each={designs()}>{item =>
      <button type="button" class="fx-pick-opt ym-local-tile" classList={{ on: id() === item.id }} aria-pressed={id() === item.id}
        onClick={() => setId(item.id)}><img class="ym-local-art" src={item.image} alt="" />{item.name}</button>
    }</For>
  </div></div> as HTMLElement;
  const meta = <div class="deco-meta ym-local-only">
    <span class="deco-meta-kicker">Local</span><b>{selected()?.name ?? 'Local design'}</b>
    <div class="ym-local-actions">
      <Button size="small" disabled={busy()} onClick={() => picker.click()}><Icon name="upload" size={14} /> Upload local design</Button>
      <input ref={picker} hidden type="file" accept="image/png,image/webp,image/jpeg" onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        void upload(file);
      }} />
      <Show when={selected()}>{item => <Button size="small" variant="ghost" onClick={() => {
        const removed = item().id;
        if (removed === appearance.applied()) appearance.apply('');
        yapmod.storage.decorations = designs().filter(design => design.id !== removed);
        setId('');
      }}>Remove</Button>}</Show>
    </div>
  </div> as HTMLElement;

  function placeShortcut() {
    const none = dialog.querySelector('.deco-scroll:not(.ym-local-only) .fx-pick > button:first-child');
    if (none?.textContent?.trim() === 'None' && none.nextElementSibling !== shortcut) none.after(shortcut);
    else if (none?.textContent?.trim() !== 'None') shortcut.remove();
  }

  tabs.append(tab);
  left.append(library);
  right.append(meta);
  footer.append(reset, save);
  placeShortcut();
  const gridChanges = new MutationObserver(placeShortcut);
  gridChanges.observe(left, { childList: true, subtree: true, characterData: true });
  // The host removes the entire modal on Cancel, Escape or navigation.
  const removal = new MutationObserver(() => { if (!dialog.isConnected) dispose(); });
  removal.observe(document.body, { childList: true, subtree: true });
  dialog.addEventListener('click', onNativeClick, true);
  createEffect(() => {
    dialog.classList.toggle('ym-local-active', active());
    const image = selected()?.image;
    if (active() && image) right.style.setProperty('--ym-local-image', 'url("' + image + '")');
    else right.style.removeProperty('--ym-local-image');
  });
  onCleanup(() => {
    alive = false;
    gridChanges.disconnect();
    removal.disconnect();
    dialog.removeEventListener('click', onNativeClick, true);
    previousTab?.classList.add('on');
    dialog.classList.remove('ym-local-active');
    right.style.removeProperty('--ym-local-image');
    for (const node of [tab, shortcut, library, meta, reset, save]) node.remove();
  });
}

export default function () {
  let stopAppearance: (() => void) | undefined;
  let close: (() => void) | undefined;
  return {
    onLoad() {
      yapmod.ui.injectCss(css);
      const appearance = createRoot(dispose => {
        stopAppearance = dispose;
        return localAppearance();
      });
      yapmod.observe(dialogSelector, dialog => {
        if (!dialog.isConnected || dialog.querySelector('.ym-local-tab')) return;
        close?.();
        close = createRoot(dispose => { attach(dialog, dispose, appearance); return dispose; });
      });
    },
    onUnload() { close?.(); stopAppearance?.(); },
  };
}
