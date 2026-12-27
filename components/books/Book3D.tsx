import Image from "next/image";

import type { IShelfBook } from "./shelfLayout";

/** How far an open book turns to show its cover; its spine stays in view. */
const OPEN_ANGLE = -68;
/** Lifts an open book so it doesn't cover the caption under the shelf. */
const OPEN_LIFT = 26;
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** Titles longer than this take the whole spine, without the author. */
const LONG_TITLE = 24;
/** Average character width, as a share of the font size. */
const CHAR_WIDTH = 0.56;
const SPINE_PADDING = 12;

const SPINE_SHADING =
  "linear-gradient(90deg, rgb(0 0 0 / 0.28), rgb(255 255 255 / 0.14) 28%, transparent 60%, rgb(0 0 0 / 0.24))";
const COVER_SHADING =
  "linear-gradient(90deg, rgb(0 0 0 / 0.3), rgb(255 255 255 / 0.16) 4%, rgb(0 0 0 / 0.14) 7%, transparent 12%)";
const PAGES =
  "repeating-linear-gradient(90deg, #efe8d8 0 1px, #d9d0bb 1px 2px)";

const Spine = ({ book, height, thickness }: IShelfBook) => {
  const isLong = book.title.length > LONG_TITLE;
  const room =
    (height - 2 * SPINE_PADDING) * (isLong || !book.author ? 1 : 0.6);
  const fontSize = Math.min(
    15,
    thickness * 0.46,
    room / (book.title.length * CHAR_WIDTH),
  );
  return (
    <div
      className="absolute inset-0 flex items-center justify-between overflow-hidden rounded-[2px] whitespace-nowrap ring-1 ring-white/10 ring-inset [writing-mode:vertical-rl]"
      style={{
        backgroundColor: book.spineColor,
        color: book.spineTextColor,
        paddingBlock: 0,
        paddingInline: SPINE_PADDING,
      }}
    >
      <span className="font-semibold" style={{ fontSize }}>
        {book.title}
      </span>
      {!isLong && book.author && (
        <span
          className="opacity-80"
          style={{
            fontSize: Math.min(
              10,
              ((height - 2 * SPINE_PADDING) * 0.36) /
                (book.author.length * CHAR_WIDTH),
            ),
          }}
        >
          {book.author}
        </span>
      )}
      <div className="absolute inset-0" style={{ background: SPINE_SHADING }} />
    </div>
  );
};

/** The cover image, or a plain cover in the spine's colours. */
const Cover = ({ book }: { book: IShelfBook["book"] }) => (
  <>
    {book.cover ? (
      <Image
        src={book.cover.url}
        alt=""
        fill
        sizes="180px"
        // At rest the cover is edge-on, so lazy loading would wait for a hover.
        loading="eager"
        className="object-cover"
      />
    ) : (
      <div
        className="absolute inset-3 flex flex-col items-center justify-center gap-3 border p-2 text-center"
        style={{ borderColor: book.spineTextColor, color: book.spineTextColor }}
      >
        <span className="text-base leading-tight font-semibold text-balance">
          {book.title}
        </span>
        {book.author && <span className="text-xs">{book.author}</span>}
      </div>
    )}
    <div className="absolute inset-0" style={{ background: COVER_SHADING }} />
  </>
);

/**
 * A book as a box: spine to the front, cover on its right side. Opening slides
 * it out of the shelf first, then turns it; closing does the reverse, so it
 * never cuts through its neighbours.
 */
const Book3D = ({ item, isOpen }: { item: IShelfBook; isOpen: boolean }) => {
  const { book, height, thickness, depth, center } = item;
  // Keeps an open book inside its bay (100cqw is the bay's width).
  const halfOpen = Math.round(depth * 0.62);
  const shift = `clamp(${halfOpen - center}px, 0px, calc(100cqw - ${halfOpen + center}px))`;
  const slideDelay = isOpen ? 0 : 160;
  const turnDelay = isOpen ? 110 : 0;

  return (
    <div
      className="relative shrink-0 transform-3d motion-reduce:!transition-none"
      style={{
        width: thickness,
        height,
        transform: isOpen
          ? `translate3d(0, -${OPEN_LIFT}px, ${Math.round(depth * 0.8)}px)`
          : "translate3d(0, 0, -6px)",
        transition: `transform 380ms ${EASE} ${slideDelay}ms`,
      }}
    >
      <div
        className="absolute inset-0 transform-3d motion-reduce:!transition-none"
        style={{
          transform: isOpen
            ? `translateX(calc(${shift} - ${Math.round(depth * 0.46)}px)) rotateY(${OPEN_ANGLE}deg)`
            : "translateX(0px) rotateY(0deg)",
          transition: `transform 520ms ${EASE} ${turnDelay}ms`,
        }}
      >
        <Spine {...item} />
        <div
          className="absolute top-0 left-full origin-left overflow-hidden rounded-r-[2px]"
          style={{
            width: depth,
            height,
            backgroundColor: book.spineColor,
            transform: "rotateY(90deg)",
          }}
        >
          <Cover book={book} />
        </div>
        <div
          className="absolute top-0 right-full origin-right"
          style={{
            width: depth,
            height,
            backgroundColor: book.spineColor,
            transform: "rotateY(-90deg)",
          }}
        >
          <div className="absolute inset-0 bg-black/20" />
        </div>
        <div
          className="absolute bottom-full left-0 w-full origin-bottom"
          style={{
            height: depth,
            background: PAGES,
            transform: "rotateX(90deg)",
          }}
        />
      </div>
    </div>
  );
};

export default Book3D;
