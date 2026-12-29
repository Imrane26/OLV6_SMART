FROM docker:28-cli AS dockercli
FROM jenkins/jenkins:2.596-1-jdk21

USER root
RUN apt-get update && apt-get install -y --no-install-recommends python3 git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY --from=dockercli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=dockercli /usr/local/libexec/docker/cli-plugins/docker-compose /usr/local/libexec/docker/cli-plugins/docker-compose
COPY --from=dockercli /usr/local/libexec/docker/cli-plugins/docker-buildx /usr/local/libexec/docker/cli-plugins/docker-buildx
COPY jenkins/init.groovy /usr/share/jenkins/ref/init.groovy.d/olv6-local.groovy

USER jenkins
RUN jenkins-plugin-cli --jenkins-version 2.596 --latest false \
    --plugins pipeline-model-definition git pipeline-graph-view:1176.v7f04b_3a_11877
