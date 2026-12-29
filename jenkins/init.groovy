import jenkins.model.Jenkins
import org.jenkinsci.plugins.workflow.job.WorkflowJob
import org.jenkinsci.plugins.workflow.cps.CpsFlowDefinition

// Single-node local teaching environment.
def jenkins = Jenkins.get()
jenkins.setLabelString('docker')
if (jenkins.getNumExecutors() < 1) {
    jenkins.setNumExecutors(1)
}
def source = new File('/project/Jenkinsfile')
def job = jenkins.getItem('OLV6-CI-local')
def marker = 'Pipeline local OLV6, géré par la configuration Docker.'
if (source.isFile() && (job == null || job.getDescription() == marker)) {
    if (job == null) {
        job = jenkins.createProject(WorkflowJob, 'OLV6-CI-local')
    }
    job.setDescription(marker)
    job.setDefinition(new CpsFlowDefinition(source.getText('UTF-8'), true))
    job.save()
}
jenkins.save()
