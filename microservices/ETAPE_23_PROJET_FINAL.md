# Chapitre 23 – Projet final : Pipeline DevOps complet

## Objectif

OLV6 combine des microservices Spring Boot et un worker Python pour le suivi
temporel des oliviers. Le pipeline local automatise la validation, la publication
des images Docker et le déploiement de la version validée.

## Architecture et déroulement

- La Gateway dirige les appels vers le suivi, l’analyse, le risque, l’inspection
  et le worker Python.
- RabbitMQ transporte les tâches et résultats asynchrones. Le maillage HTTP
  utilise des proxies Envoy et des certificats mTLS locaux.
- Jenkins exécute les tests, la compilation et l’intégration, publie les images
  `java`, `worker` et `mesh`, puis lance le déploiement local avec Docker Compose.
- Prometheus collecte les métriques et Grafana permet de les visualiser.

## Résultats de validation locale

| Vérification | Résultat |
|---|---|
| Jenkins, build #6 | Source, tests, publication, déploiement local et actions finales en vert sur la capture |
| Tests Python | 19 tests réussis lors de la vérification de préparation |
| Registre local | Dépôts `olv6/java`, `olv6/worker`, `olv6/mesh` présents |
| Gateway du déploiement | Suivi, analyse, risque et inspection répondent `ready` |
| Worker via la Gateway | Répond `ok` sur `/worker/health` |

Ces contrôles vérifient le déploiement local. Ils ne démontrent pas à eux seuls
la qualité scientifique du modèle ni la présence d’un modèle ONNX entraîné.
La publication distante et un déploiement en production ne sont pas validés ici.

## Reproduire les contrôles

Après un build Jenkins réussi, dans PowerShell

```powershell
Invoke-RestMethod http://localhost:5000/v2/_catalog
Invoke-RestMethod http://localhost:18080/tracking/ready
Invoke-RestMethod http://localhost:18080/changes/ready
Invoke-RestMethod http://localhost:18080/risk/ready
Invoke-RestMethod http://localhost:18080/inspections/ready
Invoke-RestMethod http://localhost:18080/worker/health
```

Pour le rapport, joindre la capture du build #6 et les résultats des contrôles.
Les consignes détaillées du chapitre 23 n’étaient pas affichées dans le cours
MLIAEdu lors de la consultation. Vérifier les livrables demandés par le professeur.
