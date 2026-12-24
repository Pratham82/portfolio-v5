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
  spotifyUrl: string | null;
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
    // An uploaded image wins; a Spotify cover replaces the stored URL later.
    coverUrl: raw.cover?.asset?.url ?? raw.coverUrl ?? undefined,
    spotifyUrl: raw.spotifyUrl ?? undefined,
    mentions: (raw.mentions ?? []).flatMap((m) =>
      m.list ? [{ list: m.list, rank: m.rank ?? undefined }] : [],
    ),
  };
};

const SPOTIFY_OEMBED = "https://open.spotify.com/oembed?url=";
/** Album art almost never changes; look each link up at most once a day. */
const SPOTIFY_REVALIDATE = 86_400;

/** The album cover Spotify shows for an album link (oEmbed, no API key). */
const spotifyCover = async (url: string): Promise<string | undefined> => {
  try {
    const res = await fetch(`${SPOTIFY_OEMBED}${encodeURIComponent(url)}`, {
      next: { revalidate: SPOTIFY_REVALIDATE },
    });
    if (!res.ok) return undefined;
    const { thumbnail_url } = (await res.json()) as { thumbnail_url?: string };
    // oEmbed gives the 300px art; the same image id at b273 is 640px.
    return thumbnail_url?.replace("ab67616d00001e02", "ab67616d0000b273");
  } catch {
    return undefined;
  }
};

/**
 * Music with a Spotify link takes its cover from Spotify, unless an image was
 * uploaded in Sanity. A failed lookup keeps the stored `coverUrl`.
 */
const withSpotifyCovers = (items: IBacklogItem[], uploaded: Set<string>) =>
  Promise.all(
    items.map(async (item) => {
      if (!item.spotifyUrl || uploaded.has(item.id)) return item;
      const cover = await spotifyCover(item.spotifyUrl);
      return cover ? { ...item, coverUrl: cover } : item;
    }),
  );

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

  const uploaded = new Set(
    allBacklogItem.filter((raw) => raw.cover?.asset?.url).map((raw) => raw._id),
  );
  const items = await withSpotifyCovers(
    allBacklogItem
      .map(toItem)
      .filter((item): item is IBacklogItem => item !== null),
    uploaded,
  );
  const of = (kind: BacklogKind) =>
    toLists(items.filter((item) => item.kind === kind));

  return { music: of("music"), movie: of("movie"), anime: of("anime") };
};
