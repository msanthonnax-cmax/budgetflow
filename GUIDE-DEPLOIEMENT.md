# 🚀 BudgetFlow — Guide de déploiement sur Vercel

## Prérequis

Avant de commencer, tu as besoin de :

1. **Un compte GitHub** (gratuit) → https://github.com/signup
2. **Un compte Vercel** (gratuit) → https://vercel.com/signup (connecte-toi avec GitHub)
3. **Node.js** installé sur ton ordi → https://nodejs.org (prends la version LTS)
4. **Git** installé → https://git-scm.com/downloads

Pour vérifier que Node.js et Git sont installés, ouvre ton terminal et tape :

```bash
node --version
git --version
```

Tu devrais voir des numéros de version s'afficher.

---

## Étape 1 — Préparer le projet en local

1. **Décompresse le fichier ZIP** `budgetflow.zip` dans un dossier de ton choix

2. **Ouvre ton terminal** et navigue dans le dossier :

```bash
cd chemin/vers/budgetflow
```

3. **Installe les dépendances** :

```bash
npm install
```

4. **Teste en local** (optionnel mais recommandé) :

```bash
npm run dev
```

Ça lance un serveur local. Ouvre http://localhost:5173 dans ton navigateur pour voir l'app. `Ctrl+C` pour arrêter.

---

## Étape 2 — Mettre sur GitHub

1. **Crée un nouveau repo sur GitHub** :
   - Va sur https://github.com/new
   - Nom du repo : `budgetflow`
   - Laisse-le en **Public** ou **Private** (comme tu veux)
   - Ne coche RIEN d'autre (pas de README, pas de .gitignore)
   - Clique **Create repository**

2. **Pousse ton code** — dans ton terminal, toujours dans le dossier du projet :

```bash
git init
git add .
git commit -m "Initial commit - BudgetFlow"
git branch -M main
git remote add origin https://github.com/TON-USERNAME/budgetflow.git
git push -u origin main
```

> ⚠️ Remplace `TON-USERNAME` par ton nom d'utilisateur GitHub

---

## Étape 3 — Déployer sur Vercel

1. Va sur https://vercel.com/dashboard
2. Clique **"Add New..."** → **"Project"**
3. Tu verras ton repo `budgetflow` dans la liste → clique **"Import"**
4. Vercel détecte automatiquement que c'est un projet Vite/React
5. Clique **"Deploy"**
6. Attends ~1 minute... ✅ C'est en ligne !

Tu recevras une URL du type : **https://budgetflow-xxxx.vercel.app**

---

## C'est terminé ! 🎉

Ton app est maintenant accessible 24/7 depuis n'importe quel appareil à cette URL.

### Bon à savoir

- **Tes données** sont sauvegardées dans le navigateur (localStorage). Si tu utilises Chrome sur ton Mac, tes données sont sur Chrome/Mac. Si tu ouvres depuis ton téléphone, ce sera vide au début.
- **Mises à jour** : modifie ton code localement, puis :
  ```bash
  git add .
  git commit -m "description du changement"
  git push
  ```
  Vercel redéploie automatiquement en ~30 secondes.
- **Nom de domaine custom** (optionnel) : dans les settings Vercel de ton projet, tu peux ajouter un domaine perso (~12$/an sur Namecheap ou Google Domains).
- **Coût** : tout est 100% gratuit (Vercel free tier + GitHub free).
