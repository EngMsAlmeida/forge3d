import * as T from 'three'
import {deform} from './core'

export const groups=['Encéfalo','Pulmões','Coração','Fígado','Estômago','Rins','Intestinos','Bexiga']
export const colors=[0xe2a09d,0xc56c78,0xb93542,0x8e4342,0xe89a74,0x9c464e,0xd18a79,0xd4a261]
// Local coordinates are in decimetres in the HM08 rest pose. These are illustration meshes.
export function organs(params,settings){
 const root=new T.Group()
 const units=params.altura/1665.89
 let current,color
 function part(i,x,y,z){
  current=new T.Group()
  current.name=groups[i];color=colors[i]
  current.position.copy(deform(params,x,y,z))
  current.scale.setScalar(units*(settings.scale[i]??100)/100)
  current.visible=!settings.hidden.includes(i)
  root.add(current)
 }
 function add(geo,c){
  let m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c??color,roughness:.56}))
  current.add(m)
  return m
 }
 function lobe(x,y,z,rx,ry,rz,angle=0,taper=0,c){
  let g=new T.SphereGeometry(1,32,24),p=g.attributes.position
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
 part(1,0,4.06,.1)
 for(let s of [-1,1]){
  lobe(s*.78,0,0,.52,1.04,.55,-s*.12,-.26)
  lobe(s*.83,-.45,-.08,.49,.57,.54,-s*.2)
  vessel([[0,.95,.12],[0,.35,.13],[s*.44,.03,.39],[s*.77,-.2,.48]],.077,0xc8a695)
 }
 vessel([[0,.75,.12],[0,1.35,.13],[0,1.87,.15]],.105,0xc8a695)
 part(2,.17,3.85,.51)
 lobe(.03,-.09,0,.43,.62,.37,.46,.33)
 lobe(-.18,.24,.1,.29,.32,.23)
 lobe(.24,.22,.07,.235,.27,.25)
 vessel([[.06,.12,.12],[.02,.61,0],[-.24,.69,-.08],[-.3,.24,-.31]],.108,artery)
 vessel([[-.37,.57,0],[-.2,.25,.33],[.09,-.02,.37],[.22,-.44,.24]],.04,vein)
 part(3,-.46,2.66,.18)
 lobe(-.18,0,0,.76,.45,.64,.16,.18)
 lobe(.45,.1,.08,.56,.27,.41,-.15)
 part(4,.65,2.22,.24)
 lobe(.12,.05,0,.42,.57,.43,-.41,-.18)
 vessel([[.22,.72,-.1],[.22,.25,.01],[.05,-.25,.11],[-.32,-.36,.05],[-.68,-.23,0]],.155)
 part(5,0,1.99,-.32)
 for(let s of [-1,1]){
  lobe(.71*s,.05*s,0,.27,.53,.25,-.24*s)
  vessel([[.67*s,0,.2],[.43*s,-.23,.17],[.29*s,-1.28,.27],[.11*s,-2,.51]],.027,0xd6ae86)
 }
 part(6,0,1.09,.3)
 let path=[]
 for(let i=0;i<6;i++){
  let s=i%2?-1:1,y=.53-i*.206
  path.push([-.54*s,y,.07],[0,y-.03,.15],[.54*s,y,.06])
 }
 vessel(path,.105)
 vessel([[-.88,-.43,0],[-.95,.37,0],[-.8,.78,0],[0,.66,.19],[.84,.78,0],[.91,.12,0],[.77,-.56,0],[0,-.72,-.11],[0,-1.18,-.32]],.17,0xbe7563)
 part(7,0,-.11,.42)
 lobe(0,0,0,.37,.34,.31,0,.25)
 return root
}
