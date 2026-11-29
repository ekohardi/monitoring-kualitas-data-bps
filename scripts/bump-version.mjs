import fs from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'

const rootDir = process.cwd()
const logPath = path.join(rootDir, 'VERSION_LOG.txt')
const headerLine = '=== VERSION LOG - MONITORING KUALITAS DATA BPS TUBAN ==='

function runGit(cmd) {
  return execSync(cmd, { cwd: rootDir, encoding: 'utf8' }).trim()
}

function getWibTimestamp() {
  const now = new Date()
  const parts = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now)

  const get = (t) => parts.find((p) => p.type === t)?.value || '00'
  return `${get('year')}-${get('month')}-${get('day')} ${get('hour')}:${get('minute')} WIB`
}

let existing = fs.existsSync(logPath)
  ? fs.readFileSync(logPath, 'utf8')
  : `${headerLine}\n\n`

// Avoid double-bumping if HEAD is already a version bump commit
const headMsg = runGit('git log -1 --pretty=%s')
if (headMsg.startsWith('chore(version): bump to 1.01.')) {
  console.log(`HEAD is already bumped (${headMsg}). Skipping version bump.`)
  process.exit(0)
}

// Find highest 1.01.<value>
const matches = [...existing.matchAll(/\[1\.01\.(\d+)\]/g)]
const maxVal = matches.reduce((max, m) => Math.max(max, parseInt(m[1], 10)), 0)
const nextVal = maxVal + 1
const nextVersion = `1.01.${nextVal}`

// Find last logged commit hash if present
const lastCommitMatch = existing.match(/\|\s*commit:\s*([a-f0-9]{7,40})/i)
const lastCommit = lastCommitMatch ? lastCommitMatch[1] : ''
const headHash = runGit('git rev-parse --short HEAD')

let commitNotes = []
try {
  const range = lastCommit ? `${lastCommit}..HEAD` : '-n 5'
  const rawLog = runGit(
    lastCommit
      ? `git log ${range} --pretty=format:"- %s (%h)"`
      : `git log -n 5 --pretty=format:"- %s (%h)"`
  )
  commitNotes = rawLog
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.includes('chore(version): bump to'))
} catch {
  commitNotes = [`- ${headMsg} (${headHash})`]
}

if (commitNotes.length === 0) {
  commitNotes = [`- ${headMsg} (${headHash})`]
}

const newEntry = `[${nextVersion}] - ${getWibTimestamp()} | commit: ${headHash}\n${commitNotes.join('\n')}\n`

let body = existing.replace(headerLine, '').trimStart()
const updatedContent = `${headerLine}\n\n${newEntry}\n${body}`

fs.writeFileSync(logPath, updatedContent, 'utf8')
runGit('git add VERSION_LOG.txt')
runGit(`git commit -m "chore(version): bump to ${nextVersion}"`)

console.log(`Version bumped to ${nextVersion} and written to VERSION_LOG.txt`)
