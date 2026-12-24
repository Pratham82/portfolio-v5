import type {
  BacklogKind,
  IBacklogData,
  IBacklogItem,
  IBacklogList,
} from "@/interface/backlog.interface";
import { allBacklog } from "@/src/graphql/queries";

import { sanityQuery } from "./sanity/client";

interface SanityBacklogItem {
  _id: string;
  kind: BacklogKind | null;
  title: string | null;
  creator: string | null;
  year: number | null;
  done: boolean | null;
  rating: number | null;
  ratingNote: string | null;
  episodes: string | null;
  volumes: string | null;
  status: string | null;
  notes: string | null;
  coverUrl: string | null;
  cover: { asset: { url: string | null } | null } | null;
  mentions: { list: string | null; rank: number | null }[] | null;
}

const toItem = (raw: SanityBacklogItem): IBacklogItem | null => {
  if (!raw.kind || !raw.title) return null;
  return {
    id: raw._id,
    kind: raw.kind,
    title: raw.title,
    creator: raw.creator ?? undefined,
    year: raw.year ?? undefined,
    done: raw.done ?? false,
    rating: raw.rating ?? undefined,
    ratingNote: raw.ratingNote ?? undefined,
    episodes: raw.episodes ?? undefined,
    volumes: raw.volumes ?? undefined,
    status: raw.status ?? undefined,
    notes: raw.notes ?? undefined,
    coverUrl: raw.cover?.asset?.url ?? raw.coverUrl ?? undefined,
    mentions: (raw.mentions ?? []).flatMap((m) =>
      m.list ? [{ list: m.list, rank: m.rank ?? undefined }] : [],
    ),
  };
};

/** Items grouped by the lists they appear on, ranked ones first in rank order. */
const toLists = (items: IBacklogItem[]): IBacklogList[] => {
  const lists = new Map<string, IBacklogList>();
  for (const item of items) {
    // An item with no list still shows, under a catch-all.
    const mentions = item.mentions.length
      ? item.mentions
      : [{ list: "Everything else", rank: undefined }];
    for (const { list, rank } of mentions) {
      if (!lists.has(list)) lists.set(list, { name: list, items: [] });
      lists.get(list)?.items.push({ item, rank });
    }
  }
  for (const list of lists.values()) {
    list.items.sort(
      (a, b) =>
        (a.rank ?? Infinity) - (b.rank ?? Infinity) ||
        a.item.title.localeCompare(b.item.title),
    );
  }
  return [...lists.values()];
};

/** The backlog (music, movies, anime), edited in Sanity. */
export const getBacklog = async (): Promise<IBacklogData> => {
  const { allBacklogItem } = await sanityQuery<{
    allBacklogItem: SanityBacklogItem[];
  }>(allBacklog);

  const items = allBacklogItem
    .map(toItem)
    .filter((item): item is IBacklogItem => item !== null);
  const of = (kind: BacklogKind) =>
    toLists(items.filter((item) => item.kind === kind));

  return { music: of("music"), movie: of("movie"), anime: of("anime") };
};
