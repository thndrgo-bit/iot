import type { PageId } from "../app/nav";
import { go } from "../app/nav";
import { useSim, fmt, r } from "../legacy/sim";

export type GearId = "glasses" | "bag" | "jacket" | "band" | "robot";

export type Device = {
  id: GearId; page: PageId; code: string; name: string; side: "left" | "right";
  level: number; levelLabel: string; values: [string, string][]; active: boolean;
};

/** The five connected devices with live values from the shared simulation (same numbers as the dashboard). */
export function useDevices(): Device[] {
  const S = useSim();
  return [
    { id: "glasses", page: "ar", code: "AR-01", name: "Lunettes AR", side: "left", active: S.ar.enabled,
      level: S.ar.battery, levelLabel: "Batterie",
      values: [["Affichage", S.ar.enabled ? "Actif" : "Veille"], ["Carte", S.ar.offline ? "Locale" : "Synchro"]] },
    { id: "bag", page: "bag", code: "BAG-02", name: "Sac SmartBag", side: "left", active: true,
      level: S.water, levelLabel: "Eau",
      values: [["Batterie", `${r(S.battery)} %`], ["Solaire", `${r(S.solar)} %`]] },
    { id: "jacket", page: "clothing", code: "VST-03", name: "Veste SmartClothing", side: "left", active: S.cooling,
      level: r(Math.min(100, Math.max(0, (S.env.temp - 20) * 2.5))), levelLabel: "Charge thermique",
      values: [["Extérieur", `${r(S.env.temp)} °C`], ["Refroid.", S.cooling ? "Actif" : "Veille"]] },
    { id: "band", page: "health", code: "BND-04", name: "Bracelet SmartBand", side: "right", active: true,
      level: r(Math.min(100, (S.heart / 180) * 100)), levelLabel: "Effort",
      values: [["Pouls", `${r(S.heart)} bpm`], ["Peau", `${fmt(S.skin)} °C`]] },
    { id: "robot", page: "companion", code: "BOT-05", name: "Robot Companion", side: "right", active: S.robot.active,
      level: S.robot.charge, levelLabel: "Charge",
      values: [["État", S.robot.active ? "Mission" : "Veille"], ["Poids", `${fmt(S.robot.loadKg)} kg`]] }
  ];
}

/** One device read-out panel; hovering it lights the matching part of the scene. */
export function Callout({ d, hot, setHot }: { d: Device; hot: GearId | null; setHot: (g: GearId | null) => void }) {
  return (
    <button className={"hud-callout " + d.side + (hot === d.id ? " hot" : "") + (hot && hot !== d.id ? " dim" : "")} data-testid={"gear-" + d.id}
      onMouseEnter={() => setHot(d.id)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(d.id)} onBlur={() => setHot(null)}
      onClick={() => go(d.page)}>
      <span className="hud-callout-head"><b>{d.name}</b><span className="hud-link"><i />LIÉ</span></span>
      <span className="hud-code">{d.code} · {d.active ? "ACTIF" : "VEILLE"}</span>
      <span className="hud-values">{d.values.map(([k, v]) => <span key={k}><em>{k}</em><b>{v}</b></span>)}</span>
      <span className="hud-bar" aria-label={`${d.levelLabel} ${r(d.level)} %`}><em>{d.levelLabel}</em><span><i style={{ width: `${Math.max(2, Math.min(100, d.level))}%` }} /></span><b>{r(d.level)}%</b></span>
    </button>
  );
}


/** Radar with the equipped explorer at its centre and the robot on orbit. */
export function HudScene({ hot, setHot }: { hot: GearId | null; setHot: (g: GearId | null) => void }) {
  const part = (id: GearId, page: PageId) => ({
    className: "hud-part" + (hot === id ? " hot" : "") + (hot && hot !== id ? " dim" : ""),
    onMouseEnter: () => setHot(id), onMouseLeave: () => setHot(null), onClick: () => go(page)
  });
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);

  return (
    <svg className="hud-scene" viewBox="0 0 600 600" data-testid="connected-gear" role="img"
      aria-label="Explorateur équipé des lunettes AR, de la veste, du bracelet et du sac connectés, avec le robot en orbite">
      <defs>
        <radialGradient id="hSweep" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(300 300) scale(270)">
          <stop offset="0" stopColor="#35b9f5" stopOpacity=".0" /><stop offset="1" stopColor="#35b9f5" stopOpacity=".28" />
        </radialGradient>
        <radialGradient id="hCore"><stop offset="0" stopColor="#f6b94b" stopOpacity=".16" /><stop offset="1" stopColor="#f6b94b" stopOpacity="0" /></radialGradient>
        <linearGradient id="hFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a2c47" /><stop offset="1" stopColor="#0b1729" /></linearGradient>
        <linearGradient id="hJacket" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a3d5c" /><stop offset="1" stopColor="#14223a" /></linearGradient>
      </defs>

      {/* radar */}
      <circle cx="300" cy="300" r="270" fill="url(#hCore)" />
      <g className="hud-rings">
        <circle cx="300" cy="300" r="270" /><circle cx="300" cy="300" r="205" /><circle cx="300" cy="300" r="140" className="faint" />
        <path d="M300 22v40M300 538v40M22 300h40M538 300h40" />
      </g>
      <g className="hud-ticks">{ticks.map(a => <line key={a} x1="300" y1={a % 45 === 0 ? 30 : 36} x2="300" y2="42" transform={`rotate(${a} 300 300)`} />)}</g>
      <g className="hud-cardinals"><text x="300" y="18">N</text><text x="586" y="304">E</text><text x="300" y="596">S</text><text x="14" y="304">O</text></g>
      <g className="hud-sweep"><path d="M300 300 L300 30 A270 270 0 0 1 491 109 Z" fill="url(#hSweep)" /></g>

      {/* leader lines: from each worn device toward its read-out panel */}
      <g className="hud-leaders">
        <path className={hot === "glasses" ? "on" : ""} d="M276 152 L200 120 L40 120" /><circle cx="40" cy="120" r="3" />
        <path className={hot === "bag" ? "on" : ""} d="M206 236 L160 300 L40 300" /><circle cx="40" cy="300" r="3" />
        <path className={hot === "jacket" ? "on" : ""} d="M290 330 L200 470 L40 470" /><circle cx="40" cy="470" r="3" />
        <path className={hot === "band" ? "on" : ""} d="M382 300 L440 270 L560 270" /><circle cx="560" cy="270" r="3" />
      </g>

      {/* explorer (same line-art as the dashboard concept, centred on the radar) */}
      <g transform="translate(117 76)">
        <g {...part("bag", "bag")}>
          <rect x="88" y="112" width="58" height="118" rx="14" fill="url(#hFill)" />
          <rect x="94" y="100" width="46" height="18" rx="4" className="hud-solar" />
          <path d="M101 100v18M110 100v18M119 100v18M128 100v18" className="hud-thin" />
          <rect x="96" y="170" width="34" height="40" rx="6" fill="none" />
          <rect x="80" y="150" width="10" height="44" rx="4" className="hud-water" />
          <circle cx="117" cy="146" r="5" className="hud-led" />
        </g>
        <g className="hud-body">
          <path d="M160 268 L152 392 L172 392 L182 290 L192 392 L212 392 L206 268Z" fill="url(#hFill)" />
          <path d="M146 392h30l4 14h-38zM188 392h30l6 14h-38z" fill="#2a3d5c" />
        </g>
        <g {...part("jacket", "clothing")}>
          <path d="M142 118 Q183 102 224 118 L232 272 Q183 284 136 272Z" fill="url(#hJacket)" />
          <path d="M142 122 L112 200 L120 248 L138 246 L136 204 L150 170" fill="url(#hJacket)" />
          <path d="M224 122 L252 196 L262 232 L246 238 L232 206 L218 172" fill="url(#hJacket)" />
          <path d="M183 112 L183 276" className="hud-thin" />
          <path d="M166 112 L183 136 L200 112" fill="none" />
          <path d="M152 160h18M152 172h18M196 160h18M196 172h18" className="hud-vent" />
        </g>
        <g className="hud-body">
          <path d="M183 112 v-14" stroke="#c6ab80" strokeWidth="9" />
          <circle cx="183" cy="74" r="25" fill="#c6ab80" fillOpacity=".85" />
          <path d="M156 72 Q160 40 183 44 Q206 40 210 72 Q206 62 183 62 Q160 62 156 72Z" fill="#e8dcc4" />
          <path d="M156 72 Q150 100 166 108" fill="none" stroke="#e8dcc4" strokeWidth="5" />
        </g>
        {/* AR glasses: wrap-around visor with a lens read-out */}
        <g {...part("glasses", "ar")}>
          <path d="M160 70 Q183 62 208 70 L206 82 Q183 88 160 82Z" className="hud-lens" />
          <path d="M160 74 L150 70 M208 74 L214 70" fill="none" />
          <path d="M168 76h10M188 76h12" className="hud-glint" />
          <circle cx="203" cy="73" r="2" className="hud-led" />
        </g>
        <g {...part("band", "health")}>
          <rect x="246" y="222" width="22" height="15" rx="5" transform="rotate(-24 257 229)" fill="url(#hFill)" />
          <rect x="251" y="225" width="12" height="8" rx="2" transform="rotate(-24 257 229)" className="hud-screen" />
          <circle cx="257" cy="229" r="16" className="hud-pulse" />
          <circle cx="257" cy="229" r="26" className="hud-pulse late" />
        </g>
      </g>

      {/* robot companion on orbit, kept upright */}
      <g className="hud-orbit-path"><circle cx="300" cy="300" r="238" /></g>
      <g className="hud-orbit">
        <g transform="translate(300 62)">
          <g className="hud-upright">
            <g {...part("robot", "companion")}>
              <circle cx="0" cy="0" r="34" className="hud-target" />
              <path d="M0 -22 v-8" className="hud-thin" /><circle cx="0" cy="-31" r="3" className="hud-led" />
              <rect x="-17" y="-22" width="34" height="22" rx="7" fill="url(#hFill)" />
              <rect x="-12" y="-16" width="24" height="9" rx="4" fill="#07101f" />
              <circle cx="-5" cy="-11.5" r="2" className="hud-eye" /><circle cx="5" cy="-11.5" r="2" className="hud-eye" />
              <rect x="-21" y="2" width="42" height="24" rx="6" fill="url(#hFill)" />
              <rect x="-25" y="27" width="50" height="11" rx="5.5" fill="#0b1729" />
              <circle cx="-15" cy="32.5" r="3" fill="none" /><circle cx="0" cy="32.5" r="3" fill="none" /><circle cx="15" cy="32.5" r="3" fill="none" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
