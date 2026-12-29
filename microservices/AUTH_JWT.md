# Authentification OLV6

Le service `auth-service` conserve les comptes dans H2, dans le volume Docker
`auth-data`. Les mots de passe sont hachés avec BCrypt. La clé privée RSA
est conservée dans le même volume avec des permissions restreintes. La
passerelle vérifie les JWT RS256 (émetteur, audience, signature et expiration)
à partir des clés publiques du service. Les jetons expirent après 30 minutes.

## Premier démarrage

Depuis `microservices`, définir `AUTH_BOOTSTRAP_USER` et
`AUTH_BOOTSTRAP_PASSWORD` dans un fichier local `.env` ignoré par Git, ou
dans l’environnement de déploiement. Le mot de passe doit contenir au moins
12 caractères et au maximum 72 octets. Ces valeurs créent le premier
administrateur uniquement si la table des comptes est vide.

```powershell
docker compose up --build -d
docker compose restart api-gateway
```

Lancer ensuite le frontend depuis `frontend` avec `npm run dev`, puis ouvrir
http://127.0.0.1:5173. Se connecter avec le compte initial. Dans
**Création de compte**, un administrateur peut ajouter un agronome ou un
administrateur. La création publique est désactivée.

Ne pas publier le fichier `.env`, le volume d’authentification ou les mots
de passe. Modifier le mot de passe d’amorçage après création du compte ne
modifie pas ce compte. Conserver une sauvegarde protégée du volume.
Éviter `docker compose down -v`, qui supprime les données persistantes.
Pour un déploiement accessible sur un réseau public, configurer HTTPS,
la gestion des secrets et une politique de rotation des clés.

## Vérifications

Le pipeline isolé `python ci/verify.py` utilise ses propres identifiants
de test et vérifie notamment le refus des requêtes sans jeton et le rôle
administrateur. Pour `smoke_test.py` ou `test_async_flow.py` en local,
définir `OLV6_TEST_USERNAME` et `OLV6_TEST_PASSWORD` avec un compte
autorisé. Ces tests écrivent des données de démonstration.
