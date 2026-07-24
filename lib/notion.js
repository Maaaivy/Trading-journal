// Client Notion minimal — aucune dépendance, fetch direct sur l'API officielle.

const NOTION_VERSION = "2022-06-28";
const DB_ID = process.env.NOTION_MEMECOIN_DB_ID || "30c2109ed1bd4b7893ab5ab2491453c4";

function text(prop) {
  if (!prop) return "";
  const arr = prop.rich_text || prop.title || [];
  return arr.map((t) => t.plain_text).join("");
}

// Lit un nombre, que la propriété soit un NUMBER classique ou une FORMULE.
function num(prop) {
  if (!prop) return null;
  if (prop.type === "formula") return prop.formula?.number ?? null;
  if (prop.type === "rollup") return prop.rollup?.number ?? null;
  return prop.number ?? null;
}

function mapPage(page) {
  const p = page.properties || {};
  const emotionName = p["Émotion (1-5)"]?.select?.name || null;
  const pnl = num(p["PnL ($)"]);

  // Status manuel ; si laissé vide, on le déduit du PnL (le Rug reste à cocher à la main).
  let status = p["Status"]?.select?.name || null;
  if (!status && pnl !== null) {
    status = pnl > 0 ? "Win" : pnl < 0 ? "Loss" : "Breakeven";
  }

  return {
    id: page.id,
    token: text(p["Token"]) || "—",
    date: p["Date"]?.date?.start || null,
    mcEntry: num(p["MC Entrée ($)"]),
    mcExit: num(p["MC Sortie moy. ($)"]),
    size: num(p["Taille ($)"]),
    pnl,
    pnlPct: num(p["PnL (%)"]),
    status,
    type: p["Type de trade"]?.select?.name || null,
    emotion: emotionName,
    emotionLevel: emotionName ? parseInt(emotionName[0], 10) : null,
    planRespected: p["Plan respecté"]?.checkbox ?? null,
    signal: p["Signal"]?.select?.name || null,
    reason: text(p["Raison d'entrée"]),
    target: text(p["Target prévu"]),
    invalidation: text(p["Invalidation"]),
    lesson: text(p["Leçon"]),
  };
}

export async function fetchTrades() {
  const token = process.env.NOTION_TOKEN;
  if (!token) throw new Error("NOTION_TOKEN manquant dans les variables d'environnement.");

  const trades = [];
  let cursor = undefined;

  do {
    const res = await fetch(`https://api.notion.com/v1/databases/${DB_ID}/query`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Notion-Version": NOTION_VERSION,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        page_size: 100,
        start_cursor: cursor,
        sorts: [{ property: "Date", direction: "descending" }],
      }),
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Notion API ${res.status} — ${body.slice(0, 300)}`);
    }

    const data = await res.json();
    trades.push(...data.results.map(mapPage));
    cursor = data.has_more ? data.next_cursor : undefined;
  } while (cursor);

  return trades;
}

// --- Synthèse des leçons -------------------------------------------------

const STOPWORDS = new Set(
  ("le la les un une des du de d au aux et ou mais donc or ni car que qui quoi dont ou " +
   "je j me moi mon ma mes tu te ton ta tes il elle on nous vous ils elles se sa son ses " +
   "ce cet cette ces c est sont etre été suis suis-je ai as a ont avoir avais avait " +
   "pas ne plus moins tres trop peu bien mal si oui non y en dans sur sous pour par avec sans " +
   "quand comme alors apres avant toujours jamais encore deja meme aussi tout toute tous toutes " +
   "faire fait fais faut il-faut dois doit devrais quand-meme cetait c-est du-coup " +
   "mon-plan trade trades token tokens")
    .split(/\s+/)
);

function normalize(w) {
  return w
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]/g, "");
}

export function synthesizeLessons(trades) {
  const withLesson = trades.filter((t) => t.lesson && t.lesson.trim().length > 0);

  const losing = withLesson.filter((t) => ["Loss", "Rug"].includes(t.status));
  const winning = withLesson.filter((t) => t.status === "Win");
  const tilted = withLesson.filter((t) => t.emotionLevel >= 4);

  // Thèmes récurrents : mots (>3 lettres) apparaissant dans au moins 2 leçons.
  const counts = new Map();
  for (const t of withLesson) {
    const seen = new Set();
    for (const raw of t.lesson.split(/[\s,.;:!?()"'’]+/)) {
      const w = normalize(raw);
      if (w.length < 4 || STOPWORDS.has(w) || seen.has(w)) continue;
      seen.add(w);
      counts.set(w, (counts.get(w) || 0) + 1);
    }
  }
  const themes = [...counts.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([word, count]) => ({ word, count }));

  return {
    total: withLesson.length,
    losing,
    winning,
    tilted,
    themes,
    all: withLesson,
  };
}

export function computeStats(trades) {
  const closed = trades.filter((t) => t.pnl !== null);
  const totalPnl = closed.reduce((s, t) => s + t.pnl, 0);

  const wins = closed.filter((t) => t.status === "Win").length;
  const decided = closed.filter((t) => ["Win", "Loss", "Rug"].includes(t.status)).length;
  const winrate = decided > 0 ? (wins / decided) * 100 : null;

  const withPlan = trades.filter((t) => t.planRespected !== null && t.status !== null);
  const planRate =
    withPlan.length > 0
      ? (withPlan.filter((t) => t.planRespected).length / withPlan.length) * 100
      : null;

  const tiltTrades = closed.filter((t) => t.emotionLevel >= 4);
  const tiltCost = tiltTrades.reduce((s, t) => s + t.pnl, 0);

  const chrono = [...closed].filter((t) => t.date).sort((a, b) => a.date.localeCompare(b.date));
  let cum = 0;
  const equity = chrono.map((t) => {
    cum += t.pnl;
    return { date: t.date, value: cum, token: t.token };
  });

  const types = ["Setup validé", "FOMO", "Revenge"];
  const byType = types.map((type) => {
    const rows = closed.filter((t) => t.type === type);
    const w = rows.filter((t) => t.status === "Win").length;
    const d = rows.filter((t) => ["Win", "Loss", "Rug"].includes(t.status)).length;
    return {
      type,
      count: rows.length,
      pnl: rows.reduce((s, t) => s + t.pnl, 0),
      winrate: d > 0 ? (w / d) * 100 : null,
    };
  });

  const byEmotion = [1, 2, 3, 4, 5].map((lvl) => {
    const rows = closed.filter((t) => t.emotionLevel === lvl);
    return {
      level: lvl,
      count: rows.length,
      pnl: rows.reduce((s, t) => s + t.pnl, 0),
      avg: rows.length > 0 ? rows.reduce((s, t) => s + t.pnl, 0) / rows.length : null,
    };
  });

  return {
    totalPnl,
    tradeCount: trades.length,
    closedCount: closed.length,
    winrate,
    planRate,
    tiltCost,
    tiltCount: tiltTrades.length,
    equity,
    byType,
    byEmotion,
  };
}
