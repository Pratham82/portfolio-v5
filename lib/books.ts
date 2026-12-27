import type { IBook } from "@/interface/books.interface";
import { allBooks } from "@/src/graphql/queries";

import { sanityQuery } from "./sanity/client";

interface SanityBook {
  _id: string;
  title: string | null;
  author: string | null;
  order: number | null;
  notes: string | null;
  spineColor: string | null;
  spineTextColor: string | null;
  pages: number | null;
  height: number | null;
  cover: {
    asset: {
      url: string | null;
      metadata: { dimensions: { aspectRatio: number | null } | null } | null;
    } | null;
  } | null;
}

const DEFAULT_ASPECT_RATIO = 0.65;

const toBook = (raw: SanityBook): IBook | null => {
  if (!raw.title) return null;
  const asset = raw.cover?.asset;
  return {
    id: raw._id,
    title: raw.title,
    author: raw.author ?? undefined,
    notes: raw.notes ?? undefined,
    spineColor: raw.spineColor ?? "#3f3f46",
    spineTextColor: raw.spineTextColor ?? "#ffffff",
    pages: raw.pages ?? undefined,
    height: raw.height ?? undefined,
    cover: asset?.url
      ? {
          url: asset.url,
          aspectRatio:
            asset.metadata?.dimensions?.aspectRatio ?? DEFAULT_ASPECT_RATIO,
        }
      : undefined,
  };
};

/** The bookshelf, edited in Sanity. Books without a position go last. */
export const getBooks = async (): Promise<IBook[]> => {
  const { allBook } = await sanityQuery<{ allBook: SanityBook[] }>(allBooks);
  return [...allBook]
    .sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity))
    .map(toBook)
    .filter((book): book is IBook => book !== null);
};
