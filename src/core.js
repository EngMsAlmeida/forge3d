import * as T from 'three'
import obj from '../tests/base.obj'
export const V=T.Vector3
const xyz=[],uv=[],ix=[],keys=new Map(),ids=[],pos=[],tc=[]
for(let l of obj.split('g helper-tights')[0].split('\n')){
 let [t,...a]=l.trim().split(/\s+/)
 if(t==='v')xyz.push(a.map(Number))
 if(t==='vt')uv.push(a.map(Number))
 if(t==='f'){
 let f=a.map(key=>{
 if(!keys.has(key)){let [i,j]=key.split('/').map(Number);keys.set(key,ids.length);ids.push(i);pos.push(...xyz[i-1]);tc.push(...uv[j-1].slice(0,2))}
 return keys.get(key)})
 for(let i=2;i<f.length;i++)ix.push(f[0],f[i-1],f[i])
 }
}
export const defaults={altura:175,ombros:100,quadril:100,cintura:100,volume:100,abdômen:100,pernas:100,braços:100,cabeça:100,mandíbula:100,nariz:100,pés:100}
const bell=x=>Math.exp(-x*x),sat=x=>Math.min(1,Math.max(0,x))
export function deform(p,x,y,z){
 let s=p.altura/1665.89,d=k=>p[k]/100-1,a=Math.abs(x),head=sat(y-5.65),arm=sat((a-1.65)*2)*sat(y+.2),leg=sat(-y/2),foot=sat(-y-6.5)
 let width=1+d('ombros')*Math.max(arm,bell((y-4.7)/1.1))*(1-head)+d('quadril')*bell((y+.55)/1.7)+d('cintura')*bell((y-2)/1.2)*(1-arm)+d('volume')*(1-head)*.55
 let h=d('cabeça')*head,j=d('mandíbula')*bell((y-6.65)/.31),r=d('braços')*arm
 return new V(s*x*(width+h+j+r*.6),s*(y+8.1676+d('pernas')*Math.min(8.1676,y+8.1676)+h*(y-6.2)+r*(y-5)),s*(z*(1+d('volume')*(1-head)+foot*d('pés')+r)+h*(z-.6)+d('abdômen')*bell((y-1.5)/1.2)*sat(z)*(1-arm)+d('nariz')*bell(x/.18)*bell((y-7)/.21)*sat(z-1)))
}
export function geometry(points,uv,index){
 let g=new T.BufferGeometry()
 g.setFromPoints(points);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g
}
export function body(p){
 let g=geometry(ids.map(i=>deform(p,...xyz[i-1])),tc,ix),n=g.attributes.normal,sums=[]
 ids.forEach((id,i)=>(sums[id]??=new V()).add(new V().fromBufferAttribute(n,i)))
 ids.forEach((id,i)=>n.setXYZ(i,...sums[id].normalize().toArray()))
 return g
}
export function validate(root){
 let tris=0,vertices=0,bad=0,flat=0,maps=0,missing=0,skins=0
 root.traverseVisible(o=>{
 if(!o.isMesh)return
 let g=o.geometry,{position:p,normal,uv,skinWeight:w}=g.attributes,idx=g.index?.array??Array.from({length:p.count},(_,i)=>i)
 vertices+=p.count;tris+=idx.length/3
 if(o.material.map?.image)maps++
 if(!uv||!normal)missing++
 if(w)skins++
 for(let i=0;i<p.count;i++){
 if(!Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)+(uv?uv.getX(i)+uv.getY(i):0)+(normal?normal.getX(i)+normal.getY(i)+normal.getZ(i):0)))bad++
 if(w&&Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)>.001)bad++
 }
 for(let i=0;i<idx.length;i+=3){
 let [a,b,c]=[0,1,2].map(j=>{if(!(idx[i+j]<p.count))bad++;return new V().fromBufferAttribute(p,idx[i+j])})
 if(b.sub(a).cross(c.sub(a)).lengthSq()<1e-20)flat++
 }
 })
 if(!tris||bad)throw Error('Malha vazia ou dados inválidos: '+bad)
 return {tris,vertices,flat,maps,missing,skins}
}
