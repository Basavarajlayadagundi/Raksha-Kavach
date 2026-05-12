import { useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Shield, Flame, Trophy, X, Printer, HardHat } from "lucide-react";

interface Worker {
  id: number;
  name: string;
  workerId: string;
  role: string;
  department: string;
  phone?: string | null;
  safetyScore: number;
  streak: number;
  totalDays: number;
  safeDays: number;
  joinedAt: string;
}

interface WorkerQrCardProps {
  worker: Worker;
  domain: string;
  onClose: () => void;
}

function getRiskBadge(score: number): { label: string; color: string } {
  if (score >= 80) return { label: "SAFE WORKER", color: "#4ade80" };
  if (score >= 65) return { label: "GOOD STANDING", color: "#facc15" };
  if (score >= 50) return { label: "NEEDS ATTENTION", color: "#f97316" };
  return { label: "AT RISK", color: "#ef4444" };
}

export function WorkerQrCard({ worker, domain, onClose }: WorkerQrCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const profileUrl = `https://${domain}/profile`;
  const badge = getRiskBadge(worker.safetyScore);
  const complianceRate = worker.totalDays > 0
    ? Math.round((worker.safeDays / worker.totalDays) * 100)
    : 100;
  const initials = worker.name.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase();

  function handlePrint() {
    const printContent = cardRef.current?.innerHTML;
    if (!printContent) return;
    const win = window.open("", "_blank", "width=600,height=800");
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Safety ID Card — ${worker.name}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link href="https://fonts.googleapis.com/css2?family=Teko:wght@400;500;600;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { background: white; display: flex; justify-content: center; align-items: flex-start; padding: 20px; font-family: 'Inter', sans-serif; }
          .card { width: 340px; background: #0f0f0f; color: #f5f5f5; border: 4px solid #facc15; page-break-inside: avoid; }
          .card-header { background: #facc15; padding: 16px; display: flex; align-items: center; gap: 12px; }
          .card-header-logo { background: #000; color: #facc15; padding: 6px 10px; font-family: 'Teko', sans-serif; font-weight: 700; font-size: 20px; }
          .card-header-title { font-family: 'Teko', sans-serif; font-weight: 700; font-size: 22px; color: #000; letter-spacing: 2px; }
          .card-header-sub { font-size: 9px; color: #000; opacity: 0.6; font-family: monospace; text-transform: uppercase; letter-spacing: 2px; }
          .card-body { padding: 16px; display: flex; gap: 12px; border-bottom: 2px solid #2a2a2a; }
          .avatar { width: 56px; height: 56px; background: #facc15; color: #000; display: flex; align-items: center; justify-content: center; font-family: 'Teko', sans-serif; font-weight: 700; font-size: 24px; flex-shrink: 0; }
          .worker-name { font-family: 'Teko', sans-serif; font-weight: 700; font-size: 26px; color: #facc15; text-transform: uppercase; line-height: 1; }
          .worker-role { font-size: 11px; color: #999; font-family: monospace; margin-top: 2px; }
          .worker-id { font-size: 11px; font-family: monospace; color: #facc15; font-weight: bold; margin-top: 4px; }
          .worker-phone { font-size: 11px; color: #999; font-family: monospace; }
          .stats { display: grid; grid-template-columns: repeat(4, 1fr); border-bottom: 2px solid #2a2a2a; }
          .stat { padding: 10px 8px; text-align: center; border-right: 1px solid #2a2a2a; }
          .stat:last-child { border-right: none; }
          .stat-value { font-family: 'Teko', sans-serif; font-weight: 700; font-size: 28px; color: #facc15; line-height: 1; }
          .stat-label { font-size: 8px; color: #666; font-family: monospace; text-transform: uppercase; letter-spacing: 1px; margin-top: 2px; }
          .badge-row { padding: 10px 16px; display: flex; align-items: center; gap: 8px; border-bottom: 2px solid #2a2a2a; }
          .status-badge { padding: 4px 12px; font-family: monospace; font-size: 11px; font-weight: bold; letter-spacing: 1px; }
          .qr-section { padding: 16px; display: flex; gap: 16px; align-items: center; }
          .qr-box { background: white; padding: 8px; flex-shrink: 0; }
          .qr-info { flex: 1; }
          .qr-title { font-family: 'Teko', sans-serif; font-size: 16px; font-weight: 700; color: #facc15; text-transform: uppercase; }
          .qr-sub { font-size: 10px; color: #666; font-family: monospace; margin-top: 4px; line-height: 1.5; }
          .gear-reminder { padding: 10px 16px; background: #1a1a0a; border-top: 2px solid #facc15; }
          .gear-title { font-size: 9px; color: #facc15; font-family: monospace; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 6px; font-weight: bold; }
          .gear-items { display: flex; flex-wrap: wrap; gap: 4px; }
          .gear-item { font-size: 9px; font-family: monospace; color: #999; background: #2a2a2a; padding: 2px 6px; }
          .footer { padding: 8px 16px; text-align: center; font-size: 9px; color: #555; font-family: monospace; letter-spacing: 1px; }
          @media print { body { padding: 0; } .card { border: 3px solid #facc15; } }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="card-header">
            <div class="card-header-logo">RK</div>
            <div>
              <div class="card-header-title">RAKSHA-KAVACH</div>
              <div class="card-header-sub">Worker Safety ID Card</div>
            </div>
          </div>
          <div class="card-body">
            <div class="avatar">${initials}</div>
            <div>
              <div class="worker-name">${worker.name}</div>
              <div class="worker-role">${worker.role} · ${worker.department}</div>
              <div class="worker-id">Badge: ${worker.workerId}</div>
              ${worker.phone ? `<div class="worker-phone">${worker.phone}</div>` : ""}
            </div>
          </div>
          <div class="stats">
            <div class="stat"><div class="stat-value" style="color:${badge.color}">${worker.safetyScore}</div><div class="stat-label">Score</div></div>
            <div class="stat"><div class="stat-value" style="color:#f97316">${worker.streak}</div><div class="stat-label">Streak</div></div>
            <div class="stat"><div class="stat-value">${worker.totalDays}</div><div class="stat-label">Days</div></div>
            <div class="stat"><div class="stat-value" style="color:#4ade80">${complianceRate}%</div><div class="stat-label">Safe</div></div>
          </div>
          <div class="badge-row">
            <div class="status-badge" style="background:${badge.color};color:${worker.safetyScore >= 65 ? "#000" : "#fff"}">${badge.label}</div>
            <div style="font-size:10px;color:#666;font-family:monospace">Safety status as of today</div>
          </div>
          <div class="qr-section">
            <div class="qr-box">
              <img src="https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(profileUrl)}&bgcolor=ffffff&color=000000" width="100" height="100" />
            </div>
            <div class="qr-info">
              <div class="qr-title">Scan to View Profile</div>
              <div class="qr-sub">Opens the Raksha-Kavach safety dashboard instantly. View live safety score, gear checklist, and incident history.</div>
            </div>
          </div>
          <div class="gear-reminder">
            <div class="gear-title">Mandatory PPE Reminder</div>
            <div class="gear-items">
              ${["Safety Helmet", "Safety Boots", "Work Gloves", "High-Vis Vest", "Eye Protection"].map(g => `<div class="gear-item">${g}</div>`).join("")}
            </div>
          </div>
          <div class="footer">RAKSHA-KAVACH · WORKER SAFETY AUDITOR · SCAN QR FOR LIVE DATA</div>
        </div>
        <script>window.onload = () => { window.print(); }</script>
      </body>
      </html>
    `);
    win.document.close();
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80" data-testid="qr-card-modal">
      <div className="w-full max-w-md bg-card border-4 border-primary shadow-[8px_8px_0_0_hsl(50_98%_54%_/_0.4)] overflow-hidden">
        {/* Modal Header */}
        <div className="bg-primary px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardHat className="w-5 h-5 text-black" />
            <span className="font-display font-bold text-xl text-black uppercase tracking-wider">Safety ID Card</span>
          </div>
          <button onClick={onClose} data-testid="button-close-qr" className="text-black/60 hover:text-black transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Card Preview */}
        <div ref={cardRef} className="p-5 space-y-0">
          {/* Card top */}
          <div className="border-4 border-primary overflow-hidden bg-background">
            {/* Name + Avatar */}
            <div className="bg-primary/5 border-b-2 border-border p-4 flex items-center gap-4">
              <div className="w-14 h-14 bg-primary text-black flex items-center justify-center font-display font-bold text-2xl flex-shrink-0">
                {initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-display font-bold text-2xl text-primary uppercase leading-tight">{worker.name}</div>
                <div className="text-xs font-mono text-muted-foreground">{worker.role} · {worker.department}</div>
                <div className="text-xs font-mono text-primary font-bold">Badge: {worker.workerId}</div>
                {worker.phone && <div className="text-xs font-mono text-muted-foreground">{worker.phone}</div>}
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-4 border-b-2 border-border">
              {[
                { label: "Score", value: worker.safetyScore, color: badge.color },
                { label: "Streak", value: `${worker.streak}d`, color: "#f97316" },
                { label: "Days", value: worker.totalDays, color: undefined },
                { label: "Safe %", value: `${complianceRate}%`, color: "#4ade80" },
              ].map((s, i) => (
                <div key={i} className={`p-3 text-center ${i > 0 ? "border-l border-border" : ""}`}>
                  <div className="font-display font-bold text-2xl leading-none" style={{ color: s.color ?? "inherit" }}>{s.value}</div>
                  <div className="text-[9px] font-mono text-muted-foreground uppercase tracking-wider mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Status Badge */}
            <div className="px-4 py-2 border-b-2 border-border flex items-center gap-2">
              <div className="px-3 py-1 text-xs font-mono font-bold uppercase tracking-wider" style={{ backgroundColor: badge.color, color: worker.safetyScore >= 65 ? "#000" : "#fff" }}>
                {badge.label}
              </div>
              <span className="text-xs font-mono text-muted-foreground">Safety status · {new Date().toLocaleDateString("en-IN")}</span>
            </div>

            {/* QR Code + Info */}
            <div className="p-4 flex items-center gap-4">
              <div className="bg-white p-2 flex-shrink-0" data-testid="qr-code">
                <QRCodeSVG
                  value={profileUrl}
                  size={96}
                  bgColor="#ffffff"
                  fgColor="#0f0f0f"
                  level="M"
                />
              </div>
              <div className="flex-1">
                <div className="font-display font-bold text-base text-primary uppercase">Scan to View Profile</div>
                <div className="text-xs font-mono text-muted-foreground mt-1 leading-relaxed">
                  Opens live safety dashboard — score, checklist, and incident history.
                </div>
                <div className="text-[9px] font-mono text-muted-foreground mt-2 break-all opacity-60">{profileUrl}</div>
              </div>
            </div>

            {/* Gear reminder strip */}
            <div className="px-4 py-2 bg-primary/5 border-t-2 border-primary/30">
              <div className="text-[9px] font-mono text-primary uppercase tracking-widest font-bold mb-1">Mandatory PPE</div>
              <div className="flex flex-wrap gap-1">
                {["Helmet", "Boots", "Gloves", "Hi-Vis", "Eye Protection"].map(g => (
                  <span key={g} className="text-[9px] font-mono bg-secondary text-muted-foreground px-1.5 py-0.5">{g}</span>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-2 text-center border-t border-border">
              <div className="text-[9px] font-mono text-muted-foreground uppercase tracking-widest">RAKSHA-KAVACH · WORKER SAFETY AUDITOR</div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="px-5 pb-5 flex gap-3">
          <button
            data-testid="button-print-card"
            onClick={handlePrint}
            className="flex-1 bg-primary text-black py-4 font-display font-bold text-xl uppercase flex items-center justify-center gap-2 hover:bg-accent transition-colors"
          >
            <Printer className="w-5 h-5" />
            Print Card
          </button>
          <button
            onClick={onClose}
            data-testid="button-cancel-print"
            className="px-5 border-2 border-border text-muted-foreground font-display font-bold text-lg uppercase hover:border-foreground transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
