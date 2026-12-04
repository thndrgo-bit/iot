import { lazy, Suspense, useEffect } from "react";
import { NAV, HEADINGS, useNav, go, type PageId } from "./nav";
import { useToast } from "../shared/toast";
import { useConnectivity } from "../shared/connectivity";
import { getIdentity, setDisplayName } from "../shared/identity";
import { toast } from "../shared/toast";
import { useNow } from "../shared/ui";
import Overview from "../legacy/pages/Overview";
import Health from "../legacy/pages/Health";
import Bag from "../legacy/pages/Bag";
import Gps from "../legacy/pages/Gps";
import Ai from "../legacy/pages/Ai";
import Alerts from "../legacy/pages/Alerts";
import { Twin, Ar, Hydration, Clothing, Rescue, Weather, Companion } from "../legacy/pages/Concepts";

const ExplorePage = lazy(() => import("../explore/ExplorePage"));
const LifeMapPage = lazy(() => import("../lifemap/LifeMapPage"));

function Page({ id }: { id: PageId }) {
  switch (id) {
    case "overview": return <Overview go={go} />;
    case "health": return <Health />;
    case "bag": return <Bag />;
    case "gps": return <Gps />;
    case "explore": return <ExplorePage />;
    case "lifemap": return <LifeMapPage />;
    case "ai": return <Ai />;
    case "alerts": return <Alerts />;
    case "twin": return <Twin />;
    case "ar": return <Ar />;
    case "hydration": return <Hydration />;
    case "clothing": return <Clothing />;
    case "rescue": return <Rescue />;
    case "weather": return <Weather />;
    case "companion": return <Companion />;
  }
}

function Clock() {
  const now = useNow(1000);
  return <span className="date">◷ <span id="clock">{new Date(now).toLocaleString("fr-FR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span></span>;
}

/** Real connectivity (not the legacy simulation): online / offline / items waiting to sync. */
function OnlineBadge() {
  const c = useConnectivity();
  const online = c.browserOnline && !c.forcedOffline;
  const color = online ? "var(--green)" : "var(--orange)";
  const text = online ? "Système en ligne" : "Hors ligne";
  return <span className="online" style={{ color }} data-testid="online-badge"><i className="dot"></i> {text}{c.pending ? ` · ${c.pending} en attente` : ""}</span>;
}

export default function App() {
  const { page } = useNav();
  const t = useToast();
  const [title, sub] = HEADINGS[page];
  useEffect(() => { document.title = `DESERT GUARD 2040 | ${title}`; }, [title]);
  const me = getIdentity();

  return (
    <>
      <div className="app">
        <aside className="sidebar">
          <div className="brand"><div className="logo">◆</div><div><h1>DESERT GUARD <span>2040</span></h1><small>Votre compagnon intelligent dans le désert</small></div></div>
          <nav className="nav">
            {NAV.map(([id, ico, label]) => <button key={id} className={page === id ? "active" : ""} data-page={id} onClick={() => go(id)}><span className="ico">{ico}</span>{label}</button>)}
          </nav>
          <div className="side-note"><strong>✦ PROTECTION INTELLIGENTE</strong><p>Les données sont simulées pour démontrer le fonctionnement du jumeau numérique. Explore et LifeMap utilisent le GPS réel, sauf en mode démo.</p></div>
        </aside>
        <main>
          <header className="topbar">
            <div className="page-title"><h2 id="pageHeading">{title}</h2><p id="pageSub">{sub}</p></div>
            <div className="top-right"><OnlineBadge /><Clock />
              <button className="profile" title={`${me.name} · identifiant ${me.id}`} style={{ color: "inherit", font: "inherit" }}
                onClick={() => { const n = prompt("Nom d'explorateur affiché sur vos contributions :", me.name); if (n) { setDisplayName(n); toast("Nom mis à jour : " + n.trim()); } }}>◉</button>
            </div>
          </header>
          <Suspense fallback={<div className="detail-card">Chargement…</div>}><Page id={page} /></Suspense>
        </main>
      </div>
      <div className={"toast" + (t.show ? " show" : "")} id="toast" role="status">{t.msg}</div>
    </>
  );
}
