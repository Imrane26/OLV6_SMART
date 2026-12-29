# Étape 5 — Intégration du modèle ONNX

Le worker utilise par défaut la différence moyenne des pixels après recalage.
Pour employer un modèle entraîné, exporter un modèle siamois compatible vers
`models/siamese.onnx`, depuis le dossier microservices.

Le modèle doit accepter deux tenseurs RGB float32 NCHW, normalisés dans [0,1].
Les noms recommandés sont `before` et `after`. Les dimensions spatiales
dynamiques utilisent 64 × 64. La sortie doit être une distance scalaire ou
deux embeddings de même forme. La distance euclidienne des embeddings est
bornée à [0,1] et doit être calibrée sur des données indépendantes.

Après avoir placé le fichier entraîné, lancer :

    docker compose -f compose.yaml -f compose.model.yaml up --build

Pour revenir au mode par défaut, utiliser uniquement `docker compose up --build`.
Le fichier de modèle doit être fourni séparément. La session ONNX est chargée
à la première analyse d’images et réutilisée ensuite. Redémarrer le worker
après remplacement du fichier.

Une analyse contenant `imageBefore` et `imageAfter` indique
`details.model = onnx` lorsqu’elle utilise le modèle. Les deux images doivent
être encodées en base64 et permettre un recalage ORB. Un test de santé seul
ne valide pas l’inférence ni la précision du modèle.
