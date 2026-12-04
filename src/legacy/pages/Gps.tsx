import { useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Hero } from "../common";
import { db } from "../../shared/db";
import { startGps } from "../../shared/gps/gps";
import { StatusPills, DemoBanner, DemoToggle } from "../../shared/ui";
import { useRecorder } from "../../explore/expeditionService";
import { ExploreModule } from "../../explore/ExplorePage";
import { LifeMapModule } from "../../lifemap/LifeMapPage";
import { STATUS_LABEL } from "../../explore/ExpeditionHistory";
import { useNav } from "../../app/nav";

/** GPS & PathMemory AI: the one home of Explore, with LifeMap stacked below it. */
export default function Gps() {
  useEffect(() => { startGps(); }, []);
  const rec = useRecorder();
  const nav = useNav();
  const active = useLiveQuery(() => rec.activeId ? db.expeditions.get(rec.activeId) : undefined, [rec.activeId]) ?? null;

  // #/explore and #/lifemap (and LifeMap's "Naviguer") land on their section of this page.
  useEffect(() => {
    if (!nav.section) return;
    const t = setTimeout(() => document.getElementById(nav.section!)?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    return () => clearTimeout(t);
  }, [nav.section, nav.seq]);

  return (
    <section className="page active" id="gps">
      <Hero icon="⌖" title="GPS Tracking & PathMemory AI" sub="Historique du parcours et mémoire locale de navigation" rightLabel="NAVIGATION" rightValue={active ? "EXPÉDITION · " + STATUS_LABEL[active.status][0].toUpperCase() : "MODE GPS"} />
      <DemoBanner />
      <div className="module-toolbar"><StatusPills /><DemoToggle /></div>

      <div className="module-heading" id="gps-explore">
        <h3><span>⚑</span>Explore — Expédition & TrailBack</h3>
      </div>
      <ExploreModule />

      <div className="module-heading" id="gps-lifemap">
        <h3><span>✦</span>LifeMap — Ressources vitales du désert</h3>
      </div>
      <LifeMapModule />
    </section>
  );
}
