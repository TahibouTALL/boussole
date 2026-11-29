# Boussole

Plateforme personnelle d'organisation : planning hebdomadaire, tâches, projets avec barres d'avancement et jalons, notes rapides, minuteur de concentration et un assistant en français qui comprend des phrases comme « j'ai cours demain à 14h ».

## Trois façons de l'utiliser

| Version | Lien | Données | Assistant |
|---|---|---|---|
| Artefact Claude (complète) | https://claude.ai/artifact/P8QGnLSVm8SQKsFVnfT4u9 | enregistrées dans votre espace Claude, synchronisées entre appareils | IA (Claude) + analyseur intégré |
| Site Vercel | https://boussole-ebon.vercel.app/ | enregistrées dans le navigateur | IA via la fonction `api/chat` (clé API Anthropic) + analyseur intégré |
| Site statique (GitHub Pages) | https://tahiboutall.github.io/boussole/ | enregistrées dans le navigateur | analyseur français intégré (phrases courtes) |

## Activer l'IA sur Vercel

Le dossier `api/` contient une fonction serverless qui relaie les messages de l'assistant vers Claude (modèle `claude-opus-5-5`). Dans les réglages du projet Vercel, onglet **Environment Variables**, ajoutez :

| Variable | Rôle |
|---|---|
| `ANTHROPIC_API_KEY` | votre clé API Anthropic (console.anthropic.com). Sans elle, l'assistant reste en mode simple. |
| `APP_PASSWORD` | un mot de passe que la page demande une fois avant d'utiliser l'IA. Recommandé : sans lui, n'importe qui ayant l'adresse du site peut consommer votre clé. |

Puis redéployez (bouton **Redeploy** sur le dernier déploiement). La page détecte automatiquement la fonction : l'en-tête de l'assistant passe à « IA (serveur) ».

Le projet Vercel n'est pas relié à GitHub : le build (`vercel-build.js`) télécharge `boussole.html` depuis la branche `main` du dépôt, donc un simple redéploiement suffit pour publier la dernière version. Pour un déploiement automatique à chaque push, importez le dépôt depuis le tableau de bord Vercel (Add New → Project → GitHub).

## Fichiers

- `boussole.html` : la source (HTML, CSS, JavaScript, sans dépendance). C'est ce fichier qui est publié comme artefact.
- `api/chat.js` : la fonction serverless Vercel pour l'IA (utilise le SDK `@anthropic-ai/sdk`).
- `index.html` : la même page enveloppée dans un document complet pour l'hébergement statique. Regénérer après chaque modification de la source :

```powershell
node build.js
```

## Aperçu local

```powershell
node .claude/serve.js
```

Puis ouvrir http://localhost:5173.
