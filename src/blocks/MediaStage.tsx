import type { MediaRef, DemoVideo } from "../app/domain/portfolioData.ts";
import type { GalleryItem, WalkthroughChapter } from "../app/domain/repositoryProject.ts";
import { Media, mediaSrc } from "./Media.tsx";
import { Tabs, type TabItem } from "../primitives/Tabs.tsx";
import { WalkthroughPlayer } from "../primitives/WalkthroughPlayer.tsx";

// The case study's media stage (case-study structure, 2026-12-25): one place for the walkthrough (with its chapters),
// the screens and the photos. Tabs only when there is more than one kind; a kind without content has no tab. Only the
// chosen panel is mounted, so a playing walkthrough stops when the visitor switches away (src/primitives/Tabs.tsx).

export type MediaStageLabels = { readonly media: string; readonly walkthrough: string; readonly captions: string; readonly screens: string; readonly photos: string; readonly chapters: string; readonly walkthroughTab: string };

function Gallery({ items }: { items: readonly GalleryItem<MediaRef>[] }) {
  return (
    <ul className="cs-gallery">
      {items.map((item, index) => (
        <li key={`${mediaSrc(item.media)}-${index}`}>
          <figure>
            <Media media={item.media} className="cs-gallery-media" />
            {item.caption && <figcaption>{item.caption}</figcaption>}
          </figure>
        </li>
      ))}
    </ul>
  );
}

export function MediaStage({ demo, chapters, screens = [], photos = [], labels }: { demo?: DemoVideo; chapters?: readonly WalkthroughChapter[]; screens?: readonly GalleryItem<MediaRef>[]; photos?: readonly GalleryItem<MediaRef>[]; labels: MediaStageLabels }) {
  const items: TabItem[] = [
    ...(demo ? [{ id: "walkthrough", label: labels.walkthroughTab, render: () => <WalkthroughPlayer video={demo} label={labels.walkthrough} captionsLabel={labels.captions} chapters={chapters} chaptersLabel={labels.chapters} /> }] : []),
    ...(screens.length ? [{ id: "screens", label: labels.screens, render: () => <Gallery items={screens} /> }] : []),
    ...(photos.length ? [{ id: "photos", label: labels.photos, render: () => <Gallery items={photos} /> }] : []),
  ];
  return <Tabs className="cs-stage-media" label={labels.media} items={items} />;
}
