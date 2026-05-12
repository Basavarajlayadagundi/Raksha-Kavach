import { useState } from "react";
import {
  useListWorkers,
  useCreateWorker,
  useGetWorkerHistory,
  getListWorkersQueryKey,
  getGetWorkerHistoryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  User, Plus, X, Flame, Shield, AlertTriangle,
  CheckCircle2, ChevronRight, HardHat, Trophy, QrCode
} from "lucide-react";
import { useWorker } from "@/context/worker-context";
import { WorkerQrCard } from "@/components/worker-qr-card";

const DOMAIN = "d617ebe1-6b38-429d-b4c6-7ef3e5ab4389-00-k70j68jmlkni.pike.replit.dev";

const workerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  workerId: z.string().min(2, "Worker ID is required"),
  role: z.string().min(2, "Role is required"),
  department: z.string().min(2, "Department is required"),
  phone: z.string().optional(),
});
type WorkerForm = z.infer<typeof workerSchema>;

const statusConfig = {
  COMPLETED: { label: "COMPLETED", color: "text-green-400", border: "border-green-600" },
  ACTIVE: { label: "ACTIVE", color: "text-primary", border: "border-primary" },
  INCOMPLETE: { label: "INCOMPLETE", color: "text-destructive", border: "border-destructive" },
};

const severityConfig = {
  LOW: { badge: "bg-green-600 text-black" },
  MEDIUM: { badge: "bg-yellow-500 text-black" },
  HIGH: { badge: "bg-red-600 text-white" },
};

function formatDate(d: string) {
  return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export default function Profile() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { activeWorkerId, setActiveWorkerId } = useWorker();
  const [showForm, setShowForm] = useState(false);
  const [showQrCard, setShowQrCard] = useState<number | null>(null);

  const { data: workers, isLoading: workersLoading } = useListWorkers({
    query: { queryKey: getListWorkersQueryKey() },
  });

  const { data: history, isLoading: historyLoading } = useGetWorkerHistory(
    activeWorkerId ?? 0,
    { query: { enabled: !!activeWorkerId, queryKey: getGetWorkerHistoryQueryKey(activeWorkerId ?? 0) } }
  );

  const createWorker = useCreateWorker();

  const form = useForm<WorkerForm>({
    resolver: zodResolver(workerSchema),
    defaultValues: { name: "", workerId: "", role: "Worker", department: "General", phone: "" },
  });

  function onSubmit(values: WorkerForm) {
    createWorker.mutate(
      { data: { name: values.name, workerId: values.workerId, role: values.role, department: values.department, phone: values.phone || undefined } },
      {
        onSuccess: (worker) => {
          qc.invalidateQueries({ queryKey: getListWorkersQueryKey() });
          setActiveWorkerId(worker.id);
          toast({ title: "Profile created!", description: `Welcome, ${worker.name}!` });
          form.reset();
          setShowForm(false);
        },
        onError: (err: unknown) => {
          const msg = err instanceof Error ? err.message : "Worker ID may already exist";
          toast({ title: "Error", description: msg, variant: "destructive" });
        },
      }
    );
  }

  const activeWorker = workers?.find(w => w.id === activeWorkerId);
  const complianceRate = activeWorker && activeWorker.totalDays > 0
    ? Math.round((activeWorker.safeDays / activeWorker.totalDays) * 100)
    : 100;

  return (
    <div className="space-y-6" data-testid="profile-page">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-display font-bold text-primary uppercase tracking-wider">Worker Profile</h2>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Identity & Safety History</p>
        </div>
        <button
          data-testid="button-new-profile"
          onClick={() => setShowForm(!showForm)}
          className="bg-primary text-black px-4 py-2 font-display font-bold text-sm uppercase flex items-center gap-2 hover:bg-accent transition-colors"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : "New Worker"}
        </button>
      </div>

      {/* Create Worker Form */}
      {showForm && (
        <div className="bg-card border-2 border-primary p-5 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <User className="w-5 h-5 text-primary" />
            <h3 className="font-display font-bold text-xl uppercase text-primary">Register New Worker</h3>
          </div>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Full Name</FormLabel>
                    <FormControl><Input {...field} data-testid="input-name" placeholder="Rajan Kumar" className="bg-secondary border-border font-mono" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="workerId" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Badge / Worker ID</FormLabel>
                    <FormControl><Input {...field} data-testid="input-worker-id" placeholder="WRK-001" className="bg-secondary border-border font-mono" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="role" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Role</FormLabel>
                    <FormControl><Input {...field} data-testid="input-role" placeholder="Welder / Mason / Electrician" className="bg-secondary border-border font-mono" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="department" render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Department</FormLabel>
                    <FormControl><Input {...field} data-testid="input-department" placeholder="Construction / Factory" className="bg-secondary border-border font-mono" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="phone" render={({ field }) => (
                <FormItem>
                  <FormLabel className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Phone (optional)</FormLabel>
                  <FormControl><Input {...field} data-testid="input-phone" placeholder="+91 98765 43210" className="bg-secondary border-border font-mono" /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <button
                type="submit"
                data-testid="button-submit-worker"
                disabled={createWorker.isPending}
                className="w-full bg-primary text-black py-4 font-display font-bold text-xl uppercase hover:bg-accent transition-colors disabled:opacity-50"
              >
                {createWorker.isPending ? "Creating..." : "Register Worker"}
              </button>
            </form>
          </Form>
        </div>
      )}

      {/* Active Worker Card */}
      {activeWorker && (
        <div className="bg-card border-4 border-primary p-5 space-y-4 shadow-[6px_6px_0_0_hsl(50_98%_54%_/_0.25)]">
          <div className="flex items-start gap-4">
            <div className="bg-primary text-black w-16 h-16 flex items-center justify-center flex-shrink-0">
              <span className="font-display font-bold text-3xl leading-none">
                {activeWorker.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-display font-bold text-3xl text-primary uppercase leading-tight" data-testid="text-worker-name">{activeWorker.name}</div>
              <div className="text-xs font-mono text-muted-foreground">{activeWorker.role} · {activeWorker.department}</div>
              <div className="text-xs font-mono text-muted-foreground">Badge: <span className="text-primary font-bold">{activeWorker.workerId}</span></div>
              {activeWorker.phone && <div className="text-xs font-mono text-muted-foreground">{activeWorker.phone}</div>}
            </div>
            <div className="text-xs font-mono text-muted-foreground text-right">
              <div>Since {formatDate(activeWorker.joinedAt)}</div>
            </div>
          </div>

          {/* Stats Row */}
          <div className="grid grid-cols-4 gap-2 border-t-2 border-border pt-4">
            <div className="text-center">
              <div className="text-3xl font-display font-bold text-primary" data-testid="text-profile-score">{activeWorker.safetyScore}</div>
              <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">Score</div>
            </div>
            <div className="text-center border-l border-border">
              <div className="flex items-center justify-center gap-1">
                <Flame className="w-4 h-4 text-accent" />
                <span className="text-3xl font-display font-bold text-accent">{activeWorker.streak}</span>
              </div>
              <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">Streak</div>
            </div>
            <div className="text-center border-l border-border">
              <div className="text-3xl font-display font-bold text-foreground">{activeWorker.totalDays}</div>
              <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">Days</div>
            </div>
            <div className="text-center border-l border-border">
              <div className="text-3xl font-display font-bold text-green-400">{complianceRate}%</div>
              <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">Safe Rate</div>
            </div>
          </div>

          {/* Print Card Button */}
          <div className="border-t-2 border-border pt-4">
            <button
              data-testid="button-print-id-card"
              onClick={() => setShowQrCard(activeWorker.id)}
              className="w-full border-2 border-primary text-primary py-3 font-display font-bold text-lg uppercase flex items-center justify-center gap-2 hover:bg-primary hover:text-black transition-colors"
            >
              <QrCode className="w-5 h-5" />
              Generate & Print ID Card
            </button>
          </div>
        </div>
      )}

      {/* Worker List */}
      <div>
        <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-3">
          {workers?.length ?? 0} Registered Worker{(workers?.length ?? 0) !== 1 ? "s" : ""}
        </div>
        {workersLoading ? (
          <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-muted animate-pulse" />)}</div>
        ) : workers?.length === 0 ? (
          <div className="bg-card border-2 border-border p-8 text-center">
            <HardHat className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="font-display text-xl font-bold text-muted-foreground uppercase">No workers registered</p>
            <p className="text-sm text-muted-foreground mt-1">Create the first worker profile above.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {workers?.map(worker => {
              const isActive = worker.id === activeWorkerId;
              return (
                <div
                  key={worker.id}
                  className={`border-2 flex items-center transition-all ${isActive ? "bg-primary/10 border-primary" : "bg-card border-border hover:border-primary/60"}`}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    data-testid={`button-worker-${worker.id}`}
                    onClick={() => setActiveWorkerId(worker.id)}
                    onKeyDown={e => e.key === "Enter" && setActiveWorkerId(worker.id)}
                    className="flex-1 p-4 flex items-center gap-4 cursor-pointer text-left"
                  >
                    <div className={`w-10 h-10 flex items-center justify-center flex-shrink-0 font-display font-bold text-lg ${isActive ? "bg-primary text-black" : "bg-secondary text-muted-foreground"}`}>
                      {worker.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className={`font-display font-bold text-xl uppercase ${isActive ? "text-primary" : "text-foreground"}`}>{worker.name}</div>
                      <div className="text-xs font-mono text-muted-foreground">{worker.role} · {worker.workerId}</div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <div className="text-right">
                        <div className="flex items-center gap-1 justify-end">
                          <Trophy className="w-3 h-3 text-primary" />
                          <span className="font-display font-bold text-lg text-primary">{worker.safetyScore}</span>
                        </div>
                        <div className="flex items-center gap-1 justify-end">
                          <Flame className="w-3 h-3 text-accent" />
                          <span className="text-xs font-mono text-accent">{worker.streak}d</span>
                        </div>
                      </div>
                      {isActive ? <Shield className="w-5 h-5 text-primary" /> : <ChevronRight className="w-5 h-5 text-muted-foreground" />}
                    </div>
                  </div>
                  <button
                    data-testid={`button-qr-worker-${worker.id}`}
                    onClick={() => setShowQrCard(worker.id)}
                    title="Print ID Card"
                    className="self-stretch px-3 border-l border-border text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors"
                  >
                    <QrCode className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Session History */}
      {activeWorkerId && (
        <div className="space-y-3">
          <h3 className="font-display font-bold text-xl text-foreground uppercase border-b-2 border-border pb-2">Recent Sessions</h3>
          {historyLoading ? (
            <div className="space-y-2">{[...Array(3)].map((_, i) => <div key={i} className="h-14 bg-muted animate-pulse" />)}</div>
          ) : history?.recentSessions.length === 0 ? (
            <p className="text-sm font-mono text-muted-foreground">No sessions recorded yet.</p>
          ) : (
            history?.recentSessions.map(session => {
              const cfg = statusConfig[session.status as keyof typeof statusConfig] ?? statusConfig.INCOMPLETE;
              return (
                <div key={session.id} data-testid={`session-row-${session.id}`} className={`bg-card border-2 ${cfg.border} p-3 flex items-center gap-3`}>
                  {session.status === "COMPLETED" ? <CheckCircle2 className={`w-5 h-5 ${cfg.color} flex-shrink-0`} /> : <AlertTriangle className={`w-5 h-5 ${cfg.color} flex-shrink-0`} />}
                  <div className="flex-1 min-w-0">
                    <div className="font-display font-bold text-sm uppercase text-foreground">{session.taskName}</div>
                    <div className="text-xs font-mono text-muted-foreground">{formatDate(session.date)} · Risk: {session.riskScore}%</div>
                  </div>
                  <span className={`text-xs font-mono font-bold uppercase ${cfg.color}`}>{cfg.label}</span>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Incident History */}
      {activeWorkerId && history && history.recentIncidents.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display font-bold text-xl text-foreground uppercase border-b-2 border-border pb-2">Site Incidents (Recent)</h3>
          {history.recentIncidents.map(incident => {
            const sev = severityConfig[incident.severity as keyof typeof severityConfig] ?? severityConfig.MEDIUM;
            return (
              <div key={incident.id} data-testid={`incident-row-${incident.id}`} className="bg-card border-2 border-border p-3 flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-mono text-muted-foreground line-clamp-2">{incident.description}</p>
                  <div className="text-xs font-mono text-muted-foreground mt-1">{incident.location} · {formatDate(incident.reportedAt)}</div>
                </div>
                <span className={`${sev.badge} text-xs font-mono font-bold px-2 py-0.5 uppercase flex-shrink-0`}>{incident.severity}</span>
              </div>
            );
          })}
        </div>
      )}

      {/* QR Card Modal */}
      {showQrCard && (() => {
        const worker = workers?.find(w => w.id === showQrCard);
        if (!worker) return null;
        return (
          <WorkerQrCard
            worker={worker}
            domain={DOMAIN}
            onClose={() => setShowQrCard(null)}
          />
        );
      })()}
    </div>
  );
}
