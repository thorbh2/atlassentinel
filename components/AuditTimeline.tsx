"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPlus, faPlay, faFileLines, faMagnifyingGlassChart, faTowerBroadcast,
  faGavel, faScaleBalanced, faFlagCheckered, faBoxArchive, faCircleDot,
} from "@fortawesome/free-solid-svg-icons";
import type { AuditRecord } from "@/lib/types";
import { Hex } from "./ui";

const ICON: Record<string, typeof faPlus> = {
  create_watch: faPlus,
  activate_watch: faPlay,
  submit_risk_report: faFileLines,
  assess_report: faMagnifyingGlassChart,
  publish_alert: faTowerBroadcast,
  challenge_report: faGavel,
  resolve_challenge: faGavel,
  file_appeal: faScaleBalanced,
  resolve_appeal: faScaleBalanced,
  finalize_watch: faFlagCheckered,
  archive_watch: faBoxArchive,
};

export function AuditTimeline({ records }: { records: AuditRecord[] }) {
  const sorted = [...records].sort((a, b) => Number(a.at) - Number(b.at));
  return (
    <ol className="relative ml-2 space-y-4 border-l border-line pl-5">
      {sorted.map((r) => (
        <li key={r.auditId} className="relative">
          <span className="absolute -left-[27px] grid h-5 w-5 place-items-center rounded-full border border-line bg-surface text-primary">
            <FontAwesomeIcon icon={ICON[r.action] ?? faCircleDot} className="h-2.5 w-2.5" />
          </span>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-sm font-semibold text-text">{r.action.replace(/_/g, " ")}</span>
            <span className="chip border-line bg-surface text-muted">{r.statusAfter}</span>
            <span className="mono text-[11px] text-muted">tick {r.at}</span>
          </div>
          {r.summary && <div className="mt-0.5 text-xs text-muted">{r.summary}</div>}
          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted">
            by <Hex value={r.actor} lead={6} tail={4} />
            {r.reportId && <span>· report #{r.reportId}</span>}
            {r.alertId && <span>· alert #{r.alertId}</span>}
            {r.challengeId && <span>· challenge #{r.challengeId}</span>}
            {r.appealId && <span>· appeal #{r.appealId}</span>}
          </div>
        </li>
      ))}
    </ol>
  );
}
