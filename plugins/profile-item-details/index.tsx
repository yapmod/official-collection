const profileSelector = '.pv2:is(.pv-full, .pv-pop, .pv-preview)';
const triggerClass = 'ym-profile-items-trigger';

const css = `
.ym-profile-items-trigger { align-self:start; justify-self:start; margin-block:4px }
.ym-profile-items { display:grid; gap:16px; min-width:0 }
.ym-profile-items figure { margin:0; display:grid; gap:6px }
.ym-profile-items figcaption,.ym-profile-items h3 { font-size:1rem; font-weight:600; margin:0 }
.ym-profile-items img { width:min(100%,12rem); height:12rem; object-fit:contain }
.ym-profile-items .banner-art { width:100%; height:auto; max-height:16rem }
.ym-profile-items ul { list-style:none; padding:0; margin:6px 0 0; display:grid; gap:8px }
.ym-profile-items li { display:flex; align-items:center; flex-wrap:wrap; gap:8px; overflow-wrap:anywhere }
.ym-profile-items li img { width:3.5rem; height:3.5rem }
.ym-profile-items .swatch { width:1em; height:1em; border-radius:50%; border:1px solid currentColor }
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
    return { kind: item.kind, src: imageSource(image), label };
  }).filter(item => item.src || item.label);
  const roles = Array.from(profile.querySelectorAll('.pc-roles .pc-role-open'), readRole);

  yapmod.ui.openModal({
    title: 'Profile item details',
    onClose: () => { if (opener.isConnected) opener.focus({ preventScroll: true }); },
    content: close => <div class="ym-profile-items">
      {artwork.map(item => <figure>
        <figcaption>{item.kind}{item.label && item.label !== item.kind ? ' · ' + item.label : ''}</figcaption>
        {item.src && <img class={item.kind === 'Banner' ? 'banner-art' : ''} src={item.src} alt={item.kind} />}
      </figure>)}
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
      yapmod.observe(profileSelector + ' .pv-id', anchor => {
        const profile = anchor.closest(profileSelector);
        if (!profile || anchor.querySelector('.' + triggerClass)) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn small ghost ' + triggerClass;
        button.textContent = 'Item details';
        button.addEventListener('click', event => {
          event.stopPropagation();
          inspect(profile, button);
        });
        anchor.append(button);
      });
    },
    onUnload() {
      document.querySelectorAll('.' + triggerClass).forEach(button => button.remove());
    },
  };
}
