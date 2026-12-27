/** A book on the shelf (Sanity `book`). */
export interface IBook {
  id: string;
  title: string;
  author?: string;
  notes?: string;
  /** Hex colours for the spine, and for the cover when there's no image. */
  spineColor: string;
  spineTextColor: string;
  /** Front cover image, with its width / height ratio. */
  cover?: { url: string; aspectRatio: number };
  pages?: number;
  /** Height in millimetres. */
  height?: number;
}
