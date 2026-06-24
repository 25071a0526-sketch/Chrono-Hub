import { AppLayout } from "@/components/layout/app-layout";
import { useGetDailyMission, useGetTaskSummary, useGetTodayTasks } from "@workspace/api-client-react";
import { format } from "date-fns";
import { CheckCircle2, Circle, Clock, Flame, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { data: mission, isLoading: loadingMission } = useGetDailyMission();
  const { data: summary, isLoading: loadingSummary } = useGetTaskSummary();
  const { data: todayTasks, isLoading: loadingTasks } = useGetTodayTasks();

  const isLoading = loadingMission || loadingSummary || loadingTasks;

  if (isLoading) {
    return (
      <AppLayout>
        <div className="flex h-full items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="space-y-8">
        <header>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {format(new Date(), "EEEE, MMMM d")}
          </h1>
          <p className="mt-2 text-muted-foreground">
            {mission?.mission || "Ready to crush some deadlines?"}
          </p>
        </header>

        {mission?.topTask && (
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-6 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-primary mb-2">
                  <Flame className="h-4 w-4" /> Highest Priority
                </div>
                <h2 className="text-xl font-semibold">{mission.topTask}</h2>
                <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
                  {mission.recommendation}
                </p>
              </div>
              <Button asChild>
                <Link href="/tasks">View Task</Link>
              </Button>
            </div>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-4">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <CheckCircle2 className="h-4 w-4 text-success" /> Completed
            </div>
            <div className="mt-4 text-3xl font-bold">{summary?.completed || 0}</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Circle className="h-4 w-4 text-primary" /> Pending
            </div>
            <div className="mt-4 text-3xl font-bold">{summary?.pending || 0}</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Clock className="h-4 w-4 text-warning" /> Overdue
            </div>
            <div className="mt-4 text-3xl font-bold text-warning">{summary?.overdue || 0}</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Flame className="h-4 w-4 text-destructive" /> Critical
            </div>
            <div className="mt-4 text-3xl font-bold text-destructive">{summary?.critical || 0}</div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Today's Focus</h3>
            <Button variant="outline" size="sm" asChild>
              <Link href="/tasks">All Tasks</Link>
            </Button>
          </div>
          <div className="space-y-3">
            {todayTasks?.length === 0 ? (
              <div className="text-center py-8 rounded-xl border border-dashed border-border bg-card/50">
                <p className="text-sm text-muted-foreground">No tasks scheduled for today.</p>
              </div>
            ) : (
              todayTasks?.map((task) => (
                <div key={task.id} className="flex items-center justify-between rounded-lg border border-border bg-card p-4 hover:border-primary/50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${
                      task.priority === 'critical' ? 'bg-destructive' :
                      task.priority === 'high' ? 'bg-warning' :
                      task.priority === 'medium' ? 'bg-primary' : 'bg-muted-foreground'
                    }`} />
                    <span className="font-medium">{task.title}</span>
                  </div>
                  {task.deadline && (
                    <span className="text-sm text-muted-foreground">
                      {format(new Date(task.deadline), "h:mm a")}
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
