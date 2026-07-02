"use client";

import { useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFilePen, faRoute, faCircleCheck, faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { RouteMap } from "@/components/RouteMap";
import { StatusChip, Banner, Empty, Skeleton } from "@/components/ui";
import { ListInput } from "@/components/inputs";
import { useTx } from "@/components/Tx";
import { useLoader } from "@/lib/hooks";
import { getActiveWatches, hasContract } from "@/lib/atlas";
import { isHttpUrl } from "@/lib/format";

export default function SubmitPage() {
  const { run, busy, connected, wrongNetwork } = useTx();
  const watches = useLoader(() => getActiveWatches(60), []);
  const [watchId, setWatchId] = useState<string>("");
  const [summary, setSummary] = useState("");
  const [urls, setUrls] = useState<string[]>([]);
  const [lastReport, setLastReport] = useState<string | null>(null);

  const list = watches.data ?? [];
  const selected = list.find((w) => w.watchId === watchId);
  const valid = !!selected && summary.trim().length > 0 && urls.length > 0;

  const submit = async () => {
    if (!selected) return;
    const h = await run("Submit report", "submit_risk_report", [selected.watchId, summary.trim(), urls]);
    if (h) { setLastReport(selected.watchId); setSummary(""); setUrls([]); watches.reload(); }
  };

  if (!hasContract()) return <Banner tone="warn" title="No contract configured">Set the contract address to submit reports.</Banner>;

  return (
    <div className="space-y-5">
      <div>
        <div className="label flex items-center gap-2"><FontAwesomeIcon icon={faFilePen} /> Analyst intake</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Submit a risk report</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">Provide evidence for an active watch. The AI validator reads each source live before assigning a verdict and risk score.</p>
      </div>

      {!connected && <Banner tone="warn" title="Connect a wallet">Connect your wallet to submit a report.</Banner>}
      {connected && wrongNetwork && <Banner tone="warn" title="Wrong network">Switch to GenLayer Studionet - we’ll prompt on submit.</Banner>}
      {lastReport && <Banner tone="ok" title="Report submitted" action={<Link className="btn btn-ghost btn-xs" href={`/watch/${lastReport}`}>Open watch <FontAwesomeIcon icon={faArrowRight} className="h-3 w-3" /></Link>}>It now awaits AI assessment on watch #{lastReport}.</Banner>}

      <div className="grid gap-5 lg:grid-cols-[1fr_minmax(0,380px)]">
        <div className="panel space-y-4 p-4">
          <div>
            <span className="label">Target watch</span>
            {watches.loading && !watches.data ? <Skeleton className="mt-1.5 h-10" /> :
              watches.error ? <Banner tone="danger" title="Failed to load watches" action={<button className="btn btn-ghost btn-xs" onClick={watches.reload}>Retry</button>}>{watches.error}</Banner> :
              list.length === 0 ? <div className="mt-1.5"><Empty title="No active watches" hint="A creator must activate a watch before reports can be submitted." /></div> :
              <select className="field mt-1.5" value={watchId} onChange={(e) => setWatchId(e.target.value)}>
                <option value="">Select a watch…</option>
                {list.map((w) => <option key={w.watchId} value={w.watchId}>#{w.watchId} - {w.title} ({w.regionLabel})</option>)}
              </select>}
          </div>

          <label className="block">
            <span className="label">Report summary</span>
            <textarea className="field mt-1.5 min-h-[120px]" value={summary} onChange={(e) => setSummary(e.target.value)} maxLength={2000} placeholder="Summarize the observed risk and what the evidence shows…" />
            <span className="mt-1 block text-right text-[11px] text-muted">{summary.length}/2000</span>
          </label>

          <ListInput label="Evidence URLs (required)" items={urls} onChange={setUrls} placeholder="https://maritime-advisory.example/2024" max={6} validate={(v) => (isHttpUrl(v) ? null : "Must be an http(s) URL.")} />

          <div className="flex items-center justify-between">
            <span className="text-xs text-muted">{valid ? <span className="inline-flex items-center gap-1 text-safe"><FontAwesomeIcon icon={faCircleCheck} className="h-3 w-3" /> Ready</span> : "Select a watch, add a summary and at least one URL."}</span>
            <button type="button" className="btn btn-primary" disabled={!valid || busy} onClick={submit}>{busy ? "Submitting…" : "Submit report"}</button>
          </div>
        </div>

        <div className="space-y-3">
          {selected ? (
            <>
              <div className="panel p-3"><div className="mb-2 flex items-center justify-between"><span className="label">Route preview</span><StatusChip status={selected.status} kind="watch" /></div><RouteMap waypoints={selected.routeWaypoints} height={220} /></div>
              <div className="panel space-y-2 p-4">
                <div className="text-sm font-semibold">{selected.title}</div>
                <div className="text-xs text-muted">{selected.category} · {selected.regionLabel}</div>
                <div className="label mt-1">Risk rubric</div>
                <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted">{selected.riskRubric.slice(0, 5).map((r, i) => <li key={i}>{r}</li>)}</ul>
              </div>
            </>
          ) : (
            <div className="panel"><Empty icon={faRoute} title="Pick a watch" hint="Select a watch to preview its route and rubric." /></div>
          )}
        </div>
      </div>
    </div>
  );
}
