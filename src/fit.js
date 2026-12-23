import {body,defaults} from './core'
export const poseJob={cancel:null}

async function detect(canvas,device){
 const worker=new Worker('pose-worker.js')
 let timer
 try{
  let image=await createImageBitmap(canvas)
  return await new Promise((resolve,reject)=>{
   timer=setTimeout(()=>reject(Error('Tempo de inferência excedido')),25000)
   poseJob.cancel=()=>reject(new DOMException('Geração cancelada','AbortError'))
   worker.onmessage=e=>e.data.error?reject(Error(e.data.error)):resolve(e.data)
   worker.onerror=e=>reject(Error(e.message))
   worker.postMessage({image,device},[image])
  })
 }finally{worker.terminate();clearTimeout(timer);poseJob.cancel=null}
}

const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const mix=(a,b,t)=>a+(b-a)*t

// Pixels in the segmentation mask are measured relative to torso length.
export async function estimate(image,base,device='GPU'){
 const start=performance.now()
 const c=document.createElement('canvas'),f=Math.min(1,1024/Math.max(image.naturalWidth,image.naturalHeight))
 c.width=Math.round(image.naturalWidth*f);c.height=Math.round(image.naturalHeight*f)
 const w=c.width,h=c.height,ctx=c.getContext('2d')
 ctx.drawImage(image,0,0,w,h)
 let result
 try{
  result=await detect(c,device)
 }catch(e){
  if(e.name==='AbortError')throw e
  if(device==='GPU'){result=await detect(c,'CPU');device='CPU'}
  else throw Error('Falha no modelo de pose. Confira pose.task e wasm. '+e.message)
 }
  if(result.landmarks.length!==1)throw Error('Use uma imagem com uma única pessoa em pé, da cabeça aos pés.')
  let points=result.landmarks[0].map(p=>({x:p.x*w,y:p.y*h,v:p.visibility}))
  let {mask,pixels}=result
  let at=(x,y)=>x>=0&&x<w&&y>=0&&y<h?pixels[Math.floor(y*mask.height/h)*mask.width+Math.floor(x*mask.width/w)]:0
  let [ls,rs,le,re,lw,rw]=points.slice(11,17),[lh,rh,lk,rk,la,ra]=points.slice(23,29)
  const S=mid(ls,rs),H=mid(lh,rh),A=mid(la,ra),L=length(S,H)
  if([ls,rs,lh,rh,lk,rk,la,ra].some(p=>p.v<.45||p.x<0||p.y<0||p.x>=w||p.y>=h)||L<h*.14||A.y-H.y<L*.85||Math.abs(S.x-H.x)>L*.4||Math.abs(ls.x-rs.x)<L*.44||ls.x<rs.x)
    throw Error('Pose insuficiente. Use vista frontal, sem cortes, com braços afastados e pernas visíveis.')
  function span(center){
   let {x,y}=center
   if(at(x,y)<.45)return 0
   let a=x,b=x
   while(a>0&&at(a,y)>.5)a--
   while(b<w&&at(b,y)>.5)b++
   return b-a
  }
  let width=t=>[-.025,0,.025].map(delta=>span({x:mix(S.x,H.x,t+delta),y:mix(S.y,H.y,t+delta)})).sort((a,b)=>a-b)[1]
  let waist=mask?width(.62):0,hips=mask?width(.97):length(lh,rh)*1.65,chest=mask?width(.27):0
  if(mask&&(!waist||!hips||!chest))throw Error('Silhueta interrompida. Tente uma foto com mais contraste.')
  const raw={
   ombros:length(ls,rs)/L/.73,
   cintura:waist/L/.62,quadril:hips/L/.76,
   pernas:(length(lh,lk)+length(lk,la)+length(rh,rk)+length(rk,ra))/(2*L*1.58),
   braços:(length(ls,le)+length(le,lw)+length(rs,re)+length(re,rw))/(2*L*1.13),
   cabeça:(mask?span(points[0]):length(points[7],points[8])*1.22)/L/.35,
   tórax:chest/L/.73
  }
  let params={...defaults,...base}
  for(let [k,v] of Object.entries(raw)){
   if(k==='braços'&&[le,re,lw,rw].some(p=>p.v<.5))continue
   if(Number.isFinite(v)&&v>0)params[k]=Math.round(clamp(100+(v-1)*68,78,124))
  }
  return {params,device,adapter:device==='GPU'?result.adapter:'CPU',segmented:!!mask,seconds:(performance.now()-start)/1000,points,at,w,h,colors:ctx.getImageData(0,0,w,h).data}
}

// Project the visible surface into the existing UV layout, preserving separate paint layers.
export function projectPhoto(fit,target){
 const {params,points,colors,at,w,h}=fit
 const geo=body(params),{position:p,normal:n,uv}=geo.attributes
 const c=target.getContext('2d'),N=target.width,out=c.createImageData(N,N)
 const shoulder=mid(points[11],points[12]),hip=mid(points[23],points[24])
 const scale=(hip.y-shoulder.y)/4.85,s=params.altura/1665.89
 const coords=[]
 for(let i=0;i<p.count;i++){
  let x=p.getX(i)/s,y=p.getY(i)/s-8.1676*params.pernas/100,side=x>0?0:1
  let xx=mix(shoulder.x,hip.x,clamp(1-y/4.85,0,1))+x*scale
  let yy=hip.y-y*scale
  if(y>5.9){
   xx=points[0].x+x*scale;yy=points[0].y-(y-7.05)*scale
  }else if(Math.abs(x)>2.3&&y>0){
   let t=clamp((5-y)/3.1,0,1),a=points[11+side],b=points[15+side]
   xx=mix(a.x,b.x,t);yy=mix(a.y,b.y,t)+(Math.abs(x)-1.9-t*2.5)*scale
  }else if(y<0){
   let t=clamp(-y/(7.45*params.pernas/100),0,1)
   xx=mix(points[23+side].x,points[27+side].x,t)+(x-Math.sign(x)*mix(1.05,2.2,t))*scale
   yy=mix(hip.y,points[27+side].y,t)
  }
  coords.push({u:uv.getX(i)*N,v:(1-uv.getY(i))*N,x:xx,y:yy,z:n.getZ(i)})
 }
 const idx=geo.index.array
 let painted=0
 for(let i=0;i<idx.length;i+=3){
  let a=coords[idx[i]],b=coords[idx[i+1]],d=coords[idx[i+2]]
  let den=(b.v-d.v)*(a.u-d.u)+(d.u-b.u)*(a.v-d.v)
  if(Math.abs(den)<1e-6)continue
  for(let y=Math.max(0,Math.floor(Math.min(a.v,b.v,d.v)));y<Math.min(N,Math.ceil(Math.max(a.v,b.v,d.v)));y++)
  for(let x=Math.max(0,Math.floor(Math.min(a.u,b.u,d.u)));x<Math.min(N,Math.ceil(Math.max(a.u,b.u,d.u)));x++){
   let t=((b.v-d.v)*(x+.5-d.u)+(d.u-b.u)*(y+.5-d.v))/den,r=((d.v-a.v)*(x+.5-d.u)+(a.u-d.u)*(y+.5-d.v))/den,q=1-t-r
   if(Math.min(t,r,q)<0)continue
   let z=a.z*t+b.z*r+d.z*q,X=Math.floor(a.x*t+b.x*r+d.x*q),Y=Math.floor(a.y*t+b.y*r+d.y*q)
   if(z<=.06||X<0||X>=w||Y<0||Y>=h||at(X,Y)<.7)continue
   let k=4*(y*N+x),j=4*(Y*w+X)
   out.data[k]=colors[j];out.data[k+1]=colors[j+1];out.data[k+2]=colors[j+2];out.data[k+3]=Math.round(255*Math.min(1,z*2))
   painted++
  }
 }
 geo.dispose();c.putImageData(out,0,0)
 return painted
}
