import { Section, SwitchRow, SettingsPage } from "@yapmod/ui";

import { describeLink } from "./platforms";

function snapshotUrl(url: URL) {
  if (
    url.search ||
    url.port ||
    !url.hostname.includes(".") ||
    /^[\d.]+$/.test(url.hostname) ||
    /(?:^|\.)(?:localhost|local|internal|test|invalid|example|lan|home|onion)$/.test(url.hostname)
  )
    return;
  return "https://image.thum.io/get/width/600/crop/420/noanimate/" + url.href;
}

export default function () {
  return {
    onLoad() {
      yapmod.messages.registerLinkPreview({
        id: "platforms",
        externalSnapshots: {
          provider: "GitHub social images and Thum.io",
          enabled: () => yapmod.storage.snapshots === true,
        },
        describe(url) {
          const card = describeLink(url);
          return {
            site:
              card.context && card.context !== card.site
                ? card.site + " · " + card.context
                : card.site,
            title: card.title,
            accent: card.accent,
          };
        },
        async enrich(url, signal) {
          url.hash = "";
          const platform = describeLink(url);
          const native = await yapmod.embeds
            .getPreview(platform.lookup ?? url.href, { signal })
            .catch(() => ({}) as { image?: string });
          if (signal.aborted) return {};
          const snapshot =
            yapmod.storage.snapshots === true && !native.image && !platform.artwork
              ? (platform.socialImage ?? snapshotUrl(url))
              : undefined;
          return {
            ...native,
            image: native.image || platform.artwork || snapshot,
            snapshot: !!snapshot,
          };
        },
      });
      yapmod.settings.registerSection({
        id: "link-previews",
        label: "Link Previews",
        render: () => (
          <SettingsPage title="Link Previews">
            <Section label="Page details">
              <SwitchRow
                label="Show website snapshots"
                hint="Load GitHub social images or Thum.io page snapshots for visible public links without a thumbnail. The image provider receives the page address. Links with query strings are skipped."
                checked={yapmod.storage.snapshots === true}
                onChange={(value) => {
                  yapmod.storage.snapshots = value;
                }}
              />
            </Section>
          </SettingsPage>
        ),
      });
    },
  };
}
