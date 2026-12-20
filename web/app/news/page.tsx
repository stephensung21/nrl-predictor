import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, RotateCw } from "lucide-react";
import { Spot, type SpotName } from "@/components/art/spot";
import { Pictogram } from "@/components/art/pictogram";
import { SampleNote } from "@/components/sample-note";
import { createNewsSource, domainLabel, flairLabel, flairsOf, type NewsFeed } from "@/lib/news";
import { sydney } from "@/lib/time";

export const metadata: Metadata = { title: "News · Full Credit" };

/** A post's kind as a pictogram: a discussion thread, a video or picture, or a news story. Never a publisher's logo. */
function flairIcon(flair: string) {
  const f = flair.toLowerCase();
  if (f.includes("thread") || f.includes("discussion")) return "thread" as const;
  if (f.includes("media") || f.includes("video") || f.includes("highlight")) return "media" as const;
  return "news" as const;
}

type Props = { searchParams: Promise<Record<string, string | undefined>> };

/** Empty and error states are one of the places the brief allows a little banter. */
function Quiet({ title, body, retry, art }: { title: string; body: string; retry: string; art: SpotName }) {
  return (
    <section className="pt-10">
      <Spot name={art} className="mb-6" />
      <h1 className="headline">{title}</h1>
      <p className="mt-3 max-w-[45ch]">{body}</p>
      <a href={retry} className="key mt-6 gap-2">
        <RotateCw className="size-4" strokeWidth={2.5} aria-hidden />
        Try again
      </a>
    </section>
  );
}

export default async function NewsPage({ searchParams }: Props) {
  const source = createNewsSource();
  const q = await searchParams;
  const wanted = q.flair;
  // The sample can show its error and empty states for review; a live source can't be forced.
  const forced = source.sample ? q.sample : undefined;
  const here = wanted ? `/news?flair=${encodeURIComponent(wanted)}` : "/news";
  let feed: NewsFeed | null = null;
  try {
    feed = forced === "error" ? null : await source.load();
    if (feed && forced === "empty") feed = { ...feed, posts: [] };
  } catch {
    feed = null;
  }
  const states = (on: string | undefined) =>
    source.sample && (
      <SampleNote
        states={[
          { href: "/news", label: "Feed", on: !on },
          { href: "/news?sample=empty", label: "Empty", on: on === "empty" },
          { href: "/news?sample=error", label: "Can't reach Reddit", on: on === "error" },
        ]}
      >
        {source.sample.note}
      </SampleNote>
    );

  if (!feed) {
    return (
      <main>
        <Quiet title={"Reddit’s gone quiet."} body={"Couldn’t reach r/nrl just now. It’s usually back in a minute."} retry={here} art="knock-on" />
        {states(forced)}
      </main>
    );
  }
  if (feed.posts.length === 0) {
    return (
      <main>
        <Quiet title="Nothing doing." body="r/nrl has nothing new right now. Must be the off-season." retry={here} art="empty-pitch" />
        {states(forced)}
      </main>
    );
  }

  const { posts, fetchedAt } = feed;
  const flairs = flairsOf(posts);
  const known = !wanted || flairs.some((f) => f.flair === wanted);
  const active = wanted && known ? wanted : undefined;
  const shown = active ? posts.filter((p) => flairLabel(p) === active) : posts;

  return (
    <main>
      <div className="pt-4">
        <h1 className="headline">News</h1>
        <p className="support mt-1">
          From r/nrl, fetched {sydney(fetchedAt, "dayDateTime")}
          {source.sample?.flairsGuessed && ", flairs guessed"}
        </p>
      </div>

      <nav aria-label="Filter by flair" className="relative mt-4 -mx-4 overflow-x-auto px-4">
        <ul className="flex gap-2 pb-1">
          <li>
            <Link href="/news" scroll={false} aria-current={!active && known ? "page" : undefined} className="pill">
              All <span className="ml-1.5 text-[0.875rem]">{posts.length}</span>
              <span className="sr-only"> posts</span>
            </Link>
          </li>
          {flairs.map((f) => (
            <li key={f.flair}>
              <Link
                href={`/news?flair=${encodeURIComponent(f.flair)}`}
                scroll={false}
                aria-current={active === f.flair ? "page" : undefined}
                className="pill"
              >
                {f.flair} <span className="ml-1.5 text-[0.875rem]">{f.n}</span>
                <span className="sr-only"> posts</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {!known ? (
        <p className="mt-6">
          No &ldquo;{wanted}&rdquo; posts in this feed.{" "}
          <Link href="/news" className="link">
            Show all {posts.length}
          </Link>
        </p>
      ) : (
        <ul className="mt-4 max-lg:divide-y max-lg:divide-rule lg:grid lg:grid-cols-2 lg:gap-x-16 lg:[&>li]:border-t lg:[&>li]:border-rule">
          {shown.map((p) => (
            <li key={p.id}>
              <a href={p.link} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-3 py-4">
                <Pictogram name={flairIcon(flairLabel(p))} size={24} className="text-ink-2" />
                <span className="min-w-0 flex-1">
                  <span className="block leading-snug font-semibold group-hover:underline">{p.title}</span>
                  <span className="caption mt-1 block">
                    {flairLabel(p)}, {sydney(p.published, "dayTime")}
                    {domainLabel(p.domain) && `, ${domainLabel(p.domain)}`}
                  </span>
                </span>
                <ExternalLink className="mt-1 size-4 shrink-0 text-muted" aria-hidden />
                <span className="sr-only"> (opens Reddit in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {states(forced)}
    </main>
  );
}
