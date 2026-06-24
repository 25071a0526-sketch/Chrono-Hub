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
  Clock,
  ListChecks,
} from "lucide-react";
import { Progress } from "@/components/ui/progress";

const priorityDot: Record<string, string> = {
  critical: "bg-destructive",
  high: "bg-warning",
  medium: "bg-foreground/30",
  low: "bg-muted-foreground/30",
};

const urgencyColor: Record<string, string> = {
  low:      "text-muted-foreground",
  medium:   "text-warning",
  high:     "text-destructive",
  critical: "text-destructive",
};

const riskColor: Record<string, string> = {
  low:      "text-success",
  medium:   "text-warning",
  high:     "text-destructive",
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
          <h1 className="text-2xl font-semibold tracking-tight">Analysis</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Select a task for an AI-generated breakdown
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-5">

          {/* Task selector */}
          <div className="lg:col-span-2">
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="px-4 py-3 border-b border-border">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-widest">
                  Pending tasks
                </p>
              </div>

              {loadingTasks ? (
                <div className="p-4 space-y-2">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-10 rounded-lg bg-muted/30 animate-pulse" />
                  ))}
                </div>
              ) : !tasks?.length ? (
                <div className="flex flex-col items-center justify-center py-10 px-4 text-center">
                  <p className="text-sm text-muted-foreground">No pending tasks</p>
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {tasks.map((task) => {
                    const isSelected = selectedTaskId === task.id;
                    return (
                      <button
                        key={task.id}
                        onClick={() => setSelectedTaskId(task.id)}
                        className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors duration-150 ${
                          isSelected
                            ? "bg-foreground/[0.06]"
                            : "hover:bg-muted/20"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                            priorityDot[task.priority] ?? "bg-muted-foreground/30"
                          }`}
                        />
                        <span className={`flex-1 text-sm truncate ${
                          isSelected ? "text-foreground font-medium" : "text-muted-foreground"
                        }`}>
                          {task.title}
                        </span>
                        <ChevronRight className={`h-3.5 w-3.5 flex-shrink-0 transition-colors ${
                          isSelected ? "text-foreground/60" : "text-muted-foreground/30"
                        }`} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Analysis panel */}
          <div className="lg:col-span-3">
            {!selectedTaskId ? (
              <div className="flex flex-col items-center justify-center h-72 rounded-xl border border-dashed border-border">
                <Brain className="h-10 w-10 text-muted-foreground/20 mb-3" strokeWidth={1.5} />
                <p className="text-muted-foreground font-medium">Select a task</p>
                <p className="text-sm text-muted-foreground/60 mt-1 text-center max-w-xs">
                  Gemini will assess urgency, risk, and concrete next steps
                </p>
              </div>
            ) : loadingAnalysis ? (
              <div className="flex flex-col items-center justify-center h-72 rounded-xl border border-border bg-card">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground mb-3" />
                <p className="text-sm text-muted-foreground">Analyzing...</p>
              </div>
            ) : analysis ? (
              <div className="space-y-3">

                {/* Header card */}
                <div className="rounded-xl border border-border bg-card p-5">
                  <h2 className="font-semibold text-base mb-2">{selectedTask?.title}</h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {analysis.explanation}
                  </p>
                </div>

                {/* 2×2 metrics */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-border bg-card p-4">
                    <p className="text-xs text-muted-foreground mb-2.5">Priority score</p>
                    <p className="text-xl font-semibold mb-2">{analysis.priorityScore}</p>
                    <Progress value={analysis.priorityScore} className="h-0.5" />
                  </div>
                  <div className="rounded-xl border border-border bg-card p-4">
                    <p className="text-xs text-muted-foreground mb-2.5">Completion odds</p>
                    <p className="text-xl font-semibold mb-2">{analysis.completionProbability}%</p>
                    <Progress value={analysis.completionProbability} className="h-0.5" />
                  </div>
                  <div className="rounded-xl border border-border bg-card p-4">
                    <p className="text-xs text-muted-foreground mb-2.5">Urgency</p>
                    <p className={`text-lg font-semibold capitalize ${urgencyColor[analysis.urgency] ?? ""}`}>
                      {analysis.urgency}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1 capitalize">
                      {analysis.difficulty} difficulty
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-card p-4">
                    <p className="text-xs text-muted-foreground mb-2.5">Risk</p>
                    <p className={`text-lg font-semibold capitalize ${riskColor[analysis.riskLevel] ?? ""}`}>
                      {analysis.riskLevel}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {analysis.estimatedTime}
                    </p>
                  </div>
                </div>

                {/* Start time */}
                <div className="rounded-xl border border-border bg-card px-4 py-3.5 flex items-center gap-3">
                  <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  <div>
                    <p className="text-xs text-muted-foreground">Recommended start</p>
                    <p className="text-sm font-medium capitalize mt-0.5">
                      {analysis.recommendedStartTime}
                    </p>
                  </div>
                </div>

                {/* Action steps */}
                <div className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <ListChecks className="h-4 w-4 text-muted-foreground" />
                    <p className="text-sm font-medium">Action steps</p>
                  </div>
                  <ol className="space-y-2.5">
                    {analysis.actionSteps.map((step, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="flex-shrink-0 w-5 h-5 rounded-full bg-foreground/8 text-muted-foreground text-xs flex items-center justify-center font-semibold mt-px">
                          {i + 1}
                        </span>
                        <span className="text-sm text-muted-foreground leading-snug">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Motivational note */}
                <div className="rounded-xl border border-border bg-card px-4 py-3.5">
                  <p className="text-sm text-muted-foreground italic leading-relaxed">
                    "{analysis.motivationalInsight}"
                  </p>
                </div>

              </div>
            ) : null}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
