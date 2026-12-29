# Étape 2 — JPA et Hibernate

Cette étape applique le chapitre 3 du cours au stockage existant.

## Organisation

- RecordKey représente la clé composée kind + id avec @Embeddable.
- StoredRecord est une entité @Entity associée à la table records.
- StoredRecordRepository fournit les opérations Spring Data JPA et la requête JPQL findByKind.
- Records adapte le repository au contrat métier RecordStore. Les opérations sont transactionnelles.
- Le champ @Version détecte les mises à jour concurrentes de la même ligne. Une erreur de verrouillage optimiste est traduite en HTTP 409.

Le contenu JSON reste conservé dans payload pour maintenir la compatibilité avec les données précédentes. Les objets métier ne sont pas encore mappés individuellement en tables liées.

## Données existantes

schema.sql crée la table si elle manque et ajoute lock_version aux anciennes tables H2. Hibernate valide le schéma au démarrage. Sauvegarder les bases avant une migration. Cette initialisation est prévue pour H2 en développement. Une migration versionnée Flyway est recommandée pour un déploiement durable.

## Vérification

Depuis spring-boot, exécuter

    mvn test

PersistenceTests vérifie les clés composées et le rejet d’une écriture obsolète. ServiceTests vérifie les opérations métier et DependencyInjectionTests la substitution des dépendances.

Depuis microservices, démarrer avec docker compose up --build puis lancer python smoke_test.py. Chaque service conserve sa propre base H2.
