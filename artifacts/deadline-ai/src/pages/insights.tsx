import { AppLayout } from "@/components/layout/app-layout";
import { useGetInsights, useGetTaskSummary } from "@workspace/api-client-react";
import { Loader2, TrendingUp, TrendingDown, Minus, Lightbulb } from "lucide-react";
import { Progress } from "@/components/ui/progress";

function TrendIcon({ trend }: { trend: string }) {
  if (trend === "improving")
    return <TrendingUp className="h-3.5 w-3.5 text-success" strokeWidth={2} />;
  if (trend === "declining")
    return <TrendingDown className="h-3.5 w-3.5 text-destructive" strokeWidth={2} />;
  return <Minus className="h-3.5 w-3.5 text-muted-foreground/50" />;
}

function ScoreRing({ score }: { score: number }) {
  const r = 52;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const stroke =
    score >= 75 ? "hsl(152 40% 35%)" :
    score >= 50 ? "hsl(35 75% 42%)"  :
                  "hsl(0 58% 40%)";

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="128" height="128" className="-rotate-90" aria-hidden>
        {/* Track — warm ash tone to match light theme */}
        <circle cx="64" cy="64" r={r} stroke="hsl(40 6% 82%)" strokeWidth="5" fill="none" />
        <circle
          cx="64" cy="64" r={r}
          stroke={stroke}
          strokeWidth="5" fill="none"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.4, 0, 0.2, 1)" }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-[26px] font-normal tabular-nums leading-none text-foreground">{score}</div>
        <div className="text-[10px] text-muted-foreground/50 mt-0.5">/100</div>
      </div>
    </div>
  );
}

export default function Insights() {
  const { data: insights, isLoading: loadingInsights } = useGetInsights();
  const { data: summary, isLoading: loadingSummary }   = useGetTaskSummary();
  const isLoading = loadingInsights || loadingSummary;

  const trendColor =
    insights?.weeklyTrend === "improving" ? "text-success"     :
    insights?.weeklyTrend === "declining" ? "text-destructive" :
    "text-muted-foreground/60";

  return (
    <AppLayout>
      <div className="space-y-7">

        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground/60 mb-2">
            Analytics
          </p>
          <h1 className="text-[26px] font-medium tracking-tight text-foreground">Insights</h1>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-28 gap-3">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground/35" />
            <p className="text-[13px] text-muted-foreground/55">Generating insights...</p>
          </div>
        ) : (
          <div className="space-y-3">

            {/* Score hero */}
            <div className="surface-elevated rounded-2xl p-7">
              <div className="flex flex-col sm:flex-row items-center gap-8">
                <ScoreRing score={insights?.productivityScore ?? 0} />
                <div className="flex-1 text-center sm:text-left">
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/55 mb-3">
                    Productivity score
                  </p>
                  <div className="flex items-center justify-center sm:justify-start gap-2 mb-3">
                    <TrendIcon trend={insights?.weeklyTrend ?? "stable"} />
                    <span className={`text-[14px] font-semibold capitalize ${trendColor}`}>
                      {insights?.weeklyTrend ?? "Stable"}
                    </span>
                    <span className="text-[13px] text-muted-foreground/50">this week</span>
                  </div>
                  {insights?.aiSummary && (
                    <p className="text-[13px] text-muted-foreground leading-relaxed max-w-xs">
                      {insights.aiSummary}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: "Done this week",   value: insights?.completedThisWeek ?? 0,           accent: "text-success" },
                { label: "Total tasks",      value: summary?.total ?? 0,                         accent: "text-foreground/85" },
                { label: "Completion rate",  value: `${summary?.completionRate ?? 0}%`,           accent: "text-foreground/85" },
                { label: "Avg. completion",  value: insights?.averageCompletionTime ?? "—",       accent: "text-foreground/85", small: true },
              ].map((s) => (
                <div key={s.label} className="surface-elevated rounded-xl px-5 py-5">
                  <div className={`${s.small ? "text-[18px]" : "text-[24px]"} font-normal tabular-nums leading-tight ${s.accent}`}>
                    {s.value}
                  </div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/50 mt-2.5">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>

            {/* Progress */}
            <div className="surface-elevated rounded-xl px-7 py-6">
              <div className="flex justify-between items-center mb-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/55">
                  Overall progress
                </p>
                <span className="text-[12px] font-semibold text-muted-foreground/60 tabular-nums">
                  {summary?.completed ?? 0} / {summary?.total ?? 0}
                </span>
              </div>
              <Progress value={summary?.completionRate ?? 0} className="h-[2px]" />
              <div className="flex gap-8 mt-5 pt-5 border-t border-border/50">
                {[
                  { label: "Done",    value: summary?.completed ?? 0, color: "text-success" },
                  { label: "Pending", value: summary?.pending ?? 0,   color: "text-foreground/80" },
                  { label: "Overdue", value: summary?.overdue ?? 0,   color: (summary?.overdue ?? 0) > 0 ? "text-destructive" : "text-foreground/80" },
                ].map((s) => (
                  <div key={s.label}>
                    <div className={`text-[18px] font-normal tabular-nums ${s.color}`}>{s.value}</div>
                    <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/45 mt-1">{s.label}</div>
                  </div>
                ))}
                <div className="ml-auto text-right">
                  <div className="text-[14px] font-semibold capitalize text-foreground/80">{insights?.consistency ?? "—"}</div>
                  <div className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground/45 mt-1">Consistency</div>
                </div>
              </div>
            </div>

            {/* Suggestions */}
            {insights?.suggestions?.length ? (
              <div className="surface-elevated rounded-xl p-6">
                <div className="flex items-center gap-2 mb-5">
                  <Lightbulb className="h-3.5 w-3.5 text-muted-foreground/40" strokeWidth={1.75} />
                  <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground/55">
                    Suggestions
                  </p>
                </div>
                <div className="space-y-4">
                  {insights.suggestions.map((s, i) => (
                    <div key={i} className="flex gap-4">
                      <span className="flex-shrink-0 w-5 h-5 rounded-full border border-border text-[10px] font-semibold text-muted-foreground/45 flex items-center justify-center mt-[1px]">
                        {i + 1}
                      </span>
                      <p className="text-[13px] text-muted-foreground leading-relaxed">{s}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

          </div>
        )}
      </div>
    </AppLayout>
  );
}
