"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowLeft, faRoute, faMagnifyingGlassChart, faTowerBroadcast, faGavel, faScaleBalanced,
  faPlay, faFlagCheckered, faBoxArchive, faRotateRight, faFileLines, faClockRotateLeft, faLink,
} from "@fortawesome/free-solid-svg-icons";
import { RouteMap } from "@/components/RouteMap";
import { AuditTimeline } from "@/components/AuditTimeline";
import { StatusChip, RiskBadge, Banner, Empty, Skeleton, Hex, ExtLink } from "@/components/ui";
import { ListInput } from "@/components/inputs";
import { useTx } from "@/components/Tx";
import { useLoader } from "@/lib/hooks";
import {
  getWatch, getWatchReports, getWatchAlerts, getAuditTrail, hasContract,
} from "@/lib/atlas";
import { hostOf, isHttpUrl } from "@/lib/format";
import type { Report } from "@/lib/types";

type Tab = "reports" | "alerts" | "audit";

export default function WatchDetailPage() {
  const id = String(useParams().id);
  const [tab, setTab] = useState<Tab>("reports");
  const { run, busy, address } = useTx();

  const watch = useLoader(() => getWatch(id), [id]);
  const reports = useLoader(() => getWatchReports(id), [id]);
  const alerts = useLoader(() => getWatchAlerts(id), [id]);
  const audit = useLoader(() => getAuditTrail(id), [id]);

  const reloadAll = () => { watch.reload(); reports.reload(); alerts.reload(); audit.reload(); };
  const w = watch.data;
  const isCreator = !!address && !!w && w.creator.toLowerCase() === address.toLowerCase();

  if (!hasContract()) return <Banner tone="warn" title="No contract configured">Set the contract address to view this watch.</Banner>;

  return (
    <div className="space-y-5">
      <Link href="/" className="inline-flex items-center gap-2 text-sm text-muted hover:text-text"><FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" /> Command map</Link>

      {watch.loading && !w ? (
        <Skeleton className="h-28" />
      ) : watch.error ? (
        <Banner tone="danger" title="Failed to load watch" action={<button className="btn btn-ghost btn-xs" onClick={watch.reload}>Retry</button>}>{watch.error}</Banner>
      ) : !w ? (
        <Empty title={`Watch #${id} not found`} hint="It may not exist on this contract." />
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-[1fr_minmax(0,380px)]">
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="label flex items-center gap-2"><FontAwesomeIcon icon={faRoute} /> Watch #{w.watchId} · {w.category}</div>
                  <h1 className="mt-1 text-2xl font-semibold tracking-tight">{w.title}</h1>
                  <div className="mt-1 text-sm text-muted">{w.regionLabel}</div>
                </div>
                <StatusChip status={w.status} kind="watch" />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                <span>Creator <Hex value={w.creator} /></span>
                <span>Alert threshold <span className="mono text-text">{w.minRiskScoreForAlert}</span></span>
                <span>Reports <span className="mono text-text">{w.reportIds.length}/{w.maxReports}</span></span>
                <span>Selected alert <span className="mono text-text">{w.selectedAlertId || "none"}</span></span>
              </div>
              {w.riskRubric.length > 0 && (
                <div className="panel p-3">
                  <div className="label">Risk rubric</div>
                  <ul className="mt-1.5 grid gap-1 text-xs text-muted sm:grid-cols-2">
                    {w.riskRubric.map((r, i) => <li key={i} className="flex gap-1.5"><span className="text-primary">▸</span>{r}</li>)}
                  </ul>
                </div>
              )}
              {w.evidenceUrls.length > 0 && (
                <div className="flex flex-wrap gap-2 text-xs">
                  {w.evidenceUrls.map((u) => <ExtLink key={u} href={u}><FontAwesomeIcon icon={faLink} className="h-2.5 w-2.5" /> {hostOf(u)}</ExtLink>)}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div className="panel p-3"><div className="mb-2 label">Route</div><RouteMap waypoints={w.routeWaypoints} height={240} /></div>
              {isCreator && (
                <div className="panel space-y-2 p-3">
                  <div className="label">Creator controls</div>
                  <div className="flex flex-wrap gap-2">
                    {w.status === "draft" && <button className="btn btn-primary btn-xs" disabled={busy} onClick={() => run("Activate watch", "activate_watch", [w.watchId]).then((h) => h && reloadAll())}><FontAwesomeIcon icon={faPlay} className="h-3 w-3" /> Activate</button>}
                    {!["draft", "resolved", "archived"].includes(w.status) && <button className="btn btn-ghost btn-xs" disabled={busy} onClick={() => run("Finalize watch", "finalize_watch", [w.watchId]).then((h) => h && reloadAll())}><FontAwesomeIcon icon={faFlagCheckered} className="h-3 w-3" /> Finalize</button>}
                    {w.status === "resolved" && <button className="btn btn-ghost btn-xs" disabled={busy} onClick={() => run("Archive watch", "archive_watch", [w.watchId]).then((h) => h && reloadAll())}><FontAwesomeIcon icon={faBoxArchive} className="h-3 w-3" /> Archive</button>}
                  </div>
                  {w.status === "draft" && <p className="text-[11px] text-muted">Activate to let analysts submit reports.</p>}
                </div>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center justify-between border-b border-line">
            <div className="flex gap-1">
              {([["reports", faFileLines, reports.data?.length ?? 0], ["alerts", faTowerBroadcast, alerts.data?.length ?? 0], ["audit", faClockRotateLeft, audit.data?.length ?? 0]] as const).map(([t, icon, n]) => (
                <button key={t} type="button" onClick={() => setTab(t)} className={`-mb-px flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium capitalize ${tab === t ? "border-primary text-primary" : "border-transparent text-muted hover:text-text"}`}>
                  <FontAwesomeIcon icon={icon} className="h-3.5 w-3.5" /> {t} <span className="mono text-xs opacity-70">{n}</span>
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-ghost btn-xs" onClick={reloadAll}><FontAwesomeIcon icon={faRotateRight} className="h-3 w-3" /> Refresh</button>
          </div>

          {tab === "reports" && <ReportsTab watchId={id} reports={reports.data} loading={reports.loading} error={reports.error} reload={reports.reload} onAction={reloadAll} run={run} busy={busy} threshold={w.minRiskScoreForAlert} />}
          {tab === "alerts" && (
            alerts.loading && !alerts.data ? <Skeleton className="h-24" /> :
            (alerts.data?.length ?? 0) === 0 ? <Empty icon={faTowerBroadcast} title="No alerts published" hint="Alerts appear when an assessed report meets the alert threshold." /> :
            <div className="grid gap-3 sm:grid-cols-2">
              {alerts.data!.map((a) => (
                <div key={a.alertId} className="panel space-y-2 p-3.5">
                  <div className="flex items-center justify-between"><span className="text-sm font-semibold">Alert #{a.alertId}</span><RiskBadge level={a.riskLevel} /></div>
                  <p className="text-sm text-muted">{a.summary}</p>
                  <div className="flex items-center justify-between text-xs text-muted"><span>report #{a.reportId}</span><StatusChip status={a.status} kind="dispute" /></div>
                  <div className="text-xs text-muted">by <Hex value={a.publisher} /></div>
                </div>
              ))}
            </div>
          )}
          {tab === "audit" && (
            audit.loading && !audit.data ? <Skeleton className="h-40" /> :
            (audit.data?.length ?? 0) === 0 ? <Empty icon={faClockRotateLeft} title="No audit records" /> :
            <div className="panel p-4"><AuditTimeline records={audit.data!} /></div>
          )}
        </>
      )}
    </div>
  );
}

/* ── reports tab with per-report actions ── */
function ReportsTab({
  watchId, reports, loading, error, reload, onAction, run, busy, threshold,
}: {
  watchId: string; reports?: Report[]; loading: boolean; error: string | null; reload: () => void;
  onAction: () => void; run: ReturnType<typeof useTx>["run"]; busy: boolean; threshold: number;
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [mode, setMode] = useState<"challenge" | "appeal" | null>(null);
  const [reason, setReason] = useState("");
  const [urls, setUrls] = useState<string[]>([]);

  if (loading && !reports) return <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20" />)}</div>;
  if (error) return <Banner tone="danger" title="Failed to load reports" action={<button className="btn btn-ghost btn-xs" onClick={reload}>Retry</button>}>{error}</Banner>;
  if (!reports || reports.length === 0) return <Empty icon={faFileLines} title="No reports yet" hint="Submit a risk report from the Submit page." />;

  const canPublish = (r: Report) => ["assessed", "accepted", "flagged", "finalized"].includes(r.status) && (r.verdict === "alert" || ["high", "critical"].includes(r.riskLevel) || r.riskScore >= threshold);

  const startDispute = (rid: string, m: "challenge" | "appeal") => { setOpenId(rid); setMode(m); setReason(""); setUrls([]); };
  const submitDispute = async (r: Report) => {
    const fn = mode === "challenge" ? "challenge_report" : "file_appeal";
    const label = mode === "challenge" ? "Challenge report" : "File appeal";
    const h = await run(label, fn, [watchId, r.reportId, reason.trim(), urls]);
    if (h) { setOpenId(null); setMode(null); onAction(); }
  };

  return (
    <div className="space-y-3">
      {reports.map((r) => (
        <div key={r.reportId} className="panel p-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">Report #{r.reportId}</span>
                <StatusChip status={r.status} kind="report" />
                <RiskBadge level={r.riskLevel} score={r.riskScore} />
              </div>
              <p className="mt-1 line-clamp-2 text-sm text-muted">{r.reportSummary}</p>
              <div className="mt-1 text-xs text-muted">analyst <Hex value={r.analyst} /></div>
            </div>
          </div>

          {(r.keyFindings.length > 0 || r.recommendedActions.length > 0) && (
            <div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
              {r.keyFindings.length > 0 && <div><div className="label">Key findings</div><ul className="mt-1 list-disc pl-4 text-muted">{r.keyFindings.slice(0, 4).map((f, i) => <li key={i}>{f}</li>)}</ul></div>}
              {r.recommendedActions.length > 0 && <div><div className="label">Recommended actions</div><ul className="mt-1 list-disc pl-4 text-muted">{r.recommendedActions.slice(0, 4).map((f, i) => <li key={i}>{f}</li>)}</ul></div>}
            </div>
          )}
          {r.evidenceUrls.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2 text-xs">{r.evidenceUrls.map((u) => <ExtLink key={u} href={u}>{hostOf(u)}</ExtLink>)}</div>
          )}

          <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
            {["submitted", "flagged"].includes(r.status) && <button className="btn btn-primary btn-xs" disabled={busy} onClick={() => run("Assess report", "assess_report", [watchId, r.reportId]).then((h) => h && onAction())}><FontAwesomeIcon icon={faMagnifyingGlassChart} className="h-3 w-3" /> Run AI assessment</button>}
            {canPublish(r) && <button className="btn btn-warn btn-xs" disabled={busy} onClick={() => run("Publish alert", "publish_alert", [watchId, r.reportId]).then((h) => h && onAction())}><FontAwesomeIcon icon={faTowerBroadcast} className="h-3 w-3" /> Publish alert</button>}
            {["assessed", "accepted", "flagged", "rejected", "finalized"].includes(r.status) && <button className="btn btn-ghost btn-xs" disabled={busy} onClick={() => startDispute(r.reportId, "challenge")}><FontAwesomeIcon icon={faGavel} className="h-3 w-3" /> Challenge</button>}
            {["rejected", "flagged", "challenged"].includes(r.status) && <button className="btn btn-ghost btn-xs" disabled={busy} onClick={() => startDispute(r.reportId, "appeal")}><FontAwesomeIcon icon={faScaleBalanced} className="h-3 w-3" /> Appeal</button>}
          </div>

          {openId === r.reportId && mode && (
            <div className="mt-3 space-y-3 rounded-md border border-line bg-surface/50 p-3">
              <div className="text-sm font-semibold capitalize">{mode} report #{r.reportId}</div>
              <label className="block"><span className="label">Reason</span><textarea className="field mt-1.5 min-h-[72px]" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={mode === "challenge" ? "Why is this assessment wrong?" : "Why should this be reconsidered?"} /></label>
              <ListInput label="Evidence URLs" items={urls} onChange={setUrls} placeholder="https://source.example/report" max={6} validate={(v) => (isHttpUrl(v) ? null : "Must be an http(s) URL.")} />
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost btn-xs" onClick={() => { setOpenId(null); setMode(null); }}>Cancel</button>
                <button className="btn btn-primary btn-xs" disabled={busy || !reason.trim()} onClick={() => submitDispute(r)}>{busy ? "Submitting…" : `Submit ${mode}`}</button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
