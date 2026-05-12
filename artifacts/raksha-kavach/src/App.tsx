import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import { WorkerProvider, useWorker } from "@/context/worker-context";
import { SafetyBriefingModal } from "@/components/safety-briefing-modal";
import { OfflineSyncManager } from "@/components/offline-sync-manager";
import { useListWorkers, getListWorkersQueryKey } from "@workspace/api-client-react";

import Dashboard from "@/pages/dashboard";
import Tasks from "@/pages/tasks";
import Checklist from "@/pages/checklist";
import Incidents from "@/pages/incidents";
import Quiz from "@/pages/quiz";
import Profile from "@/pages/profile";
import Supervisor from "@/pages/supervisor";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/tasks" component={Tasks} />
      <Route path="/checklist" component={Checklist} />
      <Route path="/incidents" component={Incidents} />
      <Route path="/quiz" component={Quiz} />
      <Route path="/profile" component={Profile} />
      <Route path="/supervisor" component={Supervisor} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppWithBriefing() {
  const { activeWorkerId } = useWorker();
  const { data: workers } = useListWorkers({ query: { queryKey: getListWorkersQueryKey() } });
  const activeWorker = workers?.find(w => w.id === activeWorkerId);

  return (
    <>
      <OfflineSyncManager />
      <SafetyBriefingModal workerName={activeWorker?.name} />
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <Layout>
          <Router />
        </Layout>
      </WouterRouter>
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WorkerProvider>
          <AppWithBriefing />
        </WorkerProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
