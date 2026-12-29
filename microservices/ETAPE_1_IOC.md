# Étape 1 — IoC et injection de dépendances

Correspondance avec les chapitres 1 et 2 du cours Architecture Microservices.

Les contrôleurs Trees, Risk, Inspections et Changes reçoivent leur service par constructeur. Chaque interface métier possède une implémentation annotée @Service. Spring crée les composants et résout leurs dépendances.

| Contrat | Implémentation |
|---|---|
| TreeService | TreeServiceImpl |
| RiskService | RiskServiceImpl |
| InspectionService | InspectionServiceImpl |
| ChangeService | ChangeServiceImpl |
| RecordStore | Records (JDBC/H2) |
| WorkerClient | HttpWorkerClient (REST) |

Exemple de flux du service d'analyse

1. Changes reçoit une requête HTTP et la transmet à ChangeService.
2. ChangeServiceImpl valide les dates, appelle WorkerClient et enregistre le job via RecordStore.
3. HttpWorkerClient communique avec FastAPI. Les tests peuvent fournir une autre implémentation de WorkerClient.

Les annotations conditionnelles sélectionnent les composants associés à SERVICE_KIND. Chaque instance conserve sa propre base.

Depuis spring-boot, lancer `mvn test`. DependencyInjectionTests utilise un stockage mémoire et un worker simulé pour tester le service sans réseau. ServiceTests couvre les règles métier et la persistance H2.

La prochaine étape porte sur JPA/Hibernate et les entités métier. Le stockage actuel utilise encore JDBC et JSON.
