# Chapitre 22 - CI/CD des microservices

Le pipeline vérifie les tests Python, construit les images Java, Python et
mesh, puis démarre une stack Docker Compose isolée. Il attend les endpoints
ready et vérifie un traitement asynchrone via RabbitMQ. Le build Java exécute
les tests Maven dans le Dockerfile.

## Vérification locale

Depuis `microservices`, avec Docker Desktop démarré, Compose v2 et Python 3

    python ci/verify.py

Sous Linux avec Bash, le pipeline utilise aussi

    bash ci/pipeline.sh verify

Le projet Compose de test a un nom unique et ne réserve aucun port hôte.
Le script supprime ses conteneurs et volumes de test à la fin. Les données
de la stack habituelle restent dans leurs volumes. Le premier build peut
prendre du temps et télécharger des dépendances et images.

Pour vérifier les éléments sans démarrer de conteneurs, dans PowerShell

    python -m unittest test_mesh_config test_worker test_request_id test_queue_worker test_monitoring_config test_ci_pipeline
    docker compose -f compose.yaml -f compose.ci.yaml config --quiet

## GitHub Actions

Le workflow `.github/workflows/ci-cd.yml` est situé à la racine du dépôt
`OLV6 Deep Learning`. Il démarre sur les pull requests, les pushes vers
`main` et les tags `v*`. Il est aussi déclenchable manuellement.

La publication est désactivée par défaut. Pour publier dans GHCR, définir
la variable de dépôt `ENABLE_IMAGE_PUBLISH=true` et autoriser GitHub Actions
à écrire les packages. Seuls les événements push publient les images.
Le tag des images est le SHA du commit. Le registre et sa visibilité
doivent être configurés selon les règles du projet.

## Jenkins

### Jenkins local dans Docker

Le pipeline local publie les images validées dans le registre Docker local
`localhost:5000/olv6`. Le registre conserve ses données dans un volume Docker
et son port est exposé uniquement sur l’interface locale. Cette configuration
de démonstration utilise HTTP sans authentification. Ne pas l’exposer sur Internet.

Après publication, l’étape Déploiement local lance le projet Compose
`olv6-release-local` avec les images étiquetées du build. Sa passerelle écoute
sur `http://localhost:18080`. Les volumes de cette version sont séparés de ceux
du développement. Le contrôle de disponibilité s’exécute sur le réseau du projet.
Prometheus, Grafana et Alertmanager sont désactivés pour cette version locale.
En cas d’échec, les journaux sont affichés dans Jenkins. Le déploiement reste
en place pour le diagnostic et demande une intervention pour revenir à une version antérieure.

Après modification du Jenkinsfile, recréer Jenkins et relancer le job local
pour vérifier l’étape de déploiement. Une fois le build réussi, vérifier

    Invoke-RestMethod http://localhost:18080/changes/ready

Depuis la racine du projet, démarrer le registre et actualiser Jenkins

    docker compose -f compose.jenkins.yaml up -d --no-build registry
    docker compose -f compose.jenkins.yaml up -d --no-build --force-recreate jenkins

Relancer le job `OLV6-CI-local`. Après les tests, l’étape Publication pousse
les images `java`, `worker` et `mesh` avec une étiquette propre au build.
Vérifier les dépôts et leurs étiquettes dans PowerShell

    Invoke-RestMethod http://localhost:5000/v2/_catalog
    Invoke-RestMethod http://localhost:5000/v2/olv6/java/tags/list

La publication locale ne crée aucun package sur GitHub. La publication vers
un registre distant reste conditionnée aux paramètres et identifiants Jenkins.

Depuis la racine `OLV6 Deep Learning`

    docker compose -f compose.jenkins.yaml up -d --build
    docker compose -f compose.jenkins.yaml logs -f jenkins

Ouvrir http://localhost:8081. Pour le déverrouillage initial, récupérer
le mot de passe dans son propre terminal

    docker compose -f compose.jenkins.yaml exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword

Le job `OLV6-CI-local` est créé au démarrage avec le Jenkinsfile du projet.
Lancer « Build Now » et consulter « Console Output ». Le mode local lit les
sources montées en lecture seule et publie dans le registre local. Après modification
du Jenkinsfile, redémarrer Jenkins pour actualiser la définition du job.

Cette configuration de démonstration donne à Jenkins accès au socket Docker.
Cet accès permet de contrôler les conteneurs et peut donner un accès étendu
à l'hôte Docker. Réserver cette instance aux utilisateurs de confiance et
conserver l'accès web sur localhost. Elle exécute les builds sur le contrôleur
local. Pour un environnement partagé, utiliser des agents isolés et des droits
adaptés.

Si Docker signale un refus d'accès au socket, vérifier son groupe

    docker compose -f compose.jenkins.yaml exec jenkins stat -c %g /var/run/docker.sock

Définir `DOCKER_SOCKET_GID` dans PowerShell avec le nombre obtenu, puis
recréer le conteneur avec `up -d`. L'arrêt avec `down` conserve le volume
Jenkins.

### Jenkins connecté au dépôt

Créer un pipeline multibranche depuis le dépôt, avec `Jenkinsfile` à la
racine. L'agent portant le label `docker` peut être Windows ou Linux.
Il doit disposer de Git, Python 3 et Docker Compose v2 avec accès au moteur
Docker. Sous Windows, `python` doit être disponible dans le PATH du compte
Jenkins. Si l'agent est conteneurisé, le chemin du workspace doit être
accessible au moteur Docker pour le montage de vérification.

Pour valider dans Jenkins

1. Configurer un agent de confiance avec le label `docker`.
2. Créer un projet Pipeline multibranche pointant sur le dépôt Git contenant
   les fichiers de cette étape, avec `Jenkinsfile` comme chemin du script.
3. Lancer l'indexation, puis le build de la branche concernée.
4. Vérifier les étapes Checkout et Tests, build et intégration.
   Le résultat attendu est SUCCESS avec les lignes OK 8001 à OK 8005.

Les fichiers doivent être présents dans la branche Git utilisée par Jenkins.
Une exécution locale ne confirme pas à elle seule la réussite sur Jenkins.

La publication sur `main` est facultative. Pour l'activer, définir
`PUBLISH_IMAGES`, renseigner `IMAGE_NAMESPACE` (par exemple
`ghcr.io/organisation/olv6`) et créer dans Jenkins un identifiant
utilisateur/mot de passe nommé `olv6-registry` avec les droits nécessaires.
Les identifiants sont injectés pendant la publication.

## Sécurité et SBOM

Activer `REQUIRE_TRIVY=true` dans les variables GitHub ou dans les paramètres
Jenkins pour rendre les scans bloquants. Jenkins doit disposer de Trivy.
Le pipeline cherche les secrets et bloque les vulnérabilités HIGH et CRITICAL
corrigibles des images. Il génère les SBOM CycloneDX dans `ci-artifacts`.
Cette option peut échouer tant que des vulnérabilités sont présentes.

## Déploiement contrôlé et retour arrière

Après publication, sur une machine de déploiement autorisée disposant de
Docker, Python 3 et Bash, se connecter au registre si nécessaire. Définir
les variables avec le registre, le SHA validé et le nom du projet cible

    export IMAGE_NAMESPACE=ghcr.io/organisation/olv6
    export RELEASE_TAG=sha-du-commit
    export DEPLOY_PROJECT=olv6-release
    bash ci/deploy.sh

Remplacer les valeurs d'exemple avant exécution. Le déploiement utilise les
ports de `compose.yaml` et nécessite qu'ils soient libres. Le script attend
la disponibilité des services. Il ne supprime pas les volumes.

Pour revenir à une version précédente, choisir son SHA déjà publié dans
`RELEASE_TAG` et relancer le script sur le même projet. Vérifier au préalable
la compatibilité du schéma de données et conserver une sauvegarde adaptée.
Un échec de readiness est signalé et demande une intervention.
