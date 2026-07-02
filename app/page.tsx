"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMap, faPlus, faRotateRight, faChevronRight, faLocationDot, faLayerGroup, faRoute,
} from "@fortawesome/free-solid-svg-icons";
import { RouteMap } from "@/components/RouteMap";
import { StatusChip, Banner, Empty, Skeleton, Stat, Hex } from "@/components/ui";
import { ListInput } from "@/components/inputs";
import { useTx } from "@/components/Tx";
import { useLoader } from "@/lib/hooks";
import { getPublicStats, getRecentWatches, getActiveWatches, hasContract } from "@/lib/atlas";
import { isHttpUrl, parseWaypoints } from "@/lib/format";
import type { Watch } from "@/lib/types";

export default function CommandMapPage() {
  const [filter, setFilter] = useState<"recent" | "active">("recent");
  const [selected, setSelected] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const stats = useLoader(() => getPublicStats(), []);
  const watches = useLoader<Watch[]>(() => (filter === "active" ? getActiveWatches(40) : getRecentWatches(40)), [filter]);

  const list = watches.data ?? [];
  const selectedWatch = useMemo(
    () => list.find((w) => w.watchId === selected) ?? list[0],
    [list, selected],
  );

  if (!hasContract()) {
    return <Banner tone="warn" title="No contract configured">Set <span className="mono">NEXT_PUBLIC_CONTRACT_ADDRESS</span> in <span className="mono">.env.local</span> to load live watches.</Banner>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label flex items-center gap-2"><FontAwesomeIcon icon={faMap} /> AtlasSentinel</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Command map</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">Monitor route-risk watches, AI assessments, and live alerts adjudicated on GenLayer.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate((v) => !v)}>
          <FontAwesomeIcon icon={faPlus} className="h-3.5 w-3.5" /> New watch
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.loading && !stats.data ? (
          Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-[76px]" />)
        ) : stats.error ? (
          <div className="col-span-full"><Banner tone="danger" title="Could not load stats" action={<button className="btn btn-ghost btn-xs" onClick={stats.reload}>Retry</button>}>{stats.error}</Banner></div>
        ) : (
          <>
            <Stat label="Watches" value={stats.data?.watches ?? 0} tone="primary" />
            <Stat label="Reports" value={stats.data?.reports ?? 0} />
            <Stat label="Published alerts" value={stats.data?.publishedAlerts ?? 0} tone="warning" />
            <Stat label="Open disputes" value={(stats.data?.openChallenges ?? 0) + (stats.data?.openAppeals ?? 0)} tone="danger" />
            <Stat label="Audit records" value={stats.data?.auditRecords ?? 0} tone="safe" />
          </>
        )}
      </div>

      {showCreate && <CreateWatch onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); watches.reload(); stats.reload(); }} />}

      <div className="grid gap-5 lg:grid-cols-[1fr_minmax(0,420px)]">
        {/* Watch list */}
        <section className="panel">
          <div className="flex items-center justify-between border-b border-line p-3">
            <div className="flex gap-1.5">
              {(["recent", "active"] as const).map((f) => (
                <button key={f} type="button" onClick={() => setFilter(f)} className={`btn btn-xs ${filter === f ? "btn-primary" : "btn-ghost"}`}>
                  {f === "recent" ? "Recent" : "Active"}
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-ghost btn-xs" onClick={watches.reload}><FontAwesomeIcon icon={faRotateRight} className={`h-3 w-3 ${watches.loading ? "animate-spin" : ""}`} /> Refresh</button>
          </div>
          <div className="divide-y divide-line">
            {watches.loading && !watches.data ? (
              <div className="space-y-2 p-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
            ) : watches.error ? (
              <div className="p-3"><Banner tone="danger" title="Failed to load watches" action={<button className="btn btn-ghost btn-xs" onClick={watches.reload}>Retry</button>}>{watches.error}</Banner></div>
            ) : list.length === 0 ? (
              <Empty icon={faLayerGroup} title={filter === "active" ? "No active watches" : "No watches yet"} hint="Create a watch to start collecting route-risk reports." />
            ) : (
              list.map((w) => (
                <button
                  key={w.watchId}
                  type="button"
                  onClick={() => setSelected(w.watchId)}
                  className={`flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-surface/60 ${selectedWatch?.watchId === w.watchId ? "bg-surface/50" : ""}`}
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-line bg-surface text-primary"><FontAwesomeIcon icon={faRoute} className="h-3.5 w-3.5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate text-sm font-semibold text-text">{w.title}</span>
                      <StatusChip status={w.status} kind="watch" />
                    </span>
                    <span className="mt-0.5 flex items-center gap-2 text-xs text-muted">
                      <FontAwesomeIcon icon={faLocationDot} className="h-3 w-3" /> <span className="truncate">{w.regionLabel}</span>
                      <span>· {w.reportIds.length} reports</span>
                      <span>· {w.alertIds.length} alerts</span>
                    </span>
                  </span>
                  <FontAwesomeIcon icon={faChevronRight} className="h-3 w-3 text-muted" />
                </button>
              ))
            )}
          </div>
        </section>

        {/* Map + selected */}
        <section className="space-y-3">
          <div className="panel p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="label">Route preview</span>
              {selectedWatch && <span className="text-xs text-muted">{parseWaypoints(selectedWatch.routeWaypoints).length} waypoints</span>}
            </div>
            <RouteMap waypoints={selectedWatch?.routeWaypoints ?? []} height={300} />
          </div>
          {selectedWatch ? (
            <div className="panel space-y-3 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-base font-semibold">{selectedWatch.title}</div>
                  <div className="text-xs text-muted">{selectedWatch.category} · created tick {selectedWatch.createdAt}</div>
                </div>
                <StatusChip status={selectedWatch.status} kind="watch" />
              </div>
              <div className="text-xs text-muted">Creator <Hex value={selectedWatch.creator} /></div>
              {selectedWatch.riskRubric.length > 0 && (
                <div>
                  <div className="label">Risk rubric</div>
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs text-muted">
                    {selectedWatch.riskRubric.slice(0, 4).map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              )}
              <Link href={`/watch/${selectedWatch.watchId}`} className="btn btn-ghost w-full justify-center">
                Open watch #{selectedWatch.watchId} <FontAwesomeIcon icon={faChevronRight} className="h-3 w-3" />
              </Link>
            </div>
          ) : (
            <div className="panel"><Empty title="No watch selected" hint="Pick a watch from the list to preview its route." /></div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ── create watch form ── */
function CreateWatch({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { run, busy, connected, wrongNetwork } = useTx();
  const [title, setTitle] = useState("");
  const [region, setRegion] = useState("");
  const [category, setCategory] = useState("Supply route");
  const [waypoints, setWaypoints] = useState<string[]>([]);
  const [rubric, setRubric] = useState<string[]>([]);
  const [urls, setUrls] = useState<string[]>([]);
  const [minScore, setMinScore] = useState(60);
  const [maxReports, setMaxReports] = useState(20);

  const valid = title.trim() && region.trim() && rubric.length > 0;

  const submit = async () => {
    const hash = await run("Create watch", "create_watch", [
      title.trim(), region.trim(), waypoints, category.trim() || "Other", rubric, urls, minScore, maxReports,
    ]);
    if (hash) onCreated();
  };

  return (
    <div className="panel space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">New route-risk watch</h2>
        <button type="button" className="text-xs text-muted hover:text-text" onClick={onClose}>Cancel</button>
      </div>
      {!connected && <Banner tone="warn" title="Connect a wallet">Use the Connect button to sign the create transaction.</Banner>}
      {connected && wrongNetwork && <Banner tone="warn" title="Wrong network">Switch to GenLayer Studionet; we’ll prompt automatically on submit.</Banner>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="label">Title</span><input className="field mt-1.5" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Red Sea shipping lane" /></label>
        <label className="block"><span className="label">Region label</span><input className="field mt-1.5" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Bab-el-Mandeb Strait" /></label>
        <label className="block"><span className="label">Category</span><input className="field mt-1.5" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Supply route" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Min score → alert</span><input type="number" min={0} max={100} className="field mt-1.5 mono" value={minScore} onChange={(e) => setMinScore(Number(e.target.value))} /></label>
          <label className="block"><span className="label">Max reports</span><input type="number" min={1} max={100} className="field mt-1.5 mono" value={maxReports} onChange={(e) => setMaxReports(Number(e.target.value))} /></label>
        </div>
      </div>
      <ListInput label="Route waypoints (lat,lng,label)" items={waypoints} onChange={setWaypoints} placeholder="12.58,43.33,Bab-el-Mandeb" max={12}
        validate={(v) => (v.split(",").length < 2 || !parseWaypoints([v]).length ? "Use lat,lng,label with valid coordinates." : null)} />
      <ListInput label="Risk rubric (required)" items={rubric} onChange={setRubric} placeholder="Confirmed attacks in last 30 days" max={12} />
      <ListInput label="Reference evidence URLs" items={urls} onChange={setUrls} placeholder="https://example.org/advisory" max={5}
        validate={(v) => (isHttpUrl(v) ? null : "Must be an http(s) URL.")} />
      <div className="flex items-center justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={onClose}>Discard</button>
        <button type="button" className="btn btn-primary" disabled={!valid || busy} onClick={submit}>
          {busy ? "Submitting…" : "Create watch"}
        </button>
      </div>
    </div>
  );
}
