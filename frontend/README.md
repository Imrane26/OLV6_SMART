# Frontend OLV6

Interface React, TypeScript et Vite pour le suivi des oliveraies.

## Démarrage

Dans ce dossier :

    npm install
    npm run dev

Ouvrir l'adresse affichée par Vite (habituellement http://127.0.0.1:5173).
Le proxy Vite transmet /gateway vers http://127.0.0.1:8080.
Pour compiler :

    npm run build

## Fond satellite

Les cartes Vue d’ensemble et Parcelles utilisent ArcGIS World Imagery lorsque
les observations ont des coordonnées WGS84 (EPSG:4326). Les points restent
sélectionnables et ouvrent la fiche de l’arbre. Le bouton Repère affiche la
vue schématique. Une carte de secours reste disponible en cas d’erreur.

1. Créer une clé dans [ArcGIS Location Platform](https://developers.arcgis.com/)
   avec le droit d’accès aux fonds de carte. Vérifier les conditions et tarifs
   du compte, puis limiter la clé aux origines de l’application.
2. Copier `.env.example` vers `.env.local` et renseigner
   `VITE_ARCGIS_API_KEY`.
3. Redémarrer Vite avec `npm run dev`. Pour une version compilée, relancer
   `npm run build` après modification de la clé.

La clé est visible dans le navigateur. Ne pas utiliser une clé privée ou
dotée de droits d’administration. Les requêtes d’images transmettent la zone
affichée à Esri. Les observations sans coordonnées WGS84 restent sur le repère
schématique.

## Données

Le tableau de bord, la carte des positions, les courbes NDVI, les risques et
les inspections utilisent les API de la passerelle. Une base vide affiche des
listes vides. Aucun jeu de démonstration n'est chargé automatiquement.

Dans Parcelles, ajouter une observation avec un identifiant, une parcelle, une
date, des coordonnées et, si disponible, un NDVI entre -1 et 1. La carte affiche
les positions dans le repère de la parcelle. Un fond géographique nécessiterait
un système de coordonnées et des limites de parcelles supplémentaires.

Analyses propose une comparaison exploratoire du seuil NDVI, de CUSUM et de la
forêt d'isolation. Les exemples saisis restent des exemples tant qu'ils ne sont
pas issus de mesures validées. La forêt demande au moins huit observations.
Inspections conserve les références de photos, les notes et les décisions.
Les fichiers photo eux-mêmes ne sont pas téléversés.

## Services

Après modification du backend, reconstruire depuis le dossier microservices :

    docker compose up --build -d

Les pages sont dans src/pages, les composants dans src/components et les accès
HTTP dans src/api.ts. L'authentification JWT et l'administration restent à intégrer.
