# Boussole

Plateforme personnelle d'organisation : planning hebdomadaire, tâches, projets avec barres d'avancement et jalons, notes rapides, minuteur de concentration et un assistant en français qui comprend des phrases comme « j'ai cours demain à 14h ».

## Deux façons de l'utiliser

| Version | Lien | Données | Assistant |
|---|---|---|---|
| Artefact Claude (complète) | https://claude.ai/artifact/P8QGnLSVm8SQKsFVnfT4u9 | enregistrées dans votre espace Claude, synchronisées entre appareils | IA (Claude) + analyseur intégré |
| Site statique (GitHub Pages) | https://tahiboutall.github.io/boussole/ | enregistrées dans le navigateur | analyseur français intégré (phrases courtes) |

## Fichiers

- `boussole.html` : la source (HTML, CSS, JavaScript, sans dépendance). C'est ce fichier qui est publié comme artefact.
- `index.html` : la même page enveloppée dans un document complet pour l'hébergement statique. Regénérer après chaque modification de la source :

```powershell
node build.js
```

## Aperçu local

```powershell
node .claude/serve.js
```

Puis ouvrir http://localhost:5173.
