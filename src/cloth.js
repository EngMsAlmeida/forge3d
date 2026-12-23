import {geometry,V} from './core'
export function garment(pattern,seams,top,scale,stiff,fit,saved){
 const N=24,M=26,row=N+1,size=row*(M+1),pts=[],uv=[],ix=[],links=[],pins=[]
 function link(a,b,k=stiff,len=pts[a].distanceTo(pts[b])){links.push([a,b,k,len])}
 for(let side=0;side<2;side++)for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
 let v=j/M,u=i/N,t=(u-.5)*Math.PI,profile=pattern[side],w=0
 for(let k=0;k<profile.length;k++)w+=profile[k]*Math.max(0,1-Math.abs(v*(profile.length-1)-k))
 let a=pts.length,r=w/Math.PI/1000
 pts.push(new V(Math.sin(t)*r,top-v*scale,Math.cos(t)*r*.8*(side?-1:1)+.025+(side?-.012:.012)))
 uv.push(u,1-v)
 if(!j)pins.push(a);else link(a,a-j*row,.68)
 if(i)link(a,a-1)
 if(j)link(a,a-row)
 if(i&&j){
 let f=[a-row-1,a-1,a,a-row-1,a,a-row];ix.push(...(side?f.reverse():f))
 link(a,a-row-1,.35);link(a-1,a-row,.35)
 }
 if(side&&((!i&&seams[0])||(i===N&&seams[1])))link(a,a-size,.94,0)
 }
 pts.forEach((v,i)=>{
  if(saved?.length===pts.length*3)v.fromArray(saved,i*3)
  if(fit)fit(v)
 })
 let g=geometry(pts,uv,ix),old=pts.map(v=>v.clone()),fixed=new Set(pins),delta=new V()
 function step(gravity,rx,rz,pelvis=.9){
 pts.forEach((v,i)=>{if(fixed.has(i))return;delta.subVectors(v,old[i]).multiplyScalar(.97);old[i].copy(v);v.add(delta);v.y-=gravity/14400})
 for(let iter=0;iter<5;iter++){
 for(let [a,b,k,l] of links){
 let d=delta.subVectors(pts[b],pts[a]).length()
 if(d<1e-8)continue
 delta.multiplyScalar(.5*k*(1-l/d))
 if(!fixed.has(a))pts[a].add(delta)
 if(!fixed.has(b))pts[b].sub(delta)
 }
 for(let v of pts){
 if(fit){fit(v);continue}
 let taper=1-.30*Math.min(1,Math.max(0,(v.y-pelvis)/.14));let q=Math.hypot(v.x/rx,(v.z-.025)/rz)/taper
 if(q<1&&q>0){v.x/=q;v.z=.025+(v.z-.025)/q}
 }
 }
 if(pts.some(v=>!Number.isFinite(v.y)))throw Error('Simulação instável')
 g.setFromPoints(pts);g.computeVertexNormals();g.computeBoundingSphere()
 }
 return {g,step}
}


