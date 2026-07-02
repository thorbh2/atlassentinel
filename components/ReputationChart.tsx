"use client";

import { useEffect, useRef } from "react";
import * as d3 from "d3";
import type { Profile } from "@/lib/types";

/** D3 horizontal bar chart of an analyst's on-chain activity counters. */
export function ReputationChart({ profile }: { profile: Profile }) {
  const ref = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const data = [
      { k: "Accepted", v: profile.reportsAccepted, c: "#22C55E" },
      { k: "Rejected", v: profile.reportsRejected, c: "#EF4444" },
      { k: "Alerts", v: profile.alertsPublished, c: "#2DD4BF" },
      { k: "Challenges won", v: profile.challengesWon, c: "#22C55E" },
      { k: "Challenges lost", v: profile.challengesLost, c: "#F59E0B" },
      { k: "Appeals won", v: profile.appealsWon, c: "#22C55E" },
      { k: "Appeals lost", v: profile.appealsLost, c: "#F59E0B" },
    ];
    const W = 460, rowH = 30, M = { top: 6, right: 36, bottom: 6, left: 116 };
    const H = M.top + M.bottom + data.length * rowH;
    const svg = d3.select(el).attr("viewBox", `0 0 ${W} ${H}`).attr("width", "100%").attr("height", H);
    svg.selectAll("*").remove();

    const max = Math.max(1, d3.max(data, (d) => d.v) ?? 1);
    const x = d3.scaleLinear().domain([0, max]).range([0, W - M.left - M.right]);
    const y = d3.scaleBand<string>().domain(data.map((d) => d.k)).range([M.top, H - M.bottom]).padding(0.32);
    const g = svg.append("g").attr("transform", `translate(${M.left},0)`);

    g.selectAll("line.track").data(data).join("line")
      .attr("x1", 0).attr("x2", x(max)).attr("y1", (d) => (y(d.k) ?? 0) + y.bandwidth() / 2).attr("y2", (d) => (y(d.k) ?? 0) + y.bandwidth() / 2)
      .attr("stroke", "#284048").attr("stroke-width", 1).attr("opacity", 0.5);

    g.selectAll("rect.bar").data(data).join("rect")
      .attr("x", 0).attr("y", (d) => y(d.k) ?? 0).attr("height", y.bandwidth()).attr("rx", 3)
      .attr("fill", (d) => d.c).attr("opacity", 0.85)
      .attr("width", 0).transition().duration(500).attr("width", (d) => Math.max(d.v > 0 ? 3 : 0, x(d.v)));

    svg.append("g").selectAll("text.lbl").data(data).join("text")
      .attr("x", M.left - 10).attr("y", (d) => (y(d.k) ?? 0) + y.bandwidth() / 2 + 4).attr("text-anchor", "end")
      .attr("fill", "#8FA3A0").attr("font-size", 11).text((d) => d.k);

    g.selectAll("text.val").data(data).join("text")
      .attr("x", (d) => x(d.v) + 6).attr("y", (d) => (y(d.k) ?? 0) + y.bandwidth() / 2 + 4)
      .attr("fill", "#EAF2F1").attr("font-size", 11).attr("font-family", "ui-monospace, monospace").text((d) => d.v);
  }, [profile]);

  return <svg ref={ref} role="img" aria-label="Activity breakdown" />;
}
