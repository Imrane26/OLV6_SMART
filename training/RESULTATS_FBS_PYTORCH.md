# Vérification des données FBS et des JPEG

## Environnement

Un environnement Python 3.12 isolé est disponible dans `.venv-training`.
PyTorch 2.16.0 CPU et Rasterio 1.3.11 ont été importés avec succès. La commande
`python -m pip check` ne signale aucune dépendance cassée dans cet environnement.
Les poids PyTorch sauvegardés ont été rechargés et une inférence CPU a été vérifiée.

## Images FBS

Les deux TIFF sont en EPSG:26191. Le drone comporte cinq bandes (bleu, vert,
rouge, red edge, proche infrarouge) à environ 2,26 cm par pixel. Le M6 comporte
quatre bandes à environ 50 cm par pixel. Les 24 points FBS ont fourni une valeur
NDVI médiane locale dans chaque raster après conversion des coordonnées WGS84.
Les valeurs par enregistrement figurent dans `artifacts/fbs-ndvi.json`.
Le calcul utilise les valeurs des bandes rouge et proche infrarouge et une
fenêtre d’environ 0,5 m de rayon, arrondie à au moins un pixel. La résolution,
les capteurs et la taille effective des fenêtres diffèrent. La position d’un
point ne garantit pas que tous les pixels de la fenêtre appartiennent à la couronne.

Les dates d’acquisition ne sont pas établies dans les métadonnées examinées.
Ces deux rasters ne constituent donc pas une paire temporelle validée. Les NDVI
ne permettent pas à eux seuls de conclure à une maladie ou à un dépérissement.

## JPEG de couronnes

Un CNN PyTorch a été entraîné pendant 12 époques sur des fenêtres RGB de
couronnes et de fond extraites des JPEG annotés d’OliveTreeCrownsDb. Les résultats
sur 434 fenêtres de validation sont 91,7 % d’exactitude, 98,4 % de précision et
84,8 % de rappel. Les fichiers utilisés et la matrice de confusion sont dans
`artifacts/crown-torch/metrics.json`. Les poids sont dans le fichier `.pt` voisin.
La séparation repose sur les centres GPS avec une marge de 120 m. Les emprises
exactes n’ont pas été vérifiées et les résultats ne mesurent pas la généralisation
à une autre exploitation. Les JPEG disponibles correspondent à une même journée.
Ce modèle classe des fenêtres et ne mesure pas un changement entre deux dates.

## Reproduire les vérifications

Depuis `OLV6 Deep Learning` dans PowerShell, avec l’environnement existant.

```powershell
.\.venv-training\Scripts\python.exe -m pip check
.\.venv-training\Scripts\python.exe training/analyze_fbs.py --rasters '..\FBS images' --trees '..\Shapefiles\Selected_Trees_FBS.shp' --output training/artifacts/fbs-ndvi.json
.\.venv-training\Scripts\python.exe training/train_torch_crown.py --dataset '..\OliveTreeCrownsDb' --output training/artifacts/crown-torch --epochs 12
```

Ces expériences restent locales. Le worker ONNX et le déploiement existants
n’ont pas été modifiés. Pour entraîner un modèle visuel temporel, il faudra des
images du même arbre à plusieurs dates, alignées et accompagnées de références
terrain adaptées à la cible étudiée.
