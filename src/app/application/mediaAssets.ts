import type { PortfolioDocument } from "../domain/portfolioData.ts";

type Asset = { readonly id: string; readonly filename: string; readonly sha256: string; readonly size: number };

/** Every uploaded image a document shows (project, event and moment media), once each. Shared by the build and API. */
export function mediaAssets(document: Pick<PortfolioDocument, "projects" | "events">): Asset[] {
  const refs = [
    ...(document.projects ?? []).flatMap((project) => [project.metadata.media, ...[...(project.metadata.screens ?? []), ...(project.metadata.photos ?? [])].map((item) => item.media)]),
    ...(document.events ?? []).flatMap((event) => [event.media, ...(event.moments ?? []).map((moment) => moment.media)]),
  ];
  const assets = refs.flatMap((media) => (media?.kind === "image" && media.asset ? [media.asset] : []));
  return [...new Map(assets.map((asset) => [asset.id, asset])).values()];
}
