"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAccount } from "wagmi";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faUserShield, faMagnifyingGlass, faRoute, faFileLines, faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { ReputationChart } from "@/components/ReputationChart";
import { StatusChip, RiskBadge, Banner, Empty, Skeleton, Hex, Stat } from "@/components/ui";
import { useLoader } from "@/lib/hooks";
import { getProfile, getAnalystReports, getCreatorWatches, hasContract } from "@/lib/atlas";

function repTier(score: number): { label: string; tone: "danger" | "warning" | "primary" | "safe" } {
  if (score < 80) return { label: "Probation", tone: "danger" };
  if (score < 120) return { label: "Standard", tone: "warning" };
  if (score < 300) return { label: "Trusted", tone: "primary" };
  return { label: "Authority", tone: "safe" };
}

export default function ProfilePage() {
  const { address } = useAccount();
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState("");

  useEffect(() => { if (address && !target) { setTarget(address); setQuery(address); } }, [address, target]);

  const profile = useLoader(() => (target ? getProfile(target) : Promise.resolve(null)), [target]);
  const reports = useLoader(() => (target ? getAnalystReports(target) : Promise.resolve([])), [target]);
  const watches = useLoader(() => (target ? getCreatorWatches(target) : Promise.resolve([])), [target]);

  if (!hasContract()) return <Banner tone="warn" title="No contract configured">Set the contract address to view profiles.</Banner>;

  const isValid = /^0x[0-9a-fA-F]{40}$/.test(query.trim());
  const p = profile.data;
  const tier = p ? repTier(p.reputationScore) : null;

  return (
    <div className="space-y-5">
      <div>
        <div className="label flex items-center gap-2"><FontAwesomeIcon icon={faUserShield} /> Reputation</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Analyst profile</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">On-chain reputation earned from accepted reports, published alerts, and dispute outcomes.</p>
      </div>

      <div className="panel flex flex-wrap items-end gap-2 p-3">
        <label className="min-w-[260px] flex-1">
          <span className="label">Wallet address</span>
          <input className="field mt-1.5 mono" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="0x…" />
        </label>
        <button type="button" className="btn btn-primary" disabled={!isValid} onClick={() => setTarget(query.trim())}><FontAwesomeIcon icon={faMagnifyingGlass} className="h-3.5 w-3.5" /> Look up</button>
        {address && <button type="button" className="btn btn-ghost" onClick={() => { setQuery(address); setTarget(address); }}>My profile</button>}
      </div>

      {!target ? (
        <Empty icon={faUserShield} title="Enter an address" hint="Connect a wallet or paste an address to view its reputation." />
      ) : profile.loading && !p ? (
        <Skeleton className="h-40" />
      ) : profile.error ? (
        <Banner tone="danger" title="Failed to load profile" action={<button className="btn btn-ghost btn-xs" onClick={profile.reload}>Retry</button>}>{profile.error}</Banner>
      ) : !p ? (
        <Empty title="No profile" />
      ) : (
        <>
          <div className="grid gap-3 lg:grid-cols-[minmax(0,300px)_1fr]">
            <div className="panel space-y-3 p-4">
              <div className="text-xs text-muted">Address</div>
              <Hex value={p.address} lead={10} tail={8} />
              <div className="flex items-end justify-between border-t border-line pt-3">
                <div>
                  <div className="label">Reputation</div>
                  <div className={`text-3xl font-semibold tabular-nums ${tier!.tone === "danger" ? "text-danger" : tier!.tone === "warning" ? "text-warning" : tier!.tone === "safe" ? "text-safe" : "text-primary"}`}>{p.reputationScore}</div>
                </div>
                <span className={`chip ${tier!.tone === "danger" ? "border-danger/50 text-danger bg-danger/10" : tier!.tone === "warning" ? "border-warning/50 text-warning bg-warning/10" : tier!.tone === "safe" ? "border-safe/50 text-safe bg-safe/10" : "border-primary/50 text-primary bg-primary/10"}`}>{tier!.label}</span>
              </div>
              <div className="text-[11px] text-muted">Last activity tick {p.lastActivity}</div>
            </div>
            <div className="panel p-4">
              <div className="label mb-2">Activity breakdown</div>
              <ReputationChart profile={p} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Submitted" value={p.reportsSubmitted} />
            <Stat label="Accepted" value={p.reportsAccepted} tone="safe" />
            <Stat label="Rejected" value={p.reportsRejected} tone="danger" />
            <Stat label="Alerts" value={p.alertsPublished} tone="warning" />
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section>
              <div className="mb-2 label flex items-center gap-2"><FontAwesomeIcon icon={faFileLines} /> Reports submitted</div>
              {reports.loading && !reports.data ? <Skeleton className="h-24" /> :
                (reports.data?.length ?? 0) === 0 ? <Empty title="No reports" /> :
                <div className="space-y-2">
                  {reports.data!.slice(0, 8).map((r) => (
                    <Link key={r.reportId} href={`/watch/${r.watchId}`} className="panel flex items-center justify-between gap-2 p-3 hover:bg-surface/60">
                      <span className="min-w-0"><span className="text-sm font-medium">Report #{r.reportId}</span><span className="block truncate text-xs text-muted">{r.reportSummary}</span></span>
                      <span className="flex shrink-0 items-center gap-2"><RiskBadge level={r.riskLevel} score={r.riskScore} /><StatusChip status={r.status} kind="report" /></span>
                    </Link>
                  ))}
                </div>}
            </section>
            <section>
              <div className="mb-2 label flex items-center gap-2"><FontAwesomeIcon icon={faRoute} /> Watches created</div>
              {watches.loading && !watches.data ? <Skeleton className="h-24" /> :
                (watches.data?.length ?? 0) === 0 ? <Empty title="No watches" /> :
                <div className="space-y-2">
                  {watches.data!.slice(0, 8).map((w) => (
                    <Link key={w.watchId} href={`/watch/${w.watchId}`} className="panel flex items-center justify-between gap-2 p-3 hover:bg-surface/60">
                      <span className="min-w-0"><span className="text-sm font-medium">{w.title}</span><span className="block truncate text-xs text-muted">{w.regionLabel}</span></span>
                      <span className="flex shrink-0 items-center gap-2"><StatusChip status={w.status} kind="watch" /><FontAwesomeIcon icon={faArrowRight} className="h-3 w-3 text-muted" /></span>
                    </Link>
                  ))}
                </div>}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
