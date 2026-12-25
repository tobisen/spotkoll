import sharp from 'sharp'
import { readFile } from 'node:fs/promises'

// The SVG is the source of truth. No remote assets or image service needed for this simple logo.
const source = await readFile(new URL('../public/icons/logo.svg', import.meta.url))
const root = new URL('../public/icons/', import.meta.url)
await Promise.all([
  sharp(source).resize(192, 192).png().toFile(new URL('pwa-192.png', root).pathname),
  sharp(source).resize(512, 512).png().toFile(new URL('pwa-512.png', root).pathname),
  sharp(source).resize(180, 180).png().toFile(new URL('apple-touch-icon.png', root).pathname),
  sharp({ create: { width: 512, height: 512, channels: 4, background: '#176044' } })
    .composite([{ input: await sharp(source).resize(320, 320).toBuffer(), gravity: 'centre' }])
    .png()
    .toFile(new URL('maskable-512.png', root).pathname),
])
console.log('PWA icons generated from public/icons/logo.svg')
