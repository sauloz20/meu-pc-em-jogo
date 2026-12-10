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
import { availableKits, buildReady, checkBuild, compatibleBoards, emptyBuild, updatePlatform } from './platform.ts'
import { optionsForGame, quoteTotal, suggestBuilds } from './plans.ts'

const older = 'Intel Core i7-4770'
const ryzen = 'AMD Ryzen 5 5500'
const dual = 'Intel Core i5-12400F'
assert.deepEqual(compatibleBoards(older).map(board=>board.ddr),['DDR3'])
assert.deepEqual([...new Set(availableKits(ryzen,'').map(kit=>kit.ddr))],['DDR4'])
assert.deepEqual([...new Set(availableKits('AMD Ryzen 5 7600','').map(kit=>kit.ddr))],['DDR5'])
assert.equal(availableKits(dual,'').length,0)
assert(availableKits(older,'h81m-s1').every(kit=>kit.capacity<=16))
const ddr4 = {...emptyBuild,cpu:dual,boardId:'b760m-ddr4',kitId:'DDR4-2x8',gpu:'GTX 1660 Super',ram:16,drive:'ssd'}
assert.equal(buildReady(ddr4),true)
assert.equal(updatePlatform(ddr4,{boardId:'b760m-ddr5'}).kitId,'')
assert(availableKits(dual,'b760m-ddr5').every(kit=>kit.ddr==='DDR5'))
assert.equal(updatePlatform(ddr4,{cpu:older}).boardId,'')
const physical = checkBuild({...ddr4,caseFormat:'Mini-ITX',caseLimit:250,gpuLength:290,psuWatts:650,requiredWatts:550,psu8pin:1,gpu8pin:2})
assert.deepEqual(physical,{platform:'pass',caseBoard:'fail',clearance:'fail',power:'pass',connectors:'fail'})
assert.equal(checkBuild(emptyBuild).power,'pending')
assert.equal(quoteTotal({cpu:'100'}),null)
assert.equal(quoteTotal({cpu:'100',gpu:'200',board:'20',ram:'50',ssd:'20',psu:'50',case:'0'}),440)
const proposals = suggestBuilds([forza,fc],high1440,'DDR4')
assert(proposals.length)
assert(buildReady(proposals[0].build))
assert(proposals.every(item=>item.ddr==='DDR4'))
const upgrades = optionsForGame(forza,{...examplePC,cpu:'AMD Ryzen 5 5600X'},high1440,games)
assert(upgrades.some(item=>item.part==='gpu'&&item.meetsTarget))
console.log('Compatibility, quotes, game plans, and candidate upgrades passed.')

import { cpuInfo, gpuInfo, nameMatches } from './hardware-catalog.ts'
import { CPUs, GPUs } from './data.ts'
assert(Object.keys(CPUs).length > 1000)
assert(Object.keys(GPUs).length > 2300)
assert.equal(CPUs['AMD Ryzen 7 5700X3D'],null)
assert.equal(GPUs['RTX 5090'],null)
assert.equal(gpuInfo('RTX 5090 (Laptop)').kind,'mobile')
assert.equal(gpuInfo('Radeon 780M').kind,'integrated')
assert.equal(cpuInfo('Intel Xeon E5-2680 V4').brand,'Intel')
assert(nameMatches('Intel Xeon E5-2680 V4','xeon e5 2680'))
const catalogOnly = 'AMD Ryzen 7 5700X3D'
assert(compatibleBoards(catalogOnly).every(board=>board.pending))
assert(availableKits(catalogOnly,'manual-DDR4').every(kit=>kit.ddr==='DDR4'))
assert.equal(checkBuild({...emptyBuild,cpu:catalogOnly,boardId:'manual-DDR4',kitId:'DDR4-2x8'}).platform,'pending')
assert.equal(analyze(game('counter-strike-2'),{...examplePC,gpu:'RTX 5090'},high1080).minimum.gpu,'unknown')
console.log('Expanded catalog, mobile variants, and manual DDR checks passed.')
