import { createSignal } from 'solid-js';

const profileSelector = '.pv2:is(.pv-full, .pv-pop, .pv-preview)';
const triggerClass = 'ym-profile-items-trigger';

const moreSelector = 'button[data-pc-more][aria-haspopup="menu"], .pv-corner button.pv-round[aria-haspopup="menu"]';
const css = `
.pv2:has(button[data-pc-more], .pv-corner .pv-round[aria-haspopup="menu"]) .ym-profile-items-fallback { display:none }
.ym-profile-items-fallback { align-self:start; justify-self:start; margin-block:4px }
.ym-profile-items { display:grid; gap:18px; min-width:0; --line:var(--border, #7775) }
.ym-profile-items figure { border:1px solid var(--line); border-radius:14px; margin:0; overflow:hidden }
.ym-profile-items .art-stage { height:clamp(9rem,28vh,16rem); display:grid; place-items:center; padding:14px;
  background-color:var(--bg-elev, #242630);
  background-image:repeating-conic-gradient(from 45deg,currentColor 0 25%,transparent 0 50%);
  background-size:14px 14px; color:color-mix(in srgb,var(--text, #888) 5%,transparent) }
.ym-profile-items .art-stage :is(img, canvas) { width:100%; height:100%; min-height:0; object-fit:contain }
.ym-profile-items figcaption { padding:10px 14px; display:flex; align-items:baseline; flex-wrap:wrap; gap:8px }
.ym-profile-items figcaption { overflow-wrap:anywhere }
.ym-profile-items .art-choices { display:flex; flex-wrap:wrap; gap:4px; margin-top:8px }
.ym-profile-items .art-choices button { color:inherit; background:transparent; border:1px solid transparent;
  border-radius:8px; padding:6px 10px; cursor:pointer; font:inherit; font-size:.85rem }
.ym-profile-items .art-choices button:is(:hover,[aria-pressed=true]) { background:var(--bg-elev,#7772); border-color:var(--line) }
.ym-profile-items .art-choices button[aria-pressed=true] { font-weight:700; border-color:var(--accent,currentColor) }
.ym-profile-items h3 { margin:0; font-size:.95rem }
.ym-profile-items ul { list-style:none; padding:0; margin:8px 0 0; border:1px solid var(--line); border-radius:12px }
.ym-profile-items li { display:flex; align-items:center; flex-wrap:wrap; gap:9px; padding:9px 12px; overflow-wrap:anywhere }
.ym-profile-items li + li { border-top:1px solid var(--line) }
.ym-profile-items li strong { flex:1; min-width:4rem }
.ym-profile-items li img { width:3rem; height:3rem; object-fit:contain }
.ym-profile-items .swatch { width:.9em; height:.9em; border-radius:50%; box-shadow:0 0 0 1px var(--line) }
`;

function imageSource(image: HTMLImageElement | null) {
  return image?.currentSrc || image?.getAttribute('src') || undefined;
}

function decorationRow(profile: Element) {
  if (!profile.matches('.pv-preview')) return;
  const rows = profile.closest('.profile-editor')?.querySelectorAll<HTMLButtonElement>('button.pe-row[aria-haspopup="dialog"]');
  return Array.from(rows ?? []).find(row =>
    row.querySelector('.pe-row-main > span')?.textContent?.trim() === 'Avatar decoration');
}

function readRole(button: Element) {
  const icon = button.querySelector('.role-icon');
  const svg = icon?.querySelector('svg');
  // An image document keeps native gradient IDs and artwork isolated from the page.
  const iconSrc = imageSource(icon?.querySelector('img') ?? button.querySelector('img.role-icon'))
    ?? (svg && 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg)));
  const name = Array.from(button.childNodes).filter(node => node.nodeType === Node.TEXT_NODE)
    .map(node => node.textContent).join('').trim() || button.getAttribute('aria-label') || 'Role';
  const dot = button.querySelector('.pc-role-dot, .role-dot');
  const color = dot && getComputedStyle(dot).backgroundColor;
  const channels = color?.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
  const value = channels ? '#' + channels.slice(1).map(n => Number(n).toString(16).padStart(2, '0')).join('')
    : color && color !== 'rgba(0, 0, 0, 0)' ? color : undefined;
  return { name, iconSrc, iconText: icon?.textContent?.trim(), color: value };
}

async function copyColor(color: string) {
  try {
    await navigator.clipboard.writeText(color);
    yapmod.ui.showToast('Copied ' + color);
  } catch {
    yapmod.ui.showToast('Clipboard unavailable. Select the color value to copy it.', 'error');
  }
}

// Animated banners can expose only a painted canvas. Copy its current frame
// while the profile is open, without reading pixels or moving the host canvas.
function bannerPreview(profile: Element) {
  const banner = profile.querySelector<HTMLElement>('.pv-banner .banner');
  if (!banner) return;
  const canvas = banner.querySelector('canvas');
  const style = getComputedStyle(banner);
  if (canvas?.width && canvas.height) {
    const frame = document.createElement('canvas');
    frame.width = canvas.width;
    frame.height = canvas.height;
    frame.setAttribute('role', 'img');
    frame.setAttribute('aria-label', 'Banner');
    const context = frame.getContext('2d');
    if (context) {
      context.drawImage(canvas, 0, 0);
      return frame;
    }
  }
  if (style.backgroundImage === 'none' && style.backgroundColor === 'rgba(0, 0, 0, 0)') return;
  const backdrop = document.createElement('div');
  backdrop.setAttribute('role', 'img');
  backdrop.setAttribute('aria-label', 'Banner');
  backdrop.style.background = style.background;
  backdrop.style.width = '100%';
  backdrop.style.aspectRatio = (banner.clientWidth || 3) + ' / ' + (banner.clientHeight || 1);
  backdrop.style.maxHeight = '100%';
  return backdrop;
}

function inspect(profile: Element, opener: HTMLButtonElement) {
  const picker = decorationRow(profile);
  const artwork = [
    { kind: 'Avatar', selector: '.pv-avatar .avatar-clip img, .pv-avatar .avatar > img:not(.avatar-deco)' },
    { kind: 'Banner', selector: '.pv-banner .banner img' },
    { kind: 'Decoration', selector: '.pv-avatar img.avatar-deco' },
  ].map(item => {
    const image = profile.querySelector<HTMLImageElement>(item.selector);
    const label = image?.alt.trim() || image?.title.trim() ||
      (item.kind === 'Decoration' && picker?.querySelector('.pe-row-sub')?.textContent?.trim());
    const src = imageSource(image);
    const preview = item.kind === 'Banner' && !src ? bannerPreview(profile) : undefined;
    return { kind: item.kind, src, srcset: image?.srcset, label, preview };
  }).filter(item => item.src || item.preview || item.label);
  const roles = Array.from(profile.querySelectorAll('.pc-roles .pc-role-open'), readRole);

  const [selected, select] = createSignal(0);
  const current = () => artwork[selected()]!;

  yapmod.ui.openModal({
    title: 'Profile item details',
    onClose: () => { if (opener.isConnected) opener.focus({ preventScroll: true }); },
    content: close => <div class="ym-profile-items">
      {artwork.length > 0 && <section aria-label="Profile artwork">
        <figure>
          {(current().src || current().preview) && <div class="art-stage">
            {current().preview ?? <img src={current().src} srcset={current().srcset}
              sizes="(max-width: 520px) 85vw, 420px" alt={current().kind} />}
          </div>}
          {(artwork.length === 1 || current().label) && <figcaption>
            <strong>{current().label || current().kind}</strong>
          </figcaption>}
        </figure>
        {artwork.length > 1 && <div class="art-choices" role="group" aria-label="Choose artwork">
          {artwork.map((item, index) => <button type="button" aria-pressed={selected() === index}
            onClick={() => select(index)}>{item.kind}</button>)}
        </div>}
      </section>}
      {roles.length > 0 && <section><h3>Roles</h3><ul>{roles.map(role => <li>
        {role.iconSrc ? <img src={role.iconSrc} alt="Role icon" /> : role.iconText}
        <strong>{role.name}</strong>
        {role.color && <><span class="swatch" style={{ background: role.color }} aria-hidden="true" />
          <code>{role.color}</code>
          <button type="button" class="btn small ghost" aria-label={'Copy color for ' + role.name}
            onClick={() => copyColor(role.color!)}>Copy color</button></>}
      </li>)}</ul></section>}
      {!artwork.length && !roles.length && <p>No artwork or roles are visible on this profile.</p>}
      {picker && <button type="button" class="btn" onClick={() => {
        close();
        if (profile.isConnected) decorationRow(profile)?.click();
      }}>Preview decorations</button>}
    </div>,
  });
}

export default function () {
  return {
    onLoad() {
      yapmod.ui.injectCss(css);
      // The popover owns its menu. The full profile portals its menu to the page.
      yapmod.observe('.pv-pop .mini-menu[role="menu"], .pc-menu-float[role="menu"]', menu => {
        const local = menu.closest('.pv-pop');
        const candidates = local
          ? local.querySelectorAll<HTMLButtonElement>('.pv-corner .pv-round[aria-haspopup="menu"][aria-expanded="true"]')
          : document.querySelectorAll<HTMLButtonElement>('.pv-full button[data-pc-more][aria-expanded="true"]');
        const opener = candidates.length === 1 && candidates[0];
        const profile = opener && opener.closest(profileSelector);
        if (!opener || !profile || menu.querySelector('.' + triggerClass)) return;
        const action = document.createElement('button');
        action.type = 'button';
        action.className = triggerClass;
        action.setAttribute('role', 'menuitem');
        action.textContent = 'Item details';
        action.onclick = event => {
          event.stopPropagation();
          if (!opener.isConnected || opener.ariaExpanded !== 'true') return;
          opener.click();
          inspect(profile, opener);
        };
        menu.insertBefore(action, menu.querySelector(':scope > .danger'));
      });
      // The editor preview and some profile variants have no native More menu.
      yapmod.observe(profileSelector + ' .pv-id', anchor => {
        const profile = anchor.closest(profileSelector);
        if (!profile || profile.querySelector(moreSelector) || anchor.querySelector('.' + triggerClass)) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn small ghost ym-profile-items-fallback ' + triggerClass;
        button.textContent = 'Item details';
        button.onclick = event => {
          event.stopPropagation();
          inspect(profile, button);
        };
        anchor.append(button);
      });
    },
    onUnload() {
      document.querySelectorAll('.' + triggerClass).forEach(button => button.remove());
    },
  };
}
