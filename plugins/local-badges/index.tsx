import type { ArtLibrary } from "@yapmod/types";
import { createSignal, For, onCleanup } from "solid-js";
import {
  Button,
  FormField,
  ImageUploadField,
  ItemRow,
  LocalBadgeChip,
  Icon,
  IconButton,
  Input,
  Section,
  SettingsPage,
  Tabs,
} from "@yapmod/ui";

import { badgePng } from "./png";

interface Badge {
  id: string;
  name: string;
  description?: string;
  icon: string;
  png?: string;
  color: string;
}

const initialColor = "#7986ee";

function isBadge(value: unknown): value is Badge {
  if (!value || typeof value !== "object") return false;
  const badge = value as Partial<Badge>;
  return (
    typeof badge.id === "string" &&
    typeof badge.name === "string" &&
    !!badge.name.trim() &&
    badge.name.length <= 40 &&
    (badge.description === undefined ||
      (typeof badge.description === "string" && badge.description.length <= 160)) &&
    typeof badge.icon === "string" &&
    !!badge.icon.trim() &&
    badge.icon.length <= 16 &&
    (badge.png === undefined ||
      (typeof badge.png === "string" &&
        badge.png.length <= 32768 &&
        /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(badge.png))) &&
    typeof badge.color === "string" &&
    /^#[0-9a-f]{6}$/i.test(badge.color)
  );
}

export default function () {
  let library: ArtLibrary<Badge>;
  const badges = () => library.items();

  function Settings() {
    const [editing, setEditing] = createSignal<string>();
    const [editorOpen, setEditorOpen] = createSignal(false);
    const [description, setDescription] = createSignal("");
    const [name, setName] = createSignal("");
    const [icon, setIcon] = createSignal("★");
    const [color, setColor] = createSignal(initialColor);
    const [imageMode, setImageMode] = createSignal(false);
    const [png, setPng] = createSignal<string>();
    const [saving, setSaving] = createSignal(false);
    const [loading, setLoading] = createSignal(false);
    const [error, setError] = createSignal("");
    let uploadVersion = 0;
    onCleanup(() => {
      uploadVersion++;
    });

    function switchMode(image: boolean) {
      uploadVersion++;
      setLoading(false);
      setError("");
      setImageMode(image);
    }

    async function upload(file: File) {
      const version = ++uploadVersion;
      setError("");
      setLoading(true);
      try {
        const image = await badgePng(file);
        if (version === uploadVersion) setPng(image);
      } catch (err) {
        if (version === uploadVersion)
          setError(
            err instanceof Error && !(err instanceof DOMException)
              ? err.message
              : "Could not read this PNG. Choose another image.",
          );
      } finally {
        if (version === uploadVersion) setLoading(false);
      }
    }

    function edit(badge?: Badge) {
      setEditorOpen(true);
      setDescription(badge?.description ?? "");
      switchMode(!!badge?.png);
      setPng(badge?.png);
      setEditing(badge?.id);
      setName(badge?.name ?? "");
      setIcon(badge?.icon ?? "★");
      setColor(badge?.color ?? initialColor);
    }
    const ready = () =>
      !!name().trim() &&
      !saving() &&
      !loading() &&
      !error() &&
      (imageMode() ? !!png() : !!icon().trim());
    async function submit() {
      if (!ready()) return;
      const id = editing();
      const item = {
        id: id ?? crypto.randomUUID(),
        name: name().trim(),
        description: description().trim(),
        icon: icon().trim() || "★",
        color: color(),
        ...(imageMode() && { png: png() }),
      };
      if (!isBadge(item)) return;
      setSaving(true);
      try {
        await library.update((items) =>
          id ? items.map((badge) => (badge.id === id ? item : badge)) : [...items, item],
        );
      } catch {
        yapmod.ui.showToast("Could not save this badge.", "error");
        return;
      } finally {
        setSaving(false);
      }
      setEditorOpen(false);
    }
    return (
      <SettingsPage
        title="Local Badges"
        description="Personal badges for your profile, visible only in this browser."
      >
        <div class="yp-lb-settings">
          {editorOpen() ? (
            <Section label={editing() ? "Edit badge" : "Create a badge"}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                <FormField
                  label="Name"
                  control={(attrs) => (
                    <Input {...attrs} maxlength={40} value={name()} onChange={setName} />
                  )}
                />
                <FormField
                  label="Description"
                  control={(attrs) => (
                    <Input
                      {...attrs}
                      placeholder="Shown when you hover over the badge"
                      maxlength={160}
                      value={description()}
                      onChange={setDescription}
                    />
                  )}
                />
                <Tabs
                  label="Badge artwork"
                  value={imageMode() ? "png" : "emoji"}
                  options={[
                    { value: "emoji", label: "Emoji" },
                    { value: "png", label: "PNG image" },
                  ]}
                  onChange={(value) => switchMode(value === "png")}
                >
                  {imageMode() ? (
                    <div>
                      <ImageUploadField
                        accept="image/png"
                        label={loading() ? "Reading PNG…" : png() ? "Replace PNG" : "Choose PNG"}
                        onFile={upload}
                        onError={() => setError("Could not read this PNG.")}
                      />
                      {error() && (
                        <div class="yp-lb-error" role="alert">
                          {error()}
                        </div>
                      )}
                    </div>
                  ) : (
                    <Input
                      class="yp-lb-emoji"
                      aria-label="Badge emoji"
                      maxlength={16}
                      value={icon()}
                      onChange={setIcon}
                    />
                  )}
                </Tabs>
                <div class="yp-lb-appearance">
                  <label>
                    Color{" "}
                    <Input
                      type="color"
                      aria-label="Badge color"
                      value={color()}
                      onChange={setColor}
                    />
                  </label>
                  <LocalBadgeChip
                    label={name() || "Badge preview"}
                    description={description()}
                    color={color()}
                    emoji={icon()}
                    image={imageMode() ? png() : undefined}
                  />
                </div>
                <div class="yp-lb-actions">
                  <Button type="submit" size="small" disabled={!ready()}>
                    {editing() ? "Save changes" : "Add badge"}
                  </Button>
                  <Button
                    type="button"
                    size="small"
                    variant="ghost"
                    disabled={saving()}
                    onClick={() => setEditorOpen(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </Section>
          ) : (
            <Section label="Your badges">
              <Button size="small" onClick={() => edit()}>
                <Icon name="plus" size={14} /> Add badge
              </Button>
              <For each={badges()} fallback={<p class="hint">No local badges yet.</p>}>
                {(badge) => (
                  <ItemRow
                    title={badge.name}
                    description={badge.description}
                    leading={
                      <LocalBadgeChip
                        label={badge.name}
                        color={badge.color}
                        emoji={badge.icon}
                        image={badge.png}
                      />
                    }
                    actions={
                      <>
                        <IconButton
                          aria-label={"Edit " + badge.name}
                          title="Edit"
                          onClick={() => edit(badge)}
                        >
                          <Icon name="pencil" size={15} />
                        </IconButton>
                        <IconButton
                          aria-label={"Remove " + badge.name}
                          title="Remove"
                          onClick={() => {
                            void library
                              .update((items) => items.filter((item) => item.id !== badge.id))
                              .catch(() => yapmod.ui.showToast("Could not remove badge.", "error"));
                          }}
                        >
                          <Icon name="trash" size={15} />
                        </IconButton>
                      </>
                    }
                  />
                )}
              </For>
            </Section>
          )}
        </div>
      </SettingsPage>
    );
  }

  return {
    async onLoad() {
      library = await yapmod.assets.openLibrary({
        key: "badges",
        imageField: "png",
        validate: isBadge,
      });
      yapmod.ui.injectCss(`
        .yp-lb-settings form { max-width: 27rem; }
        .yp-lb-settings .yp-lb-emoji { width: 5rem; text-align: center; }
        .yp-lb-appearance, .yp-lb-appearance label, .yp-lb-actions, .yp-lb-item { display: flex; align-items: center; gap: 8px; }
        .yp-lb-appearance { margin: 12px 0; }
        .yp-lb-appearance input[type=color] { width: 38px; height: 30px; padding: 2px; cursor: pointer; }
        .yp-lb-error { color: var(--danger,#e77676); }
      `);
      yapmod.settings.registerSection({
        id: "local-badges",
        label: "Local Badges",
        icon: "palette",
        render: Settings,
      });
      yapmod.profiles.registerLocalBadges(badges);
    },
  };
}
