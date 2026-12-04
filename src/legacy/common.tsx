import { S, derive, fmt, r, type AlertType } from "./sim";

export const alertColor = (t: AlertType) => t === "ok" ? "var(--green)" : t === "critical" ? "var(--red)" : "var(--orange)";
export const alertLabel = (t: AlertType) => t === "ok" ? "Information" : t === "critical" ? "Critique" : "Attention";

/** Overall status and Desert AI message — same rules as the original render(). */
export function overall() {
  const d = derive(), e = S.env;
  let safe = true, msg = "Aucune alerte active — tous les équipements fonctionnent normalement",
    ai = "Les conditions sont chaudes. Pensez à faire une pause et à vérifier vos réserves d'eau.";
  if (e.scenario === "storm") { safe = false; msg = "Tempête de sable simulée — cherchez un abri adapté"; ai = "Vent et poussière élevés. Interrompez l'itinéraire et cherchez un abri."; }
  else if (d.heatLevel === "critical") { safe = false; msg = "Température très élevée détectée — suivez les recommandations de sécurité"; ai = "Température simulée très élevée. Recherchez un abri et demandez de l'aide si nécessaire."; }
  else if (d.waterLevel !== "ok") { safe = false; msg = "Réserve d'eau basse — planifiez le réapprovisionnement"; ai = "La réserve d'eau simulée est basse. Limitez l'effort et planifiez un point d'eau."; }
  else if (S.offline) { msg = "Réseau indisponible — données conservées dans la mémoire locale"; }
  const heatWord = d.heatLevel === "critical" ? "Critique" : d.heatLevel === "high" ? "Élevé" : "Modéré";
  const heatColor = d.heatLevel === "critical" ? "var(--red)" : "var(--orange)";
  return { d, safe, msg, ai, heatWord, heatColor, t: r(d.t), hr: r(S.heart), skin: fmt(S.skin), water: r(S.water), km: fmt(S.distance) + " km" };
}

/** The original hand-drawn route sketch used on Overview and GPS & PathMemory. */
export function LegacyRouteSvg({ filterId }: { filterId: string }) {
  const d = "M70 245 C115 220 100 190 165 195 S220 150 260 165 S300 95 360 125 S410 65 465 90";
  return (
    <svg viewBox="0 0 600 300" preserveAspectRatio="none">
      <defs><filter id={filterId}><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      <path d={d} fill="none" stroke="#ff9d43" strokeWidth="4" strokeLinecap="round" filter={`url(#${filterId})`} />
      <path d={d} fill="none" stroke="#ffe1a5" strokeWidth="1.3" strokeDasharray="3 10" />
      <g fill="#ffb64e" stroke="#fff1d0" strokeWidth="2">
        <circle cx="70" cy="245" r="6" /><circle cx="120" cy="214" r="5" /><circle cx="165" cy="195" r="5" /><circle cx="220" cy="158" r="5" />
        <circle cx="260" cy="165" r="5" /><circle cx="310" cy="118" r="5" /><circle cx="360" cy="125" r="5" /><circle cx="410" cy="80" r="5" />
      </g>
      <circle cx="465" cy="90" r="17" fill="#35b9f555" stroke="#35b9f5" strokeWidth="3" filter={filterId === "glow" ? "url(#glow)" : undefined} />
      <circle cx="465" cy="90" r="5" fill="#fff" />
    </svg>
  );
}

export function Hero({ icon, title, sub, rightLabel, rightValue, children }: { icon: string; title: React.ReactNode; sub: React.ReactNode; rightLabel: string; rightValue: string; children?: React.ReactNode }) {
  return <div className="hero"><div className="explorer">{icon}</div><div><h3>{title}</h3><p>{sub}</p></div><div className="hero-right">{rightLabel}<b>{rightValue}</b></div>{children}</div>;
}

export function FeatureHero({ icon, title, sub, rightLabel, rightValue, extra }: { icon: string; title: string; sub: React.ReactNode; rightLabel: string; rightValue: React.ReactNode; extra?: React.ReactNode }) {
  return <div className="feature-hero"><div className="feature-symbol">{icon}</div><div><h3>{title}</h3><p>{sub}</p>{extra}</div><div className="hero-right">{rightLabel}<b>{rightValue}</b></div></div>;
}

export function Metric({ accent, head, icon, value, unit, status, id }: { accent: string; head: string; icon?: string; value: React.ReactNode; unit?: string; status: React.ReactNode; id?: string }) {
  return (
    <article className="metric" style={{ ["--accent" as any]: accent }}>
      <div className="metric-head"><span>{head}</span>{icon && <span className="metric-icon">{icon}</span>}</div>
      <div className="metric-value" id={id}>{value}{unit && <> <small>{unit}</small></>}</div>
      <div className="status">{status}</div>
    </article>
  );
}
