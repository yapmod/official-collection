import { createSignal } from "solid-js";
import { Button, CopyButton, ColorSwatch, ArtworkPreview, SelectionGrid } from "@yapmod/ui";
import type { ProfileActionContext } from "@yapmod/types";
const css = `
.ym-profile-items { display:grid; gap:18px; min-width:0; --line:var(--border, #7775) }
.ym-profile-items figure { border:1px solid var(--line); border-radius:14px; margin:0; overflow:hidden }
.ym-profile-items .art-stage { height:clamp(9rem,28vh,16rem); display:grid; place-items:center; padding:14px;
  background-color:var(--bg-elev, #242630);
  background-image:repeating-conic-gradient(from 45deg,currentColor 0 25%,transparent 0 50%);
  background-size:14px 14px; color:color-mix(in srgb,var(--text, #888) 5%,transparent) }
.ym-profile-items .art-stage :is(img, canvas) { width:100%; height:100%; min-height:0; object-fit:contain }
.ym-profile-items figcaption { padding:10px 14px; display:flex; align-items:baseline; flex-wrap:wrap; gap:8px }
.ym-profile-items figcaption { overflow-wrap:anywhere }
.ym-profile-items h3 { margin:0; font-size:.95rem }
.ym-profile-items ul { list-style:none; padding:0; margin:8px 0 0; border:1px solid var(--line); border-radius:12px }
.ym-profile-items li { display:flex; align-items:center; flex-wrap:wrap; gap:9px; padding:9px 12px; overflow-wrap:anywhere }
.ym-profile-items li + li { border-top:1px solid var(--line) }
.ym-profile-items li strong { flex:1; min-width:4rem }
.ym-profile-items li img { width:3rem; height:3rem; object-fit:contain }
`;

function inspect(target: ProfileActionContext) {
  const { artwork, roles } = target.appearance;
  const picker = target.openDecorationPicker;
  const [selected, select] = createSignal(0);
  const current = () => artwork[selected()]!;

  yapmod.ui.openModal({
    title: "Profile item details",
    owner: target,
    returnFocus: target.restoreFocus,
    content: (close) => (
      <div class="ym-profile-items">
        {artwork.length > 0 && (
          <section aria-label="Profile artwork">
            <figure>
              {(current().src || current().renderPreview) && (
                <div class="art-stage">
                  {current().renderPreview?.() ?? (
                    <ArtworkPreview
                      src={current().src!}
                      srcset={current().srcset}
                      label={current().kind}
                    />
                  )}
                </div>
              )}
              {(artwork.length === 1 || current().label) && (
                <figcaption>
                  <strong>{current().label || current().kind}</strong>
                </figcaption>
              )}
            </figure>
            {artwork.length > 1 && (
              <SelectionGrid
                label="Choose artwork"
                value={String(selected())}
                items={artwork.map((item, index) => ({ id: String(index), label: item.kind }))}
                onChange={(id) => select(Number(id))}
              />
            )}
          </section>
        )}
        {roles.length > 0 && (
          <section>
            <h3>Roles</h3>
            <ul>
              {roles.map((role) => (
                <li>
                  {role.iconSrc ? <img src={role.iconSrc} alt="Role icon" /> : role.iconText}
                  <strong>{role.name}</strong>
                  {role.color && (
                    <>
                      <ColorSwatch value={role.color} />
                      <code>{role.color}</code>
                      <CopyButton value={role.color} label={"Copy color for " + role.name} />
                    </>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
        {!artwork.length && !roles.length && (
          <p>No artwork or roles are visible on this profile.</p>
        )}
        {picker && (
          <Button
            type="button"
            onClick={() => {
              close();
              target.openDecorationPicker?.();
            }}
          >
            Preview decorations
          </Button>
        )}
      </div>
    ),
  });
}

export default function () {
  return {
    onLoad() {
      yapmod.ui.injectCss(css);
      yapmod.profiles.registerAction({
        id: "item-details",
        label: "Item details",
        surfaces: ["full", "popover", "editor-preview"],
        onSelect: inspect,
      });
    },
  };
}
