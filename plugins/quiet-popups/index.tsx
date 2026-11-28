import type { PromptKind } from "@yapmod/types";
import { Section, SwitchRow, SettingsPage } from "@yapmod/ui";

interface PopupGroup {
  key: PromptKind;
  label: string;
  hint: string;
}

const groups: PopupGroup[] = [
  {
    key: "install",
    label: "App installation",
    hint: "Desktop app promotions and mobile Add to Home Screen invitations.",
  },
  {
    key: "push",
    label: "Notification invitations",
    hint: "Desktop, mobile web and native push invitations, including the iPhone setup tip.",
  },
  {
    key: "offers",
    label: "Plus and Creator Program offers",
    hint: "Upgrade pitches and invitations to join the Creator Program.",
  },
  {
    key: "return",
    label: "Welcome-back cards",
    hint: "The activity recap and “Find your people” server recommendations.",
  },
  {
    key: "tips",
    label: "Discovery tips",
    hint: "“Did you know?” cards and the empty-server invitation reminder.",
  },
  {
    key: "onboarding",
    label: "Getting started checklist",
    hint: "The floating checklist, its launcher and its completion celebration.",
  },
  {
    key: "shards",
    label: "Shard announcements",
    hint: "Reward popups and timed Shard event banners.",
  },
];

export default function () {
  const enabled = (key: string) => yapmod.storage[key] !== false;

  return {
    onLoad() {
      yapmod.prompts.registerPolicy(() =>
        groups.filter((group) => enabled(group.key)).map((group) => group.key),
      );
      yapmod.settings.registerSection({
        id: "quiet-popups",
        label: "Quiet Popups",
        render: () => (
          <SettingsPage
            title="Quiet Popups"
            description="Choose which interruptions to silence. Yapin’ remembers its usual dismissals and snoozes."
          >
            <Section label="Silence these popups">
              {groups.map((group) => (
                <SwitchRow
                  label={group.label}
                  hint={group.hint}
                  checked={enabled(group.key)}
                  onChange={(value) => {
                    yapmod.storage[group.key] = value;
                  }}
                />
              ))}
            </Section>
          </SettingsPage>
        ),
      });
    },
  };
}
