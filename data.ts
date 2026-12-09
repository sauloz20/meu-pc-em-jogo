export const CPUs = {
  'Intel Core i5-2500K': 1, 'AMD FX-6300': 1, 'Intel Core i7-4770K': 2,
  'Intel Core i5-6600K': 2, 'Intel Core i7-6700': 3, 'AMD Ryzen 5 1500X': 3,
  'AMD Ryzen 5 1600': 4, 'Intel Core i5-8400': 4, 'AMD Ryzen 7 2700X': 5,
  'AMD Ryzen 5 3600': 6, 'Intel Core i5-10400F': 6, 'AMD Ryzen 5 5500': 7,
  'AMD Ryzen 5 5600G': 7, 'AMD Ryzen 5 5600': 8, 'Intel Core i5-12400F': 8,
  'AMD Ryzen 5 5600X': 8, 'Intel Core i5-13400F': 9, 'AMD Ryzen 5 7600': 9,
  'AMD Ryzen 7 5700X': 9, 'AMD Ryzen 7 5800X3D': 10, 'AMD Ryzen 7 7800X3D': 11,
  'AMD Ryzen 7 9800X3D': 12, 'Intel Core i5-12500H (Laptop)': null,
  'AMD Ryzen 7 7840HS (Laptop)': null,
} as const

export const GPUs = {
  'GTX 770 2 GB': 1, 'Radeon R9 280': 1, 'GTX 1050 Ti': 2, 'Radeon RX 480': 3,
  'Radeon RX 570': 3, 'GTX 1060 6 GB': 4, 'Radeon RX 580': 4, 'GTX 1650': 4,
  'Radeon RX 6500 XT': 4, 'Intel Arc A380': 4, 'GTX 1070': 5,
  'GTX 1660': 5, 'GTX 1660 Super': 6, 'Radeon RX 5600 XT': 6,
  'RTX 2060': 7, 'RTX 3060 12 GB': 8, 'Radeon RX 6600': 8, 'Intel Arc A580': 8,
  'RTX 3060 Ti': 9, 'RTX 4060': 9, 'Radeon RX 6700 XT': 9, 'Radeon RX 7600': 8,
  'RTX 3070': 10, 'RTX 5060': 10, 'RTX 4060 Ti': 10, 'RTX 4070': 11,
  'RTX 5060 Ti 16 GB': 11, 'Radeon RX 7800 XT': 11, 'RTX 5070': 12, 'RTX 5070 Ti': 13,
  'RTX 3060 (Laptop)': null, 'RTX 4060 (Laptop)': null, 'Radeon 780M (Integrated)': null,
} as const

export type CPU = keyof typeof CPUs
export type GPU = keyof typeof GPUs
export type PC = {cpu: CPU | ''; gpu: GPU | ''; ram: number; drive: '' | 'ssd' | 'hdd'}
export type Target = { resolution: number; quality: number; fps: number }
type Requirements = { cpu: CPU[]; gpu: GPU[]; ram: number }
export type Profile = Target & { requirements: Requirements }
export type Game = {
  id: string; name: string; genre: [string,string]; image: string; store: string; source: string;
  space: number; ssd: boolean; minimum: Requirements; recommended: Requirements; profiles: Profile[];
}

const forzaMin: Requirements = { cpu: ['Intel Core i5-8400','AMD Ryzen 5 1600'], gpu: ['GTX 1650','Radeon RX 6500 XT','Intel Arc A380'], ram: 16 }
const forzaRec: Requirements = { cpu: ['Intel Core i5-12400F','AMD Ryzen 5 5600X'], gpu: ['RTX 3060 Ti','Radeon RX 6700 XT','Intel Arc A580'], ram: 16 }
const fcMin: Requirements = { cpu: ['Intel Core i5-6600K','AMD Ryzen 5 1600'], gpu: ['GTX 1050 Ti','Radeon RX 570'], ram: 8 }
const fcRec: Requirements = { cpu: ['Intel Core i7-6700','AMD Ryzen 7 2700X'], gpu: ['GTX 1660','Radeon RX 5600 XT'], ram: 12 }

export const games: Game[] = [
  { id:'forza-horizon-6', name:'Forza Horizon 6', genre:['Corrida','Racing'],
    image:'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2483190/dc8c726b556e7721c4307e6734a7a573adc1c0e0/header_alt_assets_6.jpg',
    store:'https://store.steampowered.com/app/2483190/', source:'https://support.forza.net/hc/en-us/articles/50088215399827-Forza-Horizon-6-PC-Specs',
    space:167, ssd:true, minimum:forzaMin, recommended:forzaRec,
    profiles:[{resolution:1080,quality:0,fps:60,requirements:forzaMin},{resolution:1440,quality:2,fps:60,requirements:forzaRec}] },
  { id:'red-dead-redemption-2', name:'Red Dead Redemption 2', genre:['Mundo aberto','Open world'],
    image:'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1174180/header.jpg',
    store:'https://store.steampowered.com/app/1174180/', source:'https://store.steampowered.com/app/1174180/',
    space:150, ssd:false,
    minimum:{cpu:['Intel Core i5-2500K','AMD FX-6300'],gpu:['GTX 770 2 GB','Radeon R9 280'],ram:8},
    recommended:{cpu:['Intel Core i7-4770K','AMD Ryzen 5 1500X'],gpu:['GTX 1060 6 GB','Radeon RX 480'],ram:12}, profiles:[] },
  { id:'ea-sports-fc-26', name:'EA SPORTS FC 26', genre:['Esportes','Sports'],
    image:'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3405690/2d96aa1b06e453cd62dae9029d412f19e61932c3/header.jpg',
    store:'https://store.steampowered.com/app/3405690/', source:'https://store.steampowered.com/news/posts/?enddate=1757688969&feed=steam_community_announcements',
    space:100, ssd:false, minimum:fcMin, recommended:fcRec,
    profiles:[{resolution:720,quality:0,fps:60,requirements:fcMin},{resolution:1080,quality:1,fps:60,requirements:fcRec}] },
]

export const emptyPC: PC = {cpu:'',gpu:'',ram:0,drive:''}
export const examplePC: PC = {cpu:'AMD Ryzen 5 5500',gpu:'GTX 1660 Super',ram:16,drive:'ssd'}

