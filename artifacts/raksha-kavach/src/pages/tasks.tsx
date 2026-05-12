import { useState } from "react";
import { useLocation } from "wouter";
import { useListTasks, useCreateSession, getGetDashboardQueryKey, getGetTodaySessionQueryKey, getListSessionsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { ChevronRight, AlertTriangle, Shield, HardHat } from "lucide-react";

const riskConfig = {
  LOW: { label: "LOW RISK", bg: "bg-green-900/30", border: "border-green-600", badge: "bg-green-600 text-black", text: "text-green-400" },
  MEDIUM: { label: "MEDIUM RISK", bg: "bg-yellow-900/20", border: "border-yellow-600", badge: "bg-yellow-500 text-black", text: "text-yellow-400" },
  HIGH: { label: "HIGH RISK", bg: "bg-orange-900/20", border: "border-orange-500", badge: "bg-orange-500 text-black", text: "text-orange-400" },
  CRITICAL: { label: "CRITICAL RISK", bg: "bg-red-900/30", border: "border-red-600", badge: "bg-red-600 text-white", text: "text-red-500" },
};

export default function Tasks() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();
  const [selecting, setSelecting] = useState<number | null>(null);

  const { data: tasks, isLoading } = useListTasks();
  const createSession = useCreateSession();

  async function handleSelectTask(taskId: number, taskName: string) {
    setSelecting(taskId);
    createSession.mutate(
      { data: { taskId } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          qc.invalidateQueries({ queryKey: getGetTodaySessionQueryKey() });
          qc.invalidateQueries({ queryKey: getListSessionsQueryKey() });
          toast({ title: "Task selected", description: `Starting gear check for: ${taskName}` });
          setLocation("/checklist");
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to start session", variant: "destructive" });
          setSelecting(null);
        },
      }
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-muted animate-pulse w-48" />
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-28 bg-muted animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="tasks-page">
      <div>
        <h2 className="text-3xl font-display font-bold text-primary uppercase tracking-wider">Select Task</h2>
        <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Choose your job for today</p>
      </div>

      <div className="bg-card border-2 border-accent/40 p-4 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
        <p className="text-sm font-mono text-muted-foreground">
          Selecting a task loads the mandatory PPE checklist for that job. Always complete the gear check before starting work.
        </p>
      </div>

      <div className="space-y-3">
        {tasks?.map((task) => {
          const risk = riskConfig[task.riskLevel as keyof typeof riskConfig] ?? riskConfig.MEDIUM;
          const isSelecting = selecting === task.id;
          return (
            <button
              key={task.id}
              data-testid={`button-task-${task.id}`}
              onClick={() => handleSelectTask(task.id, task.name)}
              disabled={createSession.isPending}
              className={`w-full text-left ${risk.bg} border-2 ${risk.border} p-4 flex items-center gap-4 hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-50 group`}
            >
              <div className="flex-shrink-0">
                <HardHat className={`w-8 h-8 ${risk.text}`} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="font-display font-bold text-2xl text-foreground uppercase">{task.name}</span>
                  <span className={`${risk.badge} text-xs font-mono font-bold px-2 py-0.5 uppercase tracking-wider`}>{risk.label}</span>
                </div>
                <p className="text-sm text-muted-foreground line-clamp-1">{task.description}</p>
                <p className="text-xs font-mono text-muted-foreground mt-1">
                  {task.requiredGear.length} gear items required
                </p>
              </div>
              <div className="flex-shrink-0">
                {isSelecting ? (
                  <Shield className="w-6 h-6 text-primary animate-pulse" />
                ) : (
                  <ChevronRight className={`w-6 h-6 ${risk.text} group-hover:translate-x-1 transition-transform`} />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
