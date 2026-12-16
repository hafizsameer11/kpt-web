import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  Check,
  ChevronRight,
  Fingerprint,
  IdCard,
  Landmark,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/kipit/AppShell";
import { TIERS } from "@/lib/kyc-data";
import { fetchKyc, tierNumber } from "@/lib/api";
import { setKycTier, TIER_LABEL, useKycTier } from "@/lib/kyc-state";

export const Route = createFileRoute("/verification")({
  head: () => ({
    meta: [
      { title: "Verification Centre | Kipit" },
      {
        name: "description",
        content:
          "Track your Kipit verification tiers, see what each level unlocks and complete BVN, NIN, selfie and address checks.",
      },
      { property: "og:title", content: "Verification Centre | Kipit" },
      {
        property: "og:description",
        content: "Complete your KYC to unlock higher limits and withdrawals on Kipit.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: VerificationCentre,
});

type CheckState = {
  bvnDone: boolean;
  bvnPending: boolean;
  ninDone: boolean;
  ninPending: boolean;
  selfieDone: boolean;
  addressDone: boolean;
};

const EMPTY_CHECKS: CheckState = {
  bvnDone: false,
  bvnPending: false,
  ninDone: false,
  ninPending: false,
  selfieDone: false,
  addressDone: false,
};

function providerPending(status: string | null | undefined) {
  return status === "PENDING" || status === "RETRY";
}

function VerificationCentre() {
  const tierLevel = useKycTier();
  const [checks, setChecks] = useState<CheckState>(EMPTY_CHECKS);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const kyc = await fetchKyc();
        if (cancelled) return;
        const tier = tierNumber(kyc.tier);
        setKycTier(tier);
        const bvnStatus = kyc.profile?.bvnProviderStatus ?? null;
        const ninStatus = kyc.profile?.ninProviderStatus ?? null;
        const bvnDone = tier >= 1 || bvnStatus === "SUCCESS";
        const ninDone = tier >= 2 || ninStatus === "SUCCESS";
        setChecks({
          bvnDone,
          bvnPending: !bvnDone && providerPending(bvnStatus),
          ninDone,
          ninPending: !ninDone && providerPending(ninStatus),
          selfieDone:
            Boolean(kyc.profile?.livenessPassed) ||
            (tier >= 2 && Boolean(kyc.profile?.hasSelfie)),
          addressDone: Boolean(kyc.profile?.hasAddressDoc) && tier >= 2,
        });
      } catch {
        /* keep memory tier */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const checklist = useMemo(
    () => [
      {
        icon: Fingerprint,
        label: "BVN verification",
        meta: "Tier 1",
        done: checks.bvnDone,
        pending: checks.bvnPending,
      },
      {
        icon: IdCard,
        label: "National Identity Number",
        meta: "Tier 2",
        done: checks.ninDone,
        pending: checks.ninPending,
      },
      {
        icon: Camera,
        label: "Live selfie check",
        meta: "Tier 2",
        done: checks.selfieDone,
        pending: false,
      },
      {
        icon: Landmark,
        label: "Address & proof of residence",
        meta: "Tier 2",
        done: checks.addressDone,
        pending: false,
      },
    ],
    [checks],
  );
  const doneCount = checklist.filter((c) => c.done).length;

  function tierCardState(id: "tier1" | "tier2") {
    if (id === "tier1") {
      if (checks.bvnDone || tierLevel >= 1) {
        return {
          label: "Verified",
          cta: "View status",
          to: "/verification/tier1-verified" as const,
        };
      }
      if (checks.bvnPending) {
        return {
          label: "In review",
          cta: "View status",
          to: "/verification/pending" as const,
        };
      }
      return { label: "Not started", cta: "Start Tier 1", to: "/verification/tier1" as const };
    }
    if (checks.ninDone || tierLevel >= 2) {
      return {
        label: "Verified",
        cta: "View status",
        to: "/verification/approved" as const,
      };
    }
    if (checks.ninPending) {
      return {
        label: "In review",
        cta: "View status",
        to: "/verification/pending" as const,
      };
    }
    return { label: "Not started", cta: "Start Tier 2", to: "/verification/tier2" as const };
  }

  return (
    <AppShell title="Verification" navVariant="elevated">
      <div className="pb-2 md:mx-auto md:w-full md:max-w-6xl md:pb-10">
        <section className="relative -mx-4 overflow-hidden bg-brand-gradient px-5 pb-14 pt-8 text-primary-foreground md:mx-0 md:rounded-2xl md:px-9 md:pb-9 md:pt-9 md:shadow-float">
          <span
            aria-hidden
            className="pointer-events-none absolute -right-20 -top-32 size-72 rounded-full bg-gold/15 blur-[64px]"
          />
          <div className="relative md:max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-gold">
              <ShieldCheck className="size-3.5" strokeWidth={2.6} /> Verification centre
            </span>
            <h1 className="mt-4 font-display text-[26px] font-extrabold leading-tight tracking-[-0.02em] md:text-[32px]">
              Unlock your full Kipit account
            </h1>
            <p className="mt-2 max-w-md text-[12.5px] text-primary-foreground/65">
              Verification keeps your money safe and is required by SEC and CBN rules.
              Tier 1 takes about a minute.
            </p>

            <div className="mt-5 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-white/15">
              <span
                className="block h-full rounded-full bg-gold transition-all"
                style={{ width: `${Math.max(10, (doneCount / checklist.length) * 100)}%` }}
              />
            </div>
            <p className="mt-2 text-[11.5px] text-primary-foreground/60">
              {doneCount} of {checklist.length} checks completed · {TIER_LABEL[tierLevel]}
            </p>
          </div>
        </section>

        <div className="relative -mx-4 -mt-8 rounded-t-[2rem] bg-background px-4 pt-5 md:mx-0 md:mt-6 md:rounded-none md:bg-transparent md:px-0 md:pt-0">
          <span
            aria-hidden
            className="mx-auto mb-4 block h-1 w-10 rounded-full bg-border md:hidden"
          />

          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-6">
            <div className="space-y-4 md:grid md:grid-cols-2 md:items-start md:gap-4 md:space-y-0 lg:grid-cols-1">
              {TIERS.map((tier) => {
                const state = tierCardState(tier.id === "tier1" ? "tier1" : "tier2");
                const showLocked =
                  tier.id === "tier2" &&
                  tierLevel < 2 &&
                  !checks.ninDone &&
                  !checks.ninPending;
                return (
                  <section key={tier.id} className="card-surface p-4 md:p-5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                          {tier.id === "tier1" ? (
                            <Fingerprint className="size-5" strokeWidth={2.2} />
                          ) : (
                            <BadgeCheck className="size-5" strokeWidth={2.2} />
                          )}
                        </span>
                        <div>
                          <p className="text-[14px] font-extrabold text-foreground">{tier.name}</p>
                          <p className="text-[11.5px] text-muted-foreground">{state.label}</p>
                        </div>
                      </div>
                      {showLocked && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-muted-foreground">
                          <Lock className="size-3" strokeWidth={2.6} /> Locked
                        </span>
                      )}
                    </div>

                    <p className="mt-3 text-[12.5px] leading-snug text-muted-foreground">
                      {tier.blurb}
                    </p>

                    <dl className="mt-3 divide-y divide-border text-[12.5px]">
                      {tier.limits.map((l) => (
                        <div key={l.label} className="flex items-center justify-between gap-3 py-2">
                          <dt className="text-muted-foreground">{l.label}</dt>
                          <dd className="font-bold text-foreground">{l.value}</dd>
                        </div>
                      ))}
                    </dl>

                    <Link
                      to={state.to}
                      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-gradient px-5 py-3 text-[13px] font-extrabold text-primary-foreground shadow-float press"
                    >
                      {state.cta}
                      <ArrowRight className="size-4" strokeWidth={2.6} />
                    </Link>
                  </section>
                );
              })}
            </div>

            <section className="mt-5 lg:mt-0">
              <h2 className="mb-2.5 px-1 font-display text-[13px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground">
                Your checks
              </h2>
              <ul className="card-surface divide-y divide-border/60 overflow-hidden">
                {checklist.map((item) => {
                  const Icon = item.icon;
                  const statusLabel = item.done
                    ? "Completed"
                    : item.pending
                      ? "In review"
                      : "Pending";
                  return (
                    <li key={item.label} className="flex items-center gap-3.5 px-4 py-3.5">
                      <span
                        className={`grid size-10 shrink-0 place-items-center rounded-xl ${
                          item.done
                            ? "bg-gold/15 text-gold"
                            : item.pending
                              ? "bg-primary/10 text-primary"
                              : "bg-secondary text-muted-foreground"
                        }`}
                      >
                        {item.done ? (
                          <Check className="size-5" strokeWidth={2.8} />
                        ) : (
                          <Icon className="size-5" strokeWidth={2.2} />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13.5px] font-bold text-foreground">
                          {item.label}
                        </span>
                        <span className="block text-[11.5px] text-muted-foreground">
                          {item.meta} · {statusLabel}
                        </span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                    </li>
                  );
                })}
              </ul>
              <p className="mt-3 px-1 text-[11.5px] text-muted-foreground">
                Your data is encrypted and only used to verify your identity as required by law.
              </p>
            </section>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
