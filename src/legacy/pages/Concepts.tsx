// Twin, AR, Hydration, Clothing, Rescue, Weather and Companion — ported 1:1 from the original page.
import { actions, S, useSim, r, fmt, clamp } from "../sim";
import { overall, FeatureHero, Metric } from "../common";

const G = { color: "var(--green)" };
const w = (p: number) => ({ width: clamp(p, 0, 100) + "%" });

export function Twin() {
  useSim();
  const o = overall();
  return (
    <section className="page active" id="twin">
      <FeatureHero icon="◉" title="Digital Twin 2040 — Explorateur virtuel" sub="Une représentation numérique qui rassemble les données du SmartBand, du SmartBag et du parcours." rightLabel="JUMEAU NUMÉRIQUE" rightValue="LIVE SIMULATION" />
      <div className="twin-layout">
        <article className="feature-card"><div className="panel-title"><h4>◉ Avatar connecté</h4><span className="feature-status">● Synchronisé</span></div><div className="twin-stage"><div className="twin-ring"></div><div className="twin-avatar">🧍</div><span className="twin-tag one">♡ <span id="twinHeart">{o.hr} BPM</span></span><span className="twin-tag two">♨ <span id="twinSkin">{o.skin} °C</span></span><span className="twin-tag three">🎒 SmartBag lié</span><span className="twin-tag four">⌖ GPS actif</span></div><p>Prototype visuel : les valeurs affichées sont des données de démonstration et non une mesure médicale réelle.</p><div className="feature-actions"><button id="twinRefresh" onClick={actions.twinRefresh}>Actualiser le jumeau</button><button className="secondary" id="twinAlert" onClick={actions.twinAlert}>Tester une anomalie</button></div></article>
        <article className="feature-card"><h4>▤ État numérique des équipements</h4><div className="data-row"><span>SmartBand</span><b style={G}>Connecté</b></div><div className="data-row"><span>SmartBag</span><b style={G}>Connecté</b></div><div className="data-row"><span>PathMemory</span><b style={G}>Enregistrement</b></div><div className="data-row"><span>Vision AR</span><b style={{ color: "var(--cyan)" }}>Prête</b></div><div className="data-row"><span>RescueLink</span><b style={G}>Veille</b></div><h4 style={{ marginTop: 22 }}>Flux de données</h4><p>Capteurs → communication locale → analyse Desert AI → jumeau numérique → alertes et recommandations.</p><div className="feature-status">● Mise à jour automatique</div></article>
      </div>
    </section>
  );
}

const AR_STEPS = [["↗", "PROCHAIN POINT · 1,2 km"], ["→", "POINT DE REPÈRE · 850 m"], ["↖", "RETOUR AU PARCOURS · 600 m"]];

export function Ar() {
  useSim();
  const o = overall(), a = S.ar, low = a.battery < 15;
  return (
    <section className="page active" id="ar">
      <FeatureHero icon="⌖" title="Vision AR — Assistance à la navigation" sub="Visière intelligente : guidage visuel, état de l'équipement et informations utiles sans sortir le téléphone." rightLabel="RÉALITÉ AUGMENTÉE" rightValue="AR NAVIGATION · 2040" />
      <div className="feature-grid">
        <article className="feature-card"><div className="panel-title"><h4>⌖ Affichage tête haute</h4><span className="feature-status" id="arStatus" style={{ color: a.enabled ? "var(--green)" : "var(--muted)" }}>{a.enabled ? "● Affichage actif" : "● En veille"}</span></div>
          <div className="ar-screen"><span className="ar-label top" id="arPathStatus">{a.offline ? "PATHMEMORY · MODE HORS LIGNE" : "PATHMEMORY · SYNCHRONISÉ"}</span><span className="ar-cross" id="arArrow">{AR_STEPS[a.step][0]}</span><span className="ar-label bottom" id="arDirection">{AR_STEPS[a.step][1]}</span><span className="ar-label" style={{ left: 15, bottom: 15 }} id="arMiniInfo">{o.t} °C · Eau {o.water} %</span></div>
          <p>Simulation de l'écran projeté dans la visière. Les indications restent disponibles hors ligne si le parcours a été préchargé.</p>
          <div className="feature-actions"><button id="arToggle" onClick={actions.arToggle}>{a.enabled ? "Désactiver la vision AR" : "Activer la vision AR"}</button><button className="secondary" id="arNext" onClick={actions.arNext}>Changer l'indication</button><button className="secondary" id="arOffline" onClick={actions.arOffline}>{a.offline ? "Quitter le mode hors ligne" : "Mode hors ligne"}</button></div></article>
        <article className="feature-card"><h4>▤ État de la visière</h4>
          <div className="device-progress"><div className="progress-heading"><span>Batterie de la visière</span><b id="arBatteryText">{a.battery} %</b></div><div className="progress"><span id="arBatteryBar" style={w(a.battery)}></span></div></div>
          <div className="data-row"><span>État de l'appareil</span><b id="arDeviceState" style={{ color: low ? "var(--red)" : "var(--green)" }}>{low ? "Batterie faible" : a.enabled ? "Actif" : "Opérationnel"}</b></div>
          <div className="data-row"><span>GPS / orientation</span><b id="arGpsState">{a.offline ? "GPS actif · Hors ligne" : "Signal disponible"}</b></div>
          <div className="data-row"><span>Connexion SmartBag</span><b style={G}>Connectée</b></div>
          <div className="data-row"><span>Température extérieure</span><b id="arTemp">{o.t} °C</b></div>
          <div className="data-row"><span>Réserve d'eau</span><b id="arWater">{o.water} %</b></div>
          <div className="recommendation"><strong id="arAdviceTitle">{low ? "Batterie bientôt épuisée" : "Assistance contextuelle"}</strong><p id="arAdvice">{low ? "La batterie de la visière est faible. Activez le mode économie et gardez le parcours téléchargé." : a.offline ? "Le guidage utilise les données de PathMemory enregistrées localement." : "Le guidage est prêt. Les indications de navigation et les alertes sont affichées dans la visière."}</p></div>
          <div className="feature-actions"><button className="secondary" id="arRecharge" onClick={actions.arRecharge}>Simuler la recharge</button></div>
        </article>
      </div>
    </section>
  );
}

export function Hydration() {
  useSim();
  const o = overall();
  return (
    <section className="page active" id="hydration">
      <FeatureHero icon="💧" title="SmartHydration — Gestion intelligente de l'eau" sub="Suivi de la réserve et estimation indicative de l'autonomie en eau." rightLabel="RESSOURCES" rightValue="HYDRATION AI" />
      <div className="metrics">
        <Metric accent="#35b9f5" head="Réserve actuelle" id="hydrationLevel" value={o.water} unit="%" status="Capteur simulé" />
        <Metric accent="#42d58a" head="Volume estimé" id="hydrationLitres" value={fmt(S.water * .02)} unit="L" status="Sur une capacité de 2 L" />
        <Metric accent="#f6b94b" head="Autonomie indicative" id="hydrationHours" value={fmt(S.water / 15)} unit="h" status="Selon le scénario simulé" />
      </div>
      <div className="feature-grid">
        <article className="feature-card"><h4>💧 Réservoir intelligent</h4><div className="feature-stat" id="hydrationBig">{o.water} <small>% disponible</small></div><div className="progress"><span id="hydrationBar" style={w(S.water)}></span></div><div className="data-row"><span>Capacité totale</span><b>2,0 L</b></div><div className="data-row"><span>Seuil d'alerte</span><b>25 %</b></div><div className="data-row"><span>État du capteur</span><b style={G}>Actif (simulation)</b></div></article>
        <article className="feature-card"><h4>✧ Conseils de Desert AI</h4><div className="recommendation"><strong>Suivi des ressources</strong><p id="hydrationAdvice">{o.d.waterLevel !== "ok" ? "Réserve basse dans cette simulation : vérifiez vos ressources et planifiez une solution de réapprovisionnement." : "La réserve est suffisante dans ce scénario. Continuez à surveiller son évolution."}</p></div><p>Cette estimation est illustrative : les besoins en eau varient selon la personne, l'effort et les conditions. Elle ne remplace pas un avis médical.</p><div className="feature-actions"><button id="hydrationUse" onClick={actions.hydrationUse}>Simuler une consommation</button><button className="secondary" id="hydrationFill" onClick={actions.hydrationFill}>Réinitialiser la réserve</button></div></article>
      </div>
    </section>
  );
}

export function Clothing() {
  useSim();
  const o = overall(), crit = o.d.heatLevel === "critical";
  return (
    <section className="page active" id="clothing">
      <FeatureHero icon="♧" title="SmartClothing — Vêtement intelligent" sub="Concept de textile connecté qui surveille le confort thermique et l'environnement proche du corps." rightLabel="TEXTILE CONNECTÉ" rightValue="THERMO-SHIELD" />
      <div className="feature-grid">
        <article className="feature-card"><h4>♧ Équipement thermo-intelligent</h4><div className="clothing-figure">🧥</div><p>Vêtement conceptuel équipé de capteurs et d'une couche de régulation thermique à développer.</p><div className="feature-actions"><button id="coolingToggle" onClick={actions.coolingToggle}>{S.cooling ? "Désactiver le mode confort" : "Activer le mode confort"}</button></div></article>
        <article className="feature-card"><h4>◉ Surveillance du confort</h4><div className="data-row"><span>Température cutanée (simulée)</span><b id="clothSkin">{o.skin} °C</b></div><div className="data-row"><span>Température extérieure</span><b id="clothOutside">{o.t} °C</b></div><div className="data-row"><span>Indice de confort conceptuel</span><b id="comfortIndex" style={{ color: S.cooling ? "var(--green)" : crit ? "var(--red)" : "var(--orange)" }}>{S.cooling ? "Confort simulé" : crit ? "Inconfort élevé" : "Modéré"}</b></div><div className="data-row"><span>Mode textile</span><b id="coolingMode" style={{ color: S.cooling ? "var(--green)" : "var(--cyan)" }}>{S.cooling ? "Confort activé" : "Veille"}</b></div><div className="recommendation"><strong>Recommandation</strong><p>Privilégier l'ombre, limiter les efforts aux heures chaudes et surveiller les signes de malaise.</p></div></article>
      </div>
    </section>
  );
}

export function Rescue() {
  useSim();
  const on = S.rescue.active;
  return (
    <section className="page active" id="rescue">
      <FeatureHero icon="✚" title="RescueLink — Centre d'assistance" sub="Scénario de demande de secours avec position mémorisée et transmission satellite conceptuelle." rightLabel="SÉCURITÉ" rightValue="EMERGENCY LINK" />
      <div className="metrics">
        <Metric accent="#42d58a" head="Balise" id="rescueBeacon" value={on ? "SOS prêt" : "Prête"} status="Mode veille" />
        <Metric accent="#35b9f5" head="Position mémorisée" id="rescueGps" value="Oui" status="Mémoire locale" />
        <Metric accent="#f6b94b" head="Transmission" id="rescueTransmit" value={on ? "Préparé" : "Non envoyée"} status="Simulation uniquement" />
      </div>
      <div className="feature-grid">
        <article className="feature-card"><h4>✚ État du dispositif d'urgence</h4><div className="device-status"><div className="device-icon">🛰️</div><div><strong>RescueLink / RL-2040</strong><small>Balise d'urgence conceptuelle</small></div><span className="feature-status">En veille</span></div><div className="data-row"><span>Dernière position mémorisée</span><b>Secteur Nord-Est</b></div><div className="data-row"><span>GPS</span><b style={G}>Disponible (simulation)</b></div><div className="data-row"><span>Réseau mobile / Wi-Fi</span><b id="rescueNetwork">Non requis pour la mémoire locale</b></div><div className="data-row"><span>Satellite</span><b style={{ color: "var(--gold)" }}>Concept à prototyper</b></div><p>Une transmission réelle par satellite nécessite un module compatible, un abonnement et une couverture adaptée.</p></article>
        <article className="feature-card"><h4>◉ Simulation d'une demande d'aide</h4><div className="feature-stat" id="rescueState" style={{ color: on ? "var(--orange)" : "var(--text)" }}>{on ? "SOS préparé" : "Prêt"}</div><p id="rescueMessage">{on ? "Message de démonstration préparé avec la dernière position mémorisée : secteur Nord-Est. Aucune transmission réelle." : "Le système peut préparer un message de démonstration contenant l'identifiant de l'explorateur et la dernière position mémorisée."}</p><div className="feature-actions"><button id="rescueSOS" onClick={actions.rescueSOS}>Simuler un SOS</button><button className="secondary" id="rescueCancel" onClick={actions.rescueCancel}>Annuler la simulation</button></div><div className="recommendation"><strong>Vérification avant alerte</strong><p id="rescueChecklist">✓ Dernière position disponible · ✓ Message préparé localement · ! Canal de transmission réel non configuré</p></div><div className="data-row"><span>Identifiant de balise</span><b>RL-2040-DEMO</b></div></article>
      </div>
    </section>
  );
}

export function Weather() {
  useSim();
  const o = overall(), e = S.env, t = o.t;
  return (
    <section className="page active" id="weather">
      <FeatureHero icon="☼" title="DesertWeather AI — Analyse environnementale" sub="Surveillance simulée de la chaleur, du vent, de la poussière et des conditions météo." rightLabel="ENVIRONNEMENT" rightValue="WEATHER INTELLIGENCE" />
      <div className="metrics">
        <Metric accent="#ff9b42" head="Température" id="weatherTemp" value={t} unit="°C" status="Élevée" />
        <Metric accent="#35b9f5" head="Vent" id="weatherWind" value={r(e.wind)} unit="km/h" status="Modéré" />
        <Metric accent="#f6b94b" head="Poussière" id="weatherDust" value={e.dust} status="Surveillance active" />
      </div>
      <div className="feature-grid">
        <article className="feature-card"><h4>◉ Conditions complémentaires</h4><div className="data-row"><span>Indice UV simulé</span><b id="weatherUV">{e.uv + " · " + (e.uv >= 11 ? "Extrême" : e.uv >= 8 ? "Très élevé" : "Élevé")}</b></div><div className="data-row"><span>Humidité relative</span><b id="weatherHumidity">{r(e.humidity)} %</b></div><div className="data-row"><span>Visibilité</span><b id="weatherVisibility">{e.visibility}</b></div><div className="data-row"><span>Risque thermique</span><b id="weatherHeatRisk">{o.heatWord}</b></div><p>Ces indicateurs sont des données fictives. Pour une expédition réelle, consulter les bulletins météorologiques officiels.</p></article>
        <article className="feature-card"><h4>◷ Tendance météo (simulation)</h4><div className="timeline"><div className="timeline-item"><i className="timeline-dot"></i><div><b>Maintenant</b><p id="forecastNow">{t} °C · Vent {r(e.wind)} km/h</p></div><time>12:00</time></div><div className="timeline-item"><i className="timeline-dot"></i><div><b>Dans 2 heures</b><p id="forecastLater">{t + 2} °C · Vent {r(e.wind + 4)} km/h</p></div><time>14:00</time></div><div className="timeline-item"><i className="timeline-dot"></i><div><b>Fin de journée</b><p id="forecastEvening">{t - 6} °C · Vent {Math.max(8, r(e.wind - 3))} km/h</p></div><time>18:00</time></div></div><div className="feature-actions"><button id="weatherRefresh" onClick={actions.weatherRefresh}>Actualiser le scénario</button></div></article>
        <article className="feature-card"><h4>☼ Indice de vigilance environnementale</h4><div className="feature-stat" id="weatherRisk" style={{ color: o.heatColor }}>{o.heatWord}</div><div className="weather-band"><i className="weather-marker" id="weatherMarker" style={{ left: clamp((o.d.t - 25) / 25 * 100, 0, 100) + "%" }}></i></div><div className="data-row"><span>Conditions thermiques</span><b>Vigilance renforcée</b></div><div className="data-row"><span>Risque de poussière</span><b id="dustRisk">{e.dust === "Élevée" ? "Élevé" : "Faible"}</b></div><div className="data-row"><span>Source des données</span><b>Simulation locale</b></div></article>
        <article className="feature-card"><h4>✧ Scénarios météo</h4><p>Tester les réactions de l'interface à un changement de conditions environnementales.</p><div className="feature-actions"><button id="weatherStorm" onClick={actions.weatherStorm}>Simuler une tempête de sable</button><button className="secondary" id="weatherNormal" onClick={actions.weatherNormal}>Retour aux conditions normales</button></div><div className="recommendation"><strong>Conseil de prudence</strong><p id="weatherAdvice">{e.scenario === "storm" ? "Tempête simulée : interrompre l'itinéraire et rechercher un abri adapté. Vérifier les alertes météo officielles." : o.d.t >= 45 ? "Chaleur très élevée dans ce scénario : éviter les efforts et consulter les consignes météo officielles." : "Consulter les prévisions fiables avant le départ. En cas de tempête, chercher un abri sûr et suivre les consignes locales."}</p></div></article>
      </div>
    </section>
  );
}

export function Companion() {
  useSim();
  const b = S.robot, c = b.charge, hours = c / 100 * 7;
  return (
    <section className="page active" id="companion">
      <FeatureHero icon="🤖" title="Desert Companion — Assistant robotique" sub="Robot d'accompagnement : autonomie énergétique, charge transportée, état des moteurs et liaison avec l'explorateur." rightLabel="ROBOT D'ASSISTANCE" rightValue="COMPANION UNIT · 2040" />
      <div className="feature-grid">
        <article className="feature-card"><div className="panel-title"><h4>🤖 Unité robotique</h4><span className="feature-status" id="robotBadge">{b.active ? "● En mission" : "● En veille"}</span></div><div className="robot-visual">🤖</div><div className="robot-mission-strip"><span>MISSION ACTUELLE</span><b id="robotMission">{b.active ? "Accompagnement de l'explorateur" : "En attente"}</b></div><div className="feature-actions"><button id="robotToggle" onClick={actions.robotToggle}>{b.active ? "Arrêter le compagnon" : "Démarrer le compagnon"}</button><button className="secondary" id="robotReturn" onClick={actions.robotReturn}>Retour au mode veille</button></div></article>
        <article className="feature-card"><h4>◉ Énergie et autonomie</h4><div className="robot-battery-head"><div><span className="mini-label">Niveau de batterie</span><div className="robot-battery-value" id="robotBattery">{c} %</div></div><span className="feature-status" id="robotBatteryState" style={{ color: c < 20 ? "var(--red)" : c < 45 ? "var(--orange)" : "var(--green)" }}>{c < 20 ? "● Batterie faible" : c < 45 ? "● Autonomie limitée" : "● Bonne autonomie"}</span></div><div className="progress"><span id="robotBatteryBar" style={w(c)}></span></div><div className="data-row"><span>Autonomie estimée</span><b id="robotRuntime">{Math.floor(hours) + " h " + String(r((hours % 1) * 60)).padStart(2, "0")}</b></div><div className="data-row"><span>Recharge solaire</span><b id="robotSolar">+12 % / heure (estim.)</b></div><div className="data-row"><span>Température batterie</span><b id="robotTemp">32 °C</b></div><div className="feature-actions"><button id="robotRecharge" onClick={actions.robotRecharge}>Simuler recharge solaire</button><button className="secondary" id="robotDrain" onClick={actions.robotDrain}>Simuler consommation</button></div></article>
        <article className="feature-card"><h4>▤ État technique et charge transportée</h4><div className="data-row"><span>État général</span><b id="robotState" style={{ color: c < 10 ? "var(--red)" : "var(--green)" }}>{c < 10 ? "Recharge nécessaire" : b.active ? "En mission" : "Opérationnel"}</b></div><div className="data-row"><span>Liaison SmartBag</span><b style={G}>Connectée</b></div><div className="data-row"><span>Signal vers l'explorateur</span><b id="robotSignal">Excellent · 92 %</b></div><div className="data-row"><span>État des moteurs</span><b id="robotMotors">{c < 10 ? "Arrêt préventif" : "Normal"}</b></div><div className="load-meter"><div className="progress-heading"><span>Charge transportée</span><b id="robotLoadText">{fmt(b.loadKg)} / 12 kg</b></div><div className="progress"><span id="robotLoadBar" style={w(b.loadKg / 12 * 100)}></span></div><small>Capacité maximale indicative : 12 kg</small></div><div className="feature-actions"><button className="secondary" id="robotLoad" onClick={actions.robotLoad}>Ajouter une charge (simulation)</button><button className="secondary" id="robotUnload" onClick={actions.robotUnload}>Retirer une charge</button></div></article>
        <article className="feature-card"><h4>✧ Diagnostic de Desert AI</h4><div className="recommendation"><strong id="robotDiagnosisTitle">{c < 20 ? "Énergie à surveiller" : b.loadKg > 10 ? "Charge proche de la limite" : "Système nominal"}</strong><p id="robotDiagnosis">{c < 20 ? "La batterie est faible. Prévoir une recharge avant de poursuivre la mission." : b.loadKg > 10 ? "Le robot approche de sa charge maximale. Éviter d'ajouter du matériel." : "Batterie, liaison et charge sont dans les plages de démonstration. Le robot peut accompagner l'explorateur."}</p></div><div className="data-row"><span>Dernière vérification</span><b>À l'instant (simulation)</b></div><div className="data-row"><span>Mode de déplacement</span><b id="robotDriveMode">{b.active ? "Suivi de l'explorateur" : "Autonome en veille"}</b></div></article>
      </div>
      <p className="chart-disclaimer">Prototype d'interface uniquement : les valeurs sont simulées. Un robot réel nécessiterait des capteurs, une batterie, une gestion de charge et des essais de sécurité.</p>
    </section>
  );
}
