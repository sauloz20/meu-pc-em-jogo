import { availableKits, boardById, checkBuild, type Build } from './platform'
import type { Translate } from './ui'

export function buildReview(t:Translate,build:Build) {
  const board=boardById(build.boardId)
  const check=checkBuild(build)
  const bios=board?.bios?.[build.cpu]
  return [
    {id:'platform',label:t('Placa-mãe e memória','Motherboard and memory'),status:check.platform,page:1,
      action:t('Confira se a placa aceita o processador e a geração DDR da RAM.','Check CPU support and the board’s DDR generation.')},
    {id:'bios',label:'BIOS',status:'pending' as const,page:1,source:board?.cpuSource??board?.source,
      action:bios?t('Confira se a placa vem com a BIOS ','Check whether the board ships with BIOS ')+bios+t(' ou uma versão compatível posterior.',' or a compatible later release.'):
        t('Confira na lista do fabricante qual versão da BIOS o processador exige.','Check the manufacturer’s CPU list for the required BIOS version.')},
    {id:'caseBoard',label:t('Placa-mãe no gabinete','Motherboard fit'),status:check.caseBoard,page:7,
      action:t('Informe o maior formato de placa-mãe que cabe no gabinete.','Enter the largest motherboard size supported by the case.')},
    {id:'clearance',label:t('Espaço para a placa de vídeo','Graphics card clearance'),status:check.clearance,page:7,
      action:t('Informe o comprimento da GPU e o espaço disponível no gabinete.','Enter the GPU length and the case clearance.')},
    {id:'power',label:t('Potência da fonte','Power supply wattage'),status:check.power,page:6,
      action:t('Informe a potência da fonte e a recomendação para o modelo exato da GPU.','Enter the PSU wattage and the recommendation for your exact GPU model.')},
    {id:'connectors',label:t('Conectores de energia','Power connectors'),status:check.connectors,page:6,
      action:t('Compare os conectores da fonte e da GPU, incluindo o tipo exigido pelo seu modelo.','Compare the PSU and GPU connectors, including the type required by your exact model.')},
    {id:'cooler',label:t('Cooler do processador','CPU cooler'),status:'pending' as const,page:5,
      action:t('Confira se o processador inclui cooler ou se o modelo escolhido serve no soquete e no gabinete.','Check whether the processor includes a cooler or the chosen one fits the socket and case.')},
  ]
}

export function buildParts(t:Translate,build:Build) {
  const board=boardById(build.boardId)
  const kit=availableKits(build.cpu,build.boardId).find(item=>item.id===build.kitId)
  return [
    {id:'cpu',label:t('Processador','Processor'),value:build.cpu,qty:1},
    {id:'board',label:t('Placa-mãe','Motherboard'),value:board?.pending?t('Modelo a identificar · ','Identify board model · ')+board.ddr:board?.name??'',qty:1,source:board?.source},
    {id:'ram',label:t('Memória RAM','RAM'),value:kit?kit.ddr+' · '+kit.perModule+' GB '+t('por módulo','per module'):'',qty:kit?.modules??0},
    {id:'gpu',label:t('Placa de vídeo','Graphics card'),value:build.gpu,qty:1},
    {id:'drive',label:t('Disco do jogo','Game drive'),value:build.drive?t('Modelo e capacidade a definir · ','Choose model and capacity · ')+build.drive.toUpperCase():'',qty:1},
    {id:'cooler',label:'Cooler',value:build.accessories.cooler,qty:1},
    {id:'psu',label:t('Fonte','Power supply'),value:build.accessories.psu,qty:1},
    {id:'case',label:t('Gabinete','Case'),value:build.accessories.caseModel,qty:1},
    {id:'fans',label:t('Ventoinhas','Fans'),value:build.accessories.fans?t('Modelo a definir','Choose a model'):'',qty:build.accessories.fans},
    {id:'extras',label:t('Extras','Extras'),value:build.accessories.extras,qty:undefined},
  ].map(part=>({...part,reused:build.reused?.some(id=>id===part.id)??false}))
}
