import Image from "next/image";

import { CheckCircleIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import type { BacklogKind, IBacklogItem } from "@/interface/backlog.interface";
import { cn } from "@/lib/utils";

const PLACEHOLDER: Record<BacklogKind, string> = {
  music: "💿",
  movie: "🎬",
  anime: "📺",
};

/** A Spotify link opens in a new tab; items without one stay plain. */
const Wrapper = ({
  href,
  label,
  className,
  children,
}: {
  href?: string;
  label: string;
  className: string;
  children: ReactNode;
}) =>
  href ? (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className={className}
    >
      {children}
    </a>
  ) : (
    <div className={className}>{children}</div>
  );

const BacklogCard = ({ item, rank }: { item: IBacklogItem; rank?: number }) => {
  const meta = [item.creator, item.year].filter(Boolean).join(" · ");
  const progress = [item.episodes, item.status].filter(Boolean).join(" · ");
  const rating =
    item.rating !== undefined ? `${item.rating}/10` : item.ratingNote;

  return (
    <Wrapper
      href={item.spotifyUrl}
      label={`${item.title} on Spotify`}
      className="block h-full p-3"
    >
      <div
        className={cn(
          "relative overflow-hidden rounded-lg border bg-muted shadow-sm",
          item.kind === "music" ? "aspect-square" : "aspect-2/3",
        )}
      >
        {item.coverUrl ? (
          // Covers come from any host, so skip the optimizer's allowlist.
          <Image
            src={item.coverUrl}
            alt={item.title}
            fill
            unoptimized
            sizes="(min-width: 640px) 200px, 45vw"
            className={cn("object-cover", item.done && "opacity-60")}
          />
        ) : (
          <span
            aria-hidden
            className="absolute inset-0 grid place-items-center text-3xl opacity-40 grayscale"
          >
            {PLACEHOLDER[item.kind]}
          </span>
        )}

        {rank !== undefined && (
          <span className="absolute left-2 top-2 rounded-[3px] bg-black/70 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white backdrop-blur-sm">
            #{rank}
          </span>
        )}
        {item.done && (
          <CheckCircleIcon
            aria-label="Done"
            weight="fill"
            className="absolute right-2 top-2 size-5 text-white drop-shadow"
          />
        )}
        {rating && (
          <span className="absolute bottom-2 left-2 rounded-[3px] bg-black/70 px-1.5 py-0.5 font-mono text-[11px] font-medium text-white backdrop-blur-sm">
            {rating}
          </span>
        )}
      </div>

      <p
        title={item.title}
        className="mt-2.5 line-clamp-2 text-sm font-medium text-foreground"
      >
        {item.title}
      </p>
      {meta && (
        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
          {meta}
        </p>
      )}
      {progress && (
        <p className="mt-0.5 line-clamp-1 font-mono text-xs text-muted-foreground">
          {progress}
        </p>
      )}
    </Wrapper>
  );
};

export default BacklogCard;
