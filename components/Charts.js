// Charts SVG faits main — zéro dépendance, rendu server-side.

const fmtEur = (v) =>
  `${v >= 0 ? "+" : "−"}${Math.abs(v).toLocaleString("fr-FR", { maximumFractionDigits: 0 })}€`;

export function EquityCurve({ equity }) {
  const W = 560;
  const H = 200;
  const PAD = { t: 14, r: 12, b: 22, l: 46 };

  if (equity.length < 2) {
    return (
      <div className="panel">
        <div style={{ color: "var(--text-dim)", fontSize: 12, padding: "40px 0", textAlign: "center" }}>
          Courbe d&apos;equity disponible à partir de 2 trades clôturés.
        </div>
      </div>
    );
  }

  const values = equity.map((e) => e.value);
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min || 1;

  const x = (i) => PAD.l + (i / (equity.length - 1)) * (W - PAD.l - PAD.r);
  const y = (v) => PAD.t + ((max - v) / range) * (H - PAD.t - PAD.b);

  const path = equity.map((e, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(e.value).toFixed(1)}`).join(" ");
  const area = `${path} L${x(equity.length - 1).toFixed(1)},${y(0).toFixed(1)} L${x(0).toFixed(1)},${y(0).toFixed(1)} Z`;
  const last = equity[equity.length - 1].value;
  const color = last >= 0 ? "var(--phosphor)" : "var(--red)";

  return (
    <div className="panel">
      <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Courbe de PnL cumulé">
        {/* zéro line */}
        <line x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} stroke="var(--line)" strokeDasharray="3 4" />
        <text x={PAD.l - 6} y={y(0) + 3} fontSize="9" fill="var(--text-faint)" textAnchor="end">0€</text>
        <text x={PAD.l - 6} y={y(max) + 3} fontSize="9" fill="var(--text-faint)" textAnchor="end">{fmtEur(max)}</text>
        {min < 0 && (
          <text x={PAD.l - 6} y={y(min) + 3} fontSize="9" fill="var(--text-faint)" textAnchor="end">{fmtEur(min)}</text>
        )}
        <path d={area} fill={last >= 0 ? "rgba(51,255,133,0.07)" : "rgba(255,77,94,0.07)"} />
        <path d={path} fill="none" stroke={color} strokeWidth="1.6" />
        <circle cx={x(equity.length - 1)} cy={y(last)} r="3" fill={color} />
        <text x={PAD.l} y={H - 6} fontSize="9" fill="var(--text-faint)">{equity[0].date}</text>
        <text x={W - PAD.r} y={H - 6} fontSize="9" fill="var(--text-faint)" textAnchor="end">
          {equity[equity.length - 1].date}
        </text>
      </svg>
      <div className="legend">
        <span><i style={{ background: "var(--phosphor)" }} />PnL cumulé (trades clôturés, ordre chronologique)</span>
      </div>
    </div>
  );
}

export function EmotionBars({ byEmotion }) {
  const rows = byEmotion.filter((e) => e.count > 0);
  const maxAbs = Math.max(1, ...rows.map((e) => Math.abs(e.pnl)));
  const labels = ["", "Calme", "Serein", "Neutre", "Frustré", "Tilt"];

  return (
    <div className="panel">
      {rows.length === 0 ? (
        <div style={{ color: "var(--text-dim)", fontSize: 12, padding: "40px 0", textAlign: "center" }}>
          Renseigne le champ Émotion sur tes trades pour voir ce graphe.
        </div>
      ) : (
        <>
          {byEmotion.map((e) => {
            const pct = e.count > 0 ? (Math.abs(e.pnl) / maxAbs) * 100 : 0;
            const isNeg = e.pnl < 0;
            return (
              <div className="type-row" key={e.level} style={{ gridTemplateColumns: "90px 1fr 90px 60px" }}>
                <span className={`emo emo-${e.level}`}>{e.level} · {labels[e.level]}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${pct}%`,
                      left: 0,
                      background: e.count === 0 ? "transparent" : isNeg ? "var(--red)" : "var(--phosphor)",
                      opacity: 0.85,
                    }}
                  />
                </div>
                <span className={`num ${e.pnl > 0 ? "pos" : e.pnl < 0 ? "neg" : "neutral"}`}>
                  {e.count > 0 ? fmtEur(e.pnl) : "—"}
                </span>
                <span className="num" style={{ color: "var(--text-dim)" }}>{e.count > 0 ? `×${e.count}` : ""}</span>
              </div>
            );
          })}
          <div className="legend">
            <span>PnL total par niveau d&apos;émotion à l&apos;entrée — si le rouge se concentre en 4-5, le problème n&apos;est pas le marché.</span>
          </div>
        </>
      )}
    </div>
  );
}

export function TypeBreakdown({ byType }) {
  const maxAbs = Math.max(1, ...byType.map((t) => Math.abs(t.pnl)));
  const colors = { "Setup validé": "var(--phosphor)", FOMO: "var(--amber)", Revenge: "var(--red)" };

  return (
    <div className="panel">
      {byType.map((t) => {
        const pct = t.count > 0 ? (Math.abs(t.pnl) / maxAbs) * 100 : 0;
        return (
          <div className="type-row" key={t.type}>
            <span style={{ color: colors[t.type] }}>{t.type}</span>
            <div className="bar-track">
              <div
                className="bar-fill"
                style={{ width: `${pct}%`, left: 0, background: t.pnl < 0 ? "var(--red)" : colors[t.type], opacity: 0.85 }}
              />
            </div>
            <span className={`num ${t.pnl > 0 ? "pos" : t.pnl < 0 ? "neg" : "neutral"}`}>
              {t.count > 0 ? fmtEur(t.pnl) : "—"}
            </span>
            <span className="num" style={{ color: "var(--text-dim)" }}>
              {t.winrate !== null ? `${t.winrate.toFixed(0)}% WR` : ""}
            </span>
          </div>
        );
      })}
      <div className="legend">
        <span>L&apos;objectif : que les barres FOMO et Revenge tendent vers zéro trade, pas vers zéro perte.</span>
      </div>
    </div>
  );
}
