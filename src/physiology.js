import * as T from 'three'
import {unit,wave} from './game-state.mjs'
function addTarget(mesh,name,offset){
 const g=mesh.geometry,a=g.attributes.position,values=new Float32Array(3*a.count),v=new T.Vector3()
 for(let k=0;k<a.count;k++){
  v.fromBufferAttribute(a,k);offset(v,k);v.toArray(values,3*k)
 }
 let target=new T.BufferAttribute(values,3);target.name=name
 g.morphTargetsRelative=true
 ;(g.morphAttributes.position??=[]).push(target)
 mesh.updateMorphTargets()
}
export function contract(mesh,segments){
 for(let key of ['armR','armL','legR','legL']){
  const byVertex=new Array(mesh.geometry.attributes.position.count)
  for(let seg of segments)if(seg.key===key)byVertex.fill(seg,seg.start,seg.end)
  addTarget(mesh,key,(v,k)=>{
   let s=byVertex[k]
   if(!s){v.set(0,0,0);return}
   v.sub(s.mid)
   let u=v.dot(s.axis),f=Math.max(0,1-(u/s.half)**2)
   // Narrow the length near the belly and expand its radius, pinning the ends.
   v.addScaledVector(s.axis,-u).multiplyScalar(.215*f).addScaledVector(s.axis,-.23*f*u)
  })
 }
 mesh.userData.driver='muscle'
}
export function organMotion(mesh,id,unitScale){
 if(!['heart','lungs','diaphragm','aorta','stomach','small_bowel','colon','bladder','kidneys'].includes(id))return
 const g=mesh.geometry
 g.computeBoundingBox()
 const center=g.boundingBox.getCenter(new T.Vector3())
 mesh.userData.driver=id
 if(id==='small_bowel'||id==='colon'){
  // Four positive phase weights form a travelling wave, including in exported glTF.
  for(let phase=0;phase<4;phase++)addTarget(mesh,id+'_'+phase,v=>{
   v.sub(center)
   const offset=phase*Math.PI/2+8*v.y/unitScale+4*v.x/unitScale
   v.set(0,0,.034*unitScale*Math.sin(offset))
  })
  return
 }
 addTarget(mesh,id,v=>{
  v.sub(center)
  if(id==='lungs'){v.x*=.034;v.y=v.y*.051-.021*unitScale;v.z*=.067}
  else if(id==='diaphragm')v.set(0,-.072*unitScale,0)
  else if(id==='heart')v.multiplyScalar(-.135)
  else if(id==='aorta')v.set(0,0,.023*unitScale)
  else if(id==='kidneys')v.set(0,-.019*unitScale,0)
  else if(id==='bladder')v.multiplyScalar(.125)
  else if(id==='stomach')v.multiplyScalar(-.089)
 })
}
export function weights(driver,s,angles){
 const beat=Math.exp(-Math.pow((s.beat-.18)/.115,2))
 switch(driver){
 case 'muscle':return [10,16,7,13].map((idx,k)=>{
  const flex=Math.abs(angles[idx])+(k>=2?Math.abs(angles[idx-1])*.7:0)
  const tension=s.effort*.19*(.7+.3*wave(s.air))
  return unit(Math.max(s.manual,flex*1.6,tension)*s.power*(1-.6*s.fatigue)*(.6+.4*s.energy))
 })
 case 'heart':case 'aorta':return [beat]
 case 'lungs':case 'diaphragm':case 'kidneys':return [wave(s.air)]
 case 'bladder':return [s.bladder]
 case 'stomach':return [wave(s.gut)*(.4+.6*s.food)]
 case 'small_bowel':case 'colon':return [0,1,2,3].map(i=>wave(s.gut-i/4+(driver==='colon'?.5:0)))
 }
}
export function applyMotion(parts,state,bones){
 const angles=bones.map(b=>b.rotation.x)
 for(let o of [parts['Músculos'],...parts['Órgãos']?.children||[]]){
  if(!o?.userData.driver)continue
  const w=weights(o.userData.driver,state,angles)
  for(let i=0;i<w.length;i++)o.morphTargetInfluences[i]=w[i]
 }
}
export function morphTracks(root,state,duration,angleAt){
 const tracks=[]
 root.traverseVisible(o=>{
  if(!o.morphTargetInfluences||!o.userData.driver||!['muscle','heart','lungs','diaphragm','aorta','stomach','small_bowel','colon','bladder','kidneys'].includes(o.userData.driver))return
  let times=[],values=[]
  for(let i=0;i<=duration*30;i++){
   let t=i/30,phase=t/duration
   let s={...state,beat:phase*Math.max(1,Math.round(state.pulse*duration/60))%1,air:phase,gut:phase}
   if(duration===1&&o.userData.driver!=='muscle')return
   times.push(t);values.push(...weights(o.userData.driver,s,angleAt(t)))
  }
  tracks.push(new T.NumberKeyframeTrack(o.name+'.morphTargetInfluences',times,values))
 })
 return tracks
}
