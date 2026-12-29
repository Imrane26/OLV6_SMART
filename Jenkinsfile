def runPython(String script) {
    if (isUnix()) {
        sh "python3 ${script}"
    } else {
        bat "@python ${script}"
    }
}

pipeline {
    agent { label 'docker' }
    options {
        skipDefaultCheckout(true)
        disableConcurrentBuilds()
    }
    parameters {
        booleanParam(name: 'PUBLISH_IMAGES', defaultValue: false, description: 'Publier les images validées sur le registre')
        booleanParam(name: 'REQUIRE_TRIVY', defaultValue: false, description: 'Exiger le scan Trivy et produire les SBOM')
        string(name: 'IMAGE_NAMESPACE', defaultValue: '', description: 'Exemple ghcr.io/owner/olv6')
    }
    stages {
        stage('Source') {
            steps {
                script {
                    env.CI_IMAGE_PREFIX = "olv6-ci-${env.BUILD_NUMBER}-${UUID.randomUUID().toString().take(8)}"
                    if (env.OLV6_LOCAL_SOURCE) {
                        env.RELEASE_TAG = "local-${env.CI_IMAGE_PREFIX}"
                        echo 'Source locale montée dans Jenkins'
                    } else {
                        checkout scm
                        env.RELEASE_TAG = isUnix()
                            ? sh(script: 'git rev-parse HEAD', returnStdout: true).trim()
                            : bat(script: '@git rev-parse HEAD', returnStdout: true).trim()
                    }
                }
            }
        }
        stage('Tests, build et intégration') {
            steps {
                script {
                    withEnv(["REQUIRE_TRIVY=${params.REQUIRE_TRIVY}"]) {
                        if (env.OLV6_LOCAL_SOURCE) {
                            sh 'cd "$OLV6_LOCAL_SOURCE/microservices" && python3 ci/verify.py'
                        } else {
                            dir('microservices') {
                                runPython('ci/verify.py')
                            }
                        }
                    }
                }
            }
        }
        stage('Publication') {
            when {
                anyOf {
                    expression { return !!env.OLV6_LOCAL_SOURCE }
                    allOf {
                        branch 'main'
                        expression { return params.PUBLISH_IMAGES }
                    }
                }
            }
            steps {
                script {
                    if (env.OLV6_LOCAL_SOURCE) {
                        sh 'cd "$OLV6_LOCAL_SOURCE/microservices" && unset REGISTRY_USER REGISTRY_PASSWORD && IMAGE_NAMESPACE=localhost:5000/olv6 python3 ci/publish.py'
                    } else {
                        dir('microservices') {
                            withCredentials([usernamePassword(credentialsId: 'olv6-registry',
                                    usernameVariable: 'REGISTRY_USER', passwordVariable: 'REGISTRY_PASSWORD')]) {
                                withEnv(["IMAGE_NAMESPACE=${params.IMAGE_NAMESPACE}"]) {
                                    runPython('ci/publish.py')
                                }
                            }
                        }
                    }
                }
            }
        }
        stage('Déploiement local') {
            when { expression { return !!env.OLV6_LOCAL_SOURCE } }
            steps {
                sh 'cd "$OLV6_LOCAL_SOURCE/microservices" && python3 ci/deploy_local.py'
            }
        }
    }
    post {
        always {
            script {
                if (!env.OLV6_LOCAL_SOURCE) {
                    dir('microservices') {
                        archiveArtifacts artifacts: 'ci-artifacts/*.json', allowEmptyArchive: true
                    }
                }
            }
        }
        success { echo "Validation réussie, commit ${env.RELEASE_TAG}" }
        failure { echo 'Validation en échec, consulter les étapes et les logs.' }
    }
}
