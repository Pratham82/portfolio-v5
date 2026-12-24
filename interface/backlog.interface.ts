export type BacklogKind = "music" | "movie" | "anime";

export interface IBacklogMention {
  list: string;
  rank?: number;
}

export interface IBacklogItem {
  id: string;
  kind: BacklogKind;
  title: string;
  creator?: string;
  year?: number;
  done: boolean;
  rating?: number;
  ratingNote?: string;
  episodes?: string;
  volumes?: string;
  status?: string;
  notes?: string;
  coverUrl?: string;
  /** Spotify album link (music). The card links to it. */
  spotifyUrl?: string;
  mentions: IBacklogMention[];
}

/** One named list within a section, in display order. */
export interface IBacklogList {
  name: string;
  items: { item: IBacklogItem; rank?: number }[];
}

export type IBacklogData = Record<BacklogKind, IBacklogList[]>;
