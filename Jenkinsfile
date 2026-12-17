pipeline {
    agent none

    options {
        skipDefaultCheckout()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '15', artifactNumToKeepStr: '5'))
    }

    parameters {
        choice(name: 'ACTION', choices: ['release', 'verify', 'rollback'], description: 'Build and deploy, build and test only, or restore the previous release.')
    }

    triggers { pollSCM('H/2 * * * *') }

    environment {
        FRONTEND_REPO = 'https://github.com/OSFIIR/Spalatorie-Frontend.git'
        FRONTEND_SCM_CREDENTIALS = 'OSFIIR-CI/CD'
    }

    stages {
        stage('Select branch') {
            steps {
                script {
                    def branches = ['spalatorie-frontend-develop': 'develop', 'spalatorie-frontend-main': 'main']
                    def branch = branches[env.JOB_BASE_NAME]
                    if (!branch) {
                        error('Use the job names spalatorie-frontend-develop or spalatorie-frontend-main.')
                    }
                    env.FRONTEND_BRANCH = branch
                    currentBuild.description = "${env.FRONTEND_BRANCH}: ${params.ACTION ?: 'release'}"
                }
            }
        }

        stage('Build and verify') {
            when {
                beforeAgent true
                expression { params.ACTION != 'rollback' }
            }
            agent { label 'spalatorie-ci' }
            options { timeout(time: 25, unit: 'MINUTES') }
            steps {
                deleteDir()
                checkout scm
                script {
                    dir('source') {
                        def checkoutResult = git branch: env.FRONTEND_BRANCH, url: env.FRONTEND_REPO,
                            credentialsId: env.FRONTEND_SCM_CREDENTIALS
                        env.FRONTEND_REVISION = checkoutResult.GIT_COMMIT
                    }
                    env.FRONTEND_RELEASE = "${env.FRONTEND_BRANCH}-${env.FRONTEND_REVISION}-${env.BUILD_NUMBER}"
                    currentBuild.description = "${env.FRONTEND_BRANCH}: ${env.FRONTEND_REVISION.take(12)}"
                }
                withCredentials([file(credentialsId: "spalatorie-front-${env.FRONTEND_BRANCH}.env", variable: 'FRONTEND_BUILD_ENV')]) {
                    sh 'bash ops/frontend/ci.sh source "spalatorie-frontend:$FRONTEND_RELEASE"'
                }
                archiveArtifacts artifacts: 'frontend.tar.gz,frontend-image.tar.gz', fingerprint: true
                script {
                    if (params.ACTION != 'verify') {
                        stash name: 'tested-frontend', includes: 'frontend.tar.gz'
                    }
                }
            }
            post {
                always { deleteDir() }
            }
        }

        stage('Approve main') {
            when { expression { env.FRONTEND_BRANCH == 'main' && params.ACTION != 'verify' } }
            options { timeout(time: 24, unit: 'HOURS') }
            steps {
                input message: "Apply ${params.ACTION ?: 'release'} to the main frontend?",
                    ok: 'Apply', submitter: 'spalatorie-release-managers'
            }
        }

        stage('Deploy and check HTTPS') {
            when {
                beforeAgent true
                expression { params.ACTION != 'verify' }
            }
            agent { label 'spalatorie-deploy' }
            options { timeout(time: 10, unit: 'MINUTES') }
            steps {
                deleteDir()
                script {
                    if (params.ACTION == 'rollback') {
                        sh '''
                            set -eu
                            root="${SPALATORIE_FRONTEND_ROOT:-/srv/spalatorie-frontend}"
                            bash "$root/infra/ops/frontend/deploy.sh" "$FRONTEND_BRANCH" rollback
                        '''
                    } else {
                        unstash 'tested-frontend'
                        withCredentials([gitUsernamePassword(credentialsId: env.FRONTEND_SCM_CREDENTIALS, gitToolName: 'Default')]) {
                            sh '''
                                set -eu
                                root="${SPALATORIE_FRONTEND_ROOT:-/srv/spalatorie-frontend}"
                                bash "$root/infra/ops/frontend/deploy.sh" "$FRONTEND_BRANCH" "$FRONTEND_RELEASE" \
                                    "$PWD/frontend.tar.gz" "$FRONTEND_REVISION" "$FRONTEND_REPO"
                            '''
                        }
                    }
                }
            }
            post {
                always { deleteDir() }
            }
        }
    }
}
