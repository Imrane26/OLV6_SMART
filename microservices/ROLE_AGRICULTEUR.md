# Rôle Agriculteur

Dans Administration, créer un compte avec le rôle Agriculteur et indiquer les identifiants des parcelles, séparés par des virgules. La liste des comptes permet ensuite de modifier ces affectations. Un compte sans parcelle affectée ne voit aucune donnée.

L’agriculteur consulte son tableau de bord, ses parcelles, les mesures, les analyses enregistrées, les risques et les résultats d’inspection. Les opérations d’analyse, de validation et de gestion des comptes restent réservées aux autres rôles selon leurs écrans. Le serveur bloque les appels directs de l’agriculteur aux API métier.

Les affectations sont conservées dans la base H2 du service d’authentification. Le service vérifie le JWT et construit une vue filtrée à partir des parcelles affectées. Une mission concernant plusieurs parcelles n’est affichée que si tous ses arbres appartiennent aux parcelles affectées. Les itinéraires ne sont pas transmis dans cette vue.

Le port interne 18080 de la passerelle sert à l’agrégation. Ne pas le publier sur l’hôte. La configuration vise le réseau Docker local de confiance. Un déploiement public nécessite notamment HTTPS et une isolation réseau adaptée.

Après reconstruction des images, le test d’intégration dans `test_auth_flow.py` vérifie la création, l’affectation, le changement d’affectation et le refus des appels directs. Le lancer avec un compte administrateur de test configuré dans `OLV6_TEST_USERNAME` et `OLV6_TEST_PASSWORD`. Ce test crée des données de démonstration. Le pipeline isolé `python ci/verify.py` utilise sa propre base.
