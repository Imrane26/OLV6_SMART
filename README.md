# OLV-6 — Détection temporelle des oliviers dépérissants ou morts

Projet de Deep Learning consacré au suivi de changements de vigueur des oliviers à partir d’observations multi-dates.

**Auteurs** — MOUZARIA Imrane et MSITTA Yazid  
**Établissement** — École Marocaine des Sciences de l’Ingénieur (EMSI)  
**Département** — Department of Computer Science and Networking Engineering

## Contenu

| Dossier | Fichier | Description |
|---|---|---|
| article | [Article_OLV6.pdf](article/Article_OLV6.pdf) | Article scientifique, résultats et annexes |
| notebook | [OLV6_Deep_Learning.ipynb](notebook/OLV6_Deep_Learning.ipynb) | Notebook Jupyter avec les sorties enregistrées |
| presentation | [OLV6_Soutenance.pptx](presentation/OLV6_Soutenance.pptx) | Présentation PowerPoint modifiable |
| presentation | [OLV6_Soutenance.pdf](presentation/OLV6_Soutenance.pdf) | Version PDF des diapositives |

## Expériences

Le notebook compare des réseaux siamois et des méthodes de référence sur des images NDVI réelles OQDS de 2019 à 2021. Il étudie aussi un TCN et un autoencodeur sur des séries synthétiques de six campagnes.

Les annotations OQDS sont faibles et non datées. Les résultats synthétiques évaluent la méthode dans un simulateur et ne démontrent pas une détection précoce en verger réel. Une alerte indique un candidat à inspecter.

## Consultation et exécution

Le notebook peut être consulté directement sur GitHub ou ouvert dans Google Colab. Les sorties enregistrées permettent de lire les résultats sans relancer les entraînements.

Pour une nouvelle exécution, ouvrir le notebook dans Colab, configurer l’accès aux rasters et au shapefile selon la cellule de configuration, puis exécuter les cellules dans l’ordre. Un GPU est conseillé pour les entraînements. Les dépendances sont installées par le notebook. Les chemins Google Drive doivent être adaptés à votre environnement.

Les données satellitaires brutes, les caches, les checkpoints et les exports ONNX ne sont pas inclus. Vérifier les conditions d’accès et de redistribution du jeu OQDS avant de partager les données.

## Source des données

Crecco et al., *Detecting olive quick decline syndrome: A satellite-based dataset for a case study in Apulia Region*, Data in Brief, 2025. [DOI](https://doi.org/10.1016/j.dib.2025.111615).
