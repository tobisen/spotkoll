import { execFileSync } from 'node:child_process'

const [workflow, artifactName, directory, mode] = process.argv.slice(2)
if (!workflow || !artifactName || !directory || !['optional', 'required'].includes(mode)) {
  throw new Error('Expected workflow, artifact name, directory and optional|required.')
}
const gh = (...args) => execFileSync('gh', args, { encoding: 'utf8' })
let found = false
// An optional artifact may not exist before the first data run. Other CLI errors fail closed.
const workflowList = JSON.parse(
  gh('api', `repos/${process.env.GH_REPO}/actions/workflows?per_page=100`),
)
if (workflowList.workflows.some((w) => w.path === `.github/workflows/${workflow}`)) {
  const runs = JSON.parse(
    gh(
      'run',
      'list',
      '--workflow',
      workflow,
      '--branch',
      'main',
      '--status',
      'success',
      '--limit',
      '30',
      '--json',
      'databaseId',
    ),
  )
  for (const run of runs) {
    const list = JSON.parse(
      gh('api', `repos/${process.env.GH_REPO}/actions/runs/${run.databaseId}/artifacts`),
    )
    if (!list.artifacts.some((a) => a.name === artifactName && !a.expired)) continue
    gh('run', 'download', String(run.databaseId), '--name', artifactName, '--dir', directory)
    console.log(`Downloaded ${artifactName} from successful main run ${run.databaseId}.`)
    found = true
    break
  }
}
if (!found && mode === 'required')
  throw new Error(
    `No successful ${artifactName} artifact is available. Publish the app before scheduling data.`,
  )
if (!found)
  console.log(`No previous ${artifactName} artifact; starting without cached public data.`)
