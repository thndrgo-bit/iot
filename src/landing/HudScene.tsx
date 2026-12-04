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


/** Radar with the equipped desert explorer at its centre and the robot on orbit. */
export function HudScene({ hot, setHot }: { hot: GearId | null; setHot: (g: GearId | null) => void }) {
  const part = (id: GearId, page: PageId) => ({
    className: "hud-part" + (hot === id ? " hot" : "") + (hot && hot !== id ? " dim" : ""),
    onMouseEnter: () => setHot(id), onMouseLeave: () => setHot(null), onClick: () => go(page)
  });
  const ticks = Array.from({ length: 72 }, (_, i) => i * 5);

  return (
    <svg className="hud-scene" viewBox="0 0 600 600" data-testid="connected-gear" role="img"
      aria-label="Explorateur du désert équipé des lunettes AR, de la veste, du bracelet et du sac connectés, avec le robot en orbite">
      <defs>
        <radialGradient id="hSweep" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(300 300) scale(270)">
          <stop offset="0" stopColor="#35b9f5" stopOpacity=".0" /><stop offset="1" stopColor="#35b9f5" stopOpacity=".28" />
        </radialGradient>
        <radialGradient id="hCore"><stop offset="0" stopColor="#f6b94b" stopOpacity=".16" /><stop offset="1" stopColor="#f6b94b" stopOpacity="0" /></radialGradient>
        <linearGradient id="hFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a2c47" /><stop offset="1" stopColor="#0b1729" /></linearGradient>
        {/* materials: lit from the upper left */}
        <linearGradient id="eSkin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e2b088" /><stop offset="1" stopColor="#a8704a" /></linearGradient>
        <linearGradient id="eWrap" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f3e9d2" /><stop offset="1" stopColor="#c4b08a" /></linearGradient>
        <linearGradient id="eKhaki" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#cdb487" /><stop offset=".6" stopColor="#a68c5f" /><stop offset="1" stopColor="#7d6842" /></linearGradient>
        <linearGradient id="eKhakiLight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#dcc69b" /><stop offset="1" stopColor="#b59c6c" /></linearGradient>
        <linearGradient id="eOlive" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#68704a" /><stop offset="1" stopColor="#3c4229" /></linearGradient>
        <linearGradient id="eLeather" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8a5a36" /><stop offset="1" stopColor="#4b2e1a" /></linearGradient>
        <linearGradient id="ePack" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#34465f" /><stop offset="1" stopColor="#162237" /></linearGradient>
        <linearGradient id="eGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f6d38a" /><stop offset="1" stopColor="#b5832f" /></linearGradient>
        <linearGradient id="eShades" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#5fd0ff" /><stop offset=".5" stopColor="#14567f" /><stop offset="1" stopColor="#0a2238" /></linearGradient>
        <linearGradient id="eBot" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3b4f6c" /><stop offset="1" stopColor="#14213a" /></linearGradient>
        <radialGradient id="eShadow"><stop offset="0" stopColor="#000" stopOpacity=".55" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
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
        <path className={hot === "glasses" ? "on" : ""} d="M278 152 L200 120 L40 120" /><circle cx="40" cy="120" r="3" />
        <path className={hot === "bag" ? "on" : ""} d="M206 236 L160 300 L40 300" /><circle cx="40" cy="300" r="3" />
        <path className={hot === "jacket" ? "on" : ""} d="M290 330 L200 470 L40 470" /><circle cx="40" cy="470" r="3" />
        <path className={hot === "band" ? "on" : ""} d="M382 300 L440 270 L560 270" /><circle cx="560" cy="270" r="3" />
      </g>

      {/* desert explorer */}
      <g className="hud-explorer" transform="translate(117 76)">
        <ellipse cx="183" cy="410" rx="62" ry="8" fill="url(#eShadow)" stroke="none" />

        {/* SmartBag: pack body behind the explorer */}
        <g {...part("bag", "bag")}>
          <path d="M96 122 Q96 108 110 108 L146 108 L146 238 L110 238 Q96 238 96 224 Z" fill="url(#ePack)" />
          <rect x="100" y="97" width="42" height="15" rx="3" className="hud-solar" />
          <path d="M110.5 97v15M121 97v15M131.5 97v15M100 104.5h42" className="hud-thin" />
          <rect x="102" y="172" width="30" height="44" rx="6" fill="#1b2a42" />
          <path d="M104 180h26" className="hud-thin" />
          <path d="M96 140h50M96 152h50" className="hud-strap" />
          <rect x="81" y="146" width="14" height="50" rx="5" fill="#0d1828" />
          <rect x="84" y="160" width="8" height="33" rx="3" className="hud-water" />
          <circle cx="120" cy="128" r="3.5" className="hud-led" />
        </g>

        {/* trousers and boots */}
        <g className="hud-body">
          <path d="M149 254 L183 254 L182 282 L178 336 L175 390 L153 390 L148 324 Z" fill="url(#eOlive)" />
          <path d="M183 254 L219 254 L220 324 L215 390 L193 390 L189 336 L185 282 Z" fill="url(#eOlive)" />
          <path d="M145 298 h16 v26 h-14 Z M206 298 h16 l-1 26 h-14 Z" fill="#4c5434" />
          <path d="M145 298 h16 v6 h-16 Z M206 298 h16 v6 h-16 Z" fill="#59623c" />
          <path d="M158 344 q8 3 14 0 M196 344 q8 3 14 0" className="hud-crease" />
          <path d="M151 384 h26 v12 q6 2 6 12 h-38 q0 -10 6 -12 Z" fill="url(#eLeather)" />
          <path d="M191 384 h26 v12 q6 2 6 12 h-38 q0 -10 6 -12 Z" fill="url(#eLeather)" />
          <path d="M146 404 h38 M186 404 h38" className="hud-sole" />
          <path d="M158 389 h12 M158 393 h12 M198 389 h12 M198 393 h12" className="hud-crease" />
        </g>

        {/* SmartClothing field jacket with rolled sleeves */}
        <g {...part("jacket", "clothing")}>
          <path d="M146 122 Q134 128 130 150 L125 196 L145 199 L149 160 Z" fill="url(#eKhaki)" />
          <path d="M220 122 Q232 128 237 150 L247 188 L229 196 L220 160 Z" fill="url(#eKhaki)" />
          <path d="M146 122 Q160 112 172 110 L194 110 Q206 112 220 122 L226 200 L224 262 Q183 272 142 262 L140 200 Z" fill="url(#eKhaki)" />
          <path d="M172 110 L183 132 L177 142 L163 118 Z" fill="url(#eKhakiLight)" />
          <path d="M194 110 L183 132 L189 142 L203 118 Z" fill="url(#eKhakiLight)" />
          <path d="M147 150 h17 v22 h-17 Z M202 150 h17 v22 h-17 Z" fill="#9c8257" />
          <path d="M146 147 h19 l-1 8 h-17 Z M201 147 h19 l-1 8 h-17 Z" fill="url(#eKhakiLight)" />
          <path d="M149 220 h22 v26 h-22 Z M195 220 h22 v26 h-22 Z" fill="#9c8257" />
          <path d="M148 217 h24 v7 h-24 Z M194 217 h24 v7 h-24 Z" fill="url(#eKhakiLight)" />
          <path d="M142 252 Q183 262 224 252 L224 262 Q183 272 142 262 Z" fill="#7a6540" />
          <path d="M124 191 L146 194 L145 205 L123 202 Z" fill="url(#eKhakiLight)" />
          <path d="M228 191 L248 184 L251 195 L231 202 Z" fill="url(#eKhakiLight)" />
          <path d="M183 134 L183 262" className="hud-zip" />
          <path d="M146 132 Q151 190 147 244 M220 132 Q215 190 219 244" className="hud-vent" />
          <circle cx="210" cy="140" r="3" className="hud-led" />
        </g>

        {/* forearms, hands, neck and face */}
        <g className="hud-body">
          <path d="M125 204 L144 206 L140 244 L127 244 Z" fill="url(#eSkin)" />
          <path d="M232 203 L250 196 L263 227 L251 233 Z" fill="url(#eSkin)" />
          <ellipse cx="133" cy="253" rx="8" ry="11" fill="url(#eSkin)" />
          <ellipse cx="262" cy="245" rx="8" ry="11" transform="rotate(-22 262 245)" fill="url(#eSkin)" />
          <path d="M175 94 h16 v20 h-16 Z" fill="url(#eSkin)" />
          <ellipse cx="183" cy="80" rx="17.5" ry="22" fill="url(#eSkin)" />
          <path d="M183 82 q-3 7 0 9" className="hud-face" />
          <path d="M177 95 q6 3 12 0" className="hud-face" />
        </g>

        {/* shemagh: head wrap, side tail and loose neck scarf */}
        <g className="hud-body">
          <path d="M164 80 Q160 50 183 46 Q207 50 203 80 Q199 66 183 64 Q167 66 164 80 Z" fill="url(#eWrap)" />
          <path d="M166 70 Q183 58 201 70 M168 62 Q183 52 198 62" className="hud-weave" />
          <path d="M165 72 Q156 96 158 124 Q163 132 171 124 Q166 102 169 82 Z" fill="url(#eWrap)" />
          <path d="M162 92 q2 14 1 26" className="hud-weave" />
          <path d="M168 104 Q183 116 199 104 L201 116 Q183 128 166 116 Z" fill="url(#eWrap)" />
          <path d="M171 112 Q183 120 196 112" className="hud-weave" />
        </g>

        {/* SmartBag shoulder straps, sternum strap and hydration tube over the jacket */}
        <g {...part("bag", "bag")}>
          <path d="M163 117 Q162 160 165 204 L173 204 Q170 160 173 114 Z" fill="url(#eGold)" />
          <path d="M193 114 Q196 160 193 204 L201 204 Q204 160 203 117 Z" fill="url(#eGold)" />
          <rect x="164" y="158" width="38" height="5" rx="2" fill="url(#eGold)" />
          <rect x="179" y="156" width="8" height="9" rx="2" fill="#0d1828" />
          <path d="M197 120 Q207 110 199 100" className="hud-tube" />
        </g>

        {/* AR glasses: slim sunglasses with two lenses */}
        <g {...part("glasses", "ar")}>
          <rect x="165.5" y="72.5" width="15" height="11" rx="4" fill="url(#eShades)" />
          <rect x="185.5" y="72.5" width="15" height="11" rx="4" fill="url(#eShades)" />
          <path d="M180.5 76 Q183 74 185.5 76" fill="none" />
          <path d="M165.5 75 L161 73.5 M200.5 75 L205 73.5" fill="none" />
          <path d="M168 76 h6 M188 76 h6" className="hud-glint" />
          <circle cx="203" cy="73.8" r="1.6" className="hud-led" />
        </g>

        {/* SmartBand on the right wrist */}
        <g {...part("band", "health")}>
          <rect x="246" y="222" width="22" height="13" rx="4" transform="rotate(-24 257 229)" fill="url(#eGold)" />
          <rect x="250" y="224.5" width="14" height="8" rx="2" transform="rotate(-24 257 229)" className="hud-screen" />
          <path d="M251 229 h3 l1.5 -3 l2 6 l1.5 -3 h3" transform="rotate(-24 257 229)" className="hud-ecg" />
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
              <circle cx="0" cy="0" r="36" className="hud-target" />
              <path d="M0 -24 v-7" className="hud-thin" /><circle cx="0" cy="-33" r="3" className="hud-led" />
              <rect x="-17" y="-25" width="34" height="23" rx="9" fill="url(#eBot)" />
              <rect x="-12.5" y="-19" width="25" height="10" rx="5" fill="#07101f" />
              <circle cx="-5.5" cy="-14" r="2.3" className="hud-eye" /><circle cx="5.5" cy="-14" r="2.3" className="hud-eye" />
              <rect x="-4" y="-2" width="8" height="4" fill="#0b1729" />
              <rect x="-20" y="2" width="40" height="22" rx="7" fill="url(#eBot)" />
              <path d="M-12 9 h10 M-12 14 h10" className="hud-thin" />
              <circle cx="10" cy="12" r="3.5" className="hud-led" />
              <rect x="-25" y="25" width="50" height="12" rx="6" fill="#0b1729" />
              <circle cx="-15" cy="31" r="3.2" fill="url(#eGold)" /><circle cx="0" cy="31" r="3.2" fill="url(#eGold)" /><circle cx="15" cy="31" r="3.2" fill="url(#eGold)" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
