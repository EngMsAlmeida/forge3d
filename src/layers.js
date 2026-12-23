import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {deform,V} from './core'
import {organs,catalog} from './organs'
import {contract,organMotion} from './physiology'

export const anatomical=['Ossos','Músculos','Gordura','Órgãos']
export const composition={
 Neutro:{ossatura:100,massa:100,braquial:100,pernas:100,adiposo:100,central:100,quadril:100,pele:100},
 Feminino:{ossatura:95,massa:95,braquial:95,pernas:106,adiposo:110,central:90,quadril:119,pele:100},
 Masculino:{ossatura:108,massa:110,braquial:114,pernas:101,adiposo:94,central:108,quadril:90,pele:100}
}
export function defaultsFor(profile){
 return {enabled:false,values:{...composition[profile]},view:'Músculos',cut:0,opacity:12,clearance:7}
}
export function readSettings(profile,data){
 if(!data)return defaultsFor(profile)
 if(!Object.keys(composition.Neutro).every(k=>Number.isFinite(data.values?.[k])&&data.values[k]>=60&&data.values[k]<=150)||
 ![data.cut,data.opacity,data.clearance].every(Number.isFinite)||Math.abs(data.cut)>100||data.opacity<0||data.opacity>100||data.clearance<0||data.clearance>35||
 ![...anatomical,'Pele','Roupa','Dividido'].includes(data.view))throw Error('Composição corporal inválida')
 return data
}

// Segment volumes use the same rest coordinates and bone indices as the editable skin.
function geometryBatch(skeleton){
 let list=[],size=0,segments=[]
 function add(g,index,color){
  let count=g.attributes.position.count,ids=new Uint16Array(count*4),weights=new Float32Array(count*4)
  let rgb=new Float32Array(count*3),tone=new T.Color(color)
  for(let i=0;i<count;i++){
   ids[4*i]=index;weights[4*i]=1;tone.toArray(rgb,3*i)
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.setAttribute('skinIndex',new T.BufferAttribute(ids,4));g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  if(g.userData.fiber)segments.push({...g.userData.fiber,start:size,end:size+count})
  size+=count;list.push(g)
 }
 function finish(){
  let mesh=new T.SkinnedMesh(mergeGeometries(list),new T.MeshStandardMaterial({roughness:.66,vertexColors:true}))
  mesh.bind(skeleton,new T.Matrix4())
  if(segments.length)contract(mesh,segments)
  for(let g of list)g.dispose()
  return mesh
 }
 return {add,finish}
}
export function linkedOrgans(p,d,skeleton,shell){
 let source=organs(p,d,shell),result=new T.Group()
 source.updateMatrixWorld(true)
 source.children.forEach((group,i)=>{
  let b=geometryBatch(skeleton)
  for(let m of group.children){
   b.add(m.geometry.applyMatrix4(m.matrixWorld),catalog[i][3],m.material.color)
   m.material.dispose()
  }
  let o=b.finish();o.name=group.name;o.visible=group.visible;o.userData={...group.userData}
  organMotion(o,catalog[i][0],p.altura/1665.89)
  result.add(o)
 })
 return result
}
export function linkEyes(source,skeleton){
 let batch=geometryBatch(skeleton)
 source.updateMatrixWorld(true)
 source.traverse(m=>{
  if(!m.isMesh)return
  batch.add(m.geometry.applyMatrix4(m.matrixWorld),5,m.material.color)
  m.material.dispose()
 })
 return batch.finish()
}

export function structures(p,state,skin){
 const v=state.values,skeleton=skin.skeleton,unit=p.altura/1665.89
 const bone=geometryBatch(skeleton),muscle=geometryBatch(skeleton)
 const at=(x,y,z)=>deform(p,x,y,z),joint=i=>skeleton.bones[i].userData.rest
 const ivory=0xe3cfad,edge=0xf7e7c9,red=0xa33832,light=0xd65743
 const thick=v.ossatura/100,mass=v.massa/100
 function oval(batch,id,center,x,y,z,color,angle=0){
  let g=new T.SphereGeometry(1,18,12)
  g.scale(x*unit,y*unit,z*unit);g.rotateZ(angle);g.translate(...center.toArray());batch.add(g,id,color)
 }
 function segment(batch,id,a,b,r,color,depth=1){
  let delta=b.clone().sub(a),mid=a.clone().lerp(b,.5)
  const os=batch===bone
  const g=new T.SphereGeometry(1,16,18),pos=g.attributes.position
  for(let k=0;k<pos.count;k++){
   let t=pos.getY(k)
   let f=os?.56+1.15*Math.pow(Math.abs(t),5):1-.24*t*t
   pos.setXYZ(k,pos.getX(k)*r*unit*f,pos.getY(k)*delta.length()*.52,pos.getZ(k)*r*unit*f*depth)
  }
  g.computeVertexNormals()
  let key={6:'legR',7:'legR',9:'armR',10:'armR',12:'legL',13:'legL',15:'armL',16:'armL'}[id]
  if(!os&&key)g.userData.fiber={key,axis:delta.clone().normalize(),mid,half:delta.length()*.52}
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new V(0,1,0),delta.normalize()))
  g.translate(...mid.toArray());batch.add(g,id,color)
 }
 function curve(id,path,r){
  bone.add(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(q=>at(...q))),24,unit*r*thick,8,false),id,ivory)
 }
 function strand(id,path,r,color){
  muscle.add(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(q=>at(...q))),14,unit*r*mass,7,false),id,color)
 }
 // Cranium, mandible, spinal column, sternum and pelvic girdle
 const head=p.cabeça/100
 oval(bone,5,at(0,7.52,.53),.74*head,.87*head,.83*head,ivory)
 oval(bone,5,at(0,6.93,.92),.49*head,.47*head,.41*head,edge)
 oval(bone,5,at(0,7.04,1.33),.095,.15,.07,0x604537)
 curve(5,[[-.49,7.06,.95],[-.41,6.62,1.11],[0,6.47,1.3],[.41,6.62,1.11],[.49,7.06,.95]],.078)
 for(let k=-3;k<=3;k++)oval(bone,5,at(k*.076,6.76,1.34-.012*k*k),.036,.069,.041,0xffffeb)
 curve(2,[[0,.09,-.27],[0,1.45,-.31],[0,3.52,-.3]],.085)
 curve(3,[[0,3.52,-.3],[0,4.62,-.3],[0,5.75,-.04]],.09)
 curve(4,[[0,5.75,-.04],[0,6.6,.25]],.092)
 for(let i=0;i<24;i++){
  let y=.19+i*.265
  oval(bone,y<1.5?1:y<3.6?2:y<5.8?3:4,at(0,y,-.33+.48*Math.max(0,(y-4.4)/2)),.17*thick,.125,.2*thick,i%2?ivory:edge)
 }
 segment(bone,3,at(0,4.81,.74),at(0,3.36,.91),.145*thick,edge)
 curve(1,[[-1.15,.28,0],[0,.1,-.17],[1.15,.28,0]],.19)
 for(let side of [-1,1]){
  let i=side<0?6:12,x=side
  oval(bone,5,at(x*.31,7.31,1.22),.19,.18,.115,0x48352a)
  oval(bone,1,at(x*.91,.17,.04),.55*thick,.64,.33,ivory,-x*.42)
  curve(1,[[x*1.21,.2,0],[x*.91,-.51,.16],[0,-.44,.53]],.115)
  curve(3,[[0,4.84,.68],[x*.79,5.14,.48],[x*1.79,5,.14]],.086)
  for(let k=0;k<10;k++){
   let y=4.98-.205*k,w=.84+.47*Math.sin((k+.1)*.265)
   curve(3,[[0,y,-.31],[x*w*.71,y-.04,-.31],[x*w,y-.17,.22],[x*w*.72,y-.24,.71],[x*(.06+.22*Math.max(0,k-6)),y-.1,.85]],.054)
  }
  for(let j of [i,i+1,i+3,i+4]){
   let a=joint(j),b=joint(j+1)
   segment(bone,j,a,b,(j<i+2?.21:.138)*thick,ivory)
   oval(bone,j,a,.16*thick,.16*thick,.17*thick,edge)
   if(j===i+1||j===i+4){
    let shift=new V(x*unit*.135,0,-unit*.045)
    segment(bone,j,a.clone().add(shift),b.clone().add(shift),.075*thick,ivory)
   }
   let r=mass*(j<i+2?v.pernas:v.braquial)/100
   let width=(j===i?.39:j===i+1?.248:j===i+3?.219:.156)*r
   for(let q of [-1,1]){
    let offset=new V((j<i+2?0:x*.065)*q*unit,0,width*.64*q*unit)
    segment(muscle,j,a.clone().add(offset),b.clone().add(offset),width,q===1?light:red,.78)
   }
  }
  segment(bone,i+2,joint(i+2),at(x*2.31,-7.85,1.64),.22,ivory)
  segment(bone,i+5,joint(i+5),at(x*4.67,1.48,2.61),.18,edge)
  for(let k=0;k<5;k++){
   let t=k*.103
   segment(bone,i+5,at(x*(4.39+t),1.53+t*.3,2.35),at(x*(4.48+t),1.18+t*.36,3.11-t*.37),.04,ivory)
   segment(bone,i+2,at(x*(2.1+t),-7.86,.97),at(x*(2.04+t),-7.99,1.85-t*.68),.048,edge)
  }
  // Paired muscle bellies, narrow insertions and superficial fibre bundles.
  const tendon=0xe1aa89
  oval(muscle,5,at(x*.51,6.98,.94),.17,.33,.24,red,-x*.17)
  oval(muscle,5,at(x*.31,7.66,1.07),.29,.33,.105,light)
  strand(5,[[x*.09,7.26,1.27],[x*.31,7.13,1.33],[x*.52,7.27,1.21],[x*.31,7.42,1.3],[x*.09,7.26,1.27]],.047,red)
  strand(5,[[0,6.8,1.36],[x*.23,6.83,1.31],[0,6.9,1.36]],.04,red)
  segment(muscle,3,at(x*.14,5.84,-.07),at(x*1.95,4.97,-.08),.235*mass,red)
  segment(muscle,3,at(x*1.56,4.66,.48),at(x*.36,4.41,.91),.265*mass,red)
  segment(muscle,2,at(x*.61,3.71,-.39),at(x*.36,.21,-.49),.36*mass,red)
  segment(muscle,1,at(x*1.13,1.75,.34),at(x*.88,-.82,.18),.38*mass,red)
  segment(muscle,1,at(x*.35,1.39,.79),at(x*.12,-.33,.54),.224*mass,light)
  segment(muscle,i,at(x*.65,-.4,.17),at(x*1.42,-3.62,.45),.29*mass*v.pernas/100,red)
  segment(muscle,i,at(x*1.5,-.15,.06),at(x*1.76,-3.6,.21),.29*mass*v.pernas/100,red)
  segment(muscle,i+1,at(x*1.81,-3.71,.32),at(x*2.31,-6.84,.14),.18*mass,red)
  strand(i+1,[[x*1.72,-4.24,-.05],[x*1.96,-5.52,-.23],[x*2.2,-7.53,-.22]],.062,tendon)
  strand(i+2,[[x*2.2,-7.42,.09],[x*2.3,-7.65,.72],[x*2.33,-7.83,1.6]],.086,red)
  strand(i+4,[[x*3.62,3.13,.48],[x*4.12,2.45,1.08],[x*4.34,2.03,1.85]],.073,tendon)
  for(let k=0;k<4;k++){
   strand(i+5,[[x*4.35,2,1.85],[x*(4.41+k*.1),1.64,2.39],[x*(4.5+k*.1),1.37,2.84]],.034,tendon)
   strand(3,[[x*.18,3.9+.145*k,1.02],[x*.75,3.96+.136*k,1.12],[x*1.38,4.32+.075*k,.92]],.023,0xe87960)
   strand(2,[[x*.85,2.6-.35*k,.65],[x*.52,2.49-.35*k,.78],[x*.3,2.27-.35*k,.84]],.06,0xb54437)
  }
  oval(muscle,i+3,joint(i+3),.36*mass,.39*mass,.37*mass,red)
  oval(muscle,3,at(x*.74,4.15,.82),.71*mass,.54*mass,.24*mass,red,.12*x)
  oval(muscle,3,at(x*.83,4,-.31),.69*mass,1.07,.25*mass,red,-.32*x)
  segment(muscle,4,at(x*.6,5.04,.33),at(x*.3,6.32,.39),.119*mass,red)
  oval(muscle,2,at(x*.92,2.16,.22),.39*mass,1.25,.53*mass,red,-x*.12)
  oval(muscle,1,at(x*.84,-.49,-.46),.73*mass,.71*mass,.42*mass,red)
  for(let k=0;k<4;k++){
   oval(muscle,2,at(x*.33,3.24-.59*k,.84),.31*mass,.28,.162*mass,k%2?red:light)
  }
 }
 const fat=new T.SkinnedMesh(skin.geometry.clone(),new T.MeshStandardMaterial({color:0xf3b456,roughness:.87,vertexColors:true}))
 fat.bind(skeleton,new T.Matrix4())
 const g=skin.geometry,{position:a,normal:n}=g.attributes,inside=fat.geometry.attributes.position
 let tint=new Float32Array(a.count*3),avg=0
 for(let k=0;k<a.count;k++){
  let y=(a.getY(k)-joint(1).y)/unit,x=Math.abs(a.getX(k)/unit)
  let bell=(t,w)=>Math.exp(-(t*t)/(w*w))
  let center=bell(y-1.4,1.42)*bell(x,2.2),hip=bell(y+1,1.47),limb=bell(y+2.4,1.31)+bell(y-3.55,1.55)*Math.min(1,x/3)
  let mask=T.MathUtils.smoothstep(y,-7.1,-4.8)*(1-T.MathUtils.smoothstep(y,4.8,5.8))*(1-T.MathUtils.smoothstep(x,3.8,4.55))
  let depth=(.069+.075*center*v.central/100+.09*hip*v.quadril/100)*v.adiposo/100*mask
  let bulk=.043*(v.ossatura/100-1)+.19*(mass-1)+limb*.16*((y<0?v.pernas:v.braquial)/100-1)
  let expansion=unit*(depth-(.069+.075*center+.09*hip)*mask+bulk*mask+.018*(v.pele/100-1)*mask)
  let point=new V().fromBufferAttribute(a,k),normal=new V().fromBufferAttribute(n,k)
  point.addScaledVector(normal,expansion);a.setXYZ(k,point.x,point.y,point.z)
  point.addScaledVector(normal,-unit*(.006+.014*v.pele/100)*(.13+.87*mask))
  inside.setXYZ(k,point.x,point.y,point.z)
  new T.Color(0xa06132).lerp(new T.Color(0xffe5a0),Math.min(1,depth*4.2)).toArray(tint,k*3)
  avg+=depth
 }
 fat.geometry.setAttribute('color',new T.BufferAttribute(tint,3))
 fat.userData.meanDepth=1000*unit*avg/a.count
 for(let geo of [g,fat.geometry]){geo.attributes.position.needsUpdate=true;geo.computeBoundingSphere()}
 return {Ossos:bone.finish(),Músculos:muscle.finish(),Gordura:fat}
}

// Convex cross sections from directional bounds. Skip arm and hand weights.
export function surfaceFit(skin,clearance){
 const {position:p,skinIndex:id}=skin.geometry.attributes
 const dirs=Array.from({length:32},(_,i)=>[Math.cos(i*Math.PI/16),Math.sin(i*Math.PI/16)])
 const slices=new Map(),shell=new Map()
 for(let i=0;i<p.count;i++){
  if([9,10,11,15,16,17].includes(id.getX(i)))continue
  let x=p.getX(i),z=p.getZ(i)-.025,k=Math.round(p.getY(i)*50)
  if(Math.abs(x)>.34)continue
  if(!slices.has(k))slices.set(k,new Float32Array(dirs.length))
  let bounds=slices.get(k)
  for(let j=0;j<dirs.length;j++){
   let [nx,nz]=dirs[j]
   bounds[j]=Math.max(bounds[j],x*nx+z*nz)
  }
 }
 for(let [k,bounds] of slices){
  for(let di=-7;di<=7;di++){
   const level=k+di
   if(!shell.has(level))shell.set(level,new Float32Array(dirs.length))
   let target=shell.get(level)
   for(let j=0;j<target.length;j++)target[j]=Math.max(target[j],bounds[j]+clearance/1000+.002-.008*Math.max(0,Math.abs(di)-1))
  }
 }
 return point=>{
  const y=point.y*50,k=Math.floor(y),r=shell.get(k),s=shell.get(k+1)
  if(!r||!s)return
  let z=point.z-.025,scale=Infinity
  for(let j=0;j<r.length;j++){
   const d=dirs[j][0]*point.x+dirs[j][1]*z
   if(d>1e-8)scale=Math.min(scale,(r[j]+(s[j]-r[j])*(y-k))/d)
  }
  if(scale>1&&Number.isFinite(scale)){point.x*=scale;point.z=.025+z*scale}
 }
}
