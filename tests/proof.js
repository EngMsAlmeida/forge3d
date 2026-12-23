import * as T from 'three'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {body,defaults,validate} from './core'
import {garment} from './cloth'
import {depth} from './depth'
async function proof(){
 let g=body(defaults),q=body({...defaults,ombros:125})
 let c=document.createElement('canvas');c.width=c.height=512
 let x=c.getContext('2d');x.fillStyle='orange';x.fillRect(90,130,200,210)
 let m=new T.Mesh(g,new T.MeshStandardMaterial({map:new T.CanvasTexture(c)}))
 let b=await new GLTFExporter().parseAsync(m,{binary:true})
 let report=[validate((await new GLTFLoader().parseAsync(b,'')).scene),g.attributes.position.array.some((v,i)=>Math.abs(v-q.attributes.position.array[i])>.01),x.getImageData(100,140,1,1).data[0]]
 let {g:f,step}=garment([[620,700],[620,700]],[true,true],1,.4,.8),y=f.attributes.position.getY(200)
 for(let i=0;i<30;i++)step(9.8,.18,.13)
 report.push(f.index.count/3,y,f.attributes.position.getY(200))
 try{let z=await depth(c);report.push(z.seconds,z.g.index.count/3)}catch(e){report.push(String(e))}
 chrome.webview.postMessage('done|'+JSON.stringify(report))
}
proof().catch(e=>chrome.webview.postMessage('error|'+e+' '+e.stack))
