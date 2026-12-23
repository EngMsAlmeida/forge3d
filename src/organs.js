import * as T from 'three'
import {deform} from './core'

// The first eight slots are stable for .forge projects from 0.2 and 0.3.
export const catalog=[
 ['brain','Encéfalo','Nervoso',5,0xe2a09d],
 ['lungs','Pulmões','Respiratório',3,0xc56c78],
 ['heart','Coração','Circulatório',3,0xb93542],
 ['liver','Fígado','Digestório',2,0x8e4342],
 ['stomach','Estômago','Digestório',2,0xe89a74],
 ['kidneys','Rins','Urinário',2,0xa74449],
 ['small_bowel','Intestino delgado','Digestório',1,0xd18a79],
 ['bladder','Bexiga','Urinário',1,0xd4a261],
 ['colon','Intestino grosso','Digestório',1,0xbe7563],
 ['spleen','Baço','Linfático',2,0x913d60],
 ['pancreas','Pâncreas','Digestório',2,0xeab16f],
 ['gallbladder','Vesícula biliar','Digestório',2,0x839349],
 ['esophagus','Esôfago','Digestório',3,0xc27867],
 ['airway','Laringe e traqueia','Respiratório',4,0xbfa391],
 ['diaphragm','Diafragma','Respiratório',3,0xb74d49],
 ['thyroid','Tireoide','Endócrino',4,0xbd5446],
 ['adrenals','Suprarrenais','Endócrino',2,0xeab86d],
 ['ureters','Ureteres','Urinário',2,0xe6b76c],
 ['aorta','Aorta e ramos','Circulatório',2,0xc8333e],
 ['vena_cava','Veias cavas e ramos','Circulatório',2,0x446fba],
 ['spinal_cord','Medula espinhal','Nervoso',2,0xf5d89c],
 ['thymus','Timo','Linfático',3,0xe69a8a],
 ['pituitary','Hipófise','Endócrino',5,0xf5bc76],
 ['appendix','Apêndice','Digestório',1,0xc58471],
 ['uterus','Útero e tubas','Reprodutor',1,0xc05868],
 ['ovaries','Ovários','Reprodutor',1,0xefab90],
 ['prostate','Próstata','Reprodutor',1,0xcd8b69],
 ['seminal','Vesículas seminais','Reprodutor',1,0xd99188],
 ['salivary','Glândulas salivares','Digestório',5,0xf0aa8f],
 ['lymph','Linfonodos','Linfático',2,0x85b585]
]
export const groups=catalog.map(row=>row[1]),colors=catalog.map(row=>row[4])
export const reproductive=[24,25,26,27]
export function settingsFor(profile,previous={}){
 const hidden=previous.hidden?.slice()||[]
 if(!previous.scale||previous.scale.length<28){
  if(hidden.includes(6))hidden.push(8)
  if(hidden.includes(5))hidden.push(17)
  for(let i of reproductive)if(!(profile==='Feminino'&&i<26||profile==='Masculino'&&i>=26))hidden.push(i)
 }
 return {enabled:!!previous.enabled,hidden:[...new Set(hidden)],scale:groups.map((_,i)=>previous.scale?.[i]??100)}
}
// Local coordinates are in decimetres in the HM08 rest pose. These are illustration meshes.
export function organs(params,settings,shell){
 const root=new T.Group()
 const units=params.altura/1665.89
 let current,color
 function part(i,x,y,z){
  current=new T.Group()
  current.name=groups[i];color=colors[i]
  current.position.copy(deform(params,x,y,z))
  current.scale.setScalar(units*(settings.scale[i]??100)/100)
  current.visible=!settings.hidden.includes(i)
  current.userData.slot=i;root.add(current)
 }
 function add(geo,c){
  let m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c??color,roughness:.56}))
  current.add(m)
  return m
 }
 function lobe(x,y,z,rx,ry,rz,angle=0,taper=0,c){
  let g=new T.SphereGeometry(1,22,16),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   let t=p.getY(i),f=1+taper*t
   p.setXYZ(i,p.getX(i)*rx*f,t*ry,p.getZ(i)*rz*f)
  }
  g.computeVertexNormals()
  let m=add(g,c);m.position.set(x,y,z);m.rotation.z=angle
 }
 function vessel(path,r,c){
  let curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  add(new T.TubeGeometry(curve,path.length*7,r,10,false),c)
 }
 const artery=0xb02c36,vein=0x476a92
 part(0,0,7.68,.49)
 for(let s of [-1,1]){
  lobe(s*.32,0,0,.34,.55,.71)
  for(let i=0;i<7;i++){
   let t=(i-3)*.19
   lobe(.31*s,.025,t,.33*Math.sqrt(1-t*t),.57*Math.sqrt(1-t*t*1.75),.14,.13*s,0,0xe9a9a4)
  }
 }
 part(1,0,4.06,.46)
 for(let s of [-1,1]){
  lobe(s*.69,0,0,.46,.99,.49,-s*.12,-.26)
  lobe(s*.71,-.45,-.08,.417,.53,.46,-s*.2)
  vessel([[0,.95,.12],[0,.35,.13],[s*.44,.03,.39],[s*.77,-.2,.48]],.077,0xc8a695)
 }
 part(2,.13,3.85,.85)
 lobe(.03,-.09,0,.43,.62,.37,.46,.33)
 lobe(-.18,.24,.1,.29,.32,.23)
 lobe(.24,.22,.07,.235,.27,.25)
 vessel([[.06,.12,.12],[.02,.61,0],[-.24,.69,-.08],[-.3,.24,-.31]],.108,artery)
 vessel([[-.37,.57,0],[-.2,.25,.33],[.09,-.02,.37],[.22,-.44,.24]],.04,vein)
 part(3,-.46,2.57,.67)
 lobe(-.18,0,0,.76,.45,.64,.16,.18)
 lobe(.45,.1,.08,.56,.27,.41,-.15)
 part(4,.59,2.16,.68)
 lobe(.12,.05,0,.42,.57,.43,-.41,-.18)
 vessel([[.22,.72,-.1],[.22,.25,.01],[.05,-.25,.11],[-.32,-.36,.05],[-.68,-.23,0]],.155)
 part(5,0,1.89,.12)
 for(let s of [-1,1]){
  lobe(.72*s,.09*s,0,.263,.478,.215,-.21*s,.08)
  lobe(.78*s,.09*s+.19,0,.205,.277,.19)
  vessel([[.59*s,.09*s,.11],[.4*s,.09*s,.1],[.08*s,.06,.08]],.034,artery)
 }
 part(6,0,1.09,.58)
 let path=[]
 for(let i=0;i<6;i++){
  let s=i%2?-1:1,y=.53-i*.206
  path.push([-.54*s,y,.07],[0,y-.03,.15],[.54*s,y,.06])
 }
 vessel(path,.105)
 part(8,0,1.09,.58)
 vessel([[-.88,-.43,0],[-.95,.37,0],[-.8,.78,0],[0,.66,.19],[.84,.78,0],[.91,.12,0],[.77,-.56,0],[0,-.72,-.11],[0,-1.18,-.32]],.17,0xbe7563)
 part(7,0,-.07,.59)
 lobe(0,0,0,.37,.34,.31,0,.25)
 part(9,1.04,2.57,.34);lobe(0,0,0,.21,.41,.24,-.28)
 part(10,.11,2.08,.4);lobe(0,0,0,.68,.135,.16,.19);lobe(-.47,-.1,0,.21,.19,.17)
 part(11,-.79,2.14,.93);lobe(0,0,0,.106,.21,.1,-.48,-.32)
 vessel([[.04,.09,0],[.2,.18,-.12],[.4,-.14,-.19]],.029)
 part(12,0,4.24,.23);vessel([[0,1.98,.09],[0,.65,.04],[.04,-.78,.06],[.56,-1.65,.37]],.072)
 part(13,0,5.39,.51);vessel([[0,-.67,.07],[0,.15,.01],[0,.8,0]],.098)
 lobe(0,.57,.03,.16,.225,.142)
 for(let j=0;j<9;j++)lobe(0,j*.112-.57,.052,.11,.035,.104,0,0,0xebd0b4)
 part(14,0,3.01,.56)
 for(let s of [-1,1])lobe(s*.56,0,0,.642,.139,.56,-s*.15)
 part(15,0,5.68,.65)
 for(let s of [-1,1])lobe(.119*s,0,0,.087,.176,.079,-s*.3)
 lobe(0,-.034,0,.164,.04,.046)
 part(16,0,2.42,.13)
 for(let s of [-1,1])lobe(s*.695,s*.09,0,.15,.087,.109,-s*.38)
 part(17,0,1.02,.18)
 for(let s of [-1,1])vessel([[.59*s,.84+s*.09,.02],[.5*s,.33,.04],[.34*s,-.58,.07],[.18*s,-1,.2]],.026)
 for(let i of [18,19]){
  let sign=i===18?1:-1
  part(i,.09*sign,2.5,.092)
  vessel([[0,1.38,.47],[.06*sign,1.2,.18],[0,.61,0],[0,-.68,-.019],[0,-1.68,.01]],.068)
  for(let s of [-1,1]){
   vessel([[0,-1.68,.01],[s*.3,-2,.01],[s*.83,-2.55,.08]],.044)
   vessel([[.048*sign,1.19,.18],[s*.235,1.86,.17],[s*.16,2.8,.18],[s*.15,3.64,.23]],.041)
  }
 }
 part(20,0,3.79,-.029);vessel([[0,2.91,.55],[0,1.9,.19],[0,.54,0],[0,-1,-.008],[0,-2.85,-.27]],.051)
 part(21,0,4.62,.83)
 for(let s of [-1,1])lobe(s*.1,0,0,.105,.25,.06,-s*.17)
 part(22,0,7.13,.67);lobe(0,0,0,.067,.052,.078)
 part(23,-.91,.53,.52);vessel([[.03,.14,0],[-.08,-.039,.01],[.04,-.21,.09]],.052)
 part(24,0,.2,.16);lobe(0,0,0,.265,.373,.187,0,.42)
 for(let s of [-1,1])vessel([[s*.104,.16,0],[s*.36,.28,0],[s*.59,.222,.03],[s*.63,.072,.079]],.034)
 part(25,0,.25,.19)
 for(let s of [-1,1])lobe(s*.505,0,0,.119,.076,.073,-s*.4)
 part(26,0,-.31,.49);lobe(0,0,0,.194,.122,.145)
 part(27,0,-.063,.25)
 for(let s of [-1,1])lobe(s*.138,0,0,.076,.154,.071,-s*.38)
 part(28,0,6.84,.81)
 for(let s of [-1,1])lobe(s*.475,0,0,.099,.177,.112,-s*.3)
 part(29,0,2.18,.22)
 for(let s of [-1,1])for(let j=0;j<6;j++)lobe(s*(.31+.045*Math.sin(j)),.87-j*.4,0,.048,.077,.048)
 root.children.sort((a,b)=>a.userData.slot-b.userData.slot)
 if(shell)contain(root,shell,units,params)
 return root
}

// Preserve local geometry when it fits. Compress only the excess against the measured skin.
function contain(root,shell,unit,params){
 const floor=deform(params,0,-.45,.4).y,ceil=deform(params,0,8.27,.5).y
 const soft=(value,limit,band)=>value<limit-band?value:limit-band+band*Math.tanh((value-limit+band)/band)
 root.updateMatrixWorld(true)
 root.children.forEach((group,i)=>{
  group.userData.system=catalog[i][2];group.userData.id=catalog[i][0]
  for(let mesh of group.children){
   const inv=mesh.matrixWorld.clone().invert(),g=mesh.geometry,p=g.attributes.position,v=new T.Vector3()
   for(let j=0;j<p.count;j++){
    v.fromBufferAttribute(p,j).applyMatrix4(mesh.matrixWorld)
    v.y=-soft(-soft(v.y,ceil,.14*unit),-floor,.15*unit)
    let low,high
    for(let k=0;k<40;k++){
     const bounds=shell(v.x,v.y)
     low=bounds[0];high=bounds[1]
     if(high-low>.34*unit){
      if(i!==1)break
      // Reserve room for the entire inhalation, including lateral and downward motion.
      let [back,front]=shell(v.x*1.042,v.y+(v.y-group.position.y)*.058-.025*unit)
      if(Math.min(front,high)-Math.max(back,low)>.39*unit){
       low=Math.max(back,low);high=Math.min(front,high);break
      }
     }
     v.x*=.944
     if(k>18)v.y+=(group.position.y-v.y)*.15
    }
    if(!(high>low))throw Error('Sem espaço para '+group.name+'. Reduza a escala ou restaure o perfil.')
    const middle=(low+high)/2,span=(high-low)*.5
    const safe=Math.max(span*.42,span-.108*unit)
    v.z=middle+Math.sign(v.z-middle)*soft(Math.abs(v.z-middle),safe,safe*.44)
    v.applyMatrix4(inv)
    p.setXYZ(j,v.x,v.y,v.z)
   }
   g.computeVertexNormals()
  }
 })
}
