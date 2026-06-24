import { AppLayout } from "@/components/layout/app-layout";
import {
  useGetInsights,
  useGetTaskSummary,
} from "@workspace/api-client-react";
import {
  Loader2,
  TrendingUp,
  TrendingDown,
  Minus,
  Lightbulb,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";

function TrendIcon({ trend }: { trend: string }) {
  if (trend === "improving") return <TrendingUp className="h-4 w-4 text-success" strokeWidth={2} />;
  if (trend === "declining") return <TrendingDown className="h-4 w-4 text-destructive" strokeWidth={2} />;
  return <Minus className="h-4 w-4 text-muted-foreground" />;
}

function ScoreRing({ score }: { score: number }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const strokeColor =
    score >= 75
      ? "hsl(152 36% 42%)"
      : score >= 50
      ? "hsl(38 66% 52%)"
      : "hsl(0 52% 48%)";

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="132" height="132" className="-rotate-90" aria-hidden>
        <circle
          cx="66"
          cy="66"
          r={radius}
          stroke="hsl(220 10% 15%)"
          strokeWidth="7"
          fill="none"
        />
        <circle
          cx="66"
          cy="66"
          r={radius}
          stroke={strokeColor}
          strokeWidth="7"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.9s cubic-bezier(0.4, 0, 0.2, 1)" }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-2xl font-semibold tabular-nums">{score}</div>
        <div className="text-xs text-muted-foreground mt-0.5">/ 100</div>
      </div>
    </div>
  );
}

export default function Insights() {
  const { data: insights, isLoading: loadingInsights } = useGetInsights();
  const { data: summary, isLoading: loadingSummary } = useGetTaskSummary();

  const isLoading = loadingInsights || loadingSummary;

  return (
    <AppLayout>
      <div className="space-y-6">

        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Insights</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Your productivity at a glance
          </p>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-3">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Generating insights...</p>
          </div>
        ) : (
          <div className="space-y-4">

            {/* Score hero */}
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <ScoreRing score={insights?.productivityScore ?? 0} />
                <div className="flex-1 text-center sm:text-left">
                  <p className="text-xs text-muted-foreground uppercase tracking-widest mb-1.5">
                    Productivity score
                  </p>
                  <div className="flex items-center justify-center sm:justify-start gap-2 mb-3">
                    <TrendIcon trend={insights?.weeklyTrend ?? "stable"} />
                    <span className={`text-sm font-medium capitalize ${
                      insights?.weeklyTrend === "improving"
                        ? "text-success"
                        : insights?.weeklyTrend === "declining"
                        ? "text-destructive"
                        : "text-muted-foreground"
                    }`}>
                      {insights?.weeklyTrend ?? "Stable"}
                    </span>
                    <span className="text-muted-foreground text-sm">this week</span>
                  </div>
                  {insights?.aiSummary && (
                    <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
                      {insights.aiSummary}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-xl border border-border bg-card px-4 py-4">
                <div className="text-2xl font-semibold tabular-nums text-success">
                  {insights?.completedThisWeek ?? 0}
                </div>
                <div className="text-xs text-muted-foreground mt-1">Done this week</div>
              </div>
              <div className="rounded-xl border border-border bg-card px-4 py-4">
                <div className="text-2xl font-semibold tabular-nums">
                  {summary?.total ?? 0}
                </div>
                <div className="text-xs text-muted-foreground mt-1">Total tasks</div>
              </div>
              <div className="rounded-xl border border-border bg-card px-4 py-4">
                <div className="text-2xl font-semibold tabular-nums">
                  {summary?.completionRate ?? 0}%
                </div>
                <div className="text-xs text-muted-foreground mt-1">Completion rate</div>
              </div>
              <div className="rounded-xl border border-border bg-card px-4 py-4">
                <div className="text-lg font-semibold">
                  {insights?.averageCompletionTime ?? "—"}
                </div>
                <div className="text-xs text-muted-foreground mt-1">Avg. completion</div>
              </div>
            </div>

            {/* Progress bar */}
            <div className="rounded-xl border border-border bg-card px-5 py-4">
              <div className="flex justify-between text-sm mb-3">
                <span className="text-muted-foreground">Overall progress</span>
                <span className="font-medium tabular-nums">
                  {summary?.completed ?? 0} / {summary?.total ?? 0}
                </span>
              </div>
              <Progress value={summary?.completionRate ?? 0} className="h-1.5" />
              <div className="flex gap-6 mt-4 pt-4 border-t border-border">
                <div>
                  <div className="text-sm font-semibold text-success tabular-nums">
                    {summary?.completed ?? 0}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">Done</div>
                </div>
                <div>
                  <div className="text-sm font-semibold tabular-nums">
                    {summary?.pending ?? 0}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">Pending</div>
                </div>
                <div>
                  <div className={`text-sm font-semibold tabular-nums ${
                    (summary?.overdue ?? 0) > 0 ? "text-destructive" : ""
                  }`}>
                    {summary?.overdue ?? 0}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">Overdue</div>
                </div>
                <div className="ml-auto">
                  <div className="text-sm font-semibold capitalize">
                    {insights?.consistency ?? "—"}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">Consistency</div>
                </div>
              </div>
            </div>

            {/* Suggestions */}
            {insights?.suggestions?.length ? (
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                  <p className="text-sm font-medium">Suggestions</p>
                </div>
                <div className="space-y-3">
                  {insights.suggestions.map((s, i) => (
                    <div key={i} className="flex gap-3">
                      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-foreground/8 text-muted-foreground text-xs flex items-center justify-center font-medium mt-0.5">
                        {i + 1}
                      </span>
                      <p className="text-sm text-muted-foreground leading-relaxed">{s}</p>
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
