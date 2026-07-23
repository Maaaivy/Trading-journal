const statusClass = { Win: "b-win", Loss: "b-loss", Breakeven: "b-be", Rug: "b-rug" };
const typeClass = { "Setup validé": "b-setup", FOMO: "b-fomo", Revenge: "b-revenge" };

const fmtEur = (v) =>
  v === null
    ? "—"
    : `${v >= 0 ? "+" : "−"}${Math.abs(v).toLocaleString("fr-FR", { maximumFractionDigits: 2 })}€`;

const fmtMc = (v) => {
  if (v === null) return "—";
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(0)}k`;
  return `$${v}`;
};

export default function TradesTable({ trades }) {
  return (
    <div className="panel table-scroll">
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Token</th>
            <th>Type</th>
            <th>Émo</th>
            <th>Plan</th>
            <th>Signal</th>
            <th className="num">MC in → out</th>
            <th className="num">Taille</th>
            <th className="num">PnL</th>
            <th>Status</th>
            <th>Leçon</th>
          </tr>
        </thead>
        <tbody>
          {trades.map((t) => (
            <tr key={t.id}>
              <td style={{ color: "var(--text-dim)" }}>{t.date || "—"}</td>
              <td style={{ fontWeight: 700 }}>{t.token}</td>
              <td>{t.type ? <span className={`badge ${typeClass[t.type]}`}>{t.type}</span> : "—"}</td>
              <td className={`emo emo-${t.emotionLevel ?? 0}`}>{t.emotionLevel ?? "—"}</td>
              <td>
                {t.planRespected === null ? "—" : t.planRespected ? (
                  <span className="plan-ok">✓</span>
                ) : (
                  <span className="plan-ko">✗</span>
                )}
              </td>
              <td style={{ color: "var(--text-dim)" }}>{t.signal || "—"}</td>
              <td className="num" style={{ color: "var(--text-dim)" }}>
                {fmtMc(t.mcEntry)} → {fmtMc(t.mcExit)}
              </td>
              <td className="num">{t.size !== null ? `${t.size.toLocaleString("fr-FR")}€` : "—"}</td>
              <td className={`num ${t.pnl > 0 ? "pos" : t.pnl < 0 ? "neg" : "neutral"}`} style={{ fontWeight: 700 }}>
                {fmtEur(t.pnl)}
              </td>
              <td>{t.status ? <span className={`badge ${statusClass[t.status]}`}>{t.status}</span> : "—"}</td>
              <td className="lesson-cell">{t.lesson || ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
