import sharp from 'sharp'
import fs from 'node:fs'
const dir = process.env.OUT || '/tmp/airline-manager-audit'
for (const w of [390, 360, 440, 320]) {
  const paths = fs
    .readdirSync(dir)
    .filter((f) => f.startsWith(w + '-'))
    .sort()
  if (!paths.length) continue
  const size = Number(process.argv[2] || 200),
    row = Math.ceil(size * 2.2)
  for (let j = 0; j < paths.length; j += 15) {
    const layers = await Promise.all(
      paths.slice(j, j + 15).map(async (f, i) => ({
        input: await sharp(dir + '/' + f)
          .resize(size)
          .png()
          .toBuffer(),
        left: (i % 5) * (size + 4),
        top: Math.floor(i / 5) * (row + 2),
      })),
    )
    await sharp({ create: { width: 5 * (size + 4), height: 3 * row + 6, channels: 3, background: '#bbb' } })
      .composite(layers)
      .jpeg({ quality: 91 })
      .toFile('/tmp/board' + w + '-' + j + '.jpg')
  }
}
