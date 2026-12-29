# Gestion des appels au worker

Le service d’analyse appelle le worker Python sur `/analyze`.
Une réponse 422 du worker devient une erreur 422 pour le client.
Les erreurs de communication et les autres erreurs HTTP du worker produisent
une réponse 503 du service Java.

Les délais sont configurables avec `WORKER_CONNECT_TIMEOUT_MS` (5000 ms
par défaut) et `WORKER_READ_TIMEOUT_MS` (60000 ms par défaut).
Ils peuvent être définis dans l’environnement du service Java.

Depuis `spring-boot`, lancer les tests avec `mvn test`.
Les tests du client utilisent un serveur HTTP local simulant le worker.
Pour déployer les changements, depuis `microservices`, lancer
`docker compose up --build`.
