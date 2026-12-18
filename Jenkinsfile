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
    }

    stages {
        stage('Select branch') {
            steps {
                script {
                    def branches = ['spalatorie-frontend-develop': 'develop', 'spalatorie-frontend-master': 'master']
                    def branch = branches[env.JOB_BASE_NAME]
                    if (!branch) {
                        error('Use the job names spalatorie-frontend-develop or spalatorie-frontend-master.')
                    }
                    env.FRONTEND_BRANCH = branch
                    env.FRONTEND_ENV_CREDENTIAL = branch == 'master' ? 'spalatorie-front-main.env' : 'spalatorie-front-develop.env'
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
                retry(2) {
                    checkout changelog: false, poll: false, scm: scm
                }
                script {
                    def pipelineRevision = sh(script: 'git rev-parse HEAD', returnStdout: true).trim()
                    dir('source') {
                        retry(2) {
                            // The trusted Jenkinsfile checkout has its own polling history.
                            def checkoutResult = checkout(scm: scmGit(
                                branches: [[name: "origin/${env.FRONTEND_BRANCH}"]],
                                extensions: [[$class: 'ScmName', name: "spalatorie-frontend-${env.FRONTEND_BRANCH}"]],
                                userRemoteConfigs: [[url: env.FRONTEND_REPO]]
                            ))
                            env.FRONTEND_REVISION = checkoutResult.GIT_COMMIT
                        }
                    }
                    env.FRONTEND_RELEASE = "${env.FRONTEND_BRANCH}-${env.FRONTEND_REVISION}-${env.BUILD_NUMBER}"
                    def action = params.ACTION ?: 'release'
                    def revisionDescription = "${env.FRONTEND_BRANCH}: ${env.FRONTEND_REVISION} (${action}, CI ${pipelineRevision})".toString()
                    // A manual release can still rebuild the same revision after a failure or an env change.
                    def scmCauses = currentBuild.getBuildCauses('hudson.triggers.SCMTrigger$SCMTriggerCause')
                    def userCauses = currentBuild.getBuildCauses('hudson.model.Cause$UserIdCause')
                    currentBuild.description = revisionDescription
                    if (env.FRONTEND_BRANCH == 'develop' && action == 'release' && !scmCauses.isEmpty() &&
                        userCauses.isEmpty() && currentBuild.previousBuild?.description == revisionDescription) {
                        env.SKIP_FRONTEND_RELEASE = 'true'
                        currentBuild.result = 'NOT_BUILT'
                        echo 'Skipping automatic release: the previous run already handled these revisions.'
                        return
                    }
                    withCredentials([file(credentialsId: env.FRONTEND_ENV_CREDENTIAL, variable: 'FRONTEND_BUILD_ENV')]) {
                        sh 'bash ops/frontend/ci.sh source "spalatorie-frontend:$FRONTEND_RELEASE"'
                    }
                    archiveArtifacts artifacts: 'frontend.tar.gz,frontend-image.tar.gz', fingerprint: true
                    if (params.ACTION != 'verify') {
                        stash name: 'tested-frontend', includes: 'frontend.tar.gz'
                    }
                }
            }
            post {
                always { deleteDir() }
            }
        }

        stage('Approve master') {
            when { expression { env.FRONTEND_BRANCH == 'master' && params.ACTION != 'verify' } }
            options { timeout(time: 24, unit: 'HOURS') }
            steps {
                input id: 'approve-frontend', message: "Apply ${params.ACTION ?: 'release'} to the master frontend?",
                    ok: 'Apply', submitter: 'spalatorie-release-managers'
            }
        }

        stage('Deploy and check HTTPS') {
            when {
                beforeAgent true
                expression { params.ACTION != 'verify' && env.SKIP_FRONTEND_RELEASE != 'true' }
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
                        sh '''
                            set -eu
                            root="${SPALATORIE_FRONTEND_ROOT:-/srv/spalatorie-frontend}"
                            bash "$root/infra/ops/frontend/deploy.sh" "$FRONTEND_BRANCH" "$FRONTEND_RELEASE" \
                                "$PWD/frontend.tar.gz" "$FRONTEND_REVISION" "$FRONTEND_REPO"
                        '''
                    }
                }
            }
            post {
                always { deleteDir() }
            }
        }
    }
}
