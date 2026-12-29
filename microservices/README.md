# Microservices OLV-6

Quatre services Spring Boot 3 (Java 17) et un worker IA Python/FastAPI.

| Service | Port | Fonction |
|---|---:|---|
| tree-tracking-service | 8001 | Identités et correspondances spatiales |
| change-analysis-service | 8002 | Jobs d'analyse et appel au worker |
| decline-risk-service | 8003 | Score, persistance et historique |
| field-inspection-service | 8004 | Missions, confirmations et labels |
| change-detection-worker | 8005 | Recalage OpenCV et inférence ONNX facultative |

Chaque service métier possède une base H2 persistante. Les quatre instances utilisent le même JAR configuré par SERVICE_KIND.

## Démarrage avec Docker

Depuis ce dossier, avec Docker Desktop

```bash
docker compose up --build
```

Dans un second terminal

```bash
python smoke_test.py
```

Le scénario ajoute des données de démonstration dans les volumes. `docker compose down` arrête les services en conservant les données. Les routes /health sont disponibles sur chaque port.

## Démarrage local

Java 17 et Maven sont requis. Depuis spring-boot, lancer `mvn test` puis `mvn package`. Dans quatre terminaux, définir les variables avant de lancer le JAR. Exemple PowerShell

```powershell
$env:SERVICE_KIND="tracking"
$env:PORT="8001"
$env:DB_URL="jdbc:h2:file:./data/tracking"
java -jar target/olv6-services-1.0.0.jar
```

Répéter avec change/8002, risk/8003 et inspection/8004 en changeant aussi DB_URL. Le worker démarre depuis ce dossier avec `pip install -r worker-requirements.txt` puis `uvicorn services.worker_app:app --port 8005`. Pour change, définir WORKER_URL si le worker est ailleurs.

## Contrats REST

Les requêtes POST utilisent application/json. Les coordonnées x et y sont dans un même repère métrique après recalage. Les bbox facultatives utilisent [xmin,ymin,xmax,ymax].

POST 8001 /api/tree-correspondences

```json
{"parcelId":"P1","date":"2024-01-01","maxDistance":3,"observations":[{"x":10,"y":20}]}
```

La réponse fournit les tree_id. Envoyer les observations de la date suivante au même endpoint. GET /api/trees/{id} donne l'historique. POST /api/trees/{id}/observations permet aussi un ajout explicite avec parcelId, date, x et y.

POST 8002 /api/tree-changes/jobs

```json
{"parcelId":"P1","dateFrom":"2024-01-01","dateTo":"2025-01-01","trees":[{"tree_id":"T1","indicators":{"crown_loss":0.8,"vigor_loss":0.7}}]}
```

GET /api/tree-changes/jobs/{id} récupère le résultat enregistré. Le traitement est synchrone.

POST 8003 /api/risk-scores

```json
{"tree_id":"T1","date":"2025-01-01","indicators":{"crown_loss":0.8,"vigor_loss":0.7},"threshold":0.6,"persistence":2}
```

GET /api/trees/{id}/health-history donne les décisions. Deux dates au-dessus du seuil produisent un candidat à inspecter. Le champ seasonal=true exclut une observation de la persistance. Le score est la moyenne des indicateurs disponibles, normalisés entre 0 et 1. Cette règle est une démonstration à calibrer en validation.

POST 8004 /api/inspections avec `{"tree_ids":["T1"],"itinerary":[]}`.
POST 8004 /api/inspections/{id}/confirm avec `{"tree_id":"T1","date":"2025-02-01","label":"stresse","photos":[]}`.
GET /api/inspections/{id} et GET /api/inspection-labels donnent les missions et labels exportables vers le dataset.

## Worker IA

POST 8005 /analyze accepte trees, comme le service d'analyse. Pour chaque arbre, fournir des indicateurs normalisés ou imageBefore et imageAfter sous forme d'images encodées en base64. Le worker recale les images par ORB et homographie. Sans modèle configuré, la différence moyenne des pixels sert de baseline. Pour utiliser un modèle entraîné, monter son fichier et définir SIAMESE_ONNX vers son chemin dans le conteneur. Le modèle doit accepter deux tenseurs RGB NCHW float32 normalisés dans [0,1] et renvoyer une distance scalaire ou deux embeddings. La fonction export_onnx dans services/worker.py aide à exporter un modèle PyTorch fourni.

## Limites et validation

Le suivi utilise un appariement spatial glouton et signale les correspondances ambiguës. Les fusions, scissions et doublons demandent une revue humaine. Les photos et itinéraires sont conservés comme références ou données fournies par le client. La saisonnalité est fournie par le client. Les services ne disposent pas encore d'authentification et sont destinés à une démonstration locale. Les seuils et les modèles doivent être validés sur des observations indépendantes avant tout usage agronomique.

### Indicateurs complémentaires

Avec les deux images RGB, fournir facultativement crownMaskBefore et crownMaskAfter (masques binaires encodés en base64) pour estimer la perte de surface de couronne. Pour le NDVI, fournir redBefore, nirBefore, redAfter et nirAfter en images monochromes recalées dans les mêmes repères que les images RGB. Les bandes doivent être comparables radiométriquement. Le score de perte NDVI est ramené dans [0,1].

Le champ series permet de calculer un CUSUM de baisse sur une série numérique. Les indices d'alerte figurent dans details.cusum. Les paramètres par défaut sont des valeurs de démonstration.

Tests Python sans dépendances pour la logique de base du worker

    python -m unittest test_worker

## Progression du cours

[Étape 1 — IoC et injection](ETAPE_1_IOC.md)

[Etape 2 - JPA et Hibernate](ETAPE_2_JPA.md)

[Etape 3 - REST et Swagger](ETAPE_3_SWAGGER.md)

[Étape 4 - Validation des microservices](ETAPE_4_VALIDATION.md)

[Étape 5 - Intégration du modèle ONNX](ETAPE_5_MODELE.md)

[Gestion des appels au worker](ETAPE_6_RESILIENCE.md)

[Journalisation des requêtes](ETAPE_7_JOURNALISATION.md)

[Disponibilité des services](ETAPE_8_DISPONIBILITE.md)

[Étape 9 - Messagerie RabbitMQ](ETAPE_9_RABBITMQ.md)

[Chapitre 20 - Gateway API et Service Mesh](ETAPE_20_GATEWAY_MESH.md)

[Chapitre 21 - Monitoring](ETAPE_21_MONITORING.md)

[Chapitre 22 - CI/CD](ETAPE_22_CICD.md)
