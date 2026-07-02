"use client";

import { useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faTowerBroadcast, faRotateRight, faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { RiskBadge, StatusChip, Banner, Empty, Skeleton, Hex } from "@/components/ui";
import { useLoader } from "@/lib/hooks";
import { getRecentWatches, getWatchAlerts, hasContract } from "@/lib/atlas";
import type { Alert, Watch } from "@/lib/types";

interface FeedItem extends Alert { watchTitle: string }

async function loadFeed(): Promise<FeedItem[]> {
  const watches: Watch[] = await getRecentWatches(60);
  const withAlerts = watches.filter((w) => (w.alertIds?.length ?? 0) > 0);
  const groups = await Promise.all(
    withAlerts.map(async (w) => {
      const a = await getWatchAlerts(w.watchId);
      return a.map((al) => ({ ...al, watchTitle: w.title }));
    }),
  );
  return groups.flat().sort((a, b) => Number(b.createdAt) - Number(a.createdAt));
}

const LEVELS = ["all", "critical", "high", "medium", "low"] as const;

export default function AlertsPage() {
  const feed = useLoader(loadFeed, []);
  const [level, setLevel] = useState<(typeof LEVELS)[number]>("all");

  if (!hasContract()) return <Banner tone="warn" title="No contract configured">Set the contract address to view alerts.</Banner>;

  const items = (feed.data ?? []).filter((a) => level === "all" || a.riskLevel === level);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label flex items-center gap-2"><FontAwesomeIcon icon={faTowerBroadcast} /> Live feed</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Risk alerts</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">Published alerts from assessed reports that cleared their watch’s alert threshold.</p>
        </div>
        <button type="button" className="btn btn-ghost btn-xs" onClick={feed.reload}><FontAwesomeIcon icon={faRotateRight} className={`h-3 w-3 ${feed.loading ? "animate-spin" : ""}`} /> Refresh</button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {LEVELS.map((l) => (
          <button key={l} type="button" onClick={() => setLevel(l)} className={`btn btn-xs capitalize ${level === l ? "btn-primary" : "btn-ghost"}`}>
            {l}{l !== "all" && feed.data ? <span className="mono opacity-70"> {feed.data.filter((a) => a.riskLevel === l).length}</span> : null}
          </button>
        ))}
      </div>

      {feed.loading && !feed.data ? (
        <div className="grid gap-3 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)}</div>
      ) : feed.error ? (
        <Banner tone="danger" title="Failed to load alerts" action={<button className="btn btn-ghost btn-xs" onClick={feed.reload}>Retry</button>}>{feed.error}</Banner>
      ) : items.length === 0 ? (
        <Empty icon={faTowerBroadcast} title={level === "all" ? "No alerts published yet" : `No ${level} alerts`} hint="Alerts appear once an assessed report meets the alert threshold." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((a) => (
            <div key={`${a.watchId}-${a.alertId}`} className="panel flex flex-col gap-2 p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">Alert #{a.alertId}</span>
                <RiskBadge level={a.riskLevel} />
              </div>
              <div className="text-xs text-muted">on <span className="text-text">{a.watchTitle}</span></div>
              <p className="text-sm text-muted">{a.summary}</p>
              {a.recommendedActions.length > 0 && (
                <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted">{a.recommendedActions.slice(0, 3).map((r, i) => <li key={i}>{r}</li>)}</ul>
              )}
              <div className="mt-auto flex items-center justify-between border-t border-line pt-2 text-xs text-muted">
                <span>by <Hex value={a.publisher} /></span>
                <div className="flex items-center gap-2">
                  <StatusChip status={a.status} kind="dispute" />
                  <Link href={`/watch/${a.watchId}`} className="text-primary hover:underline">watch #{a.watchId} <FontAwesomeIcon icon={faArrowRight} className="h-2.5 w-2.5" /></Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
