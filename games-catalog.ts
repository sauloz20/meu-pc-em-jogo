import type { Game, Profile, Requirements } from './data.ts'

function profile(resolution:number,quality:number,fps:number,requirements:Requirements):Profile {
  return {resolution,quality,fps,requirements}
}

function steam(app:number,entry:Omit<Game,'image'|'store'|'source'> & {source?:string}):Game {
  const store = 'https://store.steampowered.com/app/'+app+'/'
  return {
    ...entry,
    store,
    source:entry.source ?? store,
    image:'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+app+'/header.jpg',
  }
}

const cyberpunkMin:Requirements = {cpu:['Intel Core i7-6700','AMD Ryzen 5 1600'],gpu:['GTX 1060 6 GB','Radeon RX 580 8 GB','Intel Arc A380'],ram:12,
  gpuText:'GeForce GTX 1060 6 GB / Radeon RX 580 8 GB / Intel Arc A380 · 6 GB VRAM (CD PROJEKT RED)'}
const cyberpunkHigh:Requirements = {cpu:['Intel Core i7-12700','AMD Ryzen 7 7800X3D'],gpu:['RTX 2060 Super','Radeon RX 5700 XT','Intel Arc A770'],ram:16,
  gpuText:'GeForce RTX 2060 Super / Radeon RX 5700 XT / Intel Arc A770 · 8 GB VRAM'}
const cyberpunkUltra:Requirements = {cpu:['Intel Core i9-12900','AMD Ryzen 9 7900X'],gpu:['RTX 3080 12 GB','Radeon RX 7900 XTX'],ram:20,driveSpec:'nvme',
  gpuText:'GeForce RTX 3080 / Radeon RX 7900 XTX · 12 GB VRAM'}

const hogwartsMin:Requirements = {cpu:['Intel Core i5-6600','AMD Ryzen 5 1400'],gpu:['GTX 960 4 GB','Radeon RX 470 4 GB'],ram:16}
const hogwartsHigh:Requirements = {cpu:['Intel Core i7-8700','AMD Ryzen 5 3600'],gpu:['GTX 1080 Ti','Radeon RX 5700 XT','Intel Arc A770'],ram:16,ssd:true}
const hogwartsUltraCPU = ['Intel Core i7-10700K','AMD Ryzen 7 5800X']

const helldiversMin:Requirements = {cpu:['Intel Core i7-4790K','AMD Ryzen 5 1500X'],gpu:['GTX 1050 Ti','Radeon RX 470'],ram:8}
const helldiversRec:Requirements = {cpu:['Intel Core i7-9700K','AMD Ryzen 7 3700X'],gpu:['RTX 2060','Radeon RX 6600 XT'],ram:16}

export const additionalGames:Game[] = [
  steam(1091500,{id:'cyberpunk-2077',name:'Cyberpunk 2077',genre:['RPG de ação','Action RPG'],space:70,ssd:true,
    source:'https://support.cdprojektred.com/en/cyberpunk/pc/sp-technical/issue/1556/cyberpunk-2077-system-requirements',
    notes:['Perfis da versão 2.0 em diante, incluindo Phantom Liberty, com ray tracing desligado. Para o perfil Alto com Arc A770, confirme a VRAM do seu modelo na ficha.',
      'Profiles for version 2.0 and later, including Phantom Liberty, with ray tracing off. For the High profile with an Arc A770, check your model’s VRAM in the specs.'],
    minimum:cyberpunkMin,recommended:cyberpunkHigh,
    profiles:[profile(1080,0,30,cyberpunkMin),profile(1080,2,60,cyberpunkHigh),profile(2160,3,60,cyberpunkUltra)]}),
  steam(990080,{id:'hogwarts-legacy',name:'Hogwarts Legacy',genre:['Mundo aberto','Open world'],space:85,ssd:false,ssdSuggested:true,
    source:'https://www.hogwartslegacy.com/en-us/pc-specs',
    minimum:hogwartsMin,recommended:hogwartsHigh,
    profiles:[profile(720,0,30,hogwartsMin),profile(1080,2,60,hogwartsHigh),
      profile(1440,3,60,{cpu:hogwartsUltraCPU,gpu:['RTX 2080 Ti','Radeon RX 6800 XT'],ram:32,ssd:true}),
      profile(2160,3,60,{cpu:hogwartsUltraCPU,gpu:['RTX 3090 Ti','Radeon RX 7900 XT'],ram:32,ssd:true})]}),
  steam(553850,{id:'helldivers-2',name:'HELLDIVERS 2',genre:['Tiro cooperativo','Co-op shooter'],space:135,ssd:false,ssdSuggested:true,
    source:'https://www.playstation.com/en-us/games/helldivers-2/pc/',requirementsSource:'https://store.steampowered.com/app/553850/',
    notes:['A Steam lista 135 GB no mínimo e 40 GB no recomendado. A ficha da PlayStation usa 100 GB nos perfis de FPS e DDR4; o site verifica a quantidade de RAM.',
      'Steam lists 135 GB for minimum and 40 GB for recommended. PlayStation lists 100 GB and DDR4 for its FPS profiles; this site checks the amount of RAM.'],
    minimum:helldiversMin,recommended:{...helldiversRec,space:40},
    profiles:[profile(1080,0,30,{...helldiversMin,space:100,driveSpec:'hdd7200-or-ssd'}),
      profile(1080,1,60,{...helldiversRec,space:100,ssd:true}),
      profile(1440,2,60,{cpu:['Intel Core i5-12600K','AMD Ryzen 7 5800X3D'],gpu:['RTX 3070','Radeon RX 6800'],ram:16,space:100,ssd:true})]}),
  steam(1245620,{id:'elden-ring',name:'ELDEN RING',genre:['RPG de ação','Action RPG'],space:60,ssd:false,
    minimum:{cpu:['Intel Core i5-8400','AMD Ryzen 3 3300X'],gpu:['GTX 1060 3 GB','Radeon RX 580 4 GB'],ram:12},
    recommended:{cpu:['Intel Core i7-8700K','AMD Ryzen 5 3600X'],gpu:['GTX 1070','Radeon RX Vega 56'],ram:16,
      gpuText:'GeForce GTX 1070 8 GB / Radeon RX Vega 56 8 GB'},
    profiles:[]}),
  steam(1086940,{id:'baldurs-gate-3',name:"Baldur's Gate 3",genre:['RPG','RPG'],space:150,ssd:true,
    minimum:{cpu:['Intel Core i5-4690','AMD FX-8350'],cpuText:'Intel Core i5-4690 / AMD FX-8350 / Snapdragon X Elite',
      gpu:['GTX 970','Radeon RX 480 4 GB','Intel Arc A380'],gpuText:'GeForce GTX 970 / Radeon RX 480 / Intel Arc A380 / Qualcomm Adreno X1 · 4 GB+ VRAM',ram:8},
    recommended:{cpu:['Intel Core i7-8700K','AMD Ryzen 5 3600'],gpu:['RTX 2060 Super','Radeon RX 5700 XT','Intel Arc A580'],ram:16,
      gpuText:'GeForce RTX 2060 Super / Radeon RX 5700 XT / Intel Arc A580 · 8 GB+ VRAM'},
    notes:['A ficha da Steam inclui hardware Qualcomm. A comparação automática cobre os modelos identificados no catálogo.','Steam lists Qualcomm hardware. Automatic comparison covers models identified in the catalog.'],
    profiles:[]}),
  steam(2767030,{id:'marvel-rivals',name:'Marvel Rivals',genre:['Tiro em equipe','Team shooter'],space:70,ssd:false,ssdSuggested:true,free:true,
    minimum:{cpu:['Intel Core i5-6600K','AMD Ryzen 5 1600X'],gpu:['GTX 1060','GTX 1060 3 GB','GTX 1060 6 GB','Radeon RX 580','Radeon RX 580 4 GB','Radeon RX 580 8 GB','Intel Arc A380'],
      gpuText:'GeForce GTX 1060 / Radeon RX 580 / Intel Arc A380',ram:16},
    recommended:{cpu:['Intel Core i5-10400','AMD Ryzen 5 5600X'],gpu:['RTX 2060 Super','Radeon RX 5700 XT','Intel Arc A750'],
      gpuText:'GeForce RTX 2060 (Super) / Radeon RX 5700 XT / Intel Arc A750',ram:16},
    profiles:[]}),
  steam(2694490,{id:'path-of-exile-2',name:'Path of Exile 2',genre:['RPG de ação','Action RPG'],space:100,ssd:false,ssdSuggested:true,
    minimum:{cpu:['Intel Core i7-7700','AMD Ryzen 5 2500X'],gpu:['Intel Arc A380','Radeon RX 470','Radeon RX 470 4 GB'],
      gpuText:'GeForce GTX 960 (3 GB, conforme a Steam) / Intel Arc A380 / Radeon RX 470 · 3 GB+ VRAM',ram:8},
    recommended:{cpu:['Intel Core i5-10500','AMD Ryzen 7 3700X'],gpu:['RTX 2060','Intel Arc A770','Radeon RX 5600 XT'],ram:16},
    profiles:[]}),
  steam(2073850,{id:'the-finals',name:'THE FINALS',genre:['Tiro em equipe','Team shooter'],space:null,ssd:false,free:true,
    minimum:{cpu:['Intel Core i5-6600K','AMD Ryzen 5 1600'],gpu:['GTX 1050 Ti','Radeon RX 580','Radeon RX 580 4 GB','Radeon RX 580 8 GB'],
      gpuText:'GeForce GTX 1050 Ti / Radeon RX 580',ram:12},
    recommended:{cpu:['Intel Core i5-9600K','AMD Ryzen 5 3600'],gpu:['RTX 2070','Radeon RX 5700 XT'],ram:16},
    profiles:[]}),
  steam(230410,{id:'warframe',name:'Warframe',genre:['Ação cooperativa','Co-op action'],space:75,ssd:false,free:true,
    minimum:{cpu:['Intel Core i7-860','Intel Core i5-750','AMD FX-4100'],cpuText:'Intel Core i7-860 / Intel Core i5-750 / AMD FX-4100 · SSE 4.2',
      gpu:[],gpuText:'DirectX 11+',ram:4},profiles:[]}),
]
