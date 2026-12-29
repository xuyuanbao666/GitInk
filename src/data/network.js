import { fail, repoMetadata } from './profile.js'

export function checkAbort(signal) {
  if (signal?.aborted) throw new DOMException('The request was canceled.', 'AbortError')
}

/** Time out the body too. A stalled optional metadata request must not block the painting. */
export async function request(url, { signal, timeout = 10_000, ...init } = {}) {
  checkAbort(signal)
  const control = new AbortController()
  const abort = () => control.abort()
  signal?.addEventListener('abort', abort, { once: true })
  const timer = setTimeout(abort, timeout)
  try {
    const response = await fetch(url, {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      ...init,
      signal: control.signal,
    })
    const { headers, status } = response
    if (status === 404) throw fail('NOT_FOUND', 'GitHub user not found.')
    if (status === 403 || status === 429)
      throw fail('RATE_LIMIT', 'Public data is temporarily unavailable or rate limited.')
    if (!response.ok) throw fail('NETWORK', 'Contribution service is unavailable.')
    if (Number(headers.get('content-length')) > 4_194_304)
      throw fail('INVALID_DATA', 'Data exceeds the size limit.')
    const body = await response.text()
    checkAbort(signal)
    if (body.length > 4_194_304) throw fail('INVALID_DATA', 'Data exceeds the size limit.')
    return { body, headers }
  } catch (error) {
    checkAbort(signal)
    if (control.signal.aborted) throw fail('TIMEOUT', 'Public data request timed out.')
    if (
      typeof error?.code === 'string' &&
      ['NOT_FOUND', 'RATE_LIMIT', 'NETWORK', 'INVALID_DATA'].includes(error.code)
    )
      throw error
    throw fail('NETWORK', 'Could not connect to the contribution service.')
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

async function releaseCount(login, name, signal) {
  const url =
    'https://api.github.com/repos/' + login + '/' + encodeURIComponent(name) + '/releases?per_page=1'
  const { body, headers } = await request(url, { signal, timeout: 1_800 })
  const data = JSON.parse(body)
  if (!Array.isArray(data) || data.length > 1 || data.some((r) => r.draft !== false)) return null
  // With one public release per page, the final page number is the total.
  const links = headers.get('link')
  const last = links?.match(/<([^>]+)>;\s*rel="last"/)?.[1]
  if (last) {
    const amount = Number(new URL(last).searchParams.get('page'))
    return Number.isSafeInteger(amount) && amount > 0 ? amount : null
  }
  return links ? null : data.length
}

export async function publicRepositories(login, signal) {
  const url = 'https://api.github.com/users/' + login + '/repos?type=owner&per_page=100&sort=updated'
  const { body, headers } = await request(url, { signal, timeout: 4_000 })
  const data = JSON.parse(body)
  if (!Array.isArray(data)) throw fail('INVALID_DATA', 'Invalid public repository list.')
  const repos = data
    .filter((r) => r.private === false && r.owner?.login?.toLowerCase() === login.toLowerCase())
    .map((r) => ({ name: r.name, stars: r.stargazers_count, releases: null }))
  const complete = repos.length === data.length && !headers.get('link')?.includes('rel="next"')
  const result = repoMetadata(repos, complete, 'api.github.com')
  if (Number(headers.get('x-ratelimit-remaining')) > 15) {
    // No request-per-project fan-out. Faults stay local to each optional lamp.
    const selected = result.repos.slice(0, 2)
    await Promise.all(
      selected.map(async (r) => {
        r.releases = await releaseCount(login, r.name, signal).catch(() => null)
      }),
    )
    checkAbort(signal)
  }
  return repoMetadata(result.repos, complete, 'api.github.com')
}

export async function withMetadata(calendar, repos, signal) {
  // Suppress only metadata failures. An invalid or missing calendar always rejects.
  const optional = repos.catch(() => null)
  const profile = await calendar
  const metadata = await optional
  checkAbort(signal)
  if (!metadata) profile.warnings.push('REPOS_UNAVAILABLE')
  else {
    Object.assign(profile, metadata)
    if (!metadata.repoComplete) profile.warnings.push('REPOS_TRUNCATED')
    if (metadata.releases == null) profile.warnings.push('RELEASES_PARTIAL')
  }
  return profile
}
