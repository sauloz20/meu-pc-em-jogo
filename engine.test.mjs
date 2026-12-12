import assert from 'node:assert/strict'
import { analyze, catalogStatus, publishedRequirementParts } from './engine.ts'
import { emptyPC, examplePC, games } from './data.ts'
import { compareRequirementModels } from './requirement-comparison.ts'
import { measuredLoading, measuredUpgrade, rankPublicMeasurements } from './public-benchmarks.ts'
import { benchmarkRequestURL } from './benchmarks.ts'
import { compareBenchmarkPart, matchesBenchmarkSetup, rankBenchmarkRigs } from './benchmark-match.ts'

const game = id => games.find(item => item.id === id)
const forza = game('forza-horizon-6')
const deadlock = game('deadlock')
assert.deepEqual(publishedRequirementParts(deadlock,deadlock.minimum),{cpu:false,gpu:false,ram:false,drive:false})
const cs2 = game('counter-strike-2')
assert.deepEqual(publishedRequirementParts(cs2,cs2.minimum),{cpu:true,gpu:true,ram:true,drive:true})
const redDead = game('red-dead-redemption-2')
const fc = game('ea-sports-fc-26')
const low1080 = {resolution:1080,quality:0,fps:60}
const high1080 = {resolution:1080,quality:2,fps:60}
const high1440 = {resolution:1440,quality:2,fps:60}
const forzaReference = {cpu:'Intel Core i5-8400',gpu:'GTX 1650',ram:16,drive:'ssd'}
const fcReference = {cpu:'Intel Core i7-6700',gpu:'GTX 1660',ram:12,drive:''}
const measuredForza = rankPublicMeasurements(forza.id,{...examplePC,gpu:'RTX 3060 Ti'},high1440)
assert.deepEqual(measuredForza.slice(0,2).map(row=>[row.gpu,row.resolution,row.fps]),[
  ['RTX 3060 Ti',1440,79], ['RTX 3060 Ti',1080,104],
])
const sameGpuMeasurement = rankPublicMeasurements(forza.id,examplePC,high1080)[0]
assert.equal(sameGpuMeasurement.gpu,examplePC.gpu)
assert.notEqual(sameGpuMeasurement.cpu,examplePC.cpu)
assert.equal(sameGpuMeasurement.fps,44)
assert.equal(rankPublicMeasurements(fc.id,examplePC,high1080)[0].fps,124)
const deadlockMatch = rankPublicMeasurements(deadlock.id,examplePC,high1080)[0]
assert.equal(deadlockMatch.cpu,'AMD Ryzen 5 5600X')
assert.equal(deadlockMatch.fps,146)
assert.ok(compareBenchmarkPart('cpu',deadlockMatch.cpu,examplePC.cpu).difference>0)
assert.equal(matchesBenchmarkSetup(deadlockMatch,examplePC,high1080),false)
const exactRig = {...examplePC,ramGB:16,resolution:1080,quality:2}
assert.equal(rankBenchmarkRigs([deadlockMatch,exactRig],examplePC,high1080)[0],exactRig)
assert.equal(matchesBenchmarkSetup({...exactRig,drive:'hdd'},examplePC,high1080),false)
const gamesWithoutMeasurements = []
for (const title of games) {
  const matches = rankPublicMeasurements(title.id,examplePC,high1080)
  if (!matches.length) gamesWithoutMeasurements.push(title.id)
  for (const measurement of matches) {
    assert.equal(measurement.game,title.id)
    assert.ok(Number.isFinite(measurement.fps)&&measurement.fps>0)
    assert.equal(new URL(measurement.source.url).protocol,'https:')
  }
}
assert.deepEqual(gamesWithoutMeasurements,['bongo-cat','drunken-goddess-reflux'])
const requested = new URL(benchmarkRequestURL(deadlock,examplePC,high1080))
assert.match(requested.searchParams.get('body'),/Ryzen 5 5500[\s\S]*GTX 1660 Super[\s\S]*16 GB[\s\S]*SSD[\s\S]*1080p \/ High \/ 60 FPS/)
const controlled = measuredUpgrade(forza.id,{...examplePC,gpu:'RTX 3060 Ti'},high1080)
assert.equal(controlled.part,'gpu')
assert.equal(controlled.before.gpu,'RTX 3060 Ti')
assert.equal(controlled.after.gpu,'Intel Arc B580')
assert.equal(measuredUpgrade(deadlock.id,examplePC,high1080),undefined)
assert.equal(measuredLoading('cyberpunk-2077').hdd-measuredLoading('cyberpunk-2077').ssd,57)
assert.equal(analyze(forza,emptyPC,low1080).verdict,'incomplete')
assert.equal(analyze(forza,forzaReference,low1080).verdict,'aligned')
assert.equal(analyze(forza,examplePC,low1080).verdict,'unknown')
assert.equal(analyze(forza,examplePC,high1080).verdict,'unknown')
assert.equal(analyze(forza,forzaReference,high1080).alternative?.quality,0)
assert.equal(analyze(forza,examplePC,high1440).verdict,'unknown')
assert.equal(analyze(forza,{...examplePC,cpu:'AMD Ryzen 5 5600X',gpu:'RTX 3060 Ti'},high1440).verdict,'aligned')
assert.equal(analyze(forza,{...examplePC,cpu:'AMD Ryzen 5 5600X',gpu:'RTX 3060 Ti'},high1080).verdict,'unknown')
assert.equal(analyze(forza,{...examplePC,gpu:'GTX 1070'},low1080).verdict,'minimumGap')
assert.equal(analyze(forza,{...examplePC,gpu:'Radeon RX 580 2048SP'},low1080).checks.gpu,'fail')
assert.equal(analyze(forza,{...examplePC,drive:'hdd'},low1080).verdict,'minimumGap')
assert.equal(analyze(forza,{...examplePC,gpu:'RTX 4060 (Laptop)'},low1080).verdict,'unknown')
assert.equal(analyze(forza,{...examplePC,drive:''},low1080).checks.drive,'unknown')
assert.equal(analyze(fc,fcReference,{...low1080,quality:1}).verdict,'aligned')
assert.equal(analyze(redDead,examplePC,low1080).verdict,'unknown')
assert.equal(analyze(redDead,examplePC,low1080).recommended.gpu,'unknown')
assert.equal(games.length,24)
assert.equal(game('path-of-exile-2').space,155)
assert.equal(game('the-finals').space,92)
const minimumCPU = compareRequirementModels('cpu','AMD Ryzen 5 5500',redDead.minimum.cpu)
const cinebench = minimumCPU.find(row=>row.reference==='Intel Core i5-2500K')
assert.equal(cinebench.metric,'cinebench-r23')
assert.equal(Math.round(cinebench.difference),347)
assert.equal(minimumCPU.find(row=>row.reference==='AMD FX-6300').metric,'cores')
assert(Math.round(compareRequirementModels('cpu','Intel Core i5-2500K',['AMD Ryzen 5 5500'])[0].difference)<0)
const recommendedCPU = compareRequirementModels('cpu','AMD Ryzen 5 5500',redDead.recommended.cpu)
assert.equal(Math.round(recommendedCPU.find(row=>row.reference==='AMD Ryzen 5 1500X').difference),34)
assert.equal(Math.round(compareRequirementModels('gpu','Radeon RX 580 2048SP',redDead.minimum.gpu).find(row=>row.reference==='Radeon R9 280').difference),14)
assert.equal(compareRequirementModels('gpu','Radeon RX 580 2048SP',redDead.recommended.gpu).find(row=>row.reference==='Radeon RX 480 4 GB').difference,undefined)
assert.equal(compareRequirementModels('gpu','RTX 4060 (Laptop)',['RTX 4060'])[0].sameModel,false)
assert.equal(compareRequirementModels('gpu','GTX 770 2 GB',['GTX 770 2 GB'])[0].sameModel,true)
for (const {minimum,recommended,profiles} of games) {
  for (const sheet of [minimum,recommended,...profiles.map(profile=>profile.requirements)].filter(Boolean)) {
    for (const kind of ['cpu','gpu']) {
      const rows = compareRequirementModels(kind,examplePC[kind],sheet[kind])
      assert.deepEqual(rows.map(row=>row.reference),[...new Set(sheet[kind])])
      assert(rows.every(row=>row.difference===undefined||Number.isFinite(row.difference)))
    }
  }
}
assert.deepEqual(games.filter(game=>game.steamRank<=10).map(game=>game.steamRank),[1,2,3,4,5,6,7,8,9,10])
assert.equal(catalogStatus(game('counter-strike-2'),examplePC,high1080),'unknown')
assert.equal(catalogStatus(game('pubg-battlegrounds'),{...examplePC,cpu:'AMD Ryzen 5 1600',gpu:'Radeon RX 580 4 GB'},high1080),'recommended')
assert.equal(catalogStatus(game('deadlock'),examplePC,high1080),'unknown')
assert.equal(catalogStatus(game('gta-v-enhanced'),{...examplePC,drive:'hdd'},high1080),'below')
assert.equal(catalogStatus(game('rust'),{...examplePC,cpu:'AMD Ryzen 7 3700X',gpu:'RTX 3060 12 GB',drive:'hdd'},high1080),'unknown')
assert.equal(catalogStatus(game('slay-the-spire-2'),{...examplePC,ram:2},high1080),'below')
const dota = game('dota-2')
assert.equal(catalogStatus(dota,examplePC,high1080),'unknown')
assert.equal(analyze(dota,examplePC,high1080).verdict,'unknown')
assert.equal(analyze(dota,{...examplePC,cpu:'AMD Ryzen 7 7840HS (Laptop)'},high1080).minimum.cpu,'unknown')
console.log('Catalog and conservative analysis checks passed.')
import { affectedBuildParts, availableKits, boardById, buildReady, checkBuild, compatibleBoards, emptyBuild, normalizeBuild, updatePlatform } from './platform.ts'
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
const upgrades = optionsForGame(forza,{...examplePC,cpu:'AMD Ryzen 5 5600X',gpu:'GTX 1070'},high1440,games)
assert(upgrades.some(item=>item.part==='gpu'&&item.partLabel==='GTX 1650'))
assert.deepEqual(optionsForGame(forza,examplePC,high1440,games),[])
const highHogwarts = {...examplePC,cpu:'AMD Ryzen 5 3600',gpu:'Intel Arc A770',drive:'hdd'}
assert.equal(analyze(game('hogwarts-legacy'),highHogwarts,high1080).verdict,'targetGap')
const storageUpgrade = optionsForGame(game('hogwarts-legacy'),highHogwarts,high1080,games)
assert(storageUpgrade.some(item=>item.part==='drive'&&item.meetsTarget))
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
assert.equal(compatibleBoards(catalogOnly)[0].id,'tuf-b550m-plus')
assert(availableKits(catalogOnly,'manual-DDR4').every(kit=>kit.ddr==='DDR4'))
assert.equal(checkBuild({...emptyBuild,cpu:catalogOnly,boardId:'manual-DDR4',kitId:'DDR4-2x8'}).platform,'pending')
assert.equal(analyze(game('counter-strike-2'),{...examplePC,gpu:'RTX 5090'},high1080).minimum.gpu,'unknown')
console.log('Expanded catalog, mobile variants, and manual DDR checks passed.')

assert.equal(new Set(games.map(item=>item.id)).size,games.length)
for(const entry of games) {
  assert.equal(new URL(entry.store).hostname,'store.steampowered.com')
  assert.equal(new URL(entry.source).protocol,'https:')
  const references=[entry.minimum,entry.recommended,...entry.profiles.map(item=>item.requirements)].filter(Boolean)
  for(const requirement of references) {
    for(const cpu of requirement.cpu) assert(Object.hasOwn(CPUs,cpu),cpu)
    for(const gpu of requirement.gpu) assert(Object.hasOwn(GPUs,gpu),gpu)
  }
}
const cyberpunk=game('cyberpunk-2077')
const referenceHigh={...examplePC,cpu:'Intel Core i7-12700',gpu:'RTX 2060 Super'}
assert.equal(analyze(cyberpunk,referenceHigh,high1080).verdict,'aligned')
assert.equal(analyze(cyberpunk,{...referenceHigh,gpu:'RTX 4050 (Laptop)'},high1080).verdict,'unknown')
assert.equal(analyze(cyberpunk,{...referenceHigh,drive:'hdd'},high1080).verdict,'minimumGap')
assert.equal(analyze(cyberpunk,{...referenceHigh,ram:12},high1080).verdict,'targetGap')
const cyberUltra={cpu:'Intel Core i9-12900',gpu:'RTX 3080 12 GB',ram:24,drive:'ssd'}
assert.equal(analyze(cyberpunk,cyberUltra,{resolution:2160,quality:3,fps:60}).checks.drive,'unknown')
const helldivers=game('helldivers-2')
const hdLow={cpu:'Intel Core i7-4790K',gpu:'GTX 1050 Ti',ram:8,drive:'hdd'}
assert.equal(analyze(helldivers,hdLow,{...low1080,fps:30}).verdict,'unknown')
assert.equal(analyze(helldivers,{...hdLow,drive:'ssd'},{...low1080,fps:30}).verdict,'aligned')
const elder={...examplePC,cpu:'Intel Core i7-8700K',gpu:'GTX 1070'}
assert.equal(catalogStatus(game('elden-ring'),elder,high1080),'recommended')
assert.equal(analyze(game('elden-ring'),elder,high1080).profile,undefined)
console.log('Publisher profiles, unknown configurations, and hardware references passed.')

import { reviewedReports } from './benchmarks.ts'
const report={game:'cyberpunk-2077',cpu:'Intel Core i7-12700',gpu:'RTX 2060 Super',ram:16,drive:'ssd',
  resolution:1080,quality:'High',fps:61.2,method:'Built-in benchmark, three runs',version:'2.0',evidence:'https://example.com/report'}
const issue=(number,payload)=>({number,body:'```json\n'+JSON.stringify(payload)+'\n```'})
const reports=reviewedReports([
  issue(1,{...report,rayTracing:false,upscaling:'DLSS',upscalingPreset:'Quality',frameGeneration:false}),
  issue(2,report),
  issue(3,{...report,evidence:'http://example.com/report'}),
  issue(4,{...report,game:'not-in-library'}),
])
assert.equal(reports.length,2)
assert.equal(reports[0].upscalingPreset,'Quality')
assert.equal(reports[0].frameGeneration,false)
assert.equal(reports[1].rayTracing,undefined)
console.log('Reviewed benchmark validation and legacy display passed.')

const existingBoard=normalizeBuild({...emptyBuild,boardId:'tuf-b550m-plus',reused:['board']})
assert.equal(existingBoard.boardId,'tuf-b550m-plus')
assert.deepEqual(existingBoard.reused,['board'])
assert.equal(availableKits('',existingBoard.boardId).every(kit=>kit.ddr==='DDR4'),true)
assert.equal(boardById('tuf-b650m-plus').bios['AMD Ryzen 7 9800X3D'],'2613')
assert(compatibleBoards('Intel Core i5-12400F').some(board=>board.id==='prime-b760m-a-d4'))
const before={...existingBoard,cpu:'AMD Ryzen 5 5500',kitId:'DDR4-2x8',ram:16,gpu:'GTX 1660 Super',gpuLength:210}
const after=updatePlatform(before,{cpu:'AMD Ryzen 5 7600'})
assert.deepEqual(affectedBuildParts(before,after),['board','ram'])
assert.deepEqual(after.reused,[])
assert.deepEqual(affectedBuildParts(before,updatePlatform(before,{gpu:'RTX 3060 Ti',gpuLength:0})),['gpu-details'])
assert.equal(normalizeBuild({...before,cpu:catalogOnly,boardId:'manual-DDR4'}).boardId,'manual-DDR4')
console.log('Verified boards, reused parts and change previews passed.')

import { cpuSpecs, gpuSpecs } from './comparison-data.ts'
assert.equal(cpuSpecs['AMD Ryzen 5 5500'].threads,12)
assert.equal(gpuSpecs['GTX 1660 Super'].memory,6)
assert.equal(gpuSpecs['RTX 4060'].memory,8)
assert.equal(gpuSpecs['RTX 5090'].memory,32)
assert.equal(gpuSpecs['RTX 5090 (Laptop)'].memory,24)
assert.equal(gpuSpecs['Radeon RX 580'].memory,undefined)
assert.equal(gpuSpecs['Radeon RX 580 4 GB'].memory,4)
for(const item of [...Object.values(cpuSpecs),...Object.values(gpuSpecs)])
  for(const metric of [item.single,item.overall,item.raster])
    if(metric!==undefined) assert(metric>=0&&metric<=100)
console.log('Hardware comparison data and GPU variants passed.')
