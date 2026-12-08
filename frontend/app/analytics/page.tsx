"use client";

import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart3, Download } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/layout/AppShell";
import { PageHeader } from "@/components/layout/PageHeader";
import { hatsuneApi } from "@/lib/api";

export default function AnalyticsPage() {
  const [dateFilter, setDateFilter] = useState<"all" | "7d" | "24h">("all");

  const { data: summary, isLoading, isError, error } = useQuery({
    queryKey: ["analytics-summary"],
    queryFn: hatsuneApi.getAnalyticsSummary,
  });

  const filteredConfidenceTrend = useMemo(() => {
    const rows = summary?.confidence_trend ?? [];
    if (dateFilter === "all") return rows;
    const cutoff =
      Date.now() - (dateFilter === "24h" ? 86_400_000 : 7 * 86_400_000);
    return rows.filter((r) => new Date(r.created_at).getTime() >= cutoff);
  }, [summary, dateFilter]);

  const handleExport = () => {
    if (!summary) return;
    const blob = new Blob([JSON.stringify(summary, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hatsune_analytics_export.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const hasData =
    (summary?.total_predictions ?? 0) > 0 ||
    (summary?.model_history?.length ?? 0) > 0 ||
    (summary?.total_calibration_samples ?? 0) > 0;

  return (
    <AppShell>
      <PageHeader
        eyebrow="Research Telemetry"
        title="Analytics & History"
        description="Operational prediction metrics, confidence trends, signal quality history, and model evaluation logs."
        badge="Actual Recorded Telemetry"
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(["all", "7d", "24h"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setDateFilter(f)}
              className={`rounded-md px-3 py-1.5 text-xs font-mono uppercase ${
                dateFilter === f
                  ? "bg-cyan-400 text-navy-950 font-semibold"
                  : "border border-white/10 bg-navy-900 text-neuro-muted"
              }`}
            >
              {f === "all" ? "All Time" : f === "7d" ? "Last 7 Days" : "24 Hours"}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={!summary}
          className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-navy-900 px-3 py-1.5 text-xs font-mono text-neuro-white hover:border-cyan-400/40 disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export JSON</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="neuro-panel p-4">
          <span className="text-[11px] font-mono text-neuro-muted">
            TOTAL SESSIONS
          </span>
          <p className="mt-1 text-2xl font-semibold text-neuro-white">
            {summary?.total_sessions ?? 0}
          </p>
        </div>
        <div className="neuro-panel p-4">
          <span className="text-[11px] font-mono text-neuro-muted">
            TOTAL PREDICTIONS
          </span>
          <p className="mt-1 text-2xl font-semibold text-cyan-400">
            {summary?.total_predictions ?? 0}
          </p>
        </div>
        <div className="neuro-panel p-4">
          <span className="text-[11px] font-mono text-neuro-muted">
            CONFIRMED
          </span>
          <p className="mt-1 text-2xl font-semibold text-neuro-white">
            {summary?.confirmed_predictions ?? 0}
          </p>
        </div>
        <div className="neuro-panel p-4">
          <span className="text-[11px] font-mono text-neuro-muted">
            REJECTED
          </span>
          <p className="mt-1 text-2xl font-semibold text-neuro-orange">
            {summary?.rejected_predictions ?? 0}
          </p>
        </div>
        <div className="neuro-panel p-4">
          <span className="text-[11px] font-mono text-neuro-muted">
            AVG CONFIDENCE
          </span>
          <p className="mt-1 text-2xl font-semibold text-cyan-400">
            {summary?.average_confidence
              ? `${(summary.average_confidence * 100).toFixed(1)}%`
              : "—"}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="neuro-panel p-10 text-center text-xs text-neuro-muted">
          Loading analytics...
        </div>
      ) : isError ? (
        <div className="neuro-panel p-10 text-center text-xs text-neuro-orange">
          {error instanceof Error ? error.message : "Failed to load analytics."}
        </div>
      ) : !hasData ? (
        <div className="neuro-panel p-12 text-center space-y-2">
          <BarChart3 className="mx-auto h-7 w-7 text-neuro-muted" />
          <p className="text-sm font-medium text-neuro-white">
            No Recorded Telemetry Yet
          </p>
          <p className="text-xs text-neuro-muted">
            Train a model, run predictions in Live Communication, or record
            calibration samples to populate real analytics charts.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="neuro-panel p-5 space-y-3">
            <h2 className="text-sm font-semibold text-neuro-white">
              Vocabulary Usage Distribution
            </h2>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary?.vocabulary_usage ?? []}>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="word" stroke="#8996AA" fontSize={11} />
                  <YAxis stroke="#8996AA" fontSize={11} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#101827",
                      borderColor: "rgba(0,213,242,0.3)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="count" fill="#00D5F2" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="neuro-panel p-5 space-y-3">
            <h2 className="text-sm font-semibold text-neuro-white">
              Prediction Confidence Trend (%)
            </h2>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={filteredConfidenceTrend}>
                  <CartesianGrid stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="index" stroke="#8996AA" fontSize={11} />
                  <YAxis stroke="#8996AA" fontSize={11} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#101827",
                      borderColor: "rgba(0,213,242,0.3)",
                      fontSize: "12px",
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="confidence"
                    stroke="#438CFF"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
