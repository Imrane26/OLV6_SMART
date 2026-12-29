# Comparaison temporelle de démonstration

Le modèle `models/siamese-demo.onnx` compare deux vues RGB recalées. Il a été
entraîné sur des modifications artificielles de couleur appliquées à des fenêtres
de couronnes d’OliveTreeCrownsDb. Le score est une distance expérimentale entre
représentations. Il ne mesure pas une probabilité de dépérissement.

## Démarrage facultatif du modèle

Depuis `microservices` dans PowerShell, avec Docker Desktop démarré.

```powershell
docker compose -f compose.yaml -f compose.temporal-demo.yaml up --build -d
```

Le fichier ONNX est monté en lecture seule. Pour revenir à la comparaison de
référence par pixels, démarrer avec `docker compose up --build -d`.
Le mode de démonstration est identifié dans la réponse du worker et dans l’interface.

Dans le frontend, ouvrir Analyse temporelle puis Comparer deux images. Saisir
la parcelle, l’arbre et deux dates, puis sélectionner les deux JPEG de
`../training/artifacts/temporal-example/`. L’image après est une simulation.
Les dates saisies pour cet exemple sont fictives.

Le panneau de comparaison des séries propose aussi un exemple avec récupération.
Il compare la première observation au minimum puis à la dernière observation.
Une baisse d’au moins 0,10 NDVI suivie d’un retour à 0,05 du niveau initial est
signalée comme compatible avec une récupération. Deux observations ne suffisent
pas à évaluer la récupération. Ces seuils sont exploratoires et demandent une
calibration sur des données terrain et saisonnières.

## Vérifications effectuées

L’export ONNX a été contrôlé et comparé à PyTorch. Un appel HTTP au worker local
a réussi avec recalage et inférence. Une paire incomplète reçoit HTTP 422.
Le frontend a été compilé. Le déploiement Docker complet doit être vérifié sur
une machine où le moteur Docker est démarré.

L’erreur absolue moyenne de 0,022 sur 1 736 paires de validation concerne les
changements simulés. La séparation utilise les centres GPS avec une marge de
120 m et les emprises exactes restent à vérifier. Aucun diagnostic terrain n’a
été validé par cette expérience.

## Reproduction

Depuis `OLV6 Deep Learning`, avec l’environnement Python de formation.

```powershell
.\.venv-training\Scripts\python.exe training/train_siamese_demo.py --dataset '..\OliveTreeCrownsDb' --output microservices/models/siamese-demo.onnx --epochs 20
.\.venv-training\Scripts\python.exe training/make_temporal_example.py --dataset '..\OliveTreeCrownsDb' --output training/artifacts/temporal-example
.\.venv-training\Scripts\python.exe training/validate_siamese_demo.py
```

Pour un nouvel environnement Python 3.12, les dépendances sont décrites dans
`training/requirements-temporal-demo.txt`. La validation du modèle sur le terrain
demande des images datées du même arbre et des observations de référence.
