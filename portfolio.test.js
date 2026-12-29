import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import products from './netlify/functions/products.mjs'
import projects from './content/projects.json' with { type: 'json' }
const html = (path) => readFileSync('dist/' + path + 'index.html', 'utf8')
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
  for (const text of ['<h1>CrossCrew Plus</h1>', '$2.99 monthly', '$24.99 yearly', '7 days', 'Manage Subscription']) {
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
