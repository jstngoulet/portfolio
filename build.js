import { readFileSync, cpSync, mkdirSync, writeFileSync } from 'node:fs'
import projects from './content/projects.json' with { type: 'json' }
import reviews from './content/reviews.json' with { type: 'json' }
import skills from './content/skills.json' with { type: 'json' }

cpSync('public', 'dist', { recursive: true })
// Render every device from one in-progress game. The answer strip reads column one.
const grid = ['HE RT', 'EMBER', '    E', 'RESIN', 'TREND']
const cursors = { 6: 'jay', 17: 'mia', 23: 'rae' }
const cells = [...grid.join('')]
const progress = cells.filter(c => c !== ' ').length * 4
const tile = (c, cls) => `<i${cls ? ' class="' + cls + '"' : ''}>${c.trim()}</i>`
const board = `<div class="board">${cells.map((c, i) => tile(c, cursors[i])).join('')}</div>`
const answer = grid.map(row => tile(row[0])).join('')
const tv = `<div class="screen">
  <div class="clue" aria-hidden="true">
    <span>${progress}% filled · 4 players</span>
    <div><b>1 Down</b>Organ that keeps<br>the beat</div>
    <div class="answer">${answer}</div>
  </div>
  ${board}
  <a class="invite" href="#join" aria-label="See how to join a game"><img alt="" src="media/instructions.svg">How to join</a>
</div>`
const keyboard = ['QWERTYUIOP', 'ASDFGHJKL', '123 Z X C V B N M ⌫'].map(row =>
  '<div>' + (row.includes(' ') ? row.split(' ') : [...row]).map(key => tile(key)).join('') + '</div>'
).join('')
const welcome = `<section class="wrap split tv-welcome" id="welcome" aria-labelledby="tv-heading">
    <div>
      <p class="eyebrow">CrossCrew TV · Plus</p>
      <h2 id="tv-heading">Before the first clue.</h2>
      <p>While you pick a puzzle on your iPhone, the TV shows how many puzzles you’ve solved, how many are in progress and how many squares you’ve filled.</p>
      <p><strong>Ready to join?</strong> Once the host opens a puzzle and sharing is on, scan the QR code on the TV and enter a nickname. If approval is on, the host lets you in.</p>
      <p><a href="/crosscrew/#join">See Wi-Fi and Bluetooth options →</a></p>
    </div>
    <figure>
      <a class="tv-frame" href="/crosscrew/media/tv-welcome.png" aria-label="Enlarge the CrossCrew TV welcome screen">
        <img loading="lazy" src="/crosscrew/media/tv-welcome.png" width="1920" height="1080" alt="CrossCrew TV shows 24 solved puzzles, 3 in progress and 1,248 squares filled. Friends can scan the code once the puzzle opens.">
      </a>
      <figcaption>CrossCrew TV welcome screen · Sample stats</figcaption>
    </figure>
  </section>`
for (const pagePath of ['dist/crosscrew/index.html', 'dist/crosscrew/plus/index.html']) {
  const screen = pagePath.includes('/plus/')
    ? tv.replace('href="#join"', 'href="/crosscrew/#join"').replace('src="media/', 'src="/crosscrew/media/')
    : tv
  writeFileSync(pagePath, readFileSync(pagePath, 'utf8')
    .replace('<!-- TV welcome -->', welcome)
    .replaceAll('<!-- TV preview -->', screen)
    .replaceAll('<!-- Phone preview -->', board + '<div class="keys">' + keyboard + '</div>'))
}

const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const pages = {
  '': 'Home',
  projects: 'Projects',
  recommendations: 'Recommendations',
  about: 'About',
}
const social = `<div class="links"><a href="mailto:justin.goulet+portfolio@aol.com">Email ↗</a><a href="https://www.linkedin.com/in/jstngoulet/">LinkedIn ↗</a><a href="https://github.com/jstngoulet">GitHub ↗</a></div>`
const heading = (label, title) =>
  `<div class="intro"><small>${label}</small><h1>${title}</h1></div>`
function page(path, body, description) {
  const route = path ? '/' + path + '/' : '/'
  const title = path
    ? pages[path] || 'Page missing'
    : 'Senior iOS Developer at Intuit'
  const dir = path === '404' ? 'dist' : 'dist' + route
  mkdirSync(dir, { recursive: true })
  writeFileSync(
    dir + (path === '404' ? '/404.html' : 'index.html'),
    `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Justin Goulet | ${title}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="https://tizzle.dev${route}">
<link rel="icon" href="/favicon.ico?v=jg" sizes="16x16 32x32 48x48">
<link rel="icon" href="/mark.svg?v=jg" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=jg">
<link rel="manifest" href="/manifest.json?v=jg">
<meta name="theme-color" content="#102638">
<link rel="stylesheet" href="/site.css">
<script defer src="/site.js"></script></head><body>
<a class="skip" href="#main">Skip to content</a>
<header><a class="brand" href="/" aria-label="Justin Goulet home">JG</a>
<nav>${Object.entries(pages)
      .map(
        ([key, name]) =>
          `<a href="${key ? '/' + key + '/' : '/'}" ${
            path === key ? 'aria-current="page"' : ''
          }>${name}</a>`
      )
      .join('')}</nav>
<button id="theme" hidden aria-label="Toggle dark mode">◐</button></header>
<main id="main">${body}</main>
<footer><div><b>Justin Goulet</b>${social}</div><div><b>CrossCrew</b><div class="links">${links(
      projects[0]
    )}</div></div><a href="#">Back to top ↑</a></footer>
</body></html>`
  )
}
function links(p) {
  return Object.entries(p.links)
    .map(([label, url]) => `<a href="${escape(url)}">${label} ↗</a>`)
    .join('')
}
function project(p, compact = false) {
  const { id, title, category, tags, description, icon, bundle, site } = p
  const action = site
    ? `<a href="${escape(site)}">Visit ${escape(title)} →</a>`
    : compact
      ? `<a href="/projects/#${id}">Project details →</a>`
      : links(p)
  return `<article id="${id}" data-tags="${tags.join('|')}" ${
    bundle ? 'data-bundle="' + bundle + '"' : ''
  }>
 <div class="identity">${
   icon ? `<img src="${icon}" width="64" height="64" alt="">` : ''
 }<div><small>${escape(category)}</small><h3>${escape(title)}</h3></div></div>
 <div><p>${escape(description)}</p>
 <div class="tags">${(compact ? tags.slice(0, 4) : tags)
   .map((t) => `<span>${t}</span>`)
   .join('')}</div>
 <div class="links">${action}</div></div></article>`
}
const featured = ['hyrecar', 'crosscrew', 'beerhopper']
const wave = Array.from(
  { length: 36 },
  (_, i) => `<path d="M0 ${300 + i * 6} C240 ${245 - i * 8} 310 ${550 - i * 5} 690 ${30 + i * 6}"/>`
).join('')
page(
  '',
  `<section class="hero">
<svg aria-hidden="true" viewBox="0 0 690 480" fill="none" stroke="currentColor">${wave}</svg>
<div><small>Senior iOS Developer at Intuit</small>
<h1>Justin “Tizzle” Goulet</h1>
<p>On Intuit’s Identity Native team, I work on passkeys, SIM-based authentication, and other ways to verify identity on iOS. Previously, I built HyreCar’s first iOS app and led mobile engineering at HyreCar by Getaround.</p>
${social}</div></section>
<section id="projects"><div class="section-title"><h2>Selected work</h2><a href="/projects/">All projects →</a></div>
<div id="catalog">${featured
    .map((id) =>
      project(
        projects.find((p) => p.id === id),
        true
      )
    )
    .join('')}</div></section>
<aside>“${escape(
    reviews[0].text[1].split(' -')[0]
  )}.”<a href="/recommendations/">AJ Lee, Interim CEO at Getaround · Read recommendations →</a></aside>`,
  'Justin Goulet is a Senior iOS Developer on Intuit’s Identity Native team. Explore his work on authentication, HyreCar, CrossCrew, and BeerHopper.'
)
page(
  'projects',
  heading('Apps, games & experiments', 'Projects') +
    `
<div id="filters" hidden>
<label>Search projects <input type="search" placeholder="Name, category or tool"></label>
<label>Technology <select><option value="">All technologies</option></select></label>
<button id="clear">Reset</button><output aria-live="polite"></output>
</div><div id="chosen"></div>
<div id="catalog">${projects.map((p) => project(p)).join('')}</div>`,
  'Browse Justin Goulet’s mobile apps, games and web projects by technology.'
)
page(
  'recommendations',
  heading('In their words', 'Recommendations') +
    reviews
      .map(
        (r) => `<article>
<div class="identity"><strong aria-hidden="true">${escape(
          r.userName
            .split(/\s+/)
            .slice(0, 2)
            .map((w) => w[0])
            .join('')
        )}</strong>
<div><h3>${
          r.profileUrl
            ? `<a href="${escape(r.profileUrl)}">${escape(r.userName)} ↗</a>`
            : escape(r.userName)
        }</h3>${escape(r.userRole)}<br><time>${escape(r.dateGiven)}</time></div></div>
<blockquote>${r.text.map((t) => `<p>${escape(t)}</p>`).join('')}<cite>${escape(
          r.userPosition
        )}</cite></blockquote></article>`
      )
      .join(''),
  'Recommendations from colleagues who worked with Justin Goulet in engineering, product and leadership.'
)
page(
  'about',
  heading('Engineering & leadership', 'About me') +
    `<section class="bio">
<h2>Identity at Intuit</h2><div>
<p>I’m Justin Goulet, also known as Tizzle. I’m a Senior iOS Developer on Intuit’s Identity Native team. I work on how people sign in and verify their identity on iOS, including passkeys, SIM-based authentication, and other authentication factors.</p>
<p>I led the iOS integration for invitation acceptance and served as the native engineering point of contact for Security Spark and security remediation initiatives.</p>
<p>Outside of Intuit, I’m building CrossCrew, a collaborative crossword app, and BeerHopper, a toolkit for brewers.</p></div>
<h2>How I got started</h2><div>
<p>I started building iOS apps in 2012 while studying computer science. Classes gave me the fundamentals. Shipping games and apps to the App Store taught me how much work happens between a working prototype and a release.</p>
<p>After graduating in 2017, I joined Naked Development as a contractor. I worked directly with founders on social networks, finance apps, navigation tools and early experiments with IBM Watson.</p></div>
<h2>Leading mobile</h2><div>
<p>I moved to HyreCar for a steady role and spent years as the only iOS developer, even as the company’s valuation passed $500 million. As the team grew, I became Mobile Engineering Manager at HyreCar by Getaround. I also led the full-stack team for a stretch.</p>
<p>Mobile was our biggest customer channel. I worked with product, marketing and engineering on everything from document verification to affiliate attribution and analytics across platforms.</p>
<p>Integrity, perseverance and ambition are the qualities I try to bring to that work. If you’re building a mobile team, I’d love to hear what you’re working on.</p>${social}</div></section>
${Object.entries(skills)
  .map(
    ([label, items]) =>
      `<article><h3>${label}</h3><div class="tags">${items
        .map(
          (t) =>
            `<span>${
              label === 'Certificates'
                ? '<a href="https://www.linkedin.com/learning/software-architecture-domain-driven-design/better-apps-with-domain-driven-design">' +
                  escape(t) +
                  ' ↗</a>'
                : escape(t)
            }</span>`
        )
        .join('')}</div></article>`
  )
  .join('')}`,
  'Justin Goulet’s career in iOS development, from leading mobile engineering at HyreCar by Getaround to working on authentication at Intuit.'
)
page('404', '<h1>Page missing.</h1><a href="/">Return home →</a>', 'Page missing')
