# Chapitre 20 — Gateway API et Service Mesh

La passerelle Envoy écoute sur le port 8080 et dirige les appels selon leur
préfixe. Les ports historiques 8001 à 8005 restent disponibles via la passerelle.

| Préfixe | Destination |
|---|---|
| /tracking/ | Suivi |
| /changes/ | Analyse |
| /risk/ | Risque |
| /inspections/ | Inspection |
| /worker/ | Worker Python |

Exemple de lecture

    Invoke-RestMethod http://localhost:8080/changes/health

Les proxies Envoy placés auprès des applications assurent le mTLS des appels
HTTP du maillage. Le service d’analyse passe par son proxy sortant pour joindre
le worker. Les applications écoutent sur la boucle locale de leur conteneur.
RabbitMQ conserve sa connexion AMQP directe sur le réseau Docker.

`mesh/generate.py` génère au démarrage une autorité locale, les certificats
des proxies et leurs configurations. Les volumes de certificats sont distincts
et montés en lecture seule dans les proxies. Les règles sont statiques et
distribuées au démarrage. Ce déploiement local ne fournit pas de plan de contrôle
dynamique, de rotation automatique ni d’authentification des utilisateurs.
Les certificats et la limitation de débit locale conviennent à la démonstration.

## Démarrage et vérification

Depuis `microservices`

    docker compose up --build

Dans un deuxième terminal, après le démarrage

    Invoke-RestMethod http://localhost:8080/changes/health
    Invoke-RestMethod http://localhost:8080/changes/ready
    python validate_services.py --ready
    python test_async_flow.py

Le dernier test crée une tâche de démonstration dans H2. Les autres vérifications
sont en lecture seule. Les journaux des proxies sont disponibles avec
`docker compose logs api-gateway change-proxy worker-proxy`.

Les tests de configuration sans Docker se lancent avec
`python -m unittest test_mesh_config`.
