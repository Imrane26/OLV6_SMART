# Étape 3 — REST et Swagger UI

Chaque instance expose son contrat OpenAPI 3.0.3 et Swagger UI en local.

| Service | Swagger UI | Contrat |
|---|---|---|
| Suivi | http://localhost:8001/swagger-ui/index.html | http://localhost:8001/v3/api-docs |
| Analyse | http://localhost:8002/swagger-ui/index.html | http://localhost:8002/v3/api-docs |
| Risque | http://localhost:8003/swagger-ui/index.html | http://localhost:8003/v3/api-docs |
| Inspection | http://localhost:8004/swagger-ui/index.html | http://localhost:8004/v3/api-docs |

## Démarrage

Depuis microservices :

    docker compose up --build

Dans un autre terminal :

    python test_swagger.py

Dans Swagger UI, ouvrir une route, choisir Try it out, modifier le JSON puis Execute. Les exemples sont inclus dans les contrats. Les requêtes POST modifient les données de démonstration.

## Organisation

Les contrats sont dans spring-boot/src/main/resources/openapi. Le contrôleur OpenApiController sélectionne le contrat de SERVICE_KIND. Swagger UI est servi localement par le WebJar officiel, sans dépendance à un CDN.

Les contrats sont maintenus manuellement. Toute modification des routes ou des entrées doit être répercutée dans les fichiers JSON correspondants. Le test vérifie la présence des routes principales et des ressources de l’interface.
