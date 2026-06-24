import { useState } from "react";
import { AppLayout } from "@/components/layout/app-layout";
import {
  useListTasks,
  useAnalyzeTask,
  getAnalyzeTaskQueryKey,
} from "@workspace/api-client-react";
import {
  Brain,
  Loader2,
  ChevronRight,
  AlertTriangle,
  Zap,
  Clock,
  Target,
  TrendingUp,
  Lightbulb,
  ListChecks,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const priorityDotColor: Record<string, string> = {
  critical: "bg-destructive",
  high: "bg-warning",
  medium: "bg-primary",
  low: "bg-muted-foreground",
};

const riskColor: Record<string, string> = {
  low: "text-success",
  medium: "text-warning",
  high: "text-destructive",
  critical: "text-destructive",
};

const urgencyColor: Record<string, string> = {
  low: "text-muted-foreground",
  medium: "text-warning",
  high: "text-destructive",
  critical: "text-destructive",
};

export default function Analysis() {
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);

  const { data: tasks, isLoading: loadingTasks } = useListTasks({ completed: false });

  const { data: analysis, isLoading: loadingAnalysis } = useAnalyzeTask(
    selectedTaskId!,
    {
      query: {
        enabled: !!selectedTaskId,
        queryKey: getAnalyzeTaskQueryKey(selectedTaskId!),
      },
    }
  );

  const selectedTask = tasks?.find((t) => t.id === selectedTaskId);

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">AI Analysis</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Select a task to get intelligent prioritization and insights
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          {/* Task selector */}
          <div className="lg:col-span-2">
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                  Pending Tasks
                </h2>
              </div>
              {loadingTasks ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                </div>
              ) : !tasks?.length ? (
                <div className="text-center py-10 px-4">
                  <p className="text-sm text-muted-foreground">No pending tasks</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {tasks.map((task) => (
                    <button
                      key={task.id}
                      onClick={() => setSelectedTaskId(task.id)}
                      data-testid={`button-select-task-${task.id}`}
                      className={`w-full text-left px-4 py-3 flex items-center justify-between transition-colors hover:bg-muted/30 ${
                        selectedTaskId === task.id
                          ? "bg-primary/10 border-l-2 border-primary"
                          : ""
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            priorityDotColor[task.priority] ?? "bg-muted-foreground"
                          }`}
                        />
                        <span className="text-sm font-medium truncate">{task.title}</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Analysis panel */}
          <div className="lg:col-span-3">
            {!selectedTaskId ? (
              <div className="flex flex-col items-center justify-center h-64 rounded-xl border border-dashed border-border text-center">
                <Brain className="h-12 w-12 text-muted-foreground/40 mb-3" />
                <p className="font-medium text-muted-foreground">Select a task to analyze</p>
                <p className="text-sm text-muted-foreground/60 mt-1">
                  AI will assess urgency, difficulty, and action steps
                </p>
              </div>
            ) : loadingAnalysis ? (
              <div className="flex flex-col items-center justify-center h-64 rounded-xl border border-border bg-card">
                <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
                <p className="text-sm text-muted-foreground">Analyzing with Gemini AI...</p>
              </div>
            ) : analysis ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-border bg-card p-5">
                  <h2 className="font-semibold text-lg mb-1">{selectedTask?.title}</h2>
                  <p className="text-sm text-muted-foreground">{analysis.explanation}</p>
                </div>

                {/* Score grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                      <Target className="h-3.5 w-3.5" />
                      Priority Score
                    </div>
                    <div className="text-2xl font-bold mb-2">{analysis.priorityScore}</div>
                    <Progress value={analysis.priorityScore} className="h-1" />
                  </div>
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                      <TrendingUp className="h-3.5 w-3.5" />
                      Completion Probability
                    </div>
                    <div className="text-2xl font-bold mb-2">{analysis.completionProbability}%</div>
                    <Progress value={analysis.completionProbability} className="h-1" />
                  </div>
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                      <Zap className="h-3.5 w-3.5" />
                      Urgency
                    </div>
                    <div className={`text-lg font-semibold capitalize ${urgencyColor[analysis.urgency] ?? ""}`}>
                      {analysis.urgency}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">
                      Difficulty: {analysis.difficulty}
                    </div>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-4">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Risk Level
                    </div>
                    <div className={`text-lg font-semibold capitalize ${riskColor[analysis.riskLevel] ?? ""}`}>
                      {analysis.riskLevel}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {analysis.estimatedTime}
                    </div>
                  </div>
                </div>

                {/* Recommended start */}
                <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-primary mb-1">
                    <Clock className="h-4 w-4" />
                    Recommended Start Time
                  </div>
                  <p className="text-foreground font-semibold capitalize">{analysis.recommendedStartTime}</p>
                </div>

                {/* Action steps */}
                <div className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold mb-3">
                    <ListChecks className="h-4 w-4 text-primary" />
                    Action Steps
                  </div>
                  <ol className="space-y-2">
                    {analysis.actionSteps.map((step, i) => (
                      <li key={i} className="flex gap-3 text-sm">
                        <span className="flex-shrink-0 w-5 h-5 rounded-full bg-primary/20 text-primary text-xs flex items-center justify-center font-semibold">
                          {i + 1}
                        </span>
                        <span className="text-muted-foreground">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Motivational insight */}
                <div className="rounded-xl border border-success/20 bg-success/5 p-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-success mb-1">
                    <Lightbulb className="h-4 w-4" />
                    Motivational Insight
                  </div>
                  <p className="text-foreground text-sm italic">{analysis.motivationalInsight}</p>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
