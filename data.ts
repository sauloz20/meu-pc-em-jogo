import { cpuNames, gpuNames } from './hardware-catalog.ts'
import { additionalGames } from './games-catalog.ts'

const ratedCPUs = {
  'Intel Core i5-750': 0, 'Intel Core i5-4430': 1, 'Intel Core i3-6300': 1,
  'AMD FX-4350': 1, 'AMD FX-9590': 2, 'Intel Core i7-4770': 2,
  'Intel Core i5-6600': 2, 'AMD Ryzen 5 1400': 3, 'Intel Core i7-6700K': 3,
  'Intel Core i5-9400': 4, 'Intel Core i5-9600K': 6, 'Intel Core i5-10500': 6,
  'AMD Ryzen 7 3700X': 7, 'Intel Core i5-5200U (Laptop)': 0, 'Intel Core i3-12100F': 7,
  'AMD Ryzen 5 4600G': 6, 'AMD Ryzen 7 5700G': 8, 'AMD Ryzen 7 7700': 10,
  'AMD Ryzen 5 7500F': 9, 'Intel Core Ultra 5 245K': 10, 'Intel Core i7-13620H (Laptop)': null,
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

export const ratedGPUs: Record<string, number|null> = {
  'Radeon HD 7790 2 GB': 0, 'GTX 950': 1, 'GTX 960 2 GB': 2, 'Radeon R7 370 2 GB': 2,
  'GTX 970': 3, 'Radeon R9 290': 3, 'Radeon RX 470': 3, 'GTX 1060 3 GB': 3,
  'Radeon RX 580 4 GB': 4, 'GTX 1630': 2, 'Radeon RX 6400': 3,
  'RTX 2070': 8, 'Radeon RX 5700 XT': 8, 'Radeon RX 6600 XT': 9,
  'RTX 3060 8 GB': 8, 'Intel Arc B570': 8, 'Intel Arc B580': 9,
  'Radeon RX 9060 XT 16 GB': 11, 'Radeon RX 9070 XT': 13, 'RTX 3050 8 GB': 7,
  'RTX 2060 Super': 8, 'RTX 4070 Super': 12, 'Radeon Vega 7 (Integrated)': null,
  'Intel Iris Xe (Integrated)': null, 'RTX 4050 (Laptop)': null,
  'GTX 770 2 GB': 1, 'Radeon R9 280': 1, 'GTX 1050 Ti': 2, 'Radeon RX 480': 3,
  'Radeon RX 570': 3, 'GTX 1060 6 GB': 4, 'Radeon RX 580': 4, 'GTX 1650': 4,
  'Radeon RX 6500 XT': 4, 'Intel Arc A380': 4, 'GTX 1070': 5,
  'GTX 1660': 5, 'GTX 1660 Super': 6, 'GTX 1660 Ti': 6, 'Radeon RX 5600 XT': 6,
  'RTX 2060': 7, 'RTX 3060 12 GB': 8, 'Radeon RX 6600': 8, 'Intel Arc A580': 8,
  'RTX 3060 Ti': 9, 'RTX 4060': 9, 'Radeon RX 6700 XT': 9, 'Radeon RX 7600': 8,
  'RTX 3070': 10, 'RTX 5060': 10, 'RTX 4060 Ti': 10, 'RTX 4070': 11,
  'RTX 5060 Ti 16 GB': 11, 'Radeon RX 7800 XT': 11, 'RTX 5070': 12, 'RTX 5070 Ti': 13,
  'RTX 3060 (Laptop)': null, 'RTX 4060 (Laptop)': null, 'Radeon 780M (Integrated)': null,
} as const

export const CPUs: Record<string, number|null> = {...Object.fromEntries(cpuNames.map(name=>[name,null])),...ratedCPUs}
const gpuVariants = ['GTX 960 4 GB','GTX 1060','Radeon RX 470 4 GB','Radeon RX 480 4 GB','Radeon RX 580 8 GB','Radeon RX 570 4 GB',
  'GeForce 8600','9600 GT','Radeon HD 2600','Radeon HD 3600']
export const GPUs: Record<string, number|null> = {...Object.fromEntries([...gpuNames,...gpuVariants].map(name=>[name,null])),...ratedGPUs}
export type CPU = keyof typeof CPUs
export type GPU = keyof typeof GPUs
export type PC = {cpu: CPU | ''; gpu: GPU | ''; ram: number; drive: '' | 'ssd' | 'hdd'}
export type Target = { resolution: number; quality: number; fps: number }
export type Requirements = { cpu: CPU[]; gpu: GPU[]; ram: number | null; cpuText?: string; cpuBaseline?: { cores: number; baseGHz: number }; gpuText?: string; gpuRule?: 'any'; space?: number; ssd?: boolean; driveSpec?: 'nvme' | 'directstorage' | 'hdd7200-or-ssd' }
export type Profile = Target & { requirements: Requirements }
export type Game = {
  id: string; name: string; genre: [string,string]; image: string; store: string; source: string;
  space: number | null; ssd: boolean; minimum: Requirements; recommended?: Requirements; profiles: Profile[];
  steamRank?: number; free?: boolean; ssdSuggested?: boolean; notes?: [string,string]; requirementsSource?: string;
}

const forzaMin: Requirements = { cpu: ['Intel Core i5-8400','AMD Ryzen 5 1600'], gpu: ['GTX 1650','Radeon RX 6500 XT','Intel Arc A380'], ram: 16 }
const forzaRec: Requirements = { cpu: ['Intel Core i5-12400F','AMD Ryzen 5 5600X'], gpu: ['RTX 3060 Ti','Radeon RX 6700 XT','Intel Arc A580'], ram: 16 }
const fcMin: Requirements = { cpu: ['Intel Core i5-6600K','AMD Ryzen 5 1600'], gpu: ['GTX 1050 Ti','Radeon RX 570 4 GB'], ram: 8 }
const fcRec: Requirements = { cpu: ['Intel Core i7-6700','AMD Ryzen 7 2700X'], gpu: ['GTX 1660','Radeon RX 5600 XT'], ram: 12 }

export const games: Game[] = [
  {"id":"counter-strike-2","name":"Counter-Strike 2","genre":["Tiro competitivo","Competitive shooter"],"steamRank":1,"space":85,"minimum":{"cpu":["Intel Core i5-750"],"cpuText":"Intel Core i5-750 · 4 threads","gpu":[],"gpuText":"DirectX 11 · Shader Model 5.0 · 1 GB VRAM","ram":8},"ssd":false,"ssdSuggested":false,"free":true,"image":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/730/162664aa5da85f418105350c5d67ca565f6c3713/header.jpg?t=1793054556","store":"https://store.steampowered.com/app/730/","source":"https://store.steampowered.com/app/730/","profiles":[]},
  {"id":"pubg-battlegrounds","name":"PUBG: BATTLEGROUNDS","genre":["Battle royale","Battle royale"],"steamRank":2,"space":40,"minimum":{"cpu":["Intel Core i5-4430","AMD FX-6300"],"gpu":["GTX 960 2 GB","Radeon R7 370 2 GB"],"ram":8},"recommended":{"cpu":["Intel Core i5-6600K","AMD Ryzen 5 1600"],"gpu":["GTX 1060 3 GB","Radeon RX 580 4 GB"],"ram":16,"space":50},"ssd":false,"ssdSuggested":false,"free":true,"image":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/578080/841ea38bc58cabb70aef65365cf50bc2d79329d9/header.jpg?t=1796284799","store":"https://store.steampowered.com/app/578080/","source":"https://store.steampowered.com/app/578080/","profiles":[]},
  {"id":"dota-2","name":"Dota 2","genre":["MOBA","MOBA"],"steamRank":3,"space":60,"minimum":{"cpu":[],"cpuText":"Dual-core · 2.8 GHz","cpuBaseline":{"cores":2,"baseGHz":2.8},"gpu":["GeForce 8600","9600 GT","Radeon HD 2600","Radeon HD 3600"],"gpuText":"GeForce 8600 / 9600 GT · Radeon HD 2600 / 3600","ram":4},"ssd":false,"ssdSuggested":false,"free":true,"image":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/570/header.jpg?t=1796325005","store":"https://store.steampowered.com/app/570/","source":"https://store.steampowered.com/app/570/","profiles":[]},
  {"id":"rob-run","name":"ROB RUN","genre":["Ação","Action"],"steamRank":4,"space":20,"minimum":{"cpu":["Intel Core i5-6600K","AMD Ryzen 5 1600"],"gpu":["GTX 1050 Ti","Radeon RX 580","Intel Arc A380"],"ram":12},"recommended":{"cpu":["Intel Core i5-9600K","AMD Ryzen 5 3600"],"gpu":["RTX 2070","Radeon RX 5700 XT","Intel Arc B570"],"ram":16},"ssd":false,"ssdSuggested":false,"free":true,"image":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4262460/db8e0cf43c9475b96fb9446b4908de79fcb9f619/header.jpg?t=1795595062","store":"https://store.steampowered.com/app/4262460/","source":"https://store.steampowered.com/app/4262460/","profiles":[]},
  {"id":"apex-legends","name":"Apex Legends","genre":["Battle royale","Battle royale"],"steamRank":5,"space":75,"minimum":{"cpu":["AMD FX-4350","Intel Core i3-6300"],"gpu":["Radeon HD 7790 2 GB","GTX 950"],"ram":6},"recommended":{"cpu":[],"cpuText":"AMD Ryzen 5","gpu":["Radeon R9 290","GTX 970"],"ram":8},"ssd":false,"ssdSuggested":false,"free":true,"image":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1172470/4219c147f1e094297c726d537518babba7f3ae2d/header.jpg?t=1794958367","store":"https://store.steampowered.com/app/1172470/","source":"https://store.steampowered.com/app/1172470/","profiles":[]},
  {"id":"bongo-cat","name":"Bongo Cat","genre":["Casual","Casual"],"steamRank":6,"space":0.1,"minimum":{"cpu":["AMD Ryzen 5 5600X"],"cpuText":"Intel Core i5 5200 / AMD Ryzen 5 5600X","gpu":[],"gpuRule":"any","ram":1},"recommended":{"cpu":["Intel Core i5-10500"],"cpuText":"Intel Core i5-10500 / AMD Ryzen 7","gpu":[],"gpuRule":"any","ram":2},"ssd":false,"ssdSuggested":false,"free":true,"image":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3419430/086adf69c18cb8094ad0a7e5ddf0e88548d04aa2/header_alt_assets_2.jpg?t=1796819260","store":"https://store.steampowered.com/app/3419430/","source":"https://store.steampowered.com/app/3419430/","profiles":[]},
  {"id":"drunken-goddess-reflux","name":"Drunken Goddess Reflux","genre":["Casual","Casual"],"steamRank":7,"space":2,"minimum":{"cpu":["Intel Core i5-9400"],"gpu":["GTX 1050 Ti"],"gpuText":"GeForce GTX 1050 Ti 4 GB","ram":8},"ssd":false,"ssdSuggested":false,"free":false,"image":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4150720/7d4ab50bd6073a912094cb2b17d0617415e002d3/header.jpg?t=1796777147","store":"https://store.steampowered.com/app/4150720/","source":"https://store.steampowered.com/app/4150720/","profiles":[]},
  {"id":"deadlock","name":"Deadlock","genre":["MOBA · Tiro","MOBA · Shooter"],"steamRank":8,"space":null,"minimum":{"cpu":[],"gpu":[],"ram":null},"ssd":false,"ssdSuggested":false,"free":false,"image":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1422450/aa249c5e8cc8f90941bd1dbdc311773cd1afe065/header.jpg?t=1790716179","store":"https://store.steampowered.com/app/1422450/","source":"https://store.steampowered.com/app/1422450/","profiles":[]},
  {"id":"slay-the-spire-2","name":"Slay the Spire 2","genre":["Estratégia","Strategy"],"steamRank":9,"space":4,"minimum":{"cpu":[],"cpuText":"Dual-core · 2.0 GHz","gpu":[],"gpuText":"DirectX 12 / Vulkan · 1 GB VRAM","ram":4},"recommended":{"cpu":[],"cpuText":"Quad-core · 3.0 GHz","gpu":[],"gpuText":"DirectX 12 / Vulkan · 2 GB VRAM","ram":8},"ssd":false,"ssdSuggested":false,"free":false,"image":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2868840/b0958d387dc366211e0f353443710cfcf9fdb020/header.jpg?t=1787169309","store":"https://store.steampowered.com/app/2868840/","source":"https://store.steampowered.com/app/2868840/","profiles":[]},
  {"id":"team-fortress-2","name":"Team Fortress 2","genre":["Tiro em equipe","Team shooter"],"steamRank":10,"space":15,"minimum":{"cpu":[],"cpuText":"1.7 GHz","gpu":[],"gpuText":"DirectX 8.1","ram":0.5},"recommended":{"cpu":[],"cpuText":"Pentium 4 · 3.0 GHz","gpu":[],"gpuText":"DirectX 9.0c","ram":1},"ssd":false,"ssdSuggested":false,"free":true,"image":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/440/header.jpg?t=1757348372","store":"https://store.steampowered.com/app/440/","source":"https://store.steampowered.com/app/440/","profiles":[]},
  {"id":"gta-v-enhanced","name":"Grand Theft Auto V Enhanced","genre":["Mundo aberto","Open world"],"steamRank":12,"space":105,"minimum":{"cpu":["Intel Core i7-4770","AMD FX-9590"],"gpu":["GTX 1630","Radeon RX 6400"],"ram":8},"recommended":{"cpu":["Intel Core i5-9600K","AMD Ryzen 5 3600"],"gpu":["RTX 3060 8 GB","Radeon RX 6600 XT"],"ram":16,"driveSpec":"directstorage"},"ssd":true,"ssdSuggested":false,"free":false,"image":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3240220/header.jpg?t=1781187782","store":"https://store.steampowered.com/app/3240220/","source":"https://store.steampowered.com/app/3240220/","profiles":[]},
  {"id":"rust","name":"Rust","genre":["Sobrevivência","Survival"],"steamRank":13,"space":45,"minimum":{"cpu":["AMD Ryzen 5 1400","Intel Core i5-6600"],"gpu":["Radeon RX 470","GTX 1060","GTX 1060 3 GB","GTX 1060 6 GB","Intel Arc A580"],"gpuText":"Radeon RX 470 / GeForce GTX 1060 / Intel Arc A580","ram":12},"recommended":{"cpu":["AMD Ryzen 7 3700X","Intel Core i7-6700K"],"gpu":["Radeon RX 6600 XT","RTX 3060 8 GB","RTX 3060 12 GB","Intel Arc B580"],"gpuText":"Radeon RX 6600 XT / GeForce RTX 3060 / Intel Arc B580","ram":16,"ssd":true},"ssd":false,"ssdSuggested":true,"free":false,"image":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/252490/header.jpg?t=1781536981","store":"https://store.steampowered.com/app/252490/","source":"https://store.steampowered.com/app/252490/","profiles":[]},
  { id:'forza-horizon-6', name:'Forza Horizon 6', genre:['Corrida','Racing'],
    image:'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2483190/dc8c726b556e7721c4307e6734a7a573adc1c0e0/header_alt_assets_6.jpg',
    store:'https://store.steampowered.com/app/2483190/', source:'https://support.forza.net/hc/en-us/articles/50088215399827-Forza-Horizon-6-PC-Specs',
    space:167, ssd:true, minimum:forzaMin, recommended:forzaRec,
    notes:['A ficha da Forza indica 60+ FPS no Alto em 1440p e lista os presets Extreme e Extreme RT separadamente. O suporte mínimo é NVIDIA Turing ou AMD posterior a Polaris e Vega.',
      'Forza lists 60+ FPS on High at 1440p and lists Extreme and Extreme RT separately. Minimum support is NVIDIA Turing or AMD newer than Polaris and Vega.'],
    profiles:[{resolution:1080,quality:0,fps:60,requirements:forzaMin},{resolution:1440,quality:2,fps:60,requirements:forzaRec}] },
  { id:'red-dead-redemption-2', name:'Red Dead Redemption 2', genre:['Mundo aberto','Open world'],
    image:'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1174180/header.jpg',
    store:'https://store.steampowered.com/app/1174180/', source:'https://store.steampowered.com/app/1174180/',
    space:150, ssd:false,
    minimum:{cpu:['Intel Core i5-2500K','AMD FX-6300'],gpu:['GTX 770 2 GB','Radeon R9 280'],gpuText:'GeForce GTX 770 2 GB / Radeon R9 280 3 GB',ram:8},
    recommended:{cpu:['Intel Core i7-4770K','AMD Ryzen 5 1500X'],gpu:['GTX 1060 6 GB','Radeon RX 480 4 GB'],ram:12}, profiles:[] },
  { id:'ea-sports-fc-26', name:'EA SPORTS FC 26', genre:['Esportes','Sports'],
    image:'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/3405690/2d96aa1b06e453cd62dae9029d412f19e61932c3/header.jpg',
    store:'https://store.steampowered.com/app/3405690/', source:'https://store.steampowered.com/news/posts/?enddate=1757688969&feed=steam_community_announcements',
    space:100, ssd:false, minimum:fcMin, recommended:fcRec,
    requirementsSource:'https://www.ea.com/games/ea-sports-fc/fc-26/system-requirements',
    notes:['Os 60 FPS da EA se referem à partida. Menus, reprises e cenas podem usar outro limite.','EA’s 60 FPS target applies to gameplay. Menus, replays and cutscenes can use a different cap.'],
    profiles:[{resolution:720,quality:0,fps:60,requirements:fcMin},{resolution:1080,quality:1,fps:60,requirements:fcRec}] },
  ...additionalGames,
]

export const emptyPC: PC = {cpu:'',gpu:'',ram:0,drive:''}
export const examplePC: PC = {cpu:'AMD Ryzen 5 5500',gpu:'GTX 1660 Super',ram:16,drive:'ssd'}
