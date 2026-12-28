const theme = document.querySelector('#theme')
function setTheme(dark) {
  document.documentElement.classList.toggle('dark', dark)
  theme.setAttribute('aria-pressed', String(dark))
}
let dark = matchMedia('(prefers-color-scheme: dark)').matches
try {
  dark = JSON.parse(localStorage.getItem('dark')) ?? dark
} catch {}
setTheme(dark)
theme.hidden = false
theme.onclick = () => {
  setTheme(!document.documentElement.classList.contains('dark'))
  try {
    localStorage.setItem('dark', theme.getAttribute('aria-pressed'))
  } catch {}
}

const catalog = document.querySelector('#catalog')
const filters = document.querySelector('#filters')
const chosen = new Set()
function filter() {
  if (!filters) return
  const query = filters.querySelector('input').value.toLowerCase().trim()
  let count = 0
  for (const row of catalog.children) {
    const tags = row.dataset.tags.split('|')
    row.hidden =
      !row.textContent.toLowerCase().includes(query) || ![...chosen].every((t) => tags.includes(t))
    if (!row.hidden) count++
  }
  filters.querySelector('output').textContent = count
    ? count + ' project' + (count === 1 ? '' : 's')
    : 'No matches. Try resetting the filters.'
  const buttons = document.querySelector('#chosen')
  buttons.replaceChildren()
  for (const tag of chosen) {
    const button = document.createElement('button')
    button.textContent = tag + ' ×'
    button.setAttribute('aria-label', 'Remove ' + tag)
    button.onclick = () => {
      chosen.delete(tag)
      filter()
      filters.querySelector('select').focus()
    }
    buttons.append(button)
  }
}
if (filters) {
  filters.hidden = false
  const select = filters.querySelector('select')
  const tags = new Set([...catalog.children].flatMap((row) => row.dataset.tags.split('|')))
  for (const tag of [...tags].sort()) select.add(new Option(tag, tag))
  select.onchange = () => {
    if (select.value) chosen.add(select.value)
    else chosen.clear()
    select.value = ''
    filter()
  }
  filters.querySelector('input').oninput = filter
  document.querySelector('#clear').onclick = () => {
    filters.querySelector('input').value = ''
    chosen.clear()
    filter()
  }
  filter()
}
function addProduct(product) {
  const url = new URL(product.url)
  if (url.protocol !== 'https:' || !['apps.apple.com', 'github.com'].includes(url.hostname)) return
  let row = [...catalog.children].find(
    (el) =>
      (product.bundle && el.dataset.bundle === product.bundle) ||
      el.querySelector('h3').textContent.toLowerCase() === product.title.toLowerCase()
  )
  if (!row) {
    row = document.createElement('article')
    row.dataset.tags = ''
    row.innerHTML =
      '<div><small>Published product</small><h3></h3></div><div><p></p><div class="links"></div></div>'
    row.querySelector('h3').textContent = product.title
    row.querySelector('p').textContent = product.description || ''
    catalog.prepend(row)
  }
  if ([...row.querySelectorAll('a')].some((a) => a.href === url.href)) return
  const link = document.createElement('a')
  link.href = url.href
  link.textContent = product.label + (product.version ? ' · v' + product.version : '') + ' ↗'
  row.querySelector('.links').append(link)
}
const production = location.hostname === 'tizzle.dev' || location.hostname === 'www.tizzle.dev'
if (catalog && !['localhost', '127.0.0.1'].includes(location.hostname)) {
  fetch('/.netlify/functions/products')
    .then((r) => r.json())
    .then((products) => {
      products.forEach(addProduct)
      filter()
    })
    .catch(() => {})
}
if (production) {
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
  const script = document.createElement('script')
  script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-PJHQMMRB'
  document.head.append(script)
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a')
    if (link)
      window.dataLayer.push({
        event: 'portfolio_click',
        label: link.textContent.trim(),
        project: link.closest('article')?.id,
      })
  })
}
