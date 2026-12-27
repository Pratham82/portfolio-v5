"use client";

import { useState } from "react";

import type { IBook } from "@/interface/books.interface";
import { cn } from "@/lib/utils";

import Book3D from "./Book3D";
import { BOOK_GAP, type IShelfBook, toBays } from "./shelfLayout";

/** Thickness of the bookcase's boards. */
const BOARD = 10;
/** Inside depth of the bookcase. */
const DEPTH = 190;

const ROW = "absolute flex items-end";
const ROW_STYLE = { left: BOARD + 4, bottom: BOARD, gap: BOOK_GAP };

/** The empty box the books stand in: back, sides, top, floor, front edges. */
const Bay = () => (
  <>
    <div
      className="absolute inset-0 bg-shelf"
      style={{ transform: `translateZ(-${DEPTH}px)` }}
    >
      <div className="absolute inset-0 bg-linear-to-b from-black/35 to-black/10" />
    </div>
    <div
      className="absolute top-0 left-0 h-full origin-left bg-shelf"
      style={{ width: DEPTH, transform: "rotateY(90deg)" }}
    >
      <div className="absolute inset-0 bg-linear-to-r from-black/5 to-black/30" />
    </div>
    <div
      className="absolute top-0 right-0 h-full origin-right bg-shelf"
      style={{ width: DEPTH, transform: "rotateY(-90deg)" }}
    >
      <div className="absolute inset-0 bg-linear-to-l from-black/5 to-black/30" />
    </div>
    <div
      className="absolute left-0 w-full origin-bottom bg-shelf"
      style={{ bottom: BOARD, height: DEPTH, transform: "rotateX(90deg)" }}
    >
      <div className="absolute inset-0 bg-linear-to-t from-transparent to-black/30" />
    </div>
    <div
      className="absolute left-0 w-full origin-top bg-shelf"
      style={{ top: BOARD, height: DEPTH, transform: "rotateX(-90deg)" }}
    >
      <div className="absolute inset-0 bg-black/30" />
    </div>
    <div
      className="absolute inset-0 border-shelf-edge shadow-sm ring-1 ring-border"
      style={{ borderWidth: BOARD }}
    />
  </>
);

type ShelfProps = {
  items: IShelfBook[];
  openId: string | null;
  pinnedId: string | null;
  onHover: (_id: string | null) => void;
  onToggle: (_id: string) => void;
};

const Shelf = ({ items, openId, pinnedId, onHover, onToggle }: ShelfProps) => (
  <div
    className={cn(
      "@container relative h-[284px]",
      items.some(({ book }) => book.id === openId) && "z-10",
    )}
  >
    <div
      aria-hidden
      className="absolute inset-0"
      style={{ perspective: 1000, perspectiveOrigin: "50% 12%" }}
    >
      <div className="absolute inset-0 transform-3d">
        <Bay />
        <div className={cn(ROW, "transform-3d")} style={ROW_STYLE}>
          {items.map((item) => (
            <Book3D
              key={item.book.id}
              item={item}
              isOpen={item.book.id === openId}
            />
          ))}
        </div>
      </div>
    </div>
    {/* Flat hit areas over the spines. They stay put while a book moves, so
        hovering can't flicker. */}
    <div className={ROW} style={ROW_STYLE} onPointerLeave={() => onHover(null)}>
      {items.map(({ book, height, thickness }) => (
        <button
          key={book.id}
          type="button"
          aria-label={
            book.author ? `${book.title} by ${book.author}` : book.title
          }
          aria-pressed={book.id === pinnedId}
          className="shrink-0 rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          style={{ width: thickness, height }}
          onPointerEnter={(event) => {
            // A tap also fires this; leave touch to onClick.
            if (event.pointerType === "mouse") onHover(book.id);
          }}
          onClick={() => onToggle(book.id)}
        />
      ))}
    </div>
  </div>
);

/** A bookcase. Hovering takes a book out; clicking or tapping keeps it out. */
const Bookshelf = ({ books }: { books: IBook[] }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const openId = hoveredId ?? pinnedId;
  const open = books.find((book) => book.id === openId);

  return (
    <div
      onKeyDown={(event) => {
        if (event.key === "Escape") setPinnedId(null);
      }}
    >
      <div className="grid sm:grid-cols-2">
        {toBays(books).map((items) => (
          <Shelf
            key={items[0].book.id}
            items={items}
            openId={openId}
            pinnedId={pinnedId}
            onHover={setHoveredId}
            onToggle={(id) =>
              setPinnedId((current) => (current === id ? null : id))
            }
          />
        ))}
      </div>
      <div
        className="mt-6 min-h-12 text-sm"
        aria-live="polite"
        data-testid="book-details"
      >
        {open ? (
          <>
            <p className="font-medium text-foreground">{open.title}</p>
            {open.author && (
              <p className="text-muted-foreground">{open.author}</p>
            )}
            {open.notes && (
              <p className="mt-1 text-muted-foreground">{open.notes}</p>
            )}
          </>
        ) : (
          <p className="font-mono text-xs text-muted-foreground">
            {books.length} books. Pick one to see its cover.
          </p>
        )}
      </div>
    </div>
  );
};

export default Bookshelf;
