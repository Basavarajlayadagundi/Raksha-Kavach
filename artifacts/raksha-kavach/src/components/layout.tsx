import { Link, useLocation } from "wouter";
import { Shield, CheckSquare, AlertTriangle, Lightbulb, User } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { href: "/", label: "STATUS", icon: Shield },
    { href: "/tasks", label: "TASKS", icon: CheckSquare },
    { href: "/incidents", label: "REPORT", icon: AlertTriangle },
    { href: "/quiz", label: "QUIZ", icon: Lightbulb },
  ];

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground pb-20 md:pb-0 md:flex-row">
      {/* HEADER */}
      <header className="bg-card border-b-4 border-primary p-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-primary text-black p-2 font-display font-bold text-xl leading-none">RK</div>
          <div>
            <h1 className="font-display font-bold text-2xl leading-none tracking-wider text-primary m-0">RAKSHA-KAVACH</h1>
            <p className="text-[10px] font-mono text-muted-foreground uppercase tracking-widest font-bold">Safety Auditor</p>
          </div>
        </div>
        <div className="h-10 w-10 bg-secondary border-2 border-border flex items-center justify-center">
          <User className="w-5 h-5 text-muted-foreground" />
        </div>
      </header>

      {/* MOBILE NAV (BOTTOM) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t-2 border-border z-50 flex">
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} className={`flex-1 flex flex-col items-center justify-center p-3 gap-1 ${isActive ? "bg-primary text-black" : "text-muted-foreground hover:bg-secondary"}`}>
              <item.icon className="w-6 h-6" strokeWidth={isActive ? 2.5 : 2} />
              <span className="font-display text-sm leading-none">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* DESKTOP NAV (SIDEBAR) */}
      <aside className="hidden md:flex w-64 bg-card border-r-2 border-border flex-col p-4 gap-2">
        <div className="text-xs font-mono text-muted-foreground mb-4 uppercase tracking-widest font-bold">Navigation</div>
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} className={`flex items-center gap-3 p-4 border-2 transition-all ${isActive ? "bg-primary text-black border-primary font-bold shadow-[4px_4px_0_0_#000]" : "bg-transparent text-foreground border-border hover:border-primary/50"}`}>
              <item.icon className="w-5 h-5" />
              <span className="font-display text-xl leading-none pt-1">{item.label}</span>
            </Link>
          );
        })}
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 w-full max-w-5xl mx-auto p-4 md:p-8">
        {children}
      </main>
    </div>
  );
}
