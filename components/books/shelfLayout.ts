import type { IBook } from "@/interface/books.interface";

/** Shelf pixels per millimetre of book height. */
const PX_PER_MM = 1.1;
const DEFAULT_HEIGHT_MM = 200;
const DEFAULT_PAGES = 240;
const DEFAULT_ASPECT_RATIO = 0.65;
/** Space between two books. */
export const BOOK_GAP = 1;
/** Books per bay are capped at this width so a bay fits a small phone. */
const BAY_WIDTH = 272;

const clamp = (min: number, value: number, max: number) =>
  Math.min(max, Math.max(min, value));

export interface IShelfBook {
  book: IBook;
  height: number;
  /** Spine width. */
  thickness: number;
  /** Cover width, which is how far the book reaches into the shelf. */
  depth: number;
  /** Distance from the bay's first book to the middle of this spine. */
  center: number;
}

const measure = (book: IBook): Omit<IShelfBook, "center"> => {
  const height = Math.round(
    clamp(140, book.height ?? DEFAULT_HEIGHT_MM, 220) * PX_PER_MM,
  );
  return {
    book,
    height,
    thickness: Math.round(
      clamp(24, 16 + (book.pages ?? DEFAULT_PAGES) / 11, 64),
    ),
    depth: Math.round(
      height *
        clamp(0.55, book.cover?.aspectRatio ?? DEFAULT_ASPECT_RATIO, 0.8),
    ),
  };
};

/** Fills one bay after another, keeping the order from Sanity. */
export const toBays = (books: IBook[]): IShelfBook[][] => {
  const bays: IShelfBook[][] = [];
  let used = Infinity;
  for (const book of books) {
    const size = measure(book);
    if (used + size.thickness > BAY_WIDTH) {
      bays.push([]);
      used = 0;
    }
    bays[bays.length - 1].push({ ...size, center: used + size.thickness / 2 });
    used += size.thickness + BOOK_GAP;
  }
  return bays;
};
