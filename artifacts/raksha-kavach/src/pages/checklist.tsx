import { Link } from "wouter";
import { useListTasks, useGetTodaySession, useUpdateGearCheck, useCompleteSession, getGetDashboardQueryKey, getGetTodaySessionQueryKey, getGetSafetyScoreQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, Circle, AlertTriangle, Shield, ChevronRight, WifiOff } from "lucide-react";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { enqueue } from "@/lib/offline-queue";

function RiskMeter({ score }: { score: number }) {
  const color =
    score <= 20 ? "#4ade80"
    : score <= 50 ? "#facc15"
    : score <= 75 ? "#f97316"
    : "#ef4444";

  const label =
    score === 0 ? "ALL CLEAR — SAFE TO START"
    : score <= 20 ? "LOW RISK — ALMOST READY"
    : score <= 50 ? "MEDIUM RISK — MORE GEAR NEEDED"
    : score <= 75 ? "HIGH RISK — DO NOT START"
    : "CRITICAL — STOP — GEAR UP NOW";

  return (
    <div className="bg-card border-2 border-border p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Risk Meter</span>
        <span className="text-2xl font-display font-bold" style={{ color }} data-testid="text-risk-score">{score}%</span>
      </div>
      <div className="h-6 bg-secondary border border-border overflow-hidden">
        <div
          className="h-full transition-all duration-500"
          style={{ width: `${score}%`, backgroundColor: color }}
          data-testid="risk-meter-bar"
        />
      </div>
      <div className="text-xs font-mono font-bold uppercase tracking-widest" style={{ color }} data-testid="text-risk-label">{label}</div>
    </div>
  );
}

export default function Checklist() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const isOnline = useNetworkStatus();

  const { data: session, isLoading: sessionLoading } = useGetTodaySession({ query: { queryKey: getGetTodaySessionQueryKey() } });
  const { data: tasks } = useListTasks();

  const updateGear = useUpdateGearCheck();
  const completeSession = useCompleteSession();

  const task = tasks?.find(t => t.id === session?.taskId);
  const requiredGear = task?.requiredGear ?? [];
  const checkedGear = session?.checkedGear ?? [];
  const allChecked = requiredGear.length > 0 && requiredGear.every(g => checkedGear.includes(g));

  function toggleGear(gearItem: string) {
    if (!session) return;
    const checked = !checkedGear.includes(gearItem);
    updateGear.mutate(
      { sessionId: session.id, data: { gearItem, checked } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetTodaySessionQueryKey() });
        },
        onError: () => {
          toast({ title: "Error", description: "Failed to update gear", variant: "destructive" });
        },
      }
    );
  }

  function handleComplete() {
    if (!session) return;
    if (!isOnline) {
      enqueue({ type: "COMPLETE_CHECKLIST", payload: { sessionId: session.id, gearItems: checkedGear } });
      toast({ title: "Saved offline", description: "Checklist queued — will sync when you reconnect." });
      return;
    }
    completeSession.mutate(
      { sessionId: session.id },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          qc.invalidateQueries({ queryKey: getGetTodaySessionQueryKey() });
          qc.invalidateQueries({ queryKey: getGetSafetyScoreQueryKey() });
          toast({ title: "Day started safely!", description: "Your safety score has been updated." });
        },
        onError: () => {
          enqueue({ type: "COMPLETE_CHECKLIST", payload: { sessionId: session.id, gearItems: checkedGear } });
          toast({ title: "Saved offline", description: "Could not reach server — queued for sync." });
        },
      }
    );
  }

  if (sessionLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-muted animate-pulse w-48" />
        {[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-muted animate-pulse" />)}
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center gap-6 py-16 text-center">
        <AlertTriangle className="w-16 h-16 text-accent" />
        <div>
          <h2 className="text-3xl font-display font-bold text-primary uppercase">No Task Selected</h2>
          <p className="text-muted-foreground mt-2">Select a task first to load your gear checklist.</p>
        </div>
        <Link href="/tasks" data-testid="link-go-to-tasks">
          <div className="bg-primary text-black px-6 py-3 font-display font-bold text-lg uppercase flex items-center gap-2 hover:bg-accent transition-colors">
            Select a Task <ChevronRight className="w-5 h-5" />
          </div>
        </Link>
      </div>
    );
  }

  if (session.status === "COMPLETED") {
    return (
      <div className="flex flex-col items-center justify-center gap-6 py-16 text-center">
        <CheckCircle2 className="w-16 h-16 text-green-400" />
        <div>
          <h2 className="text-3xl font-display font-bold text-green-400 uppercase">Session Complete</h2>
          <p className="text-muted-foreground mt-2">You completed today's safety check for <strong>{session.taskName}</strong>.</p>
        </div>
        <Link href="/" data-testid="link-back-dashboard">
          <div className="bg-primary text-black px-6 py-3 font-display font-bold text-lg uppercase hover:bg-accent transition-colors">
            Back to Dashboard
          </div>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="checklist-page">
      <div>
        <h2 className="text-3xl font-display font-bold text-primary uppercase tracking-wider">Gear Checklist</h2>
        <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
          Task: <span className="text-primary">{session.taskName}</span>
        </p>
      </div>

      <RiskMeter score={session.riskScore} />

      <div className="space-y-2">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Mandatory PPE</span>
          <span className="text-xs font-mono text-muted-foreground">{checkedGear.length} / {requiredGear.length} checked</span>
        </div>
        {requiredGear.map((gear) => {
          const isChecked = checkedGear.includes(gear);
          return (
            <button
              key={gear}
              data-testid={`button-gear-${gear.replace(/\s+/g, "-").toLowerCase()}`}
              onClick={() => toggleGear(gear)}
              disabled={updateGear.isPending}
              className={`w-full flex items-center gap-4 p-4 border-2 text-left transition-all active:scale-[0.99] ${
                isChecked
                  ? "bg-green-900/30 border-green-600"
                  : "bg-card border-border hover:border-primary/50"
              }`}
            >
              <div className="flex-shrink-0">
                {isChecked ? (
                  <CheckCircle2 className="w-8 h-8 text-green-400" />
                ) : (
                  <Circle className="w-8 h-8 text-muted-foreground" />
                )}
              </div>
              <div className="flex-1">
                <span className={`font-display text-2xl font-bold uppercase ${isChecked ? "text-green-400" : "text-foreground"}`}>
                  {gear}
                </span>
                {!isChecked && (
                  <div className="text-xs font-mono text-destructive uppercase tracking-wider font-bold">NOT EQUIPPED</div>
                )}
                {isChecked && (
                  <div className="text-xs font-mono text-green-400 uppercase tracking-wider font-bold">EQUIPPED</div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {allChecked && (
        <button
          data-testid="button-complete-session"
          onClick={handleComplete}
          disabled={completeSession.isPending}
          className="w-full bg-primary text-black py-5 font-display font-bold text-2xl uppercase flex items-center justify-center gap-2 hover:bg-accent transition-colors disabled:opacity-50"
        >
          {!isOnline ? <WifiOff className="w-7 h-7" /> : <Shield className="w-7 h-7" />}
          {completeSession.isPending ? "Completing..." : !isOnline ? "Save Offline" : "Start Work Safely"}
        </button>
      )}

      {!isOnline && (
        <div className="bg-card border-2 border-yellow-500/60 p-3 flex items-center gap-2">
          <WifiOff className="w-4 h-4 text-yellow-400 flex-shrink-0" />
          <p className="text-xs font-mono text-yellow-400">You are offline — actions will sync automatically when reconnected.</p>
        </div>
      )}

      {!allChecked && (
        <div className="bg-card border-2 border-destructive/50 p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
          <p className="text-sm font-mono text-muted-foreground">
            All mandatory gear must be equipped before you can start work. Your safety is not optional.
          </p>
        </div>
      )}
    </div>
  );
}
