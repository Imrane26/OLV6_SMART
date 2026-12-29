# Expériences OLV6

## CNN de couronnes

`train_crown_cnn.py` entraîne un classifieur de petites fenêtres RGB
(couronne / fond) sur les annotations YOLO de la collection OliveTreeCrownsDb.
Le modèle ne produit pas encore de boîtes de détection et ne compare pas
deux dates. Les résultats et la liste des images utilisées sont dans
`artifacts/crown-cnn/metrics.json`. Les poids NumPy sont dans le fichier NPZ.

Depuis ce dossier de projet, avec NumPy et Pillow :

    python training/train_crown_cnn.py --dataset ../OliveTreeCrownsDb --output training/artifacts/crown-cnn --epochs 8

La séparation utilise les centres GPS et une marge de 120 m. Les emprises
exactes des images restent à vérifier avant une évaluation indépendante.

## Régression temporelle SPAD

`train_spad_temporal.py` entraîne un petit perceptron multicouche sur les
mesures terrain de deux dates de la première feuille du classeur OLEA-PRED.
La validation croisée répartit les arbres en cinq groupes. Les métriques
et les poids sont dans `artifacts/spad-mlp/`.

    python training/train_spad_temporal.py --workbook "data/olea-pred/source/Field_DATA/SPAD_&_Yield.xlsx" --output training/artifacts/spad-mlp

Ce modèle prédit une mesure SPAD. Il ne détecte pas une maladie et ne traite
pas d'images. Une validation sur une autre exploitation reste nécessaire.

## Données OLEA-PRED

Source et attribution : https://doi.org/10.5281/zenodo.10920137 (CC BY 4.0).
Les fichiers de terrain, les fichiers de formes et le petit TIFF multispectral
ont été extraits dans `data/olea-pred/source`. Le TIFF drone de 919 Mo reste
dans l'archive originale pour préserver l'espace disque. Deux rasters de
capteurs différents ne constituent pas une série temporelle démontrée.

Le CNN et le perceptron restent des expériences locales. Ils ne remplacent pas
le modèle ONNX siamois du worker.
