import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { articleArt } from "@/components/kipit/art";
import { Skeleton } from "@/components/ui/skeleton";
import { FEED, hydrateHomeFeedFromApi, subscribeFeed } from "@/lib/home-data";
import { resolveLearnArticleId } from "@/lib/learn-data";
import { useKycTier } from "@/lib/kyc-state";

function isTier2UpgradeCard(card: { id: string; title: string; body?: string }) {
  if (card.id === "instant-tier-2") return true;
  return /tier\s*2\s+verification|upgrade\s+to\s+tier\s*2|instant.?tier.?2/i.test(
    `${card.title} ${card.body || ""}`,
  );
}

function useHomeFeed() {
  const tier = useKycTier();
  const [loading, setLoading] = useState(FEED.length === 0);
  const tick = useSyncExternalStore(
    subscribeFeed,
    () => `${FEED.length}:${FEED.map((f) => f.id).join(",")}`,
    () => "0",
  );
  useEffect(() => {
    let alive = true;
    setLoading(FEED.length === 0);
    void hydrateHomeFeedFromApi().finally(() => {
      if (alive) setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);
  void tick;
  const items = useMemo(
    () => (tier >= 2 ? FEED.filter((c) => !isTier2UpgradeCard(c)) : FEED),
    [tier, tick],
  );
  return { items, loading };
}

function SectionHead({ label = "For you" }: { label?: string }) {
  return (
    <div className="flex items-end justify-between">
      <h2 className="font-display text-lg font-bold tracking-tight md:text-xl">{label}</h2>
      <Link
        to="/learn"
        className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground press hover:bg-secondary"
      >
        View all
      </Link>
    </div>
  );
}

/**
 * Variant A — "Cover stories".
 * Tall poster cards: artwork fills the card, copy sits on a navy scrim at the
 * bottom. Reads like a premium magazine rack.
 */
export function ForYouCovers() {
  const { items: feed } = useHomeFeed();
  if (!feed.length) return null;
  return (
    <section>
      <SectionHead />
      <div className="mt-3 flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 no-scrollbar md:mt-4 md:grid md:grid-cols-3 md:overflow-visible md:gap-4">
        {feed.map((item, i) => (
          <Link
            key={item.id}
            to="/learn/$articleId"
            params={{ articleId: resolveLearnArticleId(item) }}
            className="relative block h-[19rem] w-[72vw] max-w-[16rem] shrink-0 snap-start overflow-hidden rounded-xl shadow-card press hover:-translate-y-0.5 hover:shadow-float md:h-[21rem] md:w-auto md:max-w-none"
          >
            <img
              src={articleArt(item.id, i)}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="absolute inset-0 size-full object-cover"
            />
            <span
              aria-hidden
              className="absolute inset-x-0 bottom-0 top-1/3 bg-gradient-to-t from-brand via-brand/90 to-transparent"
            />
            <div className="relative flex h-full flex-col justify-end p-5 text-primary-foreground">
              <div className="mb-3 flex items-center gap-2">
                <span className="rounded-full bg-gold px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-brand">
                  {item.tag}
                </span>
                <span aria-hidden className="h-px w-6 bg-gold/50" />
              </div>
              <h3 className="font-display text-lg font-extrabold leading-snug">{item.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-primary-foreground/75">
                {item.body}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.16em] text-gold">
                Read <ArrowUpRight className="size-3" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

/**
 * Variant B — "Reading list".
 * Compact horizontal rows: square artwork left, copy right. Dense, scannable,
 * stacks vertically on mobile instead of scrolling sideways.
 */
export function ForYouList() {
  const { items: feed } = useHomeFeed();
  if (!feed.length) return null;
  return (
    <section>
      <SectionHead />
      <div className="mt-3 grid gap-2.5 md:mt-4 md:grid-cols-3 md:gap-4">
        {feed.map((item, i) => (
          <Link
            key={item.id}
            to="/learn/$articleId"
            params={{ articleId: resolveLearnArticleId(item) }}
            className="card-surface flex items-center gap-3.5 p-3 press hover:-translate-y-0.5 hover:shadow-float md:flex-col md:items-start md:gap-3 md:p-4"
          >
            <div className="relative size-20 shrink-0 overflow-hidden rounded-xl md:h-28 md:w-full">
              <img
                src={articleArt(item.id, i)}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="size-full object-cover"
              />
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-1 bg-gold-gradient"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-brand">
                {item.tag}
              </p>
              <h3 className="mt-1 font-display text-sm font-bold leading-snug md:text-base">
                {item.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted-foreground md:text-xs">
                {item.body}
              </p>
            </div>
            <ArrowUpRight className="size-4 shrink-0 text-muted-foreground md:hidden" />
          </Link>
        ))}
      </div>
    </section>
  );
}

/**
 * Variant C — "Feature + chips".
 * Mobile: one large navy feature card followed by slim text-only chips.
 * Desktop: same admin Home feed cards (Campaigns → Home feed), not static LEARN_ARTICLES.
 */
export function ForYouFeature({ className = "" }: { className?: string }) {
  const { items: feed, loading } = useHomeFeed();
  if (loading && !feed.length) {
    return (
      <section className={className}>
        <SectionHead />
        <div className="mt-3 space-y-2.5">
          <Skeleton className="h-48 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
          <Skeleton className="h-12 w-3/4 rounded-xl" />
        </div>
      </section>
    );
  }
  if (!feed.length) return null;
  const [lead, ...rest] = feed;
  return (
    <section className={className}>
      <SectionHead />

      {/* Mobile: lead + text chips */}
      <div className="mt-3 grid gap-2.5 md:hidden">
        {lead && (
          <Link
            to="/learn/$articleId"
            params={{ articleId: resolveLearnArticleId(lead) }}
            className="relative block overflow-hidden rounded-xl bg-brand-gradient p-5 text-primary-foreground shadow-card press"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute -right-14 -top-16 size-48 rounded-full bg-gold/25 blur-3xl"
            />
            <div className="relative">
              <img
                src={articleArt(lead.id, 0)}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="mb-4 h-32 w-full rounded-xl object-cover"
              />
              <span className="inline-block rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-primary-foreground/85">
                {lead.tag}
              </span>
              <h3 className="mt-3 font-display text-xl font-extrabold leading-snug">
                {lead.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-primary-foreground/75">
                {lead.body}
              </p>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-gold-gradient px-4 py-2 text-[11px] font-bold text-brand">
                Read now <ArrowUpRight className="size-3.5" />
              </span>
            </div>
          </Link>
        )}

        <div className="grid gap-2.5">
          {rest.map((item, i) => (
            <Link
              key={item.id}
              to="/learn/$articleId"
              params={{ articleId: resolveLearnArticleId(item) }}
              className="card-surface flex items-start gap-3 p-4 press"
            >
              <span
                aria-hidden
                className={`mt-1 h-10 w-1.5 shrink-0 rounded-full ${
                  i === 0 ? "bg-gold" : "bg-brand"
                }`}
              />
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
                  {item.tag}
                </p>
                <h3 className="mt-1 font-display text-sm font-bold leading-snug">{item.title}</h3>
                <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                  {item.body}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Desktop: same admin feed as mobile */}
      <div className="mt-4 hidden gap-4 md:grid md:grid-cols-4">
        {feed.slice(0, 4).map((item, i) => {
          const isLead = i === 0;
          return (
            <Link
              key={item.id}
              to="/learn/$articleId"
              params={{ articleId: resolveLearnArticleId(item) }}
              className={`group flex flex-col rounded-2xl p-4 press hover:-translate-y-0.5 hover:shadow-float ${
                isLead
                  ? "bg-brand-gradient text-primary-foreground"
                  : "card-surface"
              }`}
            >
              <img
                src={articleArt(item.id, i)}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="mb-4 h-32 w-full rounded-xl object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="flex flex-1 flex-col">
                <span
                  className={`self-start rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] ${
                    isLead
                      ? "border border-white/20 bg-white/10 text-primary-foreground/85"
                      : "border border-gold/30 bg-gold/10 text-brand"
                  }`}
                >
                  {item.tag}
                </span>
                <h3 className="mt-3 font-display text-sm font-extrabold leading-snug">
                  {item.title}
                </h3>
                <p
                  className={`mt-1.5 line-clamp-2 text-[11px] leading-relaxed ${
                    isLead ? "text-primary-foreground/75" : "text-muted-foreground"
                  }`}
                >
                  {item.body}
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 self-start rounded-full bg-gold-gradient px-4 py-2 text-[11px] font-bold text-brand">
                  Read now <ArrowUpRight className="size-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Variant D — "Bento mosaic".
 * Asymmetric magazine grid: one large lead tile plus smaller supporting tiles.
 * Mobile scrolls horizontally with mixed widths; desktop locks into a bento.
 */
export function ForYouBento({ className = "" }: { className?: string }) {
  const { items: feed } = useHomeFeed();
  const cards = feed.slice(0, 2);
  if (!cards.length) return null;
  return (
    <section className={className}>
      <SectionHead />
      <div className="mt-3 grid grid-cols-2 gap-3 md:mt-4 md:gap-4">
        {cards.map((item, i) => (
          <Link
            key={item.id}
            to="/learn/$articleId"
            params={{ articleId: resolveLearnArticleId(item) }}
            className="card-surface relative flex flex-col justify-between overflow-hidden rounded-lg p-3 press hover:-translate-y-0.5 hover:shadow-float md:rounded-xl md:p-4"
          >
            <div className="relative -mx-3 -mt-3 h-24 overflow-hidden md:-mx-4 md:-mt-4 md:h-32">
              <img
                src={articleArt(item.id, i)}
                alt=""
                aria-hidden="true"
                loading="lazy"
                className="size-full object-cover"
              />
              <span
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-background to-transparent md:h-8"
              />
            </div>
            <div className="relative mt-2">
              <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-brand">
                {item.tag}
              </p>
              <h3 className="mt-1 font-display text-xs font-bold leading-snug md:text-sm">
                {item.title}
              </h3>
              <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-muted-foreground md:text-[11px]">
                {item.body}
              </p>
            </div>
            <span className="mt-2 inline-flex items-center gap-1 text-[9px] font-bold uppercase tracking-[0.16em] text-gold md:mt-3 md:text-[10px]">
              Read <ArrowUpRight className="size-3" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
