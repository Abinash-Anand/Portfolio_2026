import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { MediaRef, DemoVideo } from "../app/domain/portfolioData.ts";
import type { GalleryItem, WalkthroughChapter } from "../app/domain/repositoryProject.ts";
import { Media, mediaSrc } from "./Media.tsx";
import { WalkthroughPlayer } from "../primitives/WalkthroughPlayer.tsx";

// The case study's media stage (case-study structure, 2026-12-25): one place for the walkthrough (with its chapters),
// the screens and the photos. Tabs only when there is more than one kind; a kind without content has no tab. The tabs
// follow the ARIA tabs pattern: arrow keys, Home and End move between them, and only the chosen panel is mounted (a
// playing walkthrough stops when the visitor switches away).

type Kind = "walkthrough" | "screens" | "photos";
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
  const kinds: { id: Kind; label: string }[] = [
    ...(demo ? [{ id: "walkthrough" as const, label: labels.walkthroughTab }] : []),
    ...(screens.length ? [{ id: "screens" as const, label: labels.screens }] : []),
    ...(photos.length ? [{ id: "photos" as const, label: labels.photos }] : []),
  ];
  const [chosen, setChosen] = useState<Kind | undefined>(kinds[0]?.id);
  const base = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  if (kinds.length === 0) return null;
  const active = kinds.some((kind) => kind.id === chosen) ? chosen! : kinds[0]!.id;
  const panel = active === "walkthrough" && demo
    ? <WalkthroughPlayer video={demo} label={labels.walkthrough} captionsLabel={labels.captions} chapters={chapters} chaptersLabel={labels.chapters} />
    : <Gallery items={active === "screens" ? screens : photos} />;
  if (kinds.length === 1) return <div className="cs-stage-media" aria-label={labels.media} role="group">{panel}</div>;
  const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const to = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: kinds.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const next = (to + kinds.length) % kinds.length;
    setChosen(kinds[next]!.id);
    tabs.current[next]?.focus();
  };
  return (
    <div className="cs-stage-media" aria-label={labels.media} role="group">
      <div className="cs-media-tabs" role="tablist" aria-label={labels.media}>
        {kinds.map((kind, index) => (
          <button key={kind.id} ref={(element) => { tabs.current[index] = element; }} type="button" role="tab" id={`${base}-${kind.id}`} aria-controls={`${base}-panel`}
            aria-selected={kind.id === active} tabIndex={kind.id === active ? 0 : -1} onClick={() => setChosen(kind.id)} onKeyDown={(event) => onKey(event, index)}>
            {kind.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${base}-panel`} aria-labelledby={`${base}-${active}`} className="cs-media-panel">{panel}</div>
    </div>
  );
}
