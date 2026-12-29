# Chapitre 21 — Monitoring avec Prometheus et Grafana

Prometheus collecte les métriques des quatre services Spring, du worker et de
la passerelle. Les appels aux proxies applicatifs utilisent le certificat mTLS
local de Prometheus. Grafana charge automatiquement la source et les dashboards.

## Démarrage

La génération des certificats a évolué. Arrêter puis recréer les conteneurs
pour que les proxies chargent les nouveaux certificats. Les commandes suivantes
conservent les volumes et les données H2.

    docker compose down
    docker compose up --build

Ouvrir [Prometheus](http://localhost:9090/targets) et vérifier les cibles UP.
Ouvrir [Grafana](http://localhost:3000), puis le dossier OLV6.
Le compte local est `admin` avec le mot de passe `olv6-local` à la première
initialisation. Définir `GRAFANA_ADMIN_PASSWORD` avant cette initialisation
pour choisir un autre mot de passe. Les accès sont liés à localhost.

Le tableau de bord Services affiche disponibilité, débit, erreurs, latence p95,
mémoire JVM et métriques du worker et de la passerelle. Certaines courbes
apparaissent après quelques requêtes et plusieurs collectes.

Les règles et alertes sont visibles dans [Prometheus](http://localhost:9090/alerts).
La réception locale via [Alertmanager](http://localhost:9093) ne transmet aucune
notification externe. Configurer un récepteur si des notifications sont souhaitées.

## Métriques de l’hôte et des conteneurs

Le tableau de bord Hôte et conteneurs utilise les données de node_exporter
et cAdvisor. Pour les activer sur un hôte Linux compatible

    docker compose -f compose.yaml -f compose.host-metrics.yaml up --build

Cette variante monte des chemins de l’hôte et exécute cAdvisor en mode privilégié.
Elle donne un accès important à l’environnement Docker. L’utiliser uniquement
sur un hôte de confiance. Sous Docker Desktop, les métriques concernent la VM
Linux et certaines peuvent être indisponibles.

## Vérifications locales

    python -m unittest test_mesh_config
    python validate_services.py --ready
    python validate_monitoring.py

Les métriques applicatives utilisent des labels bornés. Éviter les identifiants
de requêtes ou d’arbres dans les labels. La rétention Prometheus est de 15 jours.
