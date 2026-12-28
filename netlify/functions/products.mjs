import projects from '../../content/projects.json' with { type: 'json' }

async function read(url) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(4000),
    headers: { 'User-Agent': 'tizzle.dev portfolio' },
  })
  if (!response.ok) throw Error(String(response.status))
  return response.json()
}
async function apple() {
  const ids = projects.map((p) => p.bundle).filter(Boolean)
  const matches = await Promise.allSettled(
    ids.map((id) =>
      read('https://itunes.apple.com/lookup?country=us&bundleId=' + encodeURIComponent(id))
    )
  )
  const known = matches.flatMap(
    (result, i) => result.value?.results?.filter((a) => a.bundleId === ids[i]) || []
  )
  // Discover the publisher from CrossCrew, never by matching a person's name.
  const publisher =
    process.env.APPLE_PUBLISHER_ID ||
    known.find((a) => a.bundleId === 'com.personal.crosswordcompanion')?.artistId
  if (publisher && /^\d+$/.test(publisher)) {
    const more = await read(
      'https://itunes.apple.com/lookup?country=us&entity=software&limit=200&id=' + publisher
    ).catch(() => null)
    known.push(...(more?.results || []).filter((a) => String(a.artistId) === String(publisher)))
  }
  return Array.from(
    new Map(
      known
        .filter((a) => a.bundleId && a.trackName && Number.isSafeInteger(a.trackId))
        .map((a) => [
          a.bundleId,
          {
            bundle: a.bundleId,
            title: a.trackName,
            description: a.description?.split('\n')[0].slice(0, 320),
            version: a.version,
            label: 'App Store',
            url: 'https://apps.apple.com/us/app/id' + a.trackId,
          },
        ])
    ).values()
  )
}
async function github() {
  const data = await read(
    'https://api.github.com/search/repositories?q=user:jstngoulet+topic:portfolio-product+is:public+archived:false&per_page=100'
  )
  return data.items
    .filter(
      (r) =>
        !r.private &&
        !r.fork &&
        r.owner.login.toLowerCase() === 'jstngoulet' &&
        r.topics.includes('portfolio-product')
    )
    .map((r) => ({
      title: r.name,
      description: r.description,
      label: 'GitHub',
      url: 'https://github.com/jstngoulet/' + encodeURIComponent(r.name),
    }))
}
export default async function () {
  const results = await Promise.allSettled([apple(), github()])
  return Response.json(
    results.flatMap((r) => r.value || []),
    {
      headers: {
        'Netlify-CDN-Cache-Control': 'public, s-maxage=21600, stale-while-revalidate=86400',
      },
    }
  )
}
