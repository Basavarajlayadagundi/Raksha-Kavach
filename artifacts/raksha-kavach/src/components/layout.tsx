import { Link, useLocation } from "wouter";
import { Shield, CheckSquare, AlertTriangle, Lightbulb, User, Users } from "lucide-react";
import { useWorker } from "@/context/worker-context";
import { useListWorkers, getListWorkersQueryKey } from "@workspace/api-client-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { activeWorkerId } = useWorker();
  const { data: workers } = useListWorkers({ query: { queryKey: getListWorkersQueryKey() } });

  const activeWorker = workers?.find(w => w.id === activeWorkerId);

  const navItems = [
    { href: "/", label: "STATUS", icon: Shield },
    { href: "/tasks", label: "TASKS", icon: CheckSquare },
    { href: "/incidents", label: "REPORT", icon: AlertTriangle },
    { href: "/quiz", label: "QUIZ", icon: Lightbulb },
    { href: "/supervisor", label: "SITE", icon: Users },
    { href: "/profile", label: "PROFILE", icon: User },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground pb-20 md:pb-0 md:flex-row">
      {/* HEADER */}
      <header className="bg-card border-b-4 border-primary p-3 flex items-center justify-between sticky top-0 z-50 md:hidden">
        <div className="flex items-center gap-3">
          <div className="bg-primary text-black p-2 font-display font-bold text-xl leading-none">RK</div>
          <div>
            <h1 className="font-display font-bold text-2xl leading-none tracking-wider text-primary m-0">RAKSHA-KAVACH</h1>
            <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest font-bold">Safety Auditor</p>
          </div>
        </div>
        <Link href="/profile" data-testid="link-profile-header">
          <div className="flex items-center gap-2 border-2 border-border px-3 py-1.5 hover:border-primary transition-colors">
            <div className="w-6 h-6 bg-primary text-black flex items-center justify-center font-display font-bold text-xs">
              {activeWorker
                ? activeWorker.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()
                : <User className="w-4 h-4" />}
            </div>
            <span className="text-xs font-mono text-muted-foreground hidden sm:block">
              {activeWorker ? activeWorker.name.split(" ")[0] : "Select Profile"}
            </span>
          </div>
        </Link>
      </header>

      {/* MOBILE NAV (BOTTOM) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t-2 border-border z-50 flex">
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              data-testid={`nav-mobile-${item.label.toLowerCase()}`}
              className={`flex-1 flex flex-col items-center justify-center p-2 gap-1 ${isActive ? "bg-primary text-black" : "text-muted-foreground hover:bg-secondary"}`}
            >
              <item.icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 2} />
              <span className="font-display text-[10px] leading-none">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex w-64 bg-card border-r-2 border-border flex-col sticky top-0 h-screen">
        {/* Logo */}
        <div className="p-5 border-b-4 border-primary">
          <div className="flex items-center gap-3">
            <div className="bg-primary text-black p-2 font-display font-bold text-2xl leading-none">RK</div>
            <div>
              <h1 className="font-display font-bold text-2xl leading-none tracking-wider text-primary">RAKSHA-KAVACH</h1>
              <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest font-bold">Safety Auditor</p>
            </div>
          </div>
        </div>

        {/* Active Worker */}
        <Link href="/profile" data-testid="link-profile-sidebar" className="p-4 border-b-2 border-border flex items-center gap-3 hover:bg-secondary transition-colors group">
          <div className={`w-10 h-10 flex items-center justify-center font-display font-bold flex-shrink-0 ${activeWorker ? "bg-primary text-black" : "bg-secondary text-muted-foreground border-2 border-border"}`}>
            {activeWorker
              ? activeWorker.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()
              : <User className="w-5 h-5" />}
          </div>
          <div className="flex-1 min-w-0">
            {activeWorker ? (
              <>
                <div className="font-display font-bold text-sm text-primary uppercase truncate" data-testid="sidebar-worker-name">{activeWorker.name}</div>
                <div className="text-[10px] font-mono text-muted-foreground truncate">{activeWorker.role} · {activeWorker.workerId}</div>
              </>
            ) : (
              <>
                <div className="font-display font-bold text-sm text-muted-foreground uppercase">No Profile Active</div>
                <div className="text-[10px] font-mono text-primary">Tap to set up</div>
              </>
            )}
          </div>
        </Link>

        {/* Nav Items */}
        <nav className="flex-1 p-4 space-y-2">
          <div className="text-xs font-mono text-muted-foreground mb-3 uppercase tracking-widest font-bold">Navigation</div>
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                data-testid={`nav-desktop-${item.label.toLowerCase()}`}
                className={`flex items-center gap-3 p-4 border-2 transition-all ${isActive
                  ? "bg-primary text-black border-primary font-bold shadow-[4px_4px_0_0_#000]"
                  : "bg-transparent text-foreground border-border hover:border-primary/50"}`}
              >
                <item.icon className="w-5 h-5" />
                <span className="font-display text-xl leading-none pt-1">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Safety Score in sidebar */}
        {activeWorker && (
          <div className="p-4 border-t-2 border-border">
            <div className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest mb-1">Safety Score</div>
            <div className="text-4xl font-display font-bold text-primary">{activeWorker.safetyScore}</div>
            <div className="text-xs font-mono text-accent">{activeWorker.streak} day streak</div>
          </div>
        )}
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}
