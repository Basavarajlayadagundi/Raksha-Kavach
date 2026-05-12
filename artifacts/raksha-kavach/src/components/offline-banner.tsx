import { useEffect, useState } from "react";
import { WifiOff, Wifi, RefreshCw, AlertCircle } from "lucide-react";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { queueLength } from "@/lib/offline-queue";

interface OfflineBannerProps {
  onSync?: () => void;
  isSyncing?: boolean;
}

export function OfflineBanner({ onSync, isSyncing }: OfflineBannerProps) {
  const isOnline = useNetworkStatus();
  const [pendingCount, setPendingCount] = useState(0);
  const [justReconnected, setJustReconnected] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    const update = () => setPendingCount(queueLength());
    update();
    const id = setInterval(update, 2000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!isOnline) {
      setWasOffline(true);
      setJustReconnected(false);
    } else if (wasOffline) {
      setJustReconnected(true);
      setWasOffline(false);
      const t = setTimeout(() => setJustReconnected(false), 4000);
      return () => clearTimeout(t);
    }
  }, [isOnline, wasOffline]);

  if (isOnline && !justReconnected && pendingCount === 0) return null;

  if (justReconnected && pendingCount === 0) {
    return (
      <div
        data-testid="banner-reconnected"
        className="fixed top-0 left-0 right-0 z-[90] bg-green-600 text-black px-4 py-2 flex items-center justify-center gap-2 font-mono text-xs uppercase tracking-widest animate-in slide-in-from-top"
      >
        <Wifi className="w-4 h-4" />
        Back online — all data is in sync
      </div>
    );
  }

  if (isOnline && pendingCount > 0) {
    return (
      <div
        data-testid="banner-sync-pending"
        className="fixed top-0 left-0 right-0 z-[90] bg-primary text-black px-4 py-2 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest">
          <AlertCircle className="w-4 h-4" />
          {pendingCount} action{pendingCount !== 1 ? "s" : ""} queued offline — syncing now…
        </div>
        {onSync && (
          <button
            data-testid="button-sync-now"
            onClick={onSync}
            disabled={isSyncing}
            className="flex items-center gap-1 text-xs font-mono uppercase font-bold border border-black px-2 py-0.5 hover:bg-black/10 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${isSyncing ? "animate-spin" : ""}`} />
            {isSyncing ? "Syncing…" : "Sync Now"}
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      data-testid="banner-offline"
      className="fixed top-0 left-0 right-0 z-[90] bg-destructive text-white px-4 py-2 flex items-center justify-center gap-2 font-mono text-xs uppercase tracking-widest"
    >
      <WifiOff className="w-4 h-4" />
      You are offline — actions will be saved and synced when reconnected
    </div>
  );
}
