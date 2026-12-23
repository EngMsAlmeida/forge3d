import {body,profiles} from '../src/core'
import {organs,groups} from '../src/organs'
import {envelope,inspect} from '../src/envelope'
import {Mesh,MeshBasicMaterial,DoubleSide,Raycaster,Vector3} from 'three'
import assert from 'node:assert/strict'
for(let [name,p] of Object.entries(profiles)){
 let geometry=body(p),shell=envelope({geometry})
 const mesh=new Mesh(geometry,new MeshBasicMaterial({side:DoubleSide}))
 const ray=new Raycaster()
 for(let scale of [100,140]){
  const o=organs(p,{hidden:[],scale:groups.map(()=>scale)},shell)
  let checked=0,result=inspect(shell,o)
  assert.equal(result.outside,0)
  o.children[5].traverse(m=>{
   if(!m.isMesh)return
   const a=m.geometry.attributes.position
   for(let i=0;i<a.count;i+=23){
    const v=new Vector3().fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld)
    for(let side of [1,-1]){
     ray.set(v,new Vector3(.011,.017,side).normalize())
     let hits=ray.intersectObject(mesh,false)
     assert.ok(hits.length>0&&hits[0].distance>.001,name+' · rins fora da pele')
     checked++
    }
   }
  })
  console.log(name,scale,JSON.stringify({...result,kidneyRays:checked}))
 }
}
