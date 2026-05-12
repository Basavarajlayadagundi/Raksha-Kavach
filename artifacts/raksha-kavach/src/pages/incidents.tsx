import { useState } from "react";
import { useListIncidents, useReportIncident, getListIncidentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertTriangle, Plus, X, ChevronDown, WifiOff } from "lucide-react";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { enqueue } from "@/lib/offline-queue";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

const incidentSchema = z.object({
  description: z.string().min(10, "Describe what happened (min 10 characters)"),
  severity: z.enum(["LOW", "MEDIUM", "HIGH"]),
  location: z.string().min(2, "Specify the location"),
  taskName: z.string().min(2, "Specify the task"),
});

type IncidentForm = z.infer<typeof incidentSchema>;

const severityConfig = {
  LOW: { label: "LOW", badge: "bg-green-600 text-black", border: "border-green-600", text: "text-green-400" },
  MEDIUM: { label: "MEDIUM", badge: "bg-yellow-500 text-black", border: "border-yellow-500", text: "text-yellow-400" },
  HIGH: { label: "HIGH", badge: "bg-red-600 text-white", border: "border-red-600", text: "text-red-500" },
};

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
}

export default function Incidents() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const isOnline = useNetworkStatus();
  const [showForm, setShowForm] = useState(false);

  const { data: incidents, isLoading } = useListIncidents({ query: { queryKey: getListIncidentsQueryKey() } });
  const reportIncident = useReportIncident();

  const form = useForm<IncidentForm>({
    resolver: zodResolver(incidentSchema),
    defaultValues: { description: "", severity: "MEDIUM", location: "", taskName: "" },
  });

  function onSubmit(values: IncidentForm) {
    if (!isOnline) {
      enqueue({ type: "REPORT_INCIDENT", payload: { description: values.description, location: values.location, severity: values.severity, reportedBy: values.taskName } });
      toast({ title: "Saved offline", description: "Incident queued — will sync automatically when you reconnect." });
      form.reset();
      setShowForm(false);
      return;
    }
    reportIncident.mutate(
      { data: values },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListIncidentsQueryKey() });
          toast({ title: "Incident reported", description: "Near miss logged successfully. Thank you for keeping the site safe." });
          form.reset();
          setShowForm(false);
        },
        onError: () => {
          enqueue({ type: "REPORT_INCIDENT", payload: { description: values.description, location: values.location, severity: values.severity, reportedBy: values.taskName } });
          toast({ title: "Saved offline", description: "Could not reach server — queued for sync." });
          form.reset();
          setShowForm(false);
        },
      }
    );
  }

  return (
    <div className="space-y-6" data-testid="incidents-page">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-display font-bold text-primary uppercase tracking-wider">Incident Log</h2>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Near miss reports</p>
        </div>
        <button
          data-testid="button-report-incident"
          onClick={() => setShowForm(!showForm)}
          className="bg-destructive text-destructive-foreground px-4 py-2 font-display font-bold text-sm uppercase flex items-center gap-2 hover:opacity-80 transition-opacity"
        >
          {showForm ? <X className="w-4 h-4" /> : !isOnline ? <WifiOff className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showForm ? "Cancel" : !isOnline ? "Report (Offline)" : "Report Near Miss"}
        </button>
      </div>

      {/* Report Form */}
      {showForm && (
        <div className="bg-card border-2 border-destructive p-5 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-5 h-5 text-destructive" />
            <h3 className="font-display font-bold text-xl uppercase text-destructive">Report a Near Miss</h3>
          </div>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="taskName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Task / Activity</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-task-name" placeholder="e.g. Welding, Height Work" className="bg-secondary border-border font-mono" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="location"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Location</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-location" placeholder="e.g. Block B - Level 3" className="bg-secondary border-border font-mono" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="severity"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Severity</FormLabel>
                    <FormControl>
                      <div className="grid grid-cols-3 gap-2">
                        {(["LOW", "MEDIUM", "HIGH"] as const).map((s) => {
                          const cfg = severityConfig[s];
                          return (
                            <button
                              key={s}
                              type="button"
                              data-testid={`button-severity-${s.toLowerCase()}`}
                              onClick={() => field.onChange(s)}
                              className={`py-3 font-display font-bold text-lg uppercase border-2 transition-all ${
                                field.value === s
                                  ? `${cfg.badge} ${cfg.border}`
                                  : "bg-secondary border-border text-muted-foreground hover:border-foreground/30"
                              }`}
                            >
                              {s}
                            </button>
                          );
                        })}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="font-mono text-xs uppercase tracking-widest text-muted-foreground">What Happened?</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        data-testid="input-description"
                        placeholder="Describe the near miss in detail. What could have been prevented? What gear was missing?"
                        className="bg-secondary border-border font-mono min-h-24"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <button
                type="submit"
                data-testid="button-submit-incident"
                disabled={reportIncident.isPending}
                className="w-full bg-destructive text-destructive-foreground py-4 font-display font-bold text-xl uppercase hover:opacity-80 transition-opacity disabled:opacity-50"
              >
                {reportIncident.isPending ? "Reporting..." : "Submit Report"}
              </button>
            </form>
          </Form>
        </div>
      )}

      {/* Incident List */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-24 bg-muted animate-pulse" />)}
        </div>
      ) : incidents?.length === 0 ? (
        <div className="bg-card border-2 border-border p-10 text-center">
          <AlertTriangle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="font-display text-xl font-bold text-muted-foreground uppercase">No Incidents Reported</p>
          <p className="text-sm text-muted-foreground mt-1">Report near misses to help prevent future accidents.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {incidents?.map((incident) => {
            const sev = severityConfig[incident.severity as keyof typeof severityConfig] ?? severityConfig.MEDIUM;
            return (
              <div
                key={incident.id}
                data-testid={`incident-card-${incident.id}`}
                className={`bg-card border-2 ${sev.border} p-4 space-y-2`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`${sev.badge} text-xs font-mono font-bold px-2 py-0.5 uppercase`}>{incident.severity}</span>
                    <span className="font-display font-bold text-sm uppercase text-foreground">{incident.taskName}</span>
                    <span className="text-xs font-mono text-muted-foreground">{incident.location}</span>
                  </div>
                  <span className="text-xs font-mono text-muted-foreground whitespace-nowrap">{formatDate(incident.reportedAt)}</span>
                </div>
                <p className="text-sm text-muted-foreground font-mono">{incident.description}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
