# Étape 4 — Validation des microservices

Depuis le dossier microservices, démarrer les services avec `docker compose up --build`.
Attendre le démarrage des applications Spring Boot.

Dans un second terminal, lancer :

    python validate_services.py

Le script vérifie les routes /health des cinq services, les contrats OpenAPI
et les ressources Swagger des quatre services Java. Un code de sortie non nul
signale un échec.

Pour tester aussi le parcours suivi, analyse, risque et inspection :

    python validate_services.py --smoke

Ce scénario écrit des données de démonstration dans les bases H2 persistantes.
Pour des essais isolés, utiliser des volumes de test dédiés.

Les tests du worker peuvent être lancés séparément :

    python -m unittest test_worker

Ces vérifications techniques ne mesurent pas la précision agronomique du modèle.
