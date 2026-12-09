import assert from 'node:assert/strict'
import { analyze, catalogStatus } from './engine.ts'
import { emptyPC, examplePC, games } from './data.ts'

const game = id => games.find(item => item.id === id)
const forza = game('forza-horizon-6')
const redDead = game('red-dead-redemption-2')
const fc = game('ea-sports-fc-26')
const low1080 = {resolution:1080,quality:0,fps:60}
const high1080 = {resolution:1080,quality:2,fps:60}
const high1440 = {resolution:1440,quality:2,fps:60}
assert.equal(analyze(forza,emptyPC,low1080).verdict,'incomplete')
assert.equal(analyze(forza,examplePC,low1080).verdict,'aligned')
assert.equal(analyze(forza,examplePC,high1080).verdict,'unknown')
assert.equal(analyze(forza,examplePC,high1080).alternative?.quality,0)
assert.equal(analyze(forza,examplePC,high1440).verdict,'targetGap')
assert.equal(analyze(forza,{...examplePC,cpu:'AMD Ryzen 5 5600X',gpu:'RTX 3060 Ti'},high1440).verdict,'aligned')
assert.equal(analyze(forza,{...examplePC,gpu:'GTX 1070'},low1080).verdict,'minimumGap')
assert.equal(analyze(forza,{...examplePC,drive:'hdd'},low1080).verdict,'minimumGap')
assert.equal(analyze(forza,{...examplePC,gpu:'RTX 4060 (Laptop)'},low1080).verdict,'unknown')
assert.equal(analyze(forza,{...examplePC,drive:''},low1080).checks.drive,'unknown')
assert.equal(analyze(fc,examplePC,{...low1080,quality:1}).verdict,'aligned')
assert.equal(analyze(redDead,examplePC,low1080).verdict,'unknown')
assert.equal(analyze(redDead,examplePC,low1080).recommended.gpu,'pass')
assert.equal(games.length,15)
assert.deepEqual(games.filter(game=>game.steamRank<=10).map(game=>game.steamRank),[1,2,3,4,5,6,7,8,9,10])
assert.equal(catalogStatus(game('counter-strike-2'),examplePC,high1080),'minimum')
assert.equal(catalogStatus(game('pubg-battlegrounds'),examplePC,high1080),'recommended')
assert.equal(catalogStatus(game('deadlock'),examplePC,high1080),'unknown')
assert.equal(catalogStatus(game('gta-v-enhanced'),{...examplePC,drive:'hdd'},high1080),'below')
assert.equal(catalogStatus(game('rust'),{...examplePC,cpu:'AMD Ryzen 7 3700X',gpu:'RTX 3060 12 GB',drive:'hdd'},high1080),'minimum')
assert.equal(catalogStatus(game('slay-the-spire-2'),{...examplePC,ram:2},high1080),'below')
const dota = game('dota-2')
assert.equal(catalogStatus(dota,examplePC,high1080),'minimum')
assert.equal(analyze(dota,examplePC,high1080).verdict,'unknown')
assert.equal(analyze(dota,{...examplePC,cpu:'AMD Ryzen 7 7840HS (Laptop)'},high1080).minimum.cpu,'unknown')
console.log('24 catalog and analysis checks passed.')
