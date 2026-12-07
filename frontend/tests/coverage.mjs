import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
} from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createInstrumenter } from 'istanbul-lib-instrument'

const root = fileURLToPath(new URL('../', import.meta.url))
const cache = path.join(root, 'node_modules/.cache')
mkdirSync(cache, { recursive: true })
const temporary = mkdtempSync(path.join(cache, 'frontend-coverage-'))

const env = {
  ...process.env,
  FRONTEND_COMBINED_COVERAGE: '1',
  FRONTEND_COVERAGE_TEMP: temporary,
}
const browserCache = path.join(cache, 'playwright')
if (!env.PLAYWRIGHT_BROWSERS_PATH && existsSync(browserCache)) {
  env.PLAYWRIGHT_BROWSERS_PATH = browserCache
}
if (process.platform === 'win32') {
  env.TEMP = temporary
  env.TMP = temporary
}

function run(script, args) {
  const result = spawnSync(process.execPath, [path.join(root, script), ...args], {
    cwd: root,
    env,
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`${script} exited with ${result.status}`)
}

function filesUnder(directory, predicate) {
  const files = []
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const location = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...filesUnder(location, predicate))
    else if (predicate(entry.name)) files.push(location)
  }
  return files
}

function sourceName(file) {
  const normalized = file.replaceAll('\\', '/')
  const index = normalized.lastIndexOf('/src/')
  return index < 0 ? null : normalized.slice(index + 1)
}

function executableLines() {
  const instrumenter = createInstrumenter({ esModules: true, parserPlugins: ['jsx'] })
  const result = new Map()
  for (const file of filesUnder(path.join(root, 'src'), (name) => /\.jsx?$/.test(name))) {
    instrumenter.instrumentSync(readFileSync(file, 'utf8'), file)
    const statements = Object.values(instrumenter.lastFileCoverage().statementMap)
    result.set(sourceName(file), new Map(statements.map(({ start }) => [start.line, false])))
  }
  return result
}

function mark(linesByFile, file, line, hits) {
  const lines = linesByFile.get(sourceName(file))
  const number = Number(line)
  if (hits > 0 && lines?.has(number)) lines.set(number, true)
}

function addVitest(linesByFile, coverage) {
  for (const [file, entry] of Object.entries(coverage)) {
    for (const [id, hits] of Object.entries(entry.s || {})) {
      const line = entry.statementMap[id]?.start?.line
      if (line) mark(linesByFile, file, line, hits)
    }
  }
}

function addBrowser(linesByFile, snapshot) {
  for (const part of [snapshot.beforeNavigation, snapshot.currentPage]) {
    for (const [file, lines] of Object.entries(part || {})) {
      for (const [line, hits] of Object.entries(lines)) mark(linesByFile, file, line, hits)
    }
  }
}

try {
  const linesByFile = executableLines()
  run('node_modules/vitest/vitest.mjs', ['run', '--coverage'])
  for (const shard of [1, 2]) {
    run('node_modules/@playwright/test/cli.js', [
      'test',
      `--shard=${shard}/2`,
      '--retries=1',
      `--output=${path.join(temporary, 'playwright', String(shard))}`,
    ])
  }

  const vitest = JSON.parse(
    readFileSync(path.join(temporary, 'vitest/coverage-final.json'), 'utf8')
  )
  addVitest(linesByFile, vitest)
  const snapshots = filesUnder(
    path.join(temporary, 'playwright'),
    (name) => name === 'coverage-lines.json'
  )
  if (snapshots.length === 0) throw new Error('Playwright did not collect browser coverage')
  for (const file of snapshots) addBrowser(linesByFile, JSON.parse(readFileSync(file, 'utf8')))

  const lines = [...linesByFile.values()].flatMap((file) => [...file.values()])
  if (lines.length === 0) throw new Error('No executable frontend lines found')
  const covered = lines.filter(Boolean).length
  console.log(
    `Frontend combined line coverage: ${((covered / lines.length) * 100).toFixed(2)}% ` +
      `(${covered}/${lines.length} lines in ${linesByFile.size} source files; ` +
      `${snapshots.length} Playwright tests)`
  )
} finally {
  const resolved = realpathSync(temporary)
  const parent = realpathSync(cache)
  if (path.dirname(resolved).toLowerCase() !== parent.toLowerCase()) {
    console.error(`Refusing to remove unexpected temporary directory: ${resolved}`)
    process.exitCode = 1
  } else {
    rmSync(resolved, { recursive: true, force: true })
  }
}
