FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
COPY VerifyJar.java /tmp/VerifyJar.java
RUN --mount=type=cache,target=/root/.m2 \
    for attempt in 1 2 3; do \
      mvn -B -Dmaven.artifact.threads=1 -Daether.connector.basic.threads=1 \
        -Dmaven.resolver.transport=wagon -Dmaven.wagon.http.retryHandler.count=5 package && exit 0; \
      echo "Maven package failed (attempt ${attempt}/3)"; \
      sleep 5; \
    done; \
    exit 1
RUN java /tmp/VerifyJar.java /app/target/olv6-services-1.0.0.jar
FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=build /app/target/olv6-services-1.0.0.jar app.jar
ENTRYPOINT ["java","-jar","app.jar"]
