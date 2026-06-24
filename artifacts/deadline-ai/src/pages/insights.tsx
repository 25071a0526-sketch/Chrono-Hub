import { AppLayout } from "@/components/layout/app-layout";
import {
  useGetInsights,
  useGetTaskSummary,
} from "@workspace/api-client-react";
import {
  BarChart2,
  Loader2,
  TrendingUp,
  TrendingDown,
  Minus,
  CheckCircle2,
  Lightbulb,
  Brain,
  Target,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";

function TrendIcon({ trend }: { trend: string }) {
  if (trend === "improving") return <TrendingUp className="h-4 w-4 text-success" />;
  if (trend === "declining") return <TrendingDown className="h-4 w-4 text-destructive" />;
  return <Minus className="h-4 w-4 text-muted-foreground" />;
}

function TrendLabel({ trend }: { trend: string }) {
  const colors: Record<string, string> = {
    improving: "text-success",
    declining: "text-destructive",
    stable: "text-muted-foreground",
  };
  return (
    <span className={`capitalize font-medium ${colors[trend] ?? "text-muted-foreground"}`}>
      {trend}
    </span>
  );
}

function ScoreRing({ score }: { score: number }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color =
    score >= 75 ? "#4ade80" : score >= 50 ? "#f59e0b" : "#ef4444";

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="140" height="140" className="-rotate-90">
        <circle
          cx="70"
          cy="70"
          r={radius}
          stroke="currentColor"
          strokeWidth="8"
          fill="none"
          className="text-border"
        />
        <circle
          cx="70"
          cy="70"
          r={radius}
          stroke={color}
          strokeWidth="8"
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      <div className="absolute text-center">
        <div className="text-3xl font-bold">{score}</div>
        <div className="text-xs text-muted-foreground">/ 100</div>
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
          <h1 className="text-2xl font-bold tracking-tight">Insights</h1>
          <p className="text-muted-foreground text-sm mt-1">
            AI-powered productivity analysis
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="text-center">
              <Loader2 className="h-7 w-7 animate-spin text-primary mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">Generating your insights...</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Hero: Productivity Score */}
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <ScoreRing score={insights?.productivityScore ?? 0} />
                <div className="flex-1 text-center sm:text-left">
                  <h2 className="text-lg font-semibold mb-1">Productivity Score</h2>
                  <div className="flex items-center justify-center sm:justify-start gap-2 mb-2">
                    <TrendIcon trend={insights?.weeklyTrend ?? "stable"} />
                    <TrendLabel trend={insights?.weeklyTrend ?? "stable"} />
                    <span className="text-muted-foreground text-sm">this week</span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed max-w-sm">
                    {insights?.aiSummary}
                  </p>
                </div>
              </div>
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-xl border border-border bg-card p-4 text-center" data-testid="stat-completed-week">
                <div className="text-2xl font-bold text-success">{insights?.completedThisWeek ?? 0}</div>
                <div className="text-xs text-muted-foreground mt-1">Completed this week</div>
              </div>
              <div className="rounded-xl border border-border bg-card p-4 text-center" data-testid="stat-total">
                <div className="text-2xl font-bold">{summary?.total ?? 0}</div>
                <div className="text-xs text-muted-foreground mt-1">Total tasks</div>
              </div>
              <div className="rounded-xl border border-border bg-card p-4 text-center" data-testid="stat-completion-rate">
                <div className="text-2xl font-bold">{summary?.completionRate ?? 0}%</div>
                <div className="text-xs text-muted-foreground mt-1">Completion rate</div>
              </div>
              <div className="rounded-xl border border-border bg-card p-4 text-center" data-testid="stat-avg-time">
                <div className="text-lg font-bold">{insights?.averageCompletionTime ?? "—"}</div>
                <div className="text-xs text-muted-foreground mt-1">Avg. completion</div>
              </div>
            </div>

            {/* Completion progress */}
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center gap-2 mb-4">
                <Target className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-sm">Overall Progress</h3>
              </div>
              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
                    <span>Completed</span>
                    <span>{summary?.completed ?? 0} / {summary?.total ?? 0}</span>
                  </div>
                  <Progress value={summary?.completionRate ?? 0} className="h-2" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-border">
                <div className="text-center">
                  <div className="text-sm font-semibold text-success">{summary?.completed ?? 0}</div>
                  <div className="text-xs text-muted-foreground">Done</div>
                </div>
                <div className="text-center">
                  <div className="text-sm font-semibold text-primary">{summary?.pending ?? 0}</div>
                  <div className="text-xs text-muted-foreground">Pending</div>
                </div>
                <div className="text-center">
                  <div className="text-sm font-semibold text-destructive">{summary?.overdue ?? 0}</div>
                  <div className="text-xs text-muted-foreground">Overdue</div>
                </div>
              </div>
            </div>

            {/* Consistency + AI Suggestions */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  <h3 className="font-semibold text-sm">Consistency</h3>
                </div>
                <div className="text-xl font-bold capitalize mb-1">
                  {insights?.consistency ?? "—"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Based on your task completion patterns over time
                </p>
              </div>

              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Brain className="h-4 w-4 text-primary" />
                  <h3 className="font-semibold text-sm">Productivity Trend</h3>
                </div>
                <div className="flex items-center gap-2">
                  <TrendIcon trend={insights?.weeklyTrend ?? "stable"} />
                  <TrendLabel trend={insights?.weeklyTrend ?? "stable"} />
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Compared to your previous week's performance
                </p>
              </div>
            </div>

            {/* AI Suggestions */}
            {insights?.suggestions?.length ? (
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb className="h-4 w-4 text-warning" />
                  <h3 className="font-semibold text-sm">AI Suggestions</h3>
                </div>
                <div className="space-y-3">
                  {insights.suggestions.map((s, i) => (
                    <div key={i} className="flex gap-3 text-sm" data-testid={`suggestion-${i}`}>
                      <span className="flex-shrink-0 w-5 h-5 rounded-full bg-warning/20 text-warning text-xs flex items-center justify-center font-semibold">
                        {i + 1}
                      </span>
                      <span className="text-muted-foreground leading-relaxed">{s}</span>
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
