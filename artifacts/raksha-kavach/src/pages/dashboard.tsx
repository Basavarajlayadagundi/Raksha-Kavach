import { Link } from "wouter";
import { Shield, Flame, AlertTriangle, CheckCircle2, TrendingUp, ChevronRight, Activity, Bell } from "lucide-react";
import { useGetDashboard, getGetDashboardQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { resetBriefingForDemo } from "@/components/safety-briefing-modal";

function StatCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div className="bg-card border-2 border-border p-4 flex flex-col gap-1">
      <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">{label}</span>
      <span className={`text-4xl font-display font-bold leading-none ${color ?? "text-foreground"}`}>{value}</span>
      {sub && <span className="text-xs text-muted-foreground">{sub}</span>}
    </div>
  );
}

export default function Dashboard() {
  const qc = useQueryClient();
  const { data, isLoading } = useGetDashboard({ query: { queryKey: getGetDashboardQueryKey() } });

  function refresh() {
    qc.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
  }

  const riskColor =
    (data?.gearComplianceRate ?? 100) >= 80
      ? "text-green-400"
      : (data?.gearComplianceRate ?? 100) >= 50
      ? "text-yellow-400"
      : "text-red-500";

  const statusBg =
    data?.todaySessionStatus === "COMPLETED"
      ? "bg-green-900/40 border-green-600 text-green-400"
      : data?.todaySessionStatus === "ACTIVE"
      ? "bg-primary/10 border-primary text-primary"
      : "bg-card border-border text-muted-foreground";

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-muted animate-pulse w-48" />
        <div className="grid grid-cols-2 gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 bg-muted animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="dashboard-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-display font-bold text-primary uppercase tracking-wider">Safety Status</h2>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest">
            {new Date().toLocaleDateString("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => { resetBriefingForDemo(); window.location.reload(); }}
            data-testid="button-preview-briefing"
            title="Preview Safety Briefing"
            className="p-2 border-2 border-border text-muted-foreground hover:border-primary hover:text-primary transition-colors"
          >
            <Bell className="w-5 h-5" />
          </button>
          <button onClick={refresh} data-testid="button-refresh" className="p-2 border-2 border-border text-muted-foreground hover:border-primary hover:text-primary transition-colors">
            <Activity className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Safety Score — Hero */}
      <div className="bg-card border-4 border-primary p-6 flex items-center gap-6 shadow-[8px_8px_0_0_hsl(50_98%_54%_/_0.3)]">
        <div className="flex-1">
          <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1">Safety Score</div>
          <div className="text-8xl font-display font-bold text-primary leading-none" data-testid="text-safety-score">{data?.safetyScore ?? 0}</div>
          <div className="text-sm font-mono text-muted-foreground mt-1">out of 100 points</div>
        </div>
        <div className="flex flex-col items-center gap-1 border-l-2 border-border pl-6">
          <Flame className="w-10 h-10 text-accent" />
          <div className="text-5xl font-display font-bold text-accent" data-testid="text-streak">{data?.streak ?? 0}</div>
          <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest text-center">Day Streak</div>
        </div>
      </div>

      {/* Today's Task Status */}
      <div className={`border-2 p-4 flex items-center gap-4 ${statusBg}`}>
        {data?.todaySessionStatus === "COMPLETED" ? (
          <CheckCircle2 className="w-6 h-6 flex-shrink-0" />
        ) : data?.todaySessionStatus === "ACTIVE" ? (
          <Shield className="w-6 h-6 flex-shrink-0" />
        ) : (
          <AlertTriangle className="w-6 h-6 flex-shrink-0" />
        )}
        <div className="flex-1 min-w-0">
          <div className="text-xs font-mono uppercase tracking-widest opacity-70">Today's Task</div>
          <div className="font-display text-xl font-bold uppercase truncate" data-testid="text-today-task">
            {data?.todayTask ?? "No task selected yet"}
          </div>
          {data?.todaySessionStatus && (
            <div className="text-xs font-mono uppercase tracking-widest opacity-70">{data.todaySessionStatus}</div>
          )}
        </div>
        {!data?.todayTask && (
          <Link href="/tasks" data-testid="link-select-task">
            <div className="bg-primary text-black px-4 py-2 font-display font-bold text-sm uppercase flex items-center gap-1 whitespace-nowrap hover:bg-accent transition-colors">
              Start Day <ChevronRight className="w-4 h-4" />
            </div>
          </Link>
        )}
        {data?.todayTask && data?.todaySessionStatus !== "COMPLETED" && (
          <Link href="/checklist" data-testid="link-checklist">
            <div className="bg-primary text-black px-4 py-2 font-display font-bold text-sm uppercase flex items-center gap-1 whitespace-nowrap hover:bg-accent transition-colors">
              Gear Check <ChevronRight className="w-4 h-4" />
            </div>
          </Link>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          label="Total Incidents"
          value={data?.totalIncidents ?? 0}
          sub="all time near misses"
          color="text-destructive"
        />
        <StatCard
          label="This Week"
          value={data?.weeklyIncidents ?? 0}
          sub="near misses (7 days)"
          color={(data?.weeklyIncidents ?? 0) === 0 ? "text-green-400" : "text-accent"}
        />
        <StatCard
          label="Gear Compliance"
          value={`${data?.gearComplianceRate ?? 100}%`}
          sub="recent sessions average"
          color={riskColor}
        />
        <StatCard
          label="Day Streak"
          value={data?.streak ?? 0}
          sub="consecutive safe days"
          color="text-accent"
        />
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        <Link href="/incidents" data-testid="link-report-incident">
          <div className="bg-card border-2 border-destructive/40 hover:border-destructive p-4 flex items-center gap-3 group transition-colors cursor-pointer">
            <AlertTriangle className="w-5 h-5 text-destructive group-hover:scale-110 transition-transform" />
            <div>
              <div className="font-display font-bold text-sm uppercase text-destructive">Report Near Miss</div>
              <div className="text-xs text-muted-foreground">Log an incident</div>
            </div>
          </div>
        </Link>
        <Link href="/quiz" data-testid="link-take-quiz">
          <div className="bg-card border-2 border-accent/40 hover:border-accent p-4 flex items-center gap-3 group transition-colors cursor-pointer">
            <TrendingUp className="w-5 h-5 text-accent group-hover:scale-110 transition-transform" />
            <div>
              <div className="font-display font-bold text-sm uppercase text-accent">Safety Quiz</div>
              <div className="text-xs text-muted-foreground">Test your knowledge</div>
            </div>
          </div>
        </Link>
      </div>
    </div>
  );
}
