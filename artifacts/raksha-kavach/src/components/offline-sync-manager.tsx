import { useEffect, useRef, useState } from "react";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { getQueue, dequeue, clearQueue } from "@/lib/offline-queue";
import { useToast } from "@/hooks/use-toast";
import { OfflineBanner } from "./offline-banner";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function flushQueue(toast: ReturnType<typeof useToast>["toast"]): Promise<number> {
  const queue = getQueue();
  if (queue.length === 0) return 0;

  let synced = 0;
  let failed = 0;

  while (true) {
    const action = dequeue();
    if (!action) break;

    try {
      if (action.type === "COMPLETE_CHECKLIST") {
        const { sessionId, workerId, gearItems } = action.payload;
        const res = await fetch(`${BASE}/api/sessions/${sessionId}/complete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ workerId, gearItems }),
        });
        if (!res.ok) throw new Error("Server error");
        synced++;
      } else if (action.type === "REPORT_INCIDENT") {
        const res = await fetch(`${BASE}/api/incidents`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(action.payload),
        });
        if (!res.ok) throw new Error("Server error");
        synced++;
      } else if (action.type === "SUBMIT_QUIZ") {
        const { questionId, selectedAnswer, workerId } = action.payload;
        const res = await fetch(`${BASE}/api/quiz/${questionId}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ selectedAnswer, workerId }),
        });
        if (!res.ok) throw new Error("Server error");
        synced++;
      }
    } catch {
      failed++;
    }
  }

  if (synced > 0) {
    toast({
      title: `Synced ${synced} offline action${synced !== 1 ? "s" : ""}`,
      description: failed > 0 ? `${failed} failed — they were discarded.` : "All data is up to date.",
    });
  }

  return synced;
}

export function OfflineSyncManager() {
  const isOnline = useNetworkStatus();
  const { toast } = useToast();
  const hasSynced = useRef(false);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    if (isOnline && !hasSynced.current) {
      hasSynced.current = true;
      setIsSyncing(true);
      flushQueue(toast).finally(() => setIsSyncing(false));
    }
    if (!isOnline) {
      hasSynced.current = false;
    }
  }, [isOnline, toast]);

  async function handleManualSync() {
    setIsSyncing(true);
    await flushQueue(toast);
    setIsSyncing(false);
  }

  return <OfflineBanner onSync={handleManualSync} isSyncing={isSyncing} />;
}
