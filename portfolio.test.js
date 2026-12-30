import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import prices, { readPlans } from './netlify/functions/crosscrew-prices.mjs'
import products from './netlify/functions/products.mjs'
import projects from './content/projects.json' with { type: 'json' }
const html = (path) => readFileSync('dist/' + path + 'index.html', 'utf8')
test('the homepage and bio identify Justin as Tizzle', () => {
  assert.match(html(''), /<h1>Justin “Tizzle” Goulet<\/h1>/)
  assert.match(html('about/'), /Justin Goulet, also known as Tizzle/)
})

for (const [id, url] of [
  ['crosscrew', '/crosscrew/'],
  ['beerhopper', 'https://www.beerhopper.com/'],
]) {
  test(`both ${id} listings link directly to the product site`, () => {
    for (const path of ['', 'projects/']) {
      const card = html(path).match(new RegExp(`<article id="${id}"[^>]*>(.*?)</article>`, 's'))[1]
      assert.deepEqual([...card.matchAll(/href="([^"]+)"/g)].map(match => match[1]), [url])
    }
  })
}

test('content and local destinations survive the build', () => {
  assert.ok(projects.length >= 18)
  assert.equal(new Set(projects.map((p) => p.id)).size, projects.length)
  for (const p of projects) assert.ok(html('projects/').includes('id="' + p.id + '"'))
  assert.equal(html('recommendations/').match(/<blockquote>/g).length >= 10, true)
  assert.match(html('crosscrew/support/'), /data-netlify="true"/)
  for (const path of [
    '',
    'about/',
    'recommendations/',
    'projects/',
    'crosscrew/',
    'crosscrew/plus/',
    'crosscrew/privacy/',
    'crosscrew/terms/',
    'crosscrew/support/',
    'crosscrew/support/thanks/',
  ]) {
    const page = html(path)
    assert.doesNotMatch(page, /licdn.com|localhost|refr_source/)
    for (const [, link] of page.matchAll(/(?:href|src|action)="(\/[^"#]*)/g)) {
      const file = 'dist' + link.split('?')[0]
      assert.ok(statSync(file.endsWith('/') ? file + 'index.html' : file).isFile(), link)
    }
  }
})
test('publisher discovery deduplicates, excludes other publishers and keeps only public opted-in repos', async (t) => {
  const app = {
    bundleId: 'com.personal.crosswordcompanion',
    artistId: 123,
    trackId: 1,
    trackName: 'CrossCrew',
  }
  const repo = { owner: { login: 'jstngoulet' }, name: 'Example', topics: ['portfolio-product'] }
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (url.includes('api.github'))
      return Response.json({ items: [repo, { ...repo, private: true }, { ...repo, topics: [] }] })
    if (url.includes('entity=software'))
      return Response.json({
        results: [
          app,
          { ...app, bundleId: 'new', trackName: 'Next', trackId: 2 },
          { ...app, bundleId: 'other', artistId: 345 },
        ],
      })
    return Response.json({ results: [app] })
  })
  assert.deepEqual(
    (await (await products()).json()).map((p) => p.title),
    ['CrossCrew', 'Next', 'Example']
  )
})
test('unavailable providers leave the static catalog intact', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw Error('offline')
  })
  assert.deepEqual(await (await products()).json(), [])
})

test('portfolio and error pages use the JG icon set', () => {
  for (const file of ['index.html', '404.html', 'about/index.html', 'recommendations/index.html', 'projects/index.html']) {
    const page = readFileSync('dist/' + file, 'utf8')
    for (const icon of ['mark.svg', 'favicon.ico', 'apple-touch-icon.png', 'manifest.json']) {
      assert.ok(page.includes('href="/' + icon + '?v=jg"'))
    }
  }
  const manifest = JSON.parse(readFileSync('dist/manifest.json', 'utf8'))
  for (const icon of manifest.icons) {
    const png = readFileSync('dist' + icon.src.split('?')[0])
    assert.equal(icon.sizes, png.readUInt32BE(16) + 'x' + png.readUInt32BE(20))
  }
})

test('CrossCrew advertises the TV upgrade and includes the framed gameplay assets', () => {
  const page = html('crosscrew/')
  assert.match(page, /Standard screen mirroring is free/)
  assert.match(page, /CrossCrew TV/)
  assert.match(page, /AirPlay/)
  assert.match(page, /class="scene airplay-demo"/)
  assert.match(page, /class="airplay-phone preview-phone"[^>]*><img [^>]+src="together.jpg"/)
  assert.match(page, /class="invite" href="#join"/)
  assert.equal(page.match(/class="device phone"/g).length, 3)
  for (const [, src] of page.matchAll(/src="([^"/][^"]*)"/g)) {
    assert.ok(statSync('dist/crosscrew/' + src).size > 0, src)
  }
  assert.ok(statSync('dist/crosscrew/media/crosscrew-social.jpg').size > 0)
})

test('CrossCrew support and policy pages share the product navigation and theme', () => {
  for (const slug of ['privacy', 'terms', 'support', 'support/thanks']) {
    const page = html('crosscrew/' + slug + '/')
    assert.match(page, /href="\/crosscrew\/game.css"/)
    assert.match(page, /href="\/crosscrew\/legal.css"/)
    assert.match(page, /href="\/crosscrew\/"/)
    assert.match(page, /class="night mast"/)
    assert.match(page, /href="\/crosscrew\/support\/"/)
    assert.doesNotMatch(page, /mailto:/)
  }
})

test('CrossCrew header links resolve across all pages and Plus targets its own plan', () => {
  for (const slug of ['', 'plus/', 'privacy/', 'terms/', 'support/', 'support/thanks/']) {
    const path = 'crosscrew/' + slug
    const header = html(path).match(/<header>.*?<\/header>/s)[0]
    const links = [...header.matchAll(/href="([^"]+)"/g)]
    assert.equal(links.length, 5)
    for (const [, href] of links) {
      const { pathname, hash } = new URL(href, 'https://tizzle.dev/' + path)
      const destination = html(pathname.slice(1))
      if (hash) assert.equal(destination.split('id="' + hash.slice(1) + '"').length, 2, path + href)
    }
    assert.ok(header.includes(slug === 'plus/' ? 'href="#subscribe">Plus<' : 'href="/crosscrew/plus/">Plus<'))
    if (slug === 'support/') assert.match(header, /href="#contact">Support</)
  }
  assert.match(html('crosscrew/'), /id="plus"[^>]*>.*CrossCrew Plus plans/)
  const plans = html('crosscrew/plus/')
  for (const text of ['<h1>CrossCrew <em>Plus</em></h1>', 'data-plan-prices', '7 days', 'Manage Subscription']) {
    assert.ok(plans.includes(text), text)
  }
})

test('CrossCrew phones and televisions show the same unfinished 1 Down', () => {
  const page = html('crosscrew/')
  const letters = markup => [...markup.matchAll(/<i[^>]*>(.*?)<\/i>/g)].map(m => m[1] || '_').join('')
  const boards = [...page.matchAll(/<div class="board">(.*?)<\/div>/g)].map(m => m[1])
  assert.equal(boards.length, 5)
  assert.equal(new Set(boards).size, 1)
  const grid = letters(boards[0])
  assert.equal(grid.length, 25)
  assert.ok(!grid.includes('HEART'))
  const down = [...grid].filter((_, i) => i % 5 === 0).join('')
  assert.equal(down, 'HE_RT')
  const strips = [...page.matchAll(/<div class="answer">(.*?)<\/div>/g)]
  assert.deepEqual(strips.map(m => letters(m[1])), [down, down])
  assert.equal(grid.replaceAll('_', '').length, 20)
})

test('Plus displays framed features and all US prices come from the same endpoint', () => {
  const plus = html('crosscrew/plus/')
  assert.equal(plus.match(/class="device phone"/g).length, 3)
  assert.match(plus, /class="scene airplay-demo"/)
  assert.match(plus, /href="\/crosscrew\/#join"/)
  assert.doesNotMatch(plus, /<!-- (Phone|TV) preview -->/)
  for (const path of ['crosscrew/', 'crosscrew/terms/', 'crosscrew/plus/']) {
    const page = html(path)
    assert.match(page, /data-plan-prices/)
    assert.match(page, /src="\/crosscrew\/prices.js"/)
    assert.doesNotMatch(page, /\$\d+\.\d\d/)
  }
})

test('Storefront requires both named US plans, with no guesses for missing or ambiguous prices', async t => {
  const listing = items => {
    const information = { items: [{ title: 'In-App Purchases', items }] }
    const data = [{ data: { shelfMapping: { information } } }]
    return '<script type="application/json" id="serialized-server-data">' + JSON.stringify({ data }) + '</script>'
  }
  const monthly = { leadingText: 'CrossCrew Plus Monthly', trailingText: '$3.99' }
  const yearly = { leadingText: 'CrossCrew Plus Yearly', trailingText: '$29.99' }
  const row = { leadingText: 'Other product', trailingText: '$1.99' }
  assert.deepEqual(readPlans(listing([yearly, row, monthly])), { monthly: '$3.99', yearly: '$29.99' })
  assert.equal(readPlans(listing([row, monthly])), null)
  assert.equal(readPlans(listing([monthly, monthly, yearly])), null)
  assert.equal(readPlans(listing([monthly, { ...yearly, trailingText: '€1.00' }])), null)
  t.mock.method(globalThis, 'fetch', async () => new Response('Unavailable', { status: 404 }))
  assert.equal(await (await prices()).json(), null)
})

test('Both CrossCrew pages preview the pre-game stats and explain when to join', () => {
  for (const path of ['crosscrew/', 'crosscrew/plus/']) {
    const page = html(path)
    assert.match(page, /href="#welcome"/)
    assert.match(page, /id="welcome"/)
    assert.match(page, /class="tv-frame" href="\/crosscrew\/media\/tv-welcome.png"/)
    assert.match(page, /solved puzzles, 3 in progress and 1,248 squares filled/)
    assert.match(page, /opens a puzzle and sharing is on, scan the QR code/)
    assert.match(page, /href="\/crosscrew\/#join"/)
  }
})
