# MMCOIN // Journal

Dashboard standalone du journal de trades memecoin (Notion → Vercel).
Zéro dépendance hors Next.js — charts SVG faits main, esthétique terminal Black Bull.

## Déploiement (10 min)

### 1. Intégration Notion
1. https://www.notion.so/my-integrations → **New integration** (ex: "MMCOIN Journal").
2. Copier le **Internal Integration Secret** → c'est ton `NOTION_TOKEN`.
3. Dans Notion, ouvrir la database **📓 Journal Memecoin** → menu `⋯` → **Connections** → ajouter l'intégration. ⚠️ Sans cette étape, l'API renvoie 404.

### 2. GitHub
```bash
cd memecoin-journal
git init && git add -A && git commit -m "init journal dashboard"
# Créer un repo vide sur GitHub (ex: Maaaivy/memecoin-journal) puis :
git remote add origin https://github.com/Maaaivy/memecoin-journal.git
git push -u origin main
```

### 3. Vercel
1. vercel.com → **Add New Project** → importer le repo `memecoin-journal`.
2. Framework détecté automatiquement (Next.js). Rien à changer.
3. **Environment Variables** :
   - `NOTION_TOKEN` = le secret de l'étape 1
   - `NOTION_MEMECOIN_DB_ID` = `30c2109ed1bd4b7893ab5ab2491453c4`
   ⚠️ Ne pas mettre le tag "Sensitive" si tu veux pouvoir relire la valeur plus tard (il masque définitivement).
4. **Deploy**.

### 4. Vérification
- Page vide avec "> journal vide_" = tout marche, il n'y a juste pas encore de trades.
- Encadré rouge "CONNEXION NOTION ÉCHOUÉE" = suivre les étapes listées dedans (généralement : DB pas partagée avec l'intégration, ou env var manquante → redéployer après ajout).

## Local
```bash
npm install
cp .env.example .env.local   # puis remplir NOTION_TOKEN
npm run dev                  # http://localhost:3000
```

## Données
Refresh automatique toutes les 60s (ISR). Les stats affichées :
- **Coût du tilt** : PnL cumulé des trades pris en émotion 4-5 — le chiffre à regarder chaque dimanche.
- **Process vs Résultat** : PnL par type de trade (Setup validé / FOMO / Revenge) et par niveau d'émotion.
- Un trade compte comme "clôturé" dès que son champ **PnL (€)** est rempli dans Notion.
