import { createEffect, createSignal, onCleanup } from 'solid-js';
import { designs } from './designs';

export function overlayCss(selector: string, image: string) {
  return `
    ${selector} > .avatar-deco, ${selector}::before { display:none !important }
    ${selector}::after {
      content:""; position:absolute; inset:-25%; width:auto; height:auto; border:0; border-radius:0;
      background:${image} center / contain no-repeat; animation:none; transform:none;
      filter:none; box-shadow:none; opacity:1; pointer-events:none; z-index:1;
    }`;
}

function assignments(): Record<string, string> {
  const value = yapmod.storage.appliedDecorations;
  if (!value || typeof value !== 'object') return {};
  return Object.fromEntries(Object.entries(value).filter(([, id]) => typeof id === 'string'));
}

// Older clients lack app context. Their account bar still identifies uploaded
// avatars by the account segment shared across Yapin's image resolutions.
function accountBarId() {
  const image = document.querySelector<HTMLImageElement>('.user-bar .who .avatar-clip img');
  return image && new URL(image.src, location.href).pathname.match(/^\/avatars\/([\w-]+)\//)?.[1];
}

export function localAppearance() {
  const [selfLabel, setSelfLabel] = createSignal<{ owner: string; label: string }>();
  const [user, setUser] = createSignal<string | null>();
  let alive = true;
  onCleanup(() => { alive = false; });
  void yapmod.context?.subscribe(state => {
    if (alive) setUser(state.available ? state.user?.id ?? null : undefined);
  }).catch(() => { /* Account-bar matching remains available. */ });

  const account = () => user() === undefined ? accountBarId() : user();
  const applied = () => assignments()[account() ?? ''] ?? '';

  // With initials instead of a photo, message and profile avatar buttons expose
  // the same accessible name. Learn it from a verified self surface this session.
  function rememberLabel(owner: string, label: string) {
    if (selfLabel()?.owner !== owner || selfLabel()?.label !== label) setSelfLabel({ owner, label });
  }
  yapmod.observe('.pv-preview .pv-handle > span:first-child', element => {
    const owner = account();
    const handle = element.textContent?.trim();
    if (owner && handle?.startsWith('@')) rememberLabel(owner, handle.slice(1) + "'s profile");
  });
  yapmod.observe('.msg[data-message-id] .msg-gutter button.avatar[aria-label]:not(:has(.avatar-clip img))', element => {
    const row = element.closest<HTMLElement>('.msg[data-message-id]');
    const messageId = row?.dataset.messageId;
    if (!messageId || !yapmod.messages) return;
    void yapmod.messages.getLoaded(messageId).then(result => {
      const owner = account();
      if (alive && owner && element.isConnected && row?.dataset.messageId === messageId &&
          result.status === 'found' && result.message.authorId === owner && element.ariaLabel) {
        rememberLabel(owner, element.ariaLabel);
      }
    }).catch(() => { /* Unidentified initials retain their account appearance. */ });
  });

  function apply(id: string) {
    const owner = account();
    if (!owner) {
      yapmod.ui.showToast('Open your profile once Yapin has loaded, then try again.', 'error');
      return;
    }
    const next = assignments();
    if (id) next[owner] = id;
    else delete next[owner];
    yapmod.storage.appliedDecorations = next;
    yapmod.ui.showToast(id ? 'Decoration applied on this device.' : 'Account decoration restored.', 'success');
  }

  createEffect(() => {
    const current = user();
    const library = designs();
    const rules: string[] = [];
    for (const [owner, designId] of Object.entries(assignments())) {
      if (!/^[\w-]+$/.test(owner) || (current !== undefined && current !== owner)) continue;
      const design = library.find(item => item.id === designId);
      if (!design) continue;
      const photo = `> .avatar-clip > img[src*="/avatars/${owner}/"]`;
      const scope = current === undefined ? `:root:has(.user-bar .who .avatar ${photo}) ` : '';
      const identity = selfLabel();
      const initials = identity?.owner === owner
        ? `, .avatar[aria-label="${CSS.escape(identity.label)}"]:not(:has(.avatar-clip img))` : '';
      const targets = `:is(.avatar:has(${photo}), .user-bar .who .avatar, .pv-preview .pv-avatar .avatar, [data-vkey="member:${owner}"] .avatar${initials})`;
      // Host pickers keep their own pending preview until the user applies it.
      const selector = scope + targets + ':not(:where(.deco-dialog *, .cpk-dialog *))';
      rules.push(overlayCss(selector, 'url("' + design.image + '")'));
    }
    if (rules.length) onCleanup(yapmod.ui.injectCss(rules.join('\n')));
  });
  return { applied, apply };
}
