// Use only the US storefront's named in-app purchases. The app download price is unrelated.
const storefront = 'https://apps.apple.com/us/app/id6852985073'

export function readPlans(html) {
  const payload = html.match(/<script\b[^>]*\bid="serialized-server-data"[^>]*>([\s\S]*?)<\/script>/i)
  if (!payload) return null
  const data = JSON.parse(payload[1]).data
  const rows = data?.[0]?.data?.shelfMapping?.information?.items
    ?.find(item => item.title === 'In-App Purchases')?.items
  if (!Array.isArray(rows)) return null
  const plans = {}
  for (const period of ['Monthly', 'Yearly']) {
    const matches = rows.filter(item => item.leadingText === 'CrossCrew Plus ' + period)
    if (matches.length !== 1 || !/^\$\d{1,4}\.\d{2}$/.test(matches[0].trailingText)) return null
    plans[period.toLowerCase()] = matches[0].trailingText
  }
  return plans
}

export default async function () {
  let plans = null
  try {
    const response = await fetch(storefront, {
      headers: { 'Accept-Language': 'en-US' },
      signal: AbortSignal.timeout(4500),
    })
    if (response.ok) plans = readPlans(await response.text())
  } catch {
    // An unavailable or changed listing should never advertise a guessed price.
  }
  return Response.json(plans, {
    headers: {
      'Cache-Control': 'max-age=60',
      'Netlify-CDN-Cache-Control': 'public, s-maxage=' + (plans ? 900 : 120),
    },
  })
}
