<p align="center">
  <img src="docs/branding/olv6-banner.png" width="550" alt="OLV6 — Olive Grove Observatory">
</p>

<h1 align="center">OLV6 — Olive Grove Observatory</h1>

<p align="center">
  <b>A platform for monitoring olive tree decline over time using artificial intelligence and microservices.</b>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-17-orange" alt="Java 17">
  <img src="https://img.shields.io/badge/Spring_Boot-3-6DB33F" alt="Spring Boot">
  <img src="https://img.shields.io/badge/Python-3-blue" alt="Python">
  <img src="https://img.shields.io/badge/React-TypeScript-3178C6" alt="React TypeScript">
  <img src="https://img.shields.io/badge/PyTorch-Deep_Learning-EE4C2C" alt="PyTorch">
  <img src="https://img.shields.io/badge/Docker-Compose-2496ED" alt="Docker Compose">
  <img src="https://img.shields.io/badge/RabbitMQ-Messaging-FF6600" alt="RabbitMQ">
  <img src="https://img.shields.io/badge/Security-JWT-6C47FF" alt="JWT">
  <img src="https://img.shields.io/badge/CI%2FCD-Jenkins%20%7C%20GitHub_Actions-555555" alt="CI/CD">
</p>

<p align="center">
  <a href="#apercu">Overview</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#interfaces">Screenshots</a> ·
  <a href="#deep-learning">Deep Learning</a> ·
  <a href="#demarrage">Getting started</a> ·
  <a href="#validation">Validation</a>
</p>

---

<a name="apercu"></a>
## 🌿 Overview in 30 seconds

OLV6 tracks olive tree changes using dated observations. The platform matches observations of the same tree, compares images or time series, and presents risks for field review.

- **Farmer** — views assigned plots, analyses, risks, and inspections.
- **Agronomist** — records observations, runs analyses, assesses risks, and validates field findings.
- **Administrator** — manages accounts and plot assignments.

A risk score helps prioritize inspections. On its own, it does not establish a diagnosis of tree decline.

---

## 📊 Key results

| Experiment | Result | Scope |
|---|---|---|
| RGB crown window classification | Accuracy of 0.899 | Spatial split by GPS centers with a 120 m buffer; image footprints still need verification. |
| SPAD prediction with a perceptron | MAE of 6.20 versus 11.36 for persistence | Five-fold cross-validation on 75 trees from a single series. |

These results come from local experiments. They do not establish clinically or agronomically validated detection of decline. See the metrics in [training/artifacts](training/artifacts/).

---

<a name="architecture"></a>
## 🏛️ Architecture

<p align="center">
  <img src="article/figures/figure-1-architecture.png" width="900" alt="OLV6 microservice architecture">
</p>

| Component | Role |
|---|---|
| React interface | Maps, tree tracking, analyses, risks, and inspections |
| Envoy API Gateway | Request routing and JWT access control |
| Authentication | Accounts, roles, and plot assignments |
| Tree tracking | Identities, observations, and spatial matching |
| Change analysis | Comparisons and result history |
| Risk assessment | Scores and persistence tracking |
| Field inspection | Tasks and agronomic findings |
| Python worker | Image alignment and comparison, with ONNX inference when configured |
| RabbitMQ | Asynchronous messaging |
| H2 | Persistent storage for Java services |

---

## ⚙️ How it works

The comparison sends two dated images to the analysis service, which calls the Python worker and stores the result.

<p align="center">
  <img src="article/figures/diagramme%20seq%20comparaisons%20images.png" width="850" alt="Image comparison sequence">
</p>

Validating an inspection stores the finding and updates the task status.

<p align="center">
  <img src="article/figures/diag%20seq%20Validation%20d%E2%80%99une%20inspection.png" width="700" alt="Inspection validation sequence">
</p>

---

<a name="interfaces"></a>
## 🖼️ Screenshots

### Overview

<p align="center">
  <img src="docs/captures/vue-ensemble.png" width="900" alt="Overview and tree map">
</p>

### Plots and analyses

<p align="center">
  <img src="docs/captures/parcelles.png" width="700" alt="Plots">
  <img src="docs/captures/analyses.png" width="700" alt="Analyses">
</p>

<details>
<summary>Risks, inspections, and administration</summary>

#### Risks
<img src="docs/captures/risques.png" width="850" alt="Risks">

#### Inspections
<img src="docs/captures/inspections.png" width="850" alt="Inspections">

#### Administration
<img src="docs/captures/administration.png" width="850" alt="Administration">

#### Account creation
<img src="docs/captures/creation-compte.png" width="850" alt="Account creation">

</details>

---

<a name="deep-learning"></a>
## 🧠 Deep Learning

| Approach | Data and use |
|---|---|
| Crown CNN | RGB window classification on OliveTreeCrownsDb |
| Siamese network | Image comparison experiment; the demonstration model uses simulated changes |
| SPAD perceptron | Prediction between two dates using field measurements |
| Temporal methods | Exploratory comparison of NDVI threshold, CUSUM, and Isolation Forest |

Training experiments are described in [training/README.md](training/README.md). The [notebook](notebook/OLV6_Deep_Learning.ipynb) contains remote sensing and time series experiments.

The worker can use a compatible ONNX model. Without a configured model, it uses a baseline comparison. Local models and thresholds require validation on independent orchards.

---

<a name="demarrage"></a>
## 🚀 Quick start

### Prerequisites

- Docker Desktop with Docker Compose
- Node.js and npm for the interface
- Python 3 for validation scripts

### 1. Start the services

From the repository root, create a local `microservices/.env` file with an initial administrator password of at least 12 characters and at most 72 bytes. Do not publish this file.

```powershell
cd microservices
docker compose up --build -d
```

On first startup, set `AUTH_BOOTSTRAP_USER` and `AUTH_BOOTSTRAP_PASSWORD` in the local file or environment. The initial account is created only when the database is empty.

### 2. Start the interface

In a second terminal, from the repository root

```powershell
cd frontend
npm install
npm run dev
```

Open the address shown by Vite, usually http://127.0.0.1:5173. Sign in with the initial administrator account.

The satellite basemap is optional. Copy `frontend/.env.example` to `frontend/.env.local` and set an ArcGIS key restricted to authorized origins.

### 3. Check the services

```powershell
cd microservices
python validate_services.py --ready
```

The ONNX mount is optional and requires a compatible file at `microservices/models/siamese.onnx`. To use it, run `docker compose -f compose.yaml -f compose.model.yaml up --build -d` from `microservices`.

---

## 🔌 API

| Service | Local port | Function |
|---|---:|---|
| Tree tracking | 8001 | Observations and matching |
| Analysis | 8002 | Comparisons and history |
| Risks | 8003 | Scores and history |
| Inspection | 8004 | Tasks and confirmations |
| Python worker | 8005 | Image and time series analysis |
| API Gateway | 8080 | Platform access |

Business routes are protected by JWT. See [service contracts](microservices/README.md) and the [authentication guide](microservices/AUTH_JWT.md).

---

## 🔐 Security and resilience

Passwords are hashed with BCrypt. The authentication service issues RS256 JWTs. Farmers can access only their assigned plots.

The platform includes availability checks, request logging, and Prometheus/Grafana monitoring. The local configuration assumes a trusted network. Public deployment requires HTTPS and appropriate secret management.

---

<a name="validation"></a>
## ✅ Validation and tests

From `microservices`

```powershell
python ci/verify.py
```

This script runs checks and an isolated Docker stack. It creates and then removes the resources of that test stack.

The repository also includes a [Jenkinsfile](Jenkinsfile) and a [GitHub Actions workflow](.github/workflows/ci-cd.yml). Publishing images from GitHub Actions is optional and depends on the variable `ENABLE_IMAGE_PUBLISH`.

---

## 📁 Repository structure

```text
OLV6/
├── .github/workflows/       # GitHub Actions validation
├── article/                # Article and figures
├── data/                   # Local data and preparation
├── docs/
│   ├── branding/           # Logo OLV6
│   └── captures/           # Interface screenshots
├── frontend/               # React and TypeScript application
├── jenkins/                # Jenkins configuration
├── microservices/          # Java services, Python worker, and Docker
├── notebook/               # Deep learning experiments
├── presentation/           # Presentation materials
├── training/               # Scripts and experimental results
├── compose.jenkins.yaml
├── Jenkinsfile
└── README.md
```

---

## 📚 Documentation and data

- [Article OLV6](article/Article_OLV6.pdf)
- [Class diagram](article/figures/diagramme%20de%20classe.png)
- [Use case diagram](article/figures/diagramme%20use%20case.png)
- [Microservices guide](microservices/README.md)
- [Frontend guide](frontend/README.md)
- [Experiments and limitations](training/README.md)

Sources of locally used data

- OQDS — [Publication and attribution](https://doi.org/10.1016/j.dib.2025.111615).
- OLEA-PRED — [Dataset and terms of use](https://doi.org/10.5281/zenodo.10920137).

Raw data and some model weights are not distributed with the code. Check each source’s terms before redistribution.

---

## 👥 Authors

**MOUZARIA Imrane · MSITTA Yazid**

École Marocaine des Sciences de l’Ingénieur (EMSI)
