<p align="center">
  <img src="docs/branding/olv6-banner.png" width="550" alt="OLV6 — Observatoire des oliveraies">
</p>

<h1 align="center">OLV6 — Observatoire des oliveraies</h1>

<p align="center">
  <b>Plateforme de suivi temporel du dépérissement des oliviers par intelligence artificielle et microservices.</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-17-orange" alt="Java 17">
  <img src="https://img.shields.io/badge/Spring_Boot-3-6DB33F" alt="Spring Boot">
  <img src="https://img.shields.io/badge/Python-3-blue" alt="Python">
  <img src="https://img.shields.io/badge/React-TypeScript-3178C6" alt="React TypeScript">
  <img src="https://img.shields.io/badge/PyTorch-Deep_Learning-EE4C2C" alt="PyTorch">
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED" alt="Docker Compose">
  <img src="https://img.shields.io/badge/RabbitMQ-Messaging-FF6600" alt="RabbitMQ">
  <img src="https://img.shields.io/badge/S%C3%A9curit%C3%A9-JWT-6C47FF" alt="JWT">
  <img src="https://img.shields.io/badge/CI%2FCD-Jenkins%20%7C%20GitHub_Actions-555555" alt="CI/CD">
</p>

<p align="center">
  <a href="#apercu">Aperçu</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#interfaces">Captures</a> ·
  <a href="#deep-learning">Deep Learning</a> ·
  <a href="#demarrage">Démarrage</a> ·
  <a href="#validation">Validation</a>
</p>

---

<a name="apercu"></a>
## 🌿 Aperçu en 30 secondes

OLV6 aide à suivre l’évolution des oliviers à partir d’observations datées. La plateforme rapproche les observations d’un même arbre, compare des images ou des séries et présente les risques à examiner sur le terrain.

- **Agriculteur** — consulte les parcelles qui lui sont affectées, les analyses, les risques et les inspections.
- **Agronome** — enregistre les observations, lance les analyses, évalue les risques et valide les constats de terrain.
- **Administrateur** — gère les comptes et les affectations de parcelles.

Un score de risque aide à prioriser une inspection. Il ne constitue pas à lui seul un diagnostic de dépérissement.

---

## 📊 Résultats clés

| Expérience | Résultat | Portée |
|---|---|---|
| Classification de fenêtres de couronne RGB | Exactitude de 0,899 | Séparation spatiale par centres GPS avec marge de 120 m ; emprises à vérifier. |
| Prédiction SPAD par perceptron | MAE de 6,20 contre 11,36 pour la persistance | Validation croisée en 5 groupes sur 75 arbres d’une seule série. |

Ces résultats proviennent d’expériences locales. Ils ne démontrent pas une détection clinique ou agronomique validée du dépérissement. Voir les métriques dans [training/artifacts](training/artifacts/).

---

<a name="architecture"></a>
## 🏛️ Architecture

<p align="center">
  <img src="article/figures/figure-1-architecture.png" width="900" alt="Architecture des microservices OLV6">
</p>

| Composant | Rôle |
|---|---|
| Interface React | Cartes, suivi des arbres, analyses, risques et inspections |
| API Gateway Envoy | Routage des requêtes et contrôle des accès JWT |
| Authentification | Comptes, rôles et affectations des parcelles |
| Suivi des arbres | Identités, observations et correspondances spatiales |
| Analyse des changements | Comparaisons et historique des résultats |
| Évaluation des risques | Scores et suivi de leur persistance |
| Inspection terrain | Missions et constats agronomiques |
| Worker Python | Recalage des images et comparaison, avec inférence ONNX si configurée |
| RabbitMQ | Échanges asynchrones |
| H2 | Stockage persistant des services Java |

---

## ⚙️ Fonctionnement

La comparaison transmet deux images datées au service d’analyse, qui sollicite le worker Python et enregistre le résultat.

<p align="center">
  <img src="article/figures/diagramme%20seq%20comparaisons%20images.png" width="850" alt="Séquence de comparaison des images">
</p>

La validation d’une inspection conserve le constat et met à jour le statut de la mission.

<p align="center">
  <img src="article/figures/diag%20seq%20Validation%20d%E2%80%99une%20inspection.png" width="700" alt="Séquence de validation d’une inspection">
</p>

---

<a name="interfaces"></a>
## 🖼️ Captures d’écran

### Vue d’ensemble

<p align="center">
  <img src="docs/captures/vue-ensemble.png" width="900" alt="Vue d’ensemble et carte des arbres">
</p>

### Parcelles et analyses

<p align="center">
  <img src="docs/captures/parcelles.png" width="700" alt="Parcelles">
  <img src="docs/captures/analyses.png" width="700" alt="Analyses">
</p>

<details>
<summary>Risques, inspections et administration</summary>

#### Risques
<img src="docs/captures/risques.png" width="850" alt="Risques">

#### Inspections
<img src="docs/captures/inspections.png" width="850" alt="Inspections">

#### Administration
<img src="docs/captures/administration.png" width="850" alt="Administration">

#### Création de compte
<img src="docs/captures/creation-compte.png" width="850" alt="Création de compte">

</details>

---

<a name="deep-learning"></a>
## 🧠 Deep Learning

| Approche | Données et usage |
|---|---|
| CNN de couronnes | Classification de fenêtres RGB sur OliveTreeCrownsDb |
| Réseau siamois | Expérience de comparaison d’images ; le modèle de démonstration utilise des changements simulés |
| Perceptron SPAD | Prédiction entre deux dates sur des mesures de terrain |
| Méthodes temporelles | Comparaison exploratoire de seuil NDVI, CUSUM et forêt d’isolation |

Les expériences d’entraînement sont décrites dans [training/README.md](training/README.md). Le [notebook](notebook/OLV6_Deep_Learning.ipynb) contient les expériences de télédétection et de séries temporelles.

Le worker peut utiliser un modèle ONNX compatible. Sans modèle configuré, il utilise une comparaison de référence. Les modèles locaux et les seuils demandent une validation sur des vergers indépendants.

---

<a name="demarrage"></a>
## 🚀 Démarrage rapide

### Prérequis

- Docker Desktop avec Docker Compose
- Node.js et npm pour l’interface
- Python 3 pour les scripts de validation

### 1. Démarrer les services

Depuis la racine du dépôt, créer un fichier local `microservices/.env` avec un mot de passe d’amorçage administrateur d’au moins 12 caractères et de 72 octets maximum. Ne pas publier ce fichier.

```powershell
cd microservices
docker compose up --build -d
```

Au premier démarrage, renseigner `AUTH_BOOTSTRAP_USER` et `AUTH_BOOTSTRAP_PASSWORD` dans le fichier local ou dans l’environnement. Le compte initial est créé uniquement si la base est vide.

### 2. Démarrer l’interface

Dans un second terminal, depuis la racine du dépôt

```powershell
cd frontend
npm install
npm run dev
```

Ouvrir l’adresse affichée par Vite, généralement http://127.0.0.1:5173. Se connecter avec le compte administrateur initial.

Le fond satellite est facultatif. Copier `frontend/.env.example` vers `frontend/.env.local` et renseigner une clé ArcGIS limitée aux origines autorisées.

### 3. Vérifier les services

```powershell
cd microservices
python validate_services.py --ready
```

Le montage ONNX est facultatif et nécessite un fichier compatible à `microservices/models/siamese.onnx`. Pour l’utiliser, lancer `docker compose -f compose.yaml -f compose.model.yaml up --build -d` depuis `microservices`.

---

## 🔌 API

| Service | Port local | Fonction |
|---|---:|---|
| Suivi des arbres | 8001 | Observations et correspondances |
| Analyse | 8002 | Comparaisons et historique |
| Risques | 8003 | Scores et historique |
| Inspection | 8004 | Missions et confirmations |
| Worker Python | 8005 | Analyse des images et séries |
| API Gateway | 8080 | Accès de la plateforme |

Les routes métier sont protégées par JWT. Consulter [les contrats des services](microservices/README.md) et [le guide d’authentification](microservices/AUTH_JWT.md).

---

## 🔐 Sécurité et résilience

Les mots de passe sont hachés avec BCrypt. Le service d’authentification émet des JWT RS256. Les droits de l’agriculteur sont limités aux parcelles affectées.

La plateforme comprend des contrôles de disponibilité, de la journalisation des requêtes et une supervision Prometheus/Grafana. La configuration locale suppose un réseau de confiance. Un déploiement public exige notamment HTTPS et une gestion adaptée des secrets.

---

<a name="validation"></a>
## ✅ Validation et tests

Depuis `microservices`

```powershell
python ci/verify.py
```

Ce script lance les vérifications et une pile Docker isolée. Il crée puis supprime les ressources de cette pile de test.

Le dépôt contient également un [Jenkinsfile](Jenkinsfile) et un [workflow GitHub Actions](.github/workflows/ci-cd.yml). La publication d’images depuis GitHub Actions est optionnelle et dépend de la variable `ENABLE_IMAGE_PUBLISH`.

---

## 📁 Structure du dépôt

```text
OLV6/
├── .github/workflows/       # Validation GitHub Actions
├── article/                # Article et figures
├── data/                   # Données locales et préparation
├── docs/
│   ├── branding/           # Logo OLV6
│   └── captures/           # Captures de l’interface
├── frontend/               # Application React et TypeScript
├── jenkins/                # Configuration Jenkins
├── microservices/          # Services Java, worker Python et Docker
├── notebook/               # Expériences de Deep Learning
├── presentation/           # Supports de soutenance
├── training/               # Scripts et résultats expérimentaux
├── compose.jenkins.yaml
├── Jenkinsfile
└── README.md
```

---

## 📚 Documentation et données

- [Article OLV6](article/Article_OLV6.pdf)
- [Diagramme de classes](article/figures/diagramme%20de%20classe.png)
- [Diagramme de cas d’utilisation](article/figures/diagramme%20use%20case.png)
- [Guide des microservices](microservices/README.md)
- [Guide du frontend](frontend/README.md)
- [Expériences et limites](training/README.md)

Sources des données utilisées localement

- OQDS — [publication et attribution](https://doi.org/10.1016/j.dib.2025.111615).
- OLEA-PRED — [jeu de données et conditions d’utilisation](https://doi.org/10.5281/zenodo.10920137).

Les données brutes et certains poids ne sont pas distribués avec le code. Vérifier les conditions de chaque source avant redistribution.

---

## 👥 Auteurs

**MOUZARIA Imrane · MSITTA Yazid**

École Marocaine des Sciences de l’Ingénieur (EMSI)
