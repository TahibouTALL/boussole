# Boussole

Plateforme personnelle d'organisation : planning hebdomadaire, tâches, projets avec barres d'avancement et jalons, notes rapides, minuteur de concentration et un assistant en français qui comprend des phrases comme « j'ai cours demain à 14h ».

## Trois façons de l'utiliser

| Version | Lien | Données | Assistant |
|---|---|---|---|
| Artefact Claude (complète) | https://claude.ai/artifact/P8QGnLSVm8SQKsFVnfT4u9 | enregistrées dans votre espace Claude, synchronisées entre appareils | IA (Claude) + analyseur intégré |
| Site Vercel | https://boussole-henna-delta.vercel.app/ | enregistrées dans le navigateur | IA via la fonction `api/chat` (clé API Anthropic) + analyseur intégré |
| Site statique (GitHub Pages) | https://tahiboutall.github.io/boussole/ | enregistrées dans le navigateur | analyseur français intégré (phrases courtes) |

## Activer l'IA sur Vercel

Le dossier `api/` contient une fonction serverless qui relaie les messages de l'assistant vers Claude (modèle `claude-opus-5-5`). Dans les réglages du projet Vercel, onglet **Environment Variables**, ajoutez :

| Variable | Rôle |
|---|---|
| `GEMINI_API_KEY` | votre clé API Google Gemini (aistudio.google.com/apikey). Prioritaire si elle est définie. |
| `GEMINI_MODEL` | facultatif : modèle Gemini à utiliser (par défaut `gemini-2.5-flash`). |
| `ANTHROPIC_API_KEY` | votre clé API Anthropic (console.anthropic.com). Utilisée seulement s'il n'y a pas de clé Gemini. Sans aucune clé, l'assistant reste en mode simple. |
| `APP_PASSWORD` | un mot de passe que la page demande une fois avant d'utiliser l'IA. Recommandé : sans lui, n'importe qui ayant l'adresse du site peut consommer votre clé. |

Puis redéployez (bouton **Redeploy** sur le dernier déploiement). La page détecte automatiquement la fonction : l'en-tête de l'assistant passe à « IA (serveur) ».

Le projet Vercel est relié au dépôt GitHub : chaque push sur `main` redéploie le site automatiquement.

## Hors ligne et installation

Les sites Vercel et GitHub Pages fonctionnent sans connexion : un service worker (`pwa/sw.js`) garde une copie de la page, et vos données sont déjà dans le navigateur. Sans réseau, une pastille « Hors ligne » s'affiche et l'assistant passe en mode simple ; l'IA revient dès que la connexion est rétablie. Ouvrez la page une première fois en ligne pour que la copie soit enregistrée.

La page peut aussi s'installer comme une application (icône sur l'écran d'accueil, fenêtre dédiée) : menu du navigateur → « Installer Boussole » ou « Ajouter à l'écran d'accueil » (sur iPhone : Partager → Sur l'écran d'accueil).

## Fichiers

- `boussole.html` : la source (HTML, CSS, JavaScript, sans dépendance). C'est ce fichier qui est publié comme artefact.
- `api/chat.js` : la fonction serverless Vercel pour l'IA (utilise le SDK `@anthropic-ai/sdk`).
- `index.html` et `sw.js` : la page enveloppée dans un document complet et le service worker, pour l'hébergement statique. `manifest.webmanifest` et `icons/` servent à l'installation comme application (icônes produites par `scripts/make-icons.js`). Regénérer après chaque modification de la source :

```powershell
node build.js
```

## Aperçu local

```powershell
node .claude/serve.js
```

Puis ouvrir http://localhost:5173.


## Voix

Le bouton micro de l'assistant dicte un message en français (reconnaissance vocale du navigateur : Chrome, Edge ou Safari, internet requis). Après une dictée, la réponse est lue à voix haute. Le bouton haut-parleur en haut du panneau fait lire toutes les réponses. Test : `node scripts/voice-test.js`.
