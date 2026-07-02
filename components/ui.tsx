"use client";

import { useState, type ReactNode } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCopy, faCheck, faArrowUpRightFromSquare, faCircleInfo, faTriangleExclamation,
  faCircleExclamation, faCircleCheck, faInbox,
} from "@fortawesome/free-solid-svg-icons";
import { truncateHex, explorerTx, explorerAddr, explorerContract } from "@/lib/format";

/* ── status palettes ── */
const WATCH: Record<string, string> = {
  draft: "border-line text-muted bg-surface",
  active: "border-primary/50 text-primary bg-primary/10",
  assessing: "border-primary/50 text-primary bg-primary/10",
  alerting: "border-warning/50 text-warning bg-warning/10",
  challenged: "border-warning/50 text-warning bg-warning/10",
  appealed: "border-warning/50 text-warning bg-warning/10",
  resolved: "border-safe/50 text-safe bg-safe/10",
  archived: "border-line text-muted bg-surface",
};
const REPORT: Record<string, string> = {
  submitted: "border-line text-muted bg-surface",
  assessed: "border-primary/50 text-primary bg-primary/10",
  accepted: "border-safe/50 text-safe bg-safe/10",
  flagged: "border-warning/50 text-warning bg-warning/10",
  rejected: "border-danger/50 text-danger bg-danger/10",
  challenged: "border-warning/50 text-warning bg-warning/10",
  appealed: "border-warning/50 text-warning bg-warning/10",
  finalized: "border-safe/50 text-safe bg-safe/10",
};
const DISPUTE: Record<string, string> = {
  open: "border-warning/50 text-warning bg-warning/10",
  upheld: "border-safe/50 text-safe bg-safe/10",
  dismissed: "border-muted/40 text-muted bg-surface",
  accepted: "border-safe/50 text-safe bg-safe/10",
  denied: "border-danger/50 text-danger bg-danger/10",
  published: "border-primary/50 text-primary bg-primary/10",
  retired: "border-line text-muted bg-surface",
};
const RISK: Record<string, string> = {
  low: "border-safe/50 text-safe bg-safe/10",
  medium: "border-primary/50 text-primary bg-primary/10",
  high: "border-warning/50 text-warning bg-warning/10",
  critical: "border-danger/50 text-danger bg-danger/10",
};

export function StatusChip({ status, kind }: { status: string; kind: "watch" | "report" | "dispute" }) {
  const map = kind === "watch" ? WATCH : kind === "report" ? REPORT : DISPUTE;
  const cls = map[status] ?? "border-line text-muted bg-surface";
  return <span className={`chip ${cls}`}>{status || "-"}</span>;
}

export function RiskBadge({ level, score }: { level?: string; score?: number }) {
  const cls = RISK[level ?? ""] ?? "border-line text-muted bg-surface";
  return (
    <span className={`chip ${cls}`}>
      {level || "unrated"}
      {typeof score === "number" && score > 0 ? <span className="mono opacity-80">· {score}</span> : null}
    </span>
  );
}

export function Copy({ value, className = "" }: { value: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label="Copy"
      className={`inline-grid h-6 w-6 place-items-center rounded text-muted transition-colors hover:bg-surface hover:text-text ${className}`}
      onClick={async () => {
        try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1200); } catch {}
      }}
    >
      <FontAwesomeIcon icon={done ? faCheck : faCopy} className={`h-3 w-3 ${done ? "text-safe" : ""}`} />
    </button>
  );
}

export function Hex({ value, kind = "address", lead = 6, tail = 4 }: { value: string; kind?: "address" | "contract" | "tx"; lead?: number; tail?: number }) {
  if (!value) return <span className="text-muted">-</span>;
  const href = kind === "tx" ? explorerTx(value) : kind === "contract" ? explorerContract(value) : explorerAddr(value);
  return (
    <span className="inline-flex items-center gap-1">
      <a href={href} target="_blank" rel="noreferrer" className="mono text-xs text-text/90 underline-offset-2 hover:text-primary hover:underline" title={value}>
        {truncateHex(value, lead, tail)}
      </a>
      <Copy value={value} />
    </span>
  );
}

export function ExtLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
      {children}
      <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="h-2.5 w-2.5" />
    </a>
  );
}

type Tone = "info" | "warn" | "danger" | "ok";
const TONE: Record<Tone, { c: string; i: typeof faCircleInfo }> = {
  info: { c: "border-primary/40 bg-primary/5 text-text", i: faCircleInfo },
  warn: { c: "border-warning/40 bg-warning/5 text-text", i: faTriangleExclamation },
  danger: { c: "border-danger/40 bg-danger/5 text-text", i: faCircleExclamation },
  ok: { c: "border-safe/40 bg-safe/5 text-text", i: faCircleCheck },
};
export function Banner({ tone = "info", title, children, action }: { tone?: Tone; title?: string; children?: ReactNode; action?: ReactNode }) {
  const t = TONE[tone];
  return (
    <div className={`flex items-start gap-3 rounded-md border p-3 text-sm ${t.c}`}>
      <FontAwesomeIcon icon={t.i} className={`mt-0.5 h-4 w-4 ${tone === "warn" ? "text-warning" : tone === "danger" ? "text-danger" : tone === "ok" ? "text-safe" : "text-primary"}`} />
      <div className="flex-1">
        {title && <div className="font-semibold">{title}</div>}
        {children && <div className="text-muted">{children}</div>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ icon, title, hint }: { icon?: typeof faInbox; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-md border border-dashed border-line bg-surface/40 px-6 py-12 text-center">
      <FontAwesomeIcon icon={icon ?? faInbox} className="h-6 w-6 text-muted/60" />
      <div className="text-sm font-semibold text-text">{title}</div>
      {hint && <div className="max-w-sm text-xs text-muted">{hint}</div>}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse2 rounded bg-line/40 ${className}`} />;
}

export function Stat({ label, value, tone }: { label: string; value: ReactNode; tone?: "primary" | "warning" | "danger" | "safe" }) {
  const c = tone === "warning" ? "text-warning" : tone === "danger" ? "text-danger" : tone === "safe" ? "text-safe" : tone === "primary" ? "text-primary" : "text-text";
  return (
    <div className="panel p-3.5">
      <div className="label">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${c}`}>{value}</div>
    </div>
  );
}
