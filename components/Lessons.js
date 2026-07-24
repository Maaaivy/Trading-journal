// Mur des leçons — regroupe et met en avant ce que le journal a appris.

const fmtUsd = (v) =>
  v === null || v === undefined
    ? ""
    : `${v >= 0 ? "+" : "−"}$${Math.abs(v).toLocaleString("fr-FR", { maximumFractionDigits: 2 })}`;

function LessonCard({ t, tone }) {
  return (
    <div className={`lesson-card lesson-${tone}`}>
      <div className="lesson-text">{t.lesson}</div>
      <div className="lesson-meta">
        <span className="lesson-token">{t.token}</span>
        {t.date && <span>{t.date}</span>}
        {t.type && <span>{t.type}</span>}
        {t.emotionLevel && <span className={`emo emo-${t.emotionLevel}`}>émo {t.emotionLevel}</span>}
        {t.pnl !== null && (
          <span className={t.pnl > 0 ? "pos" : t.pnl < 0 ? "neg" : "neutral"}>{fmtUsd(t.pnl)}</span>
        )}
      </div>
    </div>
  );
}

export default function Lessons({ synth }) {
  if (synth.total === 0) {
    return (
      <div className="panel">
        <div style={{ color: "var(--text-dim)", fontSize: 12, padding: "36px 0", textAlign: "center" }}>
          Aucune leçon écrite pour l&apos;instant. Une phrase par trade, le jour même — c&apos;est ce qui
          transforme une perte en donnée.
        </div>
      </div>
    );
  }

  return (
    <>
      {synth.themes.length > 0 && (
        <div className="panel" style={{ marginBottom: 10 }}>
          <div className="k-label" style={{ marginBottom: 10 }}>
            Thèmes récurrents · mots revenant dans plusieurs leçons
          </div>
          <div className="themes">
            {synth.themes.map((th) => (
              <span key={th.word} className="theme-tag">
                {th.word}
                <b>×{th.count}</b>
              </span>
            ))}
          </div>
          <div className="legend" style={{ marginTop: 12 }}>
            <span>
              Si le même mot revient 4 fois, ce n&apos;est plus une erreur ponctuelle — c&apos;est un
              pattern à transformer en règle.
            </span>
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="panel">
          <div className="k-label" style={{ color: "var(--red)", marginBottom: 12 }}>
            Ce qui m&apos;a coûté de l&apos;argent · {synth.losing.length}
          </div>
          {synth.losing.length === 0 ? (
            <div style={{ color: "var(--text-faint)", fontSize: 11 }}>Rien pour l&apos;instant.</div>
          ) : (
            synth.losing.slice(0, 12).map((t) => <LessonCard key={t.id} t={t} tone="loss" />)
          )}
        </div>

        <div className="panel">
          <div className="k-label" style={{ color: "var(--phosphor)", marginBottom: 12 }}>
            Ce qui a marché · {synth.winning.length}
          </div>
          {synth.winning.length === 0 ? (
            <div style={{ color: "var(--text-faint)", fontSize: 11 }}>Rien pour l&apos;instant.</div>
          ) : (
            synth.winning.slice(0, 12).map((t) => <LessonCard key={t.id} t={t} tone="win" />)
          )}
        </div>
      </div>

      {synth.tilted.length > 0 && (
        <div className="panel" style={{ marginTop: 10 }}>
          <div className="k-label" style={{ color: "var(--amber)", marginBottom: 12 }}>
            Leçons écrites après un trade en tilt · {synth.tilted.length}
          </div>
          {synth.tilted.slice(0, 10).map((t) => (
            <LessonCard key={`tilt-${t.id}`} t={t} tone="tilt" />
          ))}
        </div>
      )}
    </>
  );
}
