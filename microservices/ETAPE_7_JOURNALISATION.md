# Journalisation des requêtes

Chaque réponse HTTP contient un en-tête `X-Request-ID`. Un identifiant fourni
par le client est conservé s’il contient de 1 à 64 lettres ASCII, chiffres,
tirets ou underscores. Sinon, un UUID est généré.

Le service Java transmet cet identifiant au worker Python. Les journaux
indiquent l’identifiant, la méthode, le chemin, le statut et la durée.
Les corps des requêtes ne sont pas journalisés par ce mécanisme.

Depuis PowerShell, après `docker compose up --build`, exécuter

    Invoke-WebRequest -Uri http://localhost:8002/health -Headers @{"X-Request-ID"="demo-123"} | Select-Object -ExpandProperty Headers

Pour suivre un appel d’analyse entre les deux services, chercher le même
identifiant dans leurs journaux avec `docker compose logs`.

Les tests Python se lancent avec `python -m unittest test_request_id`.
Les tests Java sont exécutés par `mvn test` ou pendant le build Docker.
