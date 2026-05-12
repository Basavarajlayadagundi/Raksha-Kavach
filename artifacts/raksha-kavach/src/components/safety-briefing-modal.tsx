import { useState, useEffect } from "react";
import { Shield, AlertTriangle, CloudRain, Sun, Wind, Thermometer, CheckCircle2, X, Zap } from "lucide-react";

const BRIEFING_KEY = "rk-briefing-date";

interface WeatherData {
  temp: number;
  windspeed: number;
  weatherCode: number;
  condition: string;
  icon: "sun" | "rain" | "wind" | "storm";
  riskBoost: number;
  riskReason: string;
}

const DAILY_TIPS = [
  "Never start work at height without first inspecting your harness for cuts, fraying, or damaged hardware.",
  "Before welding, check that all flammable materials within 10 metres have been cleared or covered.",
  "Chemical containers must be labelled at all times — never store chemicals in unmarked bottles.",
  "If you feel unsafe, you have the right to stop work. No deadline is worth your life.",
  "Inspect your PPE before every shift. Damaged gear provides zero protection.",
  "Three points of contact when climbing — two hands and one foot, or one hand and two feet.",
  "Always lock out / tag out electrical equipment before maintenance. Assume wires are live.",
  "Drink water every 30 minutes in hot weather. Heat exhaustion impairs your judgment — a dangerous state on site.",
  "Never work in an excavation without checking for shoring. Soil can collapse without warning.",
  "Report every near miss immediately. The next worker in the same spot may not be as lucky.",
  "Keep walkways and emergency exits clear at all times — never store materials in passageways.",
  "Wear your hard hat at all times on site. Falling objects cause 10% of all construction fatalities.",
];

function getTodayTip(): string {
  const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
  return DAILY_TIPS[dayOfYear % DAILY_TIPS.length];
}

function decodeWeatherCode(code: number): { condition: string; icon: "sun" | "rain" | "wind" | "storm"; riskBoost: number; riskReason: string } {
  if (code === 0 || code === 1) return { condition: "Clear Sky", icon: "sun", riskBoost: 0, riskReason: "" };
  if (code <= 3) return { condition: "Partly Cloudy", icon: "sun", riskBoost: 0, riskReason: "" };
  if (code <= 49) return { condition: "Foggy / Hazy", icon: "wind", riskBoost: 15, riskReason: "Low visibility — height work and crane operations at higher risk today." };
  if (code <= 57) return { condition: "Drizzle", icon: "rain", riskBoost: 20, riskReason: "Wet surfaces — slip hazard elevated. Non-slip boots mandatory." };
  if (code <= 67) return { condition: "Rain", icon: "rain", riskBoost: 30, riskReason: "Rain increases slip and electrical hazard risk. Review outdoor task safety." };
  if (code <= 77) return { condition: "Snow / Sleet", icon: "rain", riskBoost: 40, riskReason: "Icy surfaces — height work not recommended. Extra caution required." };
  if (code <= 82) return { condition: "Rain Showers", icon: "rain", riskBoost: 25, riskReason: "Intermittent rain — surfaces will be wet. Electrical equipment must be covered." };
  if (code <= 99) return { condition: "Thunderstorm", icon: "storm", riskBoost: 60, riskReason: "THUNDERSTORM — halt all height work and crane operations immediately." };
  return { condition: "Unknown", icon: "sun", riskBoost: 0, riskReason: "" };
}

async function fetchWeather(): Promise<WeatherData | null> {
  try {
    // Default: New Delhi, India. In a real deployment, use browser geolocation.
    const res = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=28.6139&longitude=77.2090&current=temperature_2m,windspeed_10m,weathercode&timezone=Asia%2FKolkata"
    );
    if (!res.ok) return null;
    const json = await res.json();
    const temp = Math.round(json.current.temperature_2m);
    const windspeed = Math.round(json.current.windspeed_10m);
    const weatherCode = json.current.weathercode;
    const decoded = decodeWeatherCode(weatherCode);
    let riskBoost = decoded.riskBoost;
    let riskReason = decoded.riskReason;
    if (windspeed > 40) {
      riskBoost = Math.max(riskBoost, 35);
      riskReason = riskReason || `High wind speed (${windspeed} km/h) — scaffolding and height work are dangerous today.`;
    }
    if (temp > 40) {
      riskBoost = Math.max(riskBoost, 20);
      riskReason = riskReason || `Extreme heat (${temp}°C) — mandatory hydration breaks every 30 minutes.`;
    }
    return { temp, windspeed, weatherCode, ...decoded, riskBoost, riskReason };
  } catch {
    return null;
  }
}

function WeatherIcon({ icon, size = 6 }: { icon: WeatherData["icon"]; size?: number }) {
  const cls = `w-${size} h-${size}`;
  if (icon === "rain") return <CloudRain className={`${cls} text-blue-400`} />;
  if (icon === "wind") return <Wind className={`${cls} text-muted-foreground`} />;
  if (icon === "storm") return <Zap className={`${cls} text-destructive`} />;
  return <Sun className={`${cls} text-primary`} />;
}

export function SafetyBriefingModal({ workerName }: { workerName?: string }) {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState<"briefing" | "tip" | "weather">("briefing");
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    const lastSeen = localStorage.getItem(BRIEFING_KEY);
    const today = new Date().toDateString();
    if (lastSeen !== today) {
      setVisible(true);
      fetchWeather().then(w => {
        setWeather(w);
        setWeatherLoading(false);
      });
    }
  }, []);

  function dismiss() {
    localStorage.setItem(BRIEFING_KEY, new Date().toDateString());
    setVisible(false);
  }

  if (!visible) return null;

  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const tip = getTodayTip();
  const overallRisk = weather?.riskBoost ?? 0;
  const riskColor = overallRisk === 0 ? "text-green-400" : overallRisk < 25 ? "text-primary" : overallRisk < 40 ? "text-accent" : "text-destructive";
  const riskLabel = overallRisk === 0 ? "LOW" : overallRisk < 25 ? "ELEVATED" : overallRisk < 40 ? "HIGH" : "CRITICAL";
  const riskBorder = overallRisk === 0 ? "border-green-600" : overallRisk < 25 ? "border-primary" : overallRisk < 40 ? "border-accent" : "border-destructive";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80">
      <div className="w-full max-w-lg bg-card border-4 border-primary shadow-[8px_8px_0_0_hsl(50_98%_54%_/_0.4)] overflow-hidden">
        {/* Header */}
        <div className="bg-primary px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-7 h-7 text-black" />
            <div>
              <div className="font-display font-bold text-2xl text-black uppercase leading-none">Safety Briefing</div>
              <div className="text-[10px] font-mono text-black/70 uppercase tracking-wider">Start of Day — Mandatory</div>
            </div>
          </div>
          <div className="text-xs font-mono text-black/60 uppercase">{today}</div>
        </div>

        {/* Step: Briefing */}
        {step === "briefing" && (
          <div className="p-5 space-y-4">
            {workerName && (
              <div className="text-xs font-mono text-muted-foreground">
                Good morning, <span className="text-primary font-bold uppercase">{workerName}</span>
              </div>
            )}

            {/* Weather Risk */}
            <div className={`border-2 ${riskBorder} p-4 space-y-2`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Today's Weather Risk</span>
                {weatherLoading ? (
                  <span className="text-xs font-mono text-muted-foreground animate-pulse">Loading...</span>
                ) : weather ? (
                  <WeatherIcon icon={weather.icon} size={5} />
                ) : null}
              </div>

              {!weatherLoading && weather ? (
                <>
                  <div className="flex items-center gap-4">
                    <div className={`text-5xl font-display font-bold ${riskColor}`}>{riskLabel}</div>
                    <div className="text-right">
                      <div className="flex items-center gap-1">
                        <Thermometer className="w-3 h-3 text-muted-foreground" />
                        <span className="text-sm font-mono">{weather.temp}°C</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Wind className="w-3 h-3 text-muted-foreground" />
                        <span className="text-sm font-mono">{weather.windspeed} km/h</span>
                      </div>
                      <div className="text-xs font-mono text-muted-foreground">{weather.condition}</div>
                    </div>
                  </div>
                  {weather.riskReason && (
                    <div className={`flex items-start gap-2 text-xs font-mono ${riskColor}`}>
                      <AlertTriangle className="w-3 h-3 flex-shrink-0 mt-0.5" />
                      {weather.riskReason}
                    </div>
                  )}
                  {!weather.riskReason && (
                    <div className="text-xs font-mono text-green-400">Weather conditions are safe for all outdoor tasks today.</div>
                  )}
                </>
              ) : !weatherLoading && (
                <div className="text-xs font-mono text-muted-foreground">Weather data unavailable — assume standard safety precautions.</div>
              )}
            </div>

            {/* Core reminders */}
            <div className="space-y-2">
              <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Before You Start Work</div>
              {[
                "Inspect all PPE — reject any damaged equipment",
                "Complete the gear checklist before your task begins",
                "Know the location of first aid kits and emergency exits",
                "Report any unsafe conditions to your supervisor immediately",
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                  <span className="text-sm font-mono text-foreground">{item}</span>
                </div>
              ))}
            </div>

            <button
              data-testid="button-briefing-next"
              onClick={() => setStep("tip")}
              className="w-full bg-primary text-black py-3 font-display font-bold text-lg uppercase hover:bg-accent transition-colors"
            >
              Continue — Safety Tip of the Day
            </button>
          </div>
        )}

        {/* Step: Tip */}
        {step === "tip" && (
          <div className="p-5 space-y-5">
            <div>
              <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-3">Safety Tip of the Day</div>
              <div className="bg-primary/10 border-2 border-primary p-4">
                <div className="text-sm font-mono text-foreground leading-relaxed" data-testid="text-daily-tip">"{tip}"</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono text-muted-foreground uppercase tracking-widest">Emergency Numbers</div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: "Ambulance", num: "108" },
                  { label: "Police", num: "100" },
                  { label: "Fire", num: "101" },
                  { label: "Disaster", num: "112" },
                ].map(({ label, num }) => (
                  <div key={label} className="bg-secondary border border-border p-2 flex items-center gap-2">
                    <span className="text-primary font-display font-bold text-xl">{num}</span>
                    <span className="text-xs font-mono text-muted-foreground uppercase">{label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="flex items-start gap-3 cursor-pointer group">
                <div
                  data-testid="checkbox-acknowledge"
                  onClick={() => setAcknowledged(a => !a)}
                  className={`w-6 h-6 border-2 flex items-center justify-center flex-shrink-0 mt-0.5 transition-all cursor-pointer ${acknowledged ? "bg-primary border-primary" : "border-border group-hover:border-primary/50"}`}
                >
                  {acknowledged && <CheckCircle2 className="w-4 h-4 text-black" />}
                </div>
                <span className="text-xs font-mono text-muted-foreground leading-relaxed">
                  I have read and understood today's safety briefing. I will follow all safety protocols, wear mandatory PPE, and report any hazards or near misses immediately.
                </span>
              </label>
            </div>

            <button
              data-testid="button-briefing-confirm"
              onClick={dismiss}
              disabled={!acknowledged}
              className="w-full bg-primary text-black py-4 font-display font-bold text-xl uppercase flex items-center justify-center gap-2 hover:bg-accent transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Shield className="w-5 h-5" />
              Start Day Safely
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export function resetBriefingForDemo() {
  localStorage.removeItem(BRIEFING_KEY);
}
