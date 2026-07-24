import { fetchTrades, computeStats, synthesizeLessons } from "../lib/notion";
import { EquityCurve, EmotionBars, TypeBreakdown } from "../components/Charts";
import TradesTable from "../components/TradesTable";
import Lessons from "../components/Lessons";

export const revalidate = 60;

const fmtUsd = (v) =>
  `${v >= 0 ? "+" : "−"}$${Math.abs(v).toLocaleString("fr-FR", { maximumFractionDigits: 2 })}`;

function Kpi({ label, value, sub, tone = "neutral" }) {
  return (
    <div className="kpi">
      <div className="k-label">{label}</div>
      <div className={`k-value ${tone}`}>{value}</div>
      {sub && <div className="k-sub">{sub}</div>}
    </div>
  );
}

export default async function Page() {
  let trades = [];
  let error = null;

  try {
    trades = await fetchTrades();
  } catch (e) {
    error = e.message;
  }

  const now = new Date().toLocaleString("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Paris",
  });

  if (error) {
    return (
      <main className="wrap">
        <Masthead now={now} />
        <div className="error-box">
          <h2>CONNEXION NOTION ÉCHOUÉE</h2>
          {error}
          <ol>
            <li>Vérifier que NOTION_TOKEN est défini dans Vercel (Settings → Environment Variables).</li>
            <li>Vérifier NOTION_MEMECOIN_DB_ID (ou laisser vide pour utiliser l&apos;ID par défaut).</li>
            <li>Partager la database avec l&apos;intégration dans Notion : ⋯ → Connections.</li>
            <li>Redéployer après tout changement de variable d&apos;environnement.</li>
          </ol>
        </div>
      </main>
    );
  }

  const stats = computeStats(trades);
  const synth = synthesizeLessons(trades);

  return (
    <main className="wrap">
      <Masthead now={now} />

      {trades.length === 0 ? (
        <div className="empty">
          <div className="prompt">&gt; journal vide_</div>
          <p>
            Aucun trade loggé pour l&apos;instant. C&apos;est soit de la discipline (aucun setup valide),
            soit de la procrastination de journaling. Un seul des deux te rend meilleur.
          </p>
        </div>
      ) : (
        <>
          <div className="section-label">Vue d&apos;ensemble</div>
          <div className="kpis" style={{ marginTop: 0 }}>
            <Kpi
              label="PnL total"
              value={fmtUsd(stats.totalPnl)}
              tone={stats.totalPnl >= 0 ? "pos" : "neg"}
              sub={`${stats.closedCount} trades clôturés`}
            />
            <Kpi
              label="Winrate"
              value={stats.winrate !== null ? `${stats.winrate.toFixed(0)}%` : "—"}
              tone="neutral"
              sub="Win / (Win+Loss+Rug)"
            />
            <Kpi
              label="Plan respecté"
              value={stats.planRate !== null ? `${stats.planRate.toFixed(0)}%` : "—"}
              tone={stats.planRate !== null && stats.planRate >= 90 ? "pos" : "neutral"}
              sub="Objectif phase actuelle : ≥ 90%"
            />
            <Kpi label="Trades loggés" value={stats.tradeCount} tone="neutral" sub="Total journal" />
            <div className="kpi tilt-box">
              <div className="k-label">Coût du tilt</div>
              <div className="k-value">{fmtUsd(stats.tiltCost)}</div>
              <div className="k-sub">
                {stats.tiltCount} trade{stats.tiltCount > 1 ? "s" : ""} pris en émotion 4-5
              </div>
            </div>
          </div>

          <div className="section-label">Equity</div>
          <EquityCurve equity={stats.equity} />

          <div className="section-label">Process vs Résultat</div>
          <div className="grid-2">
            <TypeBreakdown byType={stats.byType} />
            <EmotionBars byEmotion={stats.byEmotion} />
          </div>

          <div className="section-label">Leçons</div>
          <Lessons synth={synth} />

          <div className="section-label">Trades</div>
          <TradesTable trades={trades} />
        </>
      )}

      <footer>
        <span>MMCOIN // JOURNAL — data: Notion · refresh 60s</span>
        <span>Je juge le process, pas le résultat.</span>
      </footer>
    </main>
  );
}

function Masthead({ now }) {
  return (
    <header className="masthead">
      <h1>
        MMCOIN<span> // </span>JOURNAL<span className="blink">_</span>
      </h1>
      <div className="session">SYNC {now} (Paris)</div>
    </header>
  );
}
