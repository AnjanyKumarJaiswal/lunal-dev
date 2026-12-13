import { posix } from 'node:path'
import type { Prisma, Sandbox } from '../generated/prisma/client.js'
import { badRequest, HttpError } from '../lib/http-error.js'
import { prisma } from '../lib/prisma.js'
import { callSandbox } from './daemon-service.js'
import { BRANCH_PATTERN, getRepoAccess, type RepoAccess, type RepoRef } from './github-service.js'
import { getSandbox } from './sandbox-service.js'

/*
 * Repos in a sandbox, cloned by its daemon.
 *
 * Git auth: the repo-scoped installation token goes in as an env var of the
 * one command and is sent as an HTTP header, so it's never written to
 * .git/config, the remote URL, or anything the agent can read later.
 */

export const GIT_AUTH = `git -c http.https://github.com/.extraheader="AUTHORIZATION: basic $GIT_AUTH"`
const GIT_TIMEOUT_MS = 5 * 60_000
const MARKER = '__LUNAL_RESULT__'
/** Where clones go in a sandbox. */
const WORKSPACE = '$HOME/workspace'

export const tail = (text: string, chars = 600) => (text.length > chars ? `…${text.slice(-chars)}` : text)

/** Single-quotes a string for POSIX shells. */
export const quote = (value: string) => `'${value.replaceAll("'", `'\\''`)}'`

export const authEnv = (access: RepoAccess) => ({
  GIT_AUTH: Buffer.from(`x-access-token:${access.token}`).toString('base64'),
  GIT_TERMINAL_PROMPT: '0',
})

/** The line a script printed after MARKER. */
const resultLine = (stdout: string) =>
  stdout
    .split('\n')
    .reverse()
    .find((line) => line.startsWith(MARKER))
    ?.slice(MARKER.length)
    .trim()

/** A repo cloned into a sandbox. */
export interface SandboxRepo {
  fullName: string
  /** The branch the work started from, and that pull requests target. */
  baseBranch: string
  /** The work branch. */
  branch: string
  /** Absolute path of the clone. */
  path: string
  pullRequestUrl: string | null
}

export const sandboxRepos = (sandbox: Pick<Sandbox, 'repos'>): SandboxRepo[] =>
  Array.isArray(sandbox.repos) ? (sandbox.repos as unknown as SandboxRepo[]) : []

/** Each repo's folder: its name, or owner-name when two share a name. */
const repoFolders = (fullNames: string[]) => {
  const names = fullNames.map((fullName) => fullName.split('/')[1]!.toLowerCase())
  return fullNames.map((fullName, i) =>
    names.indexOf(names[i]!) === names.lastIndexOf(names[i]!) ? fullName.split('/')[1]! : fullName.replace('/', '-'),
  )
}

/** Where the work happens: the one clone, or the folder holding several. */
const workPath = (paths: string[]) => (paths.length === 1 ? paths[0]! : posix.dirname(paths[0]!))

/**
 * Gets each repo into the sandbox on a fresh work branch from its base: a
 * clone, or where one is there already, the latest base checked out over it.
 * Records the repos on the sandbox.
 */
export const prepareRepos = async (userId: string, sandboxId: string, repos: RepoRef[]) => {
  const sandbox = await getSandbox(userId, sandboxId)
  const workBranch = `lunal/${sandbox.id.slice(-10)}`
  const folders = repoFolders(repos.map((repo) => repo.fullName))
  const prepared: SandboxRepo[] = []

  for (const [i, repo] of repos.entries()) {
    if (repo.baseBranch && !BRANCH_PATTERN.test(repo.baseBranch)) throw badRequest('invalid_branch', 'Invalid branch name.')
    const access = await getRepoAccess(userId, repo.fullName, 'pull')
    const base = repo.baseBranch || access.defaultBranch
    const folder = quote(folders[i]!)
    const script = [
      'set -e',
      `command -v git >/dev/null 2>&1 || { echo "git not found in this sandbox." >&2; exit 127; }`,
      `mkdir -p "${WORKSPACE}" && cd "${WORKSPACE}"`,
      `if [ -d ${folder}/.git ]; then`,
      `  cd ${folder}`,
      `  ${GIT_AUTH} fetch --quiet origin ${quote(base)}`,
      `  git checkout --quiet -f -B ${quote(workBranch)} FETCH_HEAD`,
      'else',
      `  ${GIT_AUTH} clone --quiet --branch ${quote(base)} ${quote(`https://github.com/${access.fullName}.git`)} ${folder}`,
      `  cd ${folder}`,
      `  git checkout --quiet -b ${quote(workBranch)}`,
      'fi',
      `git config user.name ${quote(access.author.name)}`,
      `git config user.email ${quote(access.author.email)}`,
      `echo "${MARKER}$(pwd)"`,
    ].join('\n')

    const result = await callSandbox(
      userId,
      sandboxId,
      'exec',
      { command: script, env: authEnv(access), timeoutMs: GIT_TIMEOUT_MS },
      { timeoutMs: GIT_TIMEOUT_MS + 10_000 },
    )
    const path = resultLine(result.stdout)
    if (result.exitCode !== 0 || !path) {
      throw new HttpError(422, 'clone_failed', `Couldn't clone ${access.fullName}: ${tail(result.stderr || result.stdout)}`)
    }
    prepared.push({ fullName: access.fullName, baseBranch: base, branch: workBranch, path, pullRequestUrl: null })
  }

  return prisma.sandbox.update({
    where: { id: sandboxId },
    data: { repos: prepared as unknown as Prisma.InputJsonValue, repoPath: workPath(prepared.map((repo) => repo.path)) },
  })
}
