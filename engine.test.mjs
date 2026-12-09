import assert from 'node:assert/strict'
import { analyze } from './engine.ts'
import { emptyPC, examplePC, games } from './data.ts'

const [forza, redDead, fc] = games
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
console.log('13 analysis scenarios passed.')

