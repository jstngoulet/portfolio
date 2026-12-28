import { createServer } from 'node:http'
import { readFileSync, statSync } from 'node:fs'
import { resolve, extname } from 'node:path'
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}
createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname === '/php/about.php') {
      res.writeHead(301, { Location: '/about/' + url.search }).end()
      return
    }
    let path = resolve('dist', '.' + url.pathname)
    if (statSync(path).isDirectory()) path += '/index.html'
    res.setHeader('Content-Type', types[extname(path)] || 'text/plain')
    res.end(readFileSync(path))
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html' }).end(readFileSync('dist/404.html'))
  }
}).listen(4173, '127.0.0.1')
