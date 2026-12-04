import { useState } from "react";
import { go, type PageId } from "../app/nav";
import { useSim, fmt, r } from "../legacy/sim";

type GearId = "band" | "jacket" | "bag" | "robot";

/**
 * Landing-page showcase of the explorer's connected equipment: a line-art scene (bracelet, jacket,
 * backpack, robot companion) with live values from the same simulation the dashboard uses.
 * Hovering or focusing a card lights up its device; clicking opens the device's page.
 */
export function ConnectedGear() {
  const S = useSim();
  const [hot, setHot] = useState<GearId | null>(null);

  const GEAR: { id: GearId; page: PageId; ico: string; name: string; role: string; stats: [string, string][]; side: "left" | "right" }[] = [
    { id: "band", page: "health", ico: "⌚", name: "Bracelet SmartBand", role: "Fréquence cardiaque et température cutanée au poignet.", side: "left",
      stats: [["Pouls", `${r(S.heart)} bpm`], ["Peau", `${fmt(S.skin)} °C`]] },
    { id: "jacket", page: "clothing", ico: "🧥", name: "Veste SmartClothing", role: "Régulation thermique et capteurs de confort.", side: "left",
      stats: [["Extérieur", `${r(S.env.temp)} °C`], ["Refroidissement", S.cooling ? "Actif" : "En veille"]] },
    { id: "bag", page: "bag", ico: "🎒", name: "Sac SmartBag", role: "Réserve d'eau, batterie, panneau solaire et passerelle GPS ESP32.", side: "right",
      stats: [["Eau", `${r(S.water)} %`], ["Batterie", `${r(S.battery)} %`], ["Solaire", `${r(S.solar)} %`]] },
    { id: "robot", page: "companion", ico: "🤖", name: "Robot Desert Companion", role: "Porte la charge et accompagne l'explorateur.", side: "right",
      stats: [["État", S.robot.active ? "En mission" : "En veille"], ["Charge", `${r(S.robot.charge)} %`], ["Poids", `${fmt(S.robot.loadKg)} kg`]] }
  ];

  const card = (g: typeof GEAR[number]) => (
    <button key={g.id} className={"gear-card" + (hot === g.id ? " hot" : "")} data-testid={"gear-" + g.id}
      onMouseEnter={() => setHot(g.id)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(g.id)} onBlur={() => setHot(null)}
      onClick={() => go(g.page)}>
      <span className="gear-card-head"><span className="gear-ico">{g.ico}</span><b>{g.name}</b><span className="gear-live"><i className="dot" /> Connecté</span></span>
      <small>{g.role}</small>
      <span className="gear-stats">{g.stats.map(([k, v]) => <span key={k}><em>{k}</em><b>{v}</b></span>)}</span>
    </button>
  );

  const cls = (id: GearId) => "gear-part" + (hot === id ? " hot" : "") + (hot && hot !== id ? " dim" : "");
  const pick = (id: GearId, page: PageId) => ({ className: cls(id), onMouseEnter: () => setHot(id), onMouseLeave: () => setHot(null), onClick: () => go(page) });

  return (
    <section className="landing-section" data-testid="connected-gear">
      <div className="landing-section-head">
        <span className="landing-eyebrow">Équipement</span>
        <h3>Votre équipement connecté</h3>
        <p>Quatre objets qui communiquent entre eux et avec le centre de contrôle, même sans réseau. Valeurs simulées en direct.</p>
      </div>

      <div className="gear-layout">
        <div className="gear-col">{GEAR.filter(g => g.side === "left").map(card)}</div>

        <svg className="gear-scene" viewBox="0 0 440 470" role="img" aria-label="Explorateur équipé du bracelet, de la veste et du sac connectés, accompagné du robot">
          <defs>
            <linearGradient id="gFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a2c47" /><stop offset="1" stopColor="#0b1729" /></linearGradient>
            <linearGradient id="gJacket" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a3d5c" /><stop offset="1" stopColor="#14223a" /></linearGradient>
            <linearGradient id="gSand" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c6ab80" stopOpacity="0" /><stop offset=".5" stopColor="#c6ab80" stopOpacity=".16" /><stop offset="1" stopColor="#c6ab80" stopOpacity="0" /></linearGradient>
            <radialGradient id="gGlow"><stop offset="0" stopColor="#f6b94b" stopOpacity=".35" /><stop offset="1" stopColor="#f6b94b" stopOpacity="0" /></radialGradient>
          </defs>

          {/* sun and ground */}
          <circle cx="360" cy="70" r="70" fill="url(#gGlow)" />
          <circle cx="360" cy="70" r="20" fill="none" stroke="#f6b94b" strokeOpacity=".5" />
          <path d="M0 420 Q110 395 220 412 T440 405 L440 470 L0 470Z" fill="url(#gSand)" />
          <ellipse cx="185" cy="420" rx="80" ry="10" fill="#000" fillOpacity=".35" />
          <ellipse cx="350" cy="420" rx="52" ry="8" fill="#000" fillOpacity=".35" />

          {/* signal links: every device talks to the backpack hub */}
          <g className="gear-links">
            <path d="M262 236 Q300 210 120 170" />
            <path d="M205 165 Q160 150 120 168" />
            <path d="M330 318 Q240 250 122 175" />
          </g>

          {/* BACKPACK — behind the explorer */}
          <g {...pick("bag", "bag")}>
            <rect x="88" y="112" width="58" height="118" rx="14" fill="url(#gFill)" />
            <rect x="94" y="100" width="46" height="18" rx="4" className="gear-solar" />
            <path d="M101 100v18M110 100v18M119 100v18M128 100v18" className="gear-thin" />
            <rect x="96" y="170" width="34" height="40" rx="6" fill="none" />
            <rect x="80" y="150" width="10" height="44" rx="4" className="gear-water" />
            <circle cx="117" cy="146" r="5" className="gear-led" />
          </g>

          {/* legs and boots */}
          <g className="gear-body">
            <path d="M160 268 L152 392 L172 392 L182 290 L192 392 L212 392 L206 268Z" fill="url(#gFill)" />
            <path d="M146 392h30l4 14h-38zM188 392h30l6 14h-38z" fill="#2a3d5c" />
          </g>

          {/* JACKET — torso and sleeves */}
          <g {...pick("jacket", "clothing")}>
            <path d="M142 118 Q183 102 224 118 L232 272 Q183 284 136 272Z" fill="url(#gJacket)" />
            <path d="M142 122 L112 200 L120 248 L138 246 L136 204 L150 170" fill="url(#gJacket)" />
            <path d="M224 122 L252 196 L262 232 L246 238 L232 206 L218 172" fill="url(#gJacket)" />
            <path d="M183 112 L183 276" className="gear-thin" />
            <path d="M166 112 L183 136 L200 112" fill="none" />
            <path d="M152 160h18M152 172h18M196 160h18M196 172h18" className="gear-vent" />
            <path d="M138 130 Q146 128 150 150 M228 130 Q220 128 216 150" className="gear-thin" />
          </g>

          {/* head with shemagh */}
          <g className="gear-body">
            <path d="M183 112 v-14" stroke="#c6ab80" strokeWidth="9" />
            <circle cx="183" cy="74" r="25" fill="#c6ab80" fillOpacity=".85" />
            <path d="M156 72 Q160 40 183 44 Q206 40 210 72 Q206 62 183 62 Q160 62 156 72Z" fill="#e8dcc4" />
            <path d="M156 72 Q150 100 166 108" fill="none" stroke="#e8dcc4" strokeWidth="5" />
            <rect x="166" y="70" width="34" height="9" rx="4" fill="#0b1729" stroke="#35b9f5" strokeOpacity=".7" />
          </g>

          {/* BRACELET — right wrist */}
          <g {...pick("band", "health")}>
            <rect x="246" y="222" width="22" height="15" rx="5" transform="rotate(-24 257 229)" fill="url(#gFill)" />
            <rect x="251" y="225" width="12" height="8" rx="2" transform="rotate(-24 257 229)" className="gear-screen" />
            <circle cx="257" cy="229" r="16" className="gear-pulse" />
            <circle cx="257" cy="229" r="26" className="gear-pulse late" />
          </g>

          {/* ROBOT companion */}
          <g {...pick("robot", "companion")}>
            <path d="M350 262 v-18" className="gear-thin" />
            <circle cx="350" cy="240" r="5" className="gear-led" />
            <rect x="318" y="262" width="64" height="46" rx="14" fill="url(#gFill)" />
            <rect x="328" y="275" width="44" height="16" rx="8" fill="#07101f" />
            <circle cx="341" cy="283" r="4" className="gear-eye" /><circle cx="359" cy="283" r="4" className="gear-eye" />
            <rect x="308" y="314" width="84" height="64" rx="12" fill="url(#gFill)" />
            <rect x="322" y="326" width="56" height="30" rx="5" fill="none" />
            <path d="M322 341h56" className="gear-thin" />
            <path d="M308 336 L290 352 M392 336 L410 352" fill="none" />
            <rect x="300" y="380" width="100" height="26" rx="13" fill="#0b1729" />
            <circle cx="316" cy="393" r="7" fill="none" /><circle cx="350" cy="393" r="7" fill="none" /><circle cx="384" cy="393" r="7" fill="none" />
          </g>
        </svg>

        <div className="gear-col">{GEAR.filter(g => g.side === "right").map(card)}</div>
      </div>
    </section>
  );
}
