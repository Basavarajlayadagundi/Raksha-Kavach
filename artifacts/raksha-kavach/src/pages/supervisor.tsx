import { useListWorkers, useListIncidents, getListWorkersQueryKey, getListIncidentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Flame, Shield, Trophy, Users, Activity, TrendingDown, TrendingUp, RefreshCw, Bell, BellOff, BellRing } from "lucide-react";
import { usePushNotifications } from "@/hooks/use-push-notifications";

const RISK_THRESHOLDS = { critical: 50, high: 65, medium: 80 };

function getRiskLevel(score: number, streak: number): { label: string; color: string; bg: string; border: string; priority: number } {
  if (score < RISK_THRESHOLDS.critical || streak === 0) {
    return { label: "AT RISK", color: "text-red-400", bg: "bg-red-900/30", border: "border-red-600", priority: 0 };
  }
  if (score < RISK_THRESHOLDS.high) {
    return { label: "WATCH", color: "text-orange-400", bg: "bg-orange-900/20", border: "border-orange-500", priority: 1 };
  }
  if (score < RISK_THRESHOLDS.medium) {
    return { label: "GOOD", color: "text-yellow-400", bg: "bg-yellow-900/10", border: "border-yellow-600", priority: 2 };
  }
  return { label: "SAFE", color: "text-green-400", bg: "bg-green-900/20", border: "border-green-600", priority: 3 };
}

function ScoreMeter({ score }: { score: number }) {
  const color =
    score >= 80 ? "#4ade80"
    : score >= 65 ? "#facc15"
    : score >= 50 ? "#f97316"
    : "#ef4444";
  return (
    <div className="w-full h-2 bg-secondary mt-1">
      <div className="h-full transition-all" style={{ width: `${score}%`, backgroundColor: color }} />
    </div>
  );
}

export default function Supervisor() {
  const qc = useQueryClient();
  const { data: workers, isLoading: workersLoading } = useListWorkers({ query: { queryKey: getListWorkersQueryKey() } });
  const { data: incidents, isLoading: incidentsLoading } = useListIncidents({ query: { queryKey: getListIncidentsQueryKey() } });
  const { state: pushState, isSubscribed, subscribe, unsubscribe } = usePushNotifications("Supervisor");

  function refresh() {
    qc.invalidateQueries({ queryKey: getListWorkersQueryKey() });
    qc.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
  }

  // Compute stats
  const totalWorkers = workers?.length ?? 0;
  const avgScore = totalWorkers > 0
    ? Math.round((workers ?? []).reduce((s, w) => s + w.safetyScore, 0) / totalWorkers)
    : 0;
  const atRiskCount = (workers ?? []).filter(w => w.safetyScore < RISK_THRESHOLDS.critical || w.streak === 0).length;
  const watchCount = (workers ?? []).filter(w => w.safetyScore >= RISK_THRESHOLDS.critical && w.safetyScore < RISK_THRESHOLDS.high && w.streak > 0).length;
  const safeCount = (workers ?? []).filter(w => w.safetyScore >= RISK_THRESHOLDS.medium && w.streak > 0).length;

  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const weeklyIncidents = (incidents ?? []).filter(i => new Date(i.reportedAt).getTime() > weekAgo);

  const highSeverityThisWeek = weeklyIncidents.filter(i => i.severity === "HIGH").length;

  // Sort workers: at-risk first, then by score ascending (lowest = most dangerous at top)
  const sortedWorkers = [...(workers ?? [])].sort((a, b) => {
    const ra = getRiskLevel(a.safetyScore, a.streak).priority;
    const rb = getRiskLevel(b.safetyScore, b.streak).priority;
    if (ra !== rb) return ra - rb;
    return a.safetyScore - b.safetyScore;
  });

  return (
    <div className="space-y-6" data-testid="supervisor-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-display font-bold text-primary uppercase tracking-wider">Supervisor View</h2>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Site safety status — all workers</p>
        </div>
        <div className="flex gap-2">
          <button
            data-testid="button-refresh-supervisor"
            onClick={refresh}
            className="p-2 border-2 border-border text-muted-foreground hover:border-primary hover:text-primary transition-colors"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Push Notification Panel */}
      {pushState !== "unsupported" && (
        <div
          data-testid="push-notification-panel"
          className={`border-2 p-4 flex items-center gap-4 ${
            isSubscribed
              ? "bg-green-900/20 border-green-600/50"
              : pushState === "denied"
              ? "bg-red-900/20 border-red-600/50"
              : "bg-card border-border"
          }`}
        >
          <div className={`flex-shrink-0 ${isSubscribed ? "text-green-400" : pushState === "denied" ? "text-red-400" : "text-muted-foreground"}`}>
            {isSubscribed ? <BellRing className="w-6 h-6" /> : pushState === "denied" ? <BellOff className="w-6 h-6" /> : <Bell className="w-6 h-6" />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-display font-bold text-base uppercase text-foreground">
              {isSubscribed ? "High-Severity Alerts Active" : pushState === "denied" ? "Notifications Blocked" : "Enable Incident Alerts"}
            </div>
            <div className="text-xs font-mono text-muted-foreground">
              {isSubscribed
                ? "You will be notified instantly when a HIGH severity incident is reported on site."
                : pushState === "denied"
                ? "Notification permission denied. Enable in browser settings to receive alerts."
                : "Get instant push notifications on this device for every HIGH severity incident."}
            </div>
          </div>
          {pushState !== "denied" && (
            <button
              data-testid={isSubscribed ? "button-unsubscribe-push" : "button-subscribe-push"}
              onClick={isSubscribed ? unsubscribe : subscribe}
              disabled={pushState === "loading"}
              className={`flex-shrink-0 px-4 py-2 font-display font-bold text-sm uppercase transition-colors disabled:opacity-50 ${
                isSubscribed
                  ? "border-2 border-green-600 text-green-400 hover:bg-red-900/20 hover:border-red-600 hover:text-red-400"
                  : "bg-primary text-black hover:bg-accent"
              }`}
            >
              {pushState === "loading" ? "…" : isSubscribed ? "Turn Off" : "Enable Alerts"}
            </button>
          )}
        </div>
      )}

      {/* Alert Banner — if any at-risk workers */}
      {atRiskCount > 0 && (
        <div className="bg-red-900/30 border-2 border-red-600 p-4 flex items-center gap-3" data-testid="alert-at-risk">
          <AlertTriangle className="w-6 h-6 text-red-400 flex-shrink-0 animate-pulse" />
          <div className="flex-1">
            <div className="font-display font-bold text-lg text-red-400 uppercase">
              {atRiskCount} worker{atRiskCount > 1 ? "s" : ""} at risk
            </div>
            <div className="text-xs font-mono text-muted-foreground">Safety score below 50 or broken streak — immediate attention required</div>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-card border-2 border-border p-4">
          <div className="flex items-center gap-2 mb-1">
            <Users className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Workers</span>
          </div>
          <div className="text-4xl font-display font-bold text-foreground" data-testid="stat-total-workers">{totalWorkers}</div>
          <div className="text-xs text-muted-foreground">registered on site</div>
        </div>

        <div className="bg-card border-2 border-border p-4">
          <div className="flex items-center gap-2 mb-1">
            <Trophy className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Avg Score</span>
          </div>
          <div className={`text-4xl font-display font-bold ${avgScore >= 80 ? "text-green-400" : avgScore >= 65 ? "text-primary" : "text-destructive"}`} data-testid="stat-avg-score">
            {avgScore}
          </div>
          <div className="text-xs text-muted-foreground">site average</div>
        </div>

        <div className="bg-card border-2 border-red-600/40 p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown className="w-4 h-4 text-red-400" />
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">At Risk</span>
          </div>
          <div className="text-4xl font-display font-bold text-red-400" data-testid="stat-at-risk">{atRiskCount}</div>
          <div className="text-xs text-muted-foreground">need attention now</div>
        </div>

        <div className="bg-card border-2 border-green-600/40 p-4">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-4 h-4 text-green-400" />
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Safe</span>
          </div>
          <div className="text-4xl font-display font-bold text-green-400" data-testid="stat-safe">{safeCount}</div>
          <div className="text-xs text-muted-foreground">score 80+ with streak</div>
        </div>
      </div>

      {/* Incident Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-card border-2 border-border p-4 flex items-center gap-4">
          <Activity className="w-8 h-8 text-accent flex-shrink-0" />
          <div>
            <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest">This Week</div>
            <div className="text-3xl font-display font-bold text-accent" data-testid="stat-weekly-incidents">{weeklyIncidents.length}</div>
            <div className="text-xs text-muted-foreground">near miss reports</div>
          </div>
        </div>
        <div className="bg-card border-2 border-destructive/40 p-4 flex items-center gap-4">
          <AlertTriangle className="w-8 h-8 text-destructive flex-shrink-0" />
          <div>
            <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest">High Severity</div>
            <div className="text-3xl font-display font-bold text-destructive" data-testid="stat-high-severity">{highSeverityThisWeek}</div>
            <div className="text-xs text-muted-foreground">this week (HIGH)</div>
          </div>
        </div>
      </div>

      {/* Worker Risk Table */}
      <div>
        <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-3 flex items-center gap-2">
          <span>All Workers — Sorted by Risk</span>
          <span className="text-[10px] opacity-60">(most at-risk first)</span>
        </div>

        {workersLoading ? (
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse" />)}
          </div>
        ) : sortedWorkers.length === 0 ? (
          <div className="bg-card border-2 border-border p-10 text-center">
            <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="font-display text-xl font-bold text-muted-foreground uppercase">No workers registered</p>
          </div>
        ) : (
          <div className="space-y-2">
            {sortedWorkers.map((worker, idx) => {
              const risk = getRiskLevel(worker.safetyScore, worker.streak);
              const complianceRate = worker.totalDays > 0
                ? Math.round((worker.safeDays / worker.totalDays) * 100)
                : 100;

              return (
                <div
                  key={worker.id}
                  data-testid={`worker-risk-card-${worker.id}`}
                  className={`${risk.bg} border-2 ${risk.border} p-4`}
                >
                  <div className="flex items-center gap-4">
                    {/* Rank */}
                    <div className="text-xs font-mono text-muted-foreground w-5 text-center flex-shrink-0">{idx + 1}</div>

                    {/* Avatar */}
                    <div className={`w-10 h-10 flex items-center justify-center font-display font-bold text-sm flex-shrink-0 ${risk.label === "AT RISK" ? "bg-red-600 text-white" : risk.label === "WATCH" ? "bg-orange-500 text-black" : risk.label === "GOOD" ? "bg-yellow-500 text-black" : "bg-green-600 text-black"}`}>
                      {worker.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-display font-bold text-xl text-foreground uppercase">{worker.name}</span>
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 uppercase tracking-wider ${risk.label === "AT RISK" ? "bg-red-600 text-white" : risk.label === "WATCH" ? "bg-orange-500 text-black" : risk.label === "GOOD" ? "bg-yellow-500 text-black" : "bg-green-600 text-black"}`}>
                          {risk.label}
                        </span>
                      </div>
                      <div className="text-xs font-mono text-muted-foreground">{worker.role} · {worker.department} · {worker.workerId}</div>
                      <ScoreMeter score={worker.safetyScore} />
                    </div>

                    {/* Score + Streak */}
                    <div className="flex gap-4 flex-shrink-0 text-right">
                      <div>
                        <div className={`text-2xl font-display font-bold ${risk.color}`}>{worker.safetyScore}</div>
                        <div className="text-[10px] font-mono text-muted-foreground uppercase">score</div>
                      </div>
                      <div className="border-l border-border pl-4">
                        <div className="flex items-center gap-1 justify-end">
                          <Flame className="w-4 h-4 text-accent" />
                          <span className="text-2xl font-display font-bold text-accent">{worker.streak}</span>
                        </div>
                        <div className="text-[10px] font-mono text-muted-foreground uppercase">streak</div>
                      </div>
                      <div className="border-l border-border pl-4">
                        <div className="text-2xl font-display font-bold text-foreground">{complianceRate}%</div>
                        <div className="text-[10px] font-mono text-muted-foreground uppercase">safe rate</div>
                      </div>
                    </div>
                  </div>

                  {/* Action hint for at-risk workers */}
                  {risk.label === "AT RISK" && (
                    <div className="mt-2 ml-9 flex items-center gap-2 border-t border-red-600/30 pt-2">
                      <Shield className="w-3 h-3 text-red-400 flex-shrink-0" />
                      <span className="text-xs font-mono text-red-400">
                        {worker.streak === 0 ? "Broken safety streak — follow up immediately" : "Safety score critically low — gear compliance check required"}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent HIGH severity incidents */}
      {weeklyIncidents.filter(i => i.severity === "HIGH").length > 0 && (
        <div>
          <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-3">High Severity Incidents This Week</div>
          <div className="space-y-2">
            {weeklyIncidents.filter(i => i.severity === "HIGH").map(inc => (
              <div key={inc.id} data-testid={`supervisor-incident-${inc.id}`} className="bg-red-900/20 border-2 border-red-600 p-3 flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-mono font-bold text-red-400 uppercase mb-0.5">{inc.taskName} · {inc.location}</div>
                  <p className="text-xs font-mono text-muted-foreground">{inc.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
