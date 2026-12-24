"use client";

import BacklogCard from "@/components/backlog/BacklogCard";
import PageAnimationContainer from "@/components/PageAnimationContainer";
import PageTitle from "@/components/PageTitle";
import { HoverItem, HoverList } from "@/components/ui/hover-list";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  BacklogKind,
  IBacklogData,
  IBacklogList,
} from "@/interface/backlog.interface";

const SECTIONS: { kind: BacklogKind; label: string }[] = [
  { kind: "music", label: "Music" },
  { kind: "movie", label: "Movies" },
  { kind: "anime", label: "Anime" },
];

const countItems = (lists: IBacklogList[]) =>
  new Set(lists.flatMap((list) => list.items.map(({ item }) => item.id))).size;

const BacklogLists = ({
  kind,
  lists,
}: {
  kind: BacklogKind;
  lists: IBacklogList[];
}) =>
  lists.length ? (
    <div className="flex flex-col gap-10">
      {lists.map((list) => (
        <section key={list.name}>
          <h2 className="mb-2 font-medium text-foreground">{list.name}</h2>
          <HoverList className="-mx-3 grid grid-cols-2 sm:grid-cols-3">
            {list.items.map(({ item, rank }) => (
              <HoverItem id={`${kind}-${list.name}-${item.id}`} key={item.id}>
                <BacklogCard item={item} rank={rank} />
              </HoverItem>
            ))}
          </HoverList>
        </section>
      ))}
    </div>
  ) : (
    <p className="font-mono text-xs text-muted-foreground">Nothing here yet.</p>
  );

const Backlog = ({ backlog }: { backlog: IBacklogData }) => (
  <PageAnimationContainer>
    <PageTitle className="mb-2">Backlog</PageTitle>
    <p className="mb-6 text-sm text-muted-foreground">
      Music, movies and anime I want to get to, plus what I&apos;ve ticked off.
    </p>

    <Tabs defaultValue={SECTIONS[0].kind}>
      <TabsList className="mb-6">
        {SECTIONS.map(({ kind, label }) => (
          <TabsTrigger key={kind} value={kind}>
            {label}
            <span className="font-mono text-xs text-muted-foreground">
              {countItems(backlog[kind])}
            </span>
          </TabsTrigger>
        ))}
      </TabsList>
      {SECTIONS.map(({ kind }) => (
        <TabsContent key={kind} value={kind}>
          <BacklogLists kind={kind} lists={backlog[kind]} />
        </TabsContent>
      ))}
    </Tabs>
  </PageAnimationContainer>
);

export default Backlog;
