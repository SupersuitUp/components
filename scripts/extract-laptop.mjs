// Source reference for the hand port in src/loading/quill-laptop.ts.
// node scripts/extract-laptop.mjs /path/to/freedom-site
import { execFileSync } from 'node:child_process'

function source(path) {
  return execFileSync('git', ['-C', process.argv[2], 'show', 'f565d05:app/' + path], { encoding: 'utf8' })
}
const stage = source('supersuit/sequence/Stage.tsx')
console.log(source('scratch-maison-5/maison5.module.css').match(/^ +--(?:night|marble):.*/gm))
console.log(source('supersuit/sequence/sequence.module.css').match(/^ +--(?:deep|light):.*/gm))
console.log(source('supersuit/sequence/scene.ts').match(/^ +laptop: .*/gm))
for (const pattern of [/function drift\([\s\S]*?\n}/, /function Device\([\s\S]*?\n  }/, /<linearGradient id=.*?-devlight[\s\S]*?<\/linearGradient>/, /<radialGradient id=.*?-halo`[\s\S]*?<\/radialGradient>/]) {
  console.log(stage.match(pattern)[0])
}
