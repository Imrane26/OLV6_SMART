# Disponibilité des services

`/health` indique que l’application répond. Sur les services Java, `/ready`
vérifie aussi une requête SQL sur la base H2. Le service d’analyse vérifie
également la réponse HTTP `/health` du worker Python.

Après `docker compose up --build`, lancer depuis PowerShell

    Invoke-RestMethod http://localhost:8002/ready

Une réponse 200 contient `status: ready` et le détail des contrôles.
Une dépendance indisponible produit une réponse 503 avec `status: not_ready`.
Le contrôle ne lance aucune analyse et ne valide aucun modèle.

Pour vérifier les quatre routes `/ready`, les routes `/health` et Swagger
en une commande, lancer depuis `microservices`

    python validate_services.py --ready

Le script retourne un code de sortie non nul si une vérification échoue.
