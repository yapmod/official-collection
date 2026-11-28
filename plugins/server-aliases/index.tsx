import type { MemberContext } from "@yapmod/types";
import { Button, Input, Section, Select, SwitchRow, SettingsPage, Textarea } from "@yapmod/ui";

const colors = [
  { value: "", label: "Default" },
  { value: "#80baff", label: "Blue" },
  { value: "#91db9c", label: "Green" },
  { value: "#f1ba77", label: "Amber" },
  { value: "#d5adff", label: "Purple" },
  { value: "#ffa4bd", label: "Pink" },
];
type Alias = { alias: string; color: string; note: string };

function readAlias(value: unknown): Alias {
  const entry = value && typeof value === "object" ? (value as Partial<Alias>) : {};
  return {
    alias: typeof entry.alias === "string" ? entry.alias.trim().slice(0, 48) : "",
    color: colors.find((item) => item.value === entry.color)?.value ?? "",
    note: typeof entry.note === "string" ? entry.note.trim().slice(0, 500) : "",
  };
}

function records(member: MemberContext) {
  return yapmod.records.open(member, {
    name: "aliases",
    version: 1,
    decode: readAlias,
    legacyKey: JSON.stringify([member.accountId, member.serverId]),
  });
}
export default function () {
  function openEditor(member: MemberContext) {
    const store = records(member);
    const entry = store.get(member.userId);
    const draft = readAlias(entry);
    function save(value?: Alias) {
      if (member.signal.aborted) return;
      store.update(member.userId, () =>
        value && (value.alias || value.color || value.note) ? value : undefined,
      );
      closeEditor();
    }
    const closeEditor = yapmod.ui.openModal({
      owner: member,
      title: "Private member alias",
      description: "Member " + member.userId + " · Saved on this device for this server.",
      content: () => (
        <form
          style={{ display: "grid", gap: "0.75rem" }}
          onSubmit={(event) => {
            event.preventDefault();
            save(readAlias(draft));
          }}
        >
          <label>
            Alias
            <Input
              defaultValue={draft.alias}
              maxLength={48}
              onChange={(v) => {
                draft.alias = v;
              }}
            />
          </label>
          <label>
            Label color
            <Select
              options={colors}
              defaultValue={draft.color}
              onChange={(v) => {
                draft.color = v;
              }}
            />
          </label>
          <label>
            Private note
            <Textarea
              defaultValue={draft.note}
              maxLength={500}
              onChange={(v) => {
                draft.note = v;
              }}
            />
          </label>
          <div style={{ display: "flex", gap: "0.5rem", "margin-top": "1rem" }}>
            <Button type="submit" variant="primary">
              Save
            </Button>
            <Button type="button" onClick={() => closeEditor?.()}>
              Cancel
            </Button>
            {entry && (
              <Button type="button" variant="danger" onClick={() => save()}>
                Remove
              </Button>
            )}
          </div>
        </form>
      ),
    });
  }

  return {
    onLoad() {
      yapmod.members.registerAnnotation({
        id: "alias",
        render: (member) => {
          const entry = () => records(member).get(member.userId);
          return (
            <span style={{ color: entry()?.color || undefined }}>
              {yapmod.storage.showLabels !== false &&
                (entry()?.alias || (entry()?.color ? "●" : ""))}
            </span>
          );
        },
      });
      yapmod.settings.registerSection({
        id: "aliases",
        label: "Server Aliases",
        render: () => (
          <SettingsPage
            title="Server Aliases"
            description="Right-click a server member to edit their private alias, color and note."
          >
            <Section label="Member list">
              <SwitchRow
                label="Show alias labels"
                hint="Private notes are available in the member’s alias editor."
                checked={yapmod.storage.showLabels !== false}
                onChange={(enabled) => {
                  yapmod.storage.showLabels = enabled;
                }}
              />
            </Section>
          </SettingsPage>
        ),
      });
      yapmod.members.registerAction({
        id: "edit",
        label: "Edit private alias",
        icon: "pencil",
        onSelect: openEditor,
      });
    },
  };
}
