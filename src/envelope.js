import {Vector3} from 'three'

// Spatial bins in projected XY. Retain the extremal intersections along the depth axis.
export function envelope(mesh,posed=false){
 const g=mesh.geometry,p=g.attributes.position,idx=g.index.array
 const cells=new Map(),size=.018,key=(i,j)=>i+4096*j
 let vertices=[]
 if(posed)mesh.updateWorldMatrix(true,true)
 for(let i=0;i<p.count;i++)vertices.push(posed?mesh.getVertexPosition(i,new Vector3()):new Vector3().fromBufferAttribute(p,i))
 for(let k=0;k<idx.length;k+=3){
  let a=vertices[idx[k]],b=vertices[idx[k+1]],c=vertices[idx[k+2]]
  let det=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y)
  if(Math.abs(det)<1e-12)continue
  let tri=[a,b,c,1/det]
  for(let i=Math.floor(Math.min(a.x,b.x,c.x)/size);i<=Math.floor(Math.max(a.x,b.x,c.x)/size);i++)
  for(let j=Math.floor(Math.min(a.y,b.y,c.y)/size);j<=Math.floor(Math.max(a.y,b.y,c.y)/size);j++){
   let id=key(i,j)
   if(!cells.has(id))cells.set(id,[])
   cells.get(id).push(tri)
  }
 }
 return (x,y)=>{
  let low=Infinity,high=-Infinity
  let list=cells.get(key(Math.floor(x/size),Math.floor(y/size)))
  if(list)for(let [a,b,c,inv] of list){
   let u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))*inv
   let v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))*inv
   if(u< -1e-6||v< -1e-6||u+v>1.000001)continue
   const z=c.z+u*(a.z-c.z)+v*(b.z-c.z)
   low=Math.min(low,z);high=Math.max(high,z)
  }
  return [low,high]
 }
}

export function inspect(shell,root,posed=false){
 let total=0,outside=0,minimum=Infinity,errors={}
 root.updateMatrixWorld(true)
 for(let o of root.children){
  o.traverse(m=>{
   if(!m.isMesh)return
   let p=m.geometry.attributes.position,v=new Vector3()
   for(let i=0;i<p.count;i++){
    if(posed)m.getVertexPosition(i,v)
    else v.fromBufferAttribute(p,i)
    v.applyMatrix4(m.matrixWorld)
    const [a,b]=shell(v.x,v.y),clearance=Math.min(v.z-a,b-v.z)
    total++;minimum=Math.min(minimum,clearance)
    if(!(clearance>=0)){outside++;errors[o.name]=(errors[o.name]||0)+1}
   }
  })
 }
 return {total,outside,marginMM:Math.round(minimum*10000)/10,errors}
}
