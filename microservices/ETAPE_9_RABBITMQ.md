# Étape 9 — Messagerie asynchrone avec RabbitMQ

Le service d’analyse enregistre une tâche et un message à publier dans H2.
Un processus planifié publie le message dans `olv6.change.tasks`. Le worker
Python traite la tâche et publie son résultat dans `olv6.change.results`.
Le service Java enregistre alors le résultat dans H2.

Les messages sont persistants. La tâche est acquittée après confirmation de
la publication du résultat. Une publication peut être répétée après une
interruption. Un résultat déjà enregistré est ignoré.

## Démarrage

Depuis `microservices`

    docker compose up --build

RabbitMQ est disponible localement à http://localhost:15672 avec les
identifiants de démonstration `olv6` et `olv6-local`. Ces identifiants sont
réservés au développement local.

## Vérification

Dans un second terminal

    python test_async_flow.py

Ce test crée une tâche de démonstration dans H2 et attend son résultat.
Une réussite affiche `OK : tâche terminée`.

Pour utiliser l’API, envoyer un POST à `/api/tree-changes/async-jobs` sur
le port 8002 avec le même corps que pour `/api/tree-changes/jobs`.
La réponse 202 fournit `job_id`. Consulter ensuite
`GET /api/tree-changes/async-jobs/{id}` pour lire le statut et le résultat.
Le statut passe de `queued` à `completed` ou `failed`.

Les routes REST synchrones restent disponibles. En cas d’indisponibilité de
RabbitMQ, les messages en attente sont réessayés depuis H2. Une tâche peut
rester en attente si le worker ou la messagerie est arrêté.

Pour consulter les journaux

    docker compose logs change-analysis-service change-detection-worker rabbitmq

Tests unitaires Python

    python -m unittest test_queue_worker
