// Node and Actions can read GitHub's public calendar without a third-party mirror.
import { normalize, repoMetadata, validLogin, validYear } from './profile.js'
import { checkAbort, request, publicRepositories, withMetadata } from './network.js'

const REPO_QUERY = `query PublicRepositories($user: String!) {
  user(login: $user) {
    login
    repositories(first: 100, privacy: PUBLIC, ownerAffiliations: OWNER,
                 orderBy: {field: UPDATED_AT, direction: DESC}) {
      totalCount
      nodes {
        name isPrivate visibility stargazerCount
        releases(first: 40) { totalCount nodes { isDraft } }
      }
    }
  }
}`

async function publicCalendar(login, year, signal) {
  const url =
    'https://github.com/users/' + login + '/contributions?from=' + year + '-01-01&to=' + year + '-12-31'
  // The calendar must always match the signed-out public page. Never forward the token.
  const { body } = await request(url, {
    signal,
    timeout: 15_000,
    headers: { 'Accept-Language': 'en-US', 'User-Agent': 'GitInk/1.0' },
  })
  return normalize(body, login, year, 'github.com')
}

async function githubMetadata(login, token, signal) {
  const { body } = await request('https://api.github.com/graphql', {
    method: 'POST',
    redirect: 'error',
    signal,
    timeout: 8_000,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + token,
      'User-Agent': 'GitInk/1.0',
    },
    body: JSON.stringify({ query: REPO_QUERY, variables: { user: login } }),
  })
  const result = JSON.parse(body)
  const user = result.data?.user
  const data = user?.repositories
  if (
    result.errors?.length ||
    user?.login?.toLowerCase() !== login.toLowerCase() ||
    !Array.isArray(data?.nodes)
  )
    throw new Error('Repository data unavailable.')
  // Request only public repositories, then recheck the response before exporting any names.
  const rows = data.nodes
    .filter((r) => r?.isPrivate === false && r.visibility === 'PUBLIC')
    .map((r) => {
      const items = r.releases?.nodes
      const covered =
        Array.isArray(items) &&
        items.length === r.releases?.totalCount &&
        items.every((rel) => typeof rel?.isDraft === 'boolean')
      return {
        name: r.name,
        stars: r.stargazerCount,
        releases: covered ? items.filter((rel) => !rel.isDraft).length : null,
      }
    })
  return repoMetadata(rows, rows.length === data.totalCount, 'api.github.com/graphql')
}

/** A supplied token may improve public repository metadata; calendar access stays anonymous. */
export async function fetchProfile(login, year = new Date().getUTCFullYear(), { token, signal } = {}) {
  checkAbort(signal)
  login = validLogin(login)
  year = validYear(year)
  const control = new AbortController()
  const abort = () => control.abort()
  signal?.addEventListener('abort', abort, { once: true })
  try {
    const publicOnly = () => publicRepositories(login, control.signal)
    const repos = token ? githubMetadata(login, token, control.signal).catch(publicOnly) : publicOnly()
    return await withMetadata(publicCalendar(login, year, control.signal), repos, control.signal)
  } finally {
    abort()
    signal?.removeEventListener('abort', abort)
  }
}
