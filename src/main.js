import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js'
import {OBJExporter} from 'three/addons/exporters/OBJExporter.js'
import {body,defaults,validate,deform,V} from './core'
import {garment} from './cloth'
import {depth} from './depth'
const test=location.search==='?test',send=(k,v)=>chrome.webview.postMessage(k+'|'+v),$=s=>document.querySelector(s),wait=t=>new Promise(r=>setTimeout(r,t))
document.body.innerHTML=`<header><svg viewBox="0 0 36 36" fill="#ffaa4b"><path d="M2 3H35L29 11H10V17H25L19 25H10V34L2 28Z"/></svg><strong>FORGE <span>3D</span></strong><nav></nav><button id="new">Novo</button><button id="open">Abrir</button><button id="save" class="primary">Salvar</button></header>
<main><aside id="left"></aside><article><div class="tools"></div><small id="help"></small><div id="badge"></div></article><aside id="right"></aside></main>
<footer><b>● LOCAL</b><span id="status">Pronto</span><span id="stats"></span>CHARACTER STUDIO &nbsp; / &nbsp; 0.1</footer>`
let right=$('#right'),left=$('#left'),view=$('article'),status=t=>$('#status').textContent=t
function fail(e){status('Erro · '+(e.message||e));if(test)send('error',e+' '+e.stack)}
window.onerror=(m,u,l,c,e)=>fail(e||m);window.onunhandledrejection=e=>fail(e.reason)
function el(parent,tag,text,cls=''){let a=document.createElement(tag);parent.append(a);a.className=cls;if(text!=null)a.textContent=text;return a}
const row=(par=right)=>el(par,'div','','row'),h=(t,p=right)=>el(p,'h3',t),note=(t,p=right)=>el(p,'p',t),
btn=(p,t,f,c='')=>{let b=el(p,'button',t,c);b.onclick=f;return b},
select=(p,a,v,f)=>{let s=el(p,'select');a.forEach(x=>s.add(new Option(x,x)));s.value=v;s.onchange=()=>f(s.value);return s},
field=(p,t,type,v,f)=>{let l=el(p,'label',t),i=el(l,'input');i.type=type;if(type==='checkbox')i.checked=v;else i.value=v;i.oninput=()=>f(type==='checkbox'?i.checked:i.value);return i},
range=(t,a,b,v,f,p=right,step=1)=>{let o=el(el(p,'label',t),'output',v),i=el(p,'input');Object.assign(i,{type:'range',min:a,max:b,step,value:v});i.oninput=()=>{o.textContent=i.value;f(+i.value)};return i}
const pick=(accept,f)=>{let i=document.createElement('input');i.type='file';i.accept=accept;i.onchange=()=>{if(i.files[0])f(i.files[0])};i.click()},
dataURL=b=>new Promise((r,j)=>{let f=new FileReader();f.onload=()=>r(f.result);f.onerror=j;f.readAsDataURL(b)}),
loadImage=async url=>{if(!/^data:image\/(png|webp|jpeg);/i.test(url))throw Error('Imagem incompatível');let i=new Image();i.src=url;await i.decode();return i},
download=async(name,data)=>{let b=data instanceof Blob?data:new Blob([data]);if(window.showSaveFilePicker&&!test){try{let f=await showSaveFilePicker({suggestedName:name}),w=await f.createWritable();await w.write(b);await w.close();status('Salvo · '+f.name);return}catch(e){if(e.name==='AbortError')return;if(e.name!=='SecurityError')throw e}}
let a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(b);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),canvas=renderer.domElement
renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));view.append(canvas)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.01,100),orbit=new OrbitControls(camera,canvas),root=new T.Group(),grid=new T.GridHelper(8,80,0x71757a,0x515459)
grid.material.transparent=true;grid.material.opacity=.42
scene.add(root,grid,new T.HemisphereLight(0xfffaff,0xb3c6f8,1.35))
const key=new T.DirectionalLight(0xffecd5,2.2),rim=new T.DirectionalLight(0xc1e3ff,3.1)
key.position.set(3,5,4);rim.position.set(-3,3,-3);scene.add(key,rim)
let size=()=>{renderer.setSize(view.clientWidth,view.clientHeight);camera.aspect=view.clientWidth/view.clientHeight;camera.updateProjectionMatrix()}
new ResizeObserver(size).observe(view);size()
let mode='Material',workspace='Corpo',chosen='Corpo',project,parts={},skin,cloth,playing=false,sim=false,helper,history=[],redo=[],layers=[],active=0,ref,stamp
function frame(x=0,z=1,o=root){
 let box=new T.Box3().setFromObject(o),v=box.getSize(new V())
 box.getCenter(orbit.target)
 camera.position.copy(orbit.target).add(new V(x,.025,z).normalize().multiplyScalar(Math.max(v.y,v.x/camera.aspect,v.z,.1)*2.13))
 orbit.update()
}
function dispose(o){if(!o)return;o.removeFromParent();o.traverse(m=>{m.geometry?.dispose();if(m.material&&m.material!==mat){if(m.material.map!==tex)m.material.map?.dispose();m.material.dispose?.()}})}
function put(name,o){
 dispose(parts[name]);delete parts[name]
 if(o){o.name=name;parts[name]=o;root.add(o);o.visible=!project.hidden.includes(name)}
}
const atlas=document.createElement('canvas'),ctx=atlas.getContext('2d'),tex=new T.CanvasTexture(atlas),mat=new T.MeshStandardMaterial({map:tex})
tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
const fresh=()=>({forge:1,p:{...defaults},base:'#a2afbf',rough:.62,metal:.14,hidden:[],refs:{},items:[],resolution:1024})
function makeBody(){
 let p=project.p
 skin=new T.Mesh(body(p),mat);put('Corpo',skin)
 let eyes=new T.Group()
 for(let sign of [-1,1]){
 let eye=new T.Mesh(new T.SphereGeometry(.012*p.altura/175,24,16),new T.MeshStandardMaterial({color:0xe4e8e9}))
 eye.position.copy(deform(p,sign*.31,7.28,1.25))
 let iris=new T.Mesh(new T.SphereGeometry(.006*p.altura/175),new T.MeshStandardMaterial({color:0x233443}))
 iris.position.z=.008*p.altura/175;eye.add(iris);eyes.add(eye)
 }
 put('Olhos',eyes)
 rigBody()
}
function layer(name){let c=document.createElement('canvas');c.width=c.height=project.resolution;return {name,c,alpha:100,on:true,blend:'source-over'}}
function mix(){
 ctx.fillStyle=project.base;ctx.fillRect(0,0,atlas.width,atlas.height)
 for(let l of layers)if(l.on){ctx.globalAlpha=l.alpha/100;ctx.globalCompositeOperation=l.blend;ctx.drawImage(l.c,0,0)}
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';tex.needsUpdate=true
 mat.roughness=project.rough;mat.metalness=project.metal;uvView()
}
function save(){return JSON.stringify({...project,layers:layers.map(({c,...l})=>({...l,url:c.toDataURL()}))})}
async function load(data){
 let p=JSON.parse(data)
 if(p.forge!==1||![512,1024,2048,4096].includes(p.resolution)||!Object.keys(defaults).every(k=>Number.isFinite(p.p?.[k])&&p.p[k]>0&&p.p[k]<300)||!Array.isArray(p.items)||!Array.isArray(p.hidden))throw Error('Projeto .forge inválido')
 let imgs=await Promise.all((p.layers||[]).map(l=>loadImage(l.url)))
 let models=await Promise.all(p.items.map(decodeItem))
 Object.keys(parts).forEach(k=>put(k));playing=sim=false;project=p;chosen='Corpo';ref=Object.keys(p.refs)[0]||'Frente'
 atlas.width=atlas.height=p.resolution
 layers=imgs.map((img,i)=>{let {url,...meta}=p.layers[i],l=Object.assign(layer(meta.name),meta);l.c.getContext('2d').drawImage(img,0,0);return l})
 delete p.layers;if(!layers.length)layers.push(layer('Pintura 01'));active=layers.length-1;history=[];redo=[]
 mix();makeBody();recloth();models.forEach((m,i)=>install(m,p.items[i]))
 ui('Corpo');frame();status('Projeto carregado')
}
$('#new').onclick=()=>{if(confirm('Começar novo projeto? Salve as alterações antes de continuar.'))load(JSON.stringify(fresh()))}
$('#open').onclick=()=>pick('.forge',async f=>load(await f.text()))
$('#save').onclick=()=>download('Personagem.forge',save())
document.onkeydown=e=>{if(e.ctrlKey){let b={s:'#save',o:'#open'}[e.key];if(b){e.preventDefault();$(b).click()}if(e.key==='z')undo();if(e.key==='y')undo(true)}else if(e.key==='f')frame()}
setInterval(()=>{if(!test&&project)try{localStorage.setItem('auto',save())}catch{status('Projeto grande para recuperação automática. Salve em disco.')}},45000)
function tree(){
 left.replaceChildren();h('Cena',left)
 for(let [name,o] of Object.entries(parts)){
 let line=el(left,'div','','item'),i=el(line,'input');i.type='checkbox';i.checked=o.visible;i.onchange=()=>{o.visible=i.checked;project.hidden=Object.keys(parts).filter(k=>!parts[k].visible);stats()}
 btn(line,name,()=>{chosen=name;ui(name==='Roupa'?'Moda':name==='Corpo'||name==='Olhos'?'Corpo':'Acessórios')},chosen===name?'active':'')
 }
 h('Visualização',left);field(left,'Grade','checkbox',grid.visible,v=>grid.visible=v)
 range('Luz principal',0,5,key.intensity,v=>key.intensity=v,left,.1)
 h('Projeto',left)
 btn(row(left),'Salvar como…',$('#save').onclick)
 if(localStorage.getItem('auto'))btn(row(left),'Recuperar cópia',()=>load(localStorage.getItem('auto')))
 note('Escala em metros · Y para cima',left)
 stats()
}
function stats(){let n=0;root.traverseVisible(o=>{if(o.isMesh)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});$('#stats').textContent=Math.round(n).toLocaleString('pt-BR')+' TRI  /  '+atlas.width+' PX'}
function tools(){
 let t=$('.tools');t.replaceChildren()
 select(t,['Material','Arame','Normais','Sólido'],mode,v=>mode=v)
 for(let [t1,x,z] of [['Frente',0,1],['Lado',1,0],['Costas',0,-1]])btn(t,t1,()=>frame(x,z))
 btn(t,'Focar',()=>frame(0,1,parts[chosen]))
 $('#help').textContent=workspace==='Textura'?'Pinte com o botão esquerdo   ·   Alt + arraste para girar':'Arraste para girar   ·   Roda para zoom   ·   Direito para mover'
}
function anatomy(){
 h('Base HM08  /  Neutra')
 let r=row()
 btn(r,'Restaurar',()=>{project.p={...defaults};makeBody();ui();frame()})
 btn(r,'Rosto',()=>{orbit.target.copy(deform(project.p,0,7.2,.6));camera.position.copy(orbit.target).add(new V(0,0,.7));orbit.update()})
 for(let k in defaults){
 if(k==='cabeça')h('Cabeça e extremidades')
 let height=k==='altura'
 range(k[0].toUpperCase()+k.slice(1)+(height?' base · cm':' · %'),height?140:70,height?215:135,project.p[k],v=>{project.p[k]=v;makeBody()})
 }
}
function ui(tab=workspace){
 workspace=tab;let nav=$('nav');nav.replaceChildren()
 let pages={Criar:create,Corpo:anatomy,Textura:paint,Moda:fashion,Acessórios:equipment,Movimento:motion,Exportar:exportPage}
 for(let k in pages)btn(nav,k,()=>ui(k),workspace===k?'active':'')
 right.replaceChildren();el(right,'h2',workspace);tree();tools();pages[workspace]()
}
const parse=async b=>(await new GLTFLoader().setCrossOrigin('anonymous').parseAsync(b,'')).scene
async function binary(o,binary=true){
 let report=validate(o)
 let file=await new GLTFExporter().parseAsync(o,{binary,onlyVisible:true,animations:clips(o)})
 if(binary){let check=await parse(file),r=validate(check);dispose(check);if(r.tris!==report.tris||r.maps<report.maps)throw Error('Falha na validação do GLB');status('GLB verificado · '+r.tris+' triângulos · '+r.maps+' mapas')}
 return file
}
function exportPage(){
 let r=row(),target='Visíveis',list=['Visíveis',...Object.keys(parts).filter(k=>parts[k].visible)]
 select(r,list,target,v=>{target=v;update()})
 let obj=()=>parts[target]||root
 let m=note('');m.id='metric'
 function update(){try{let a=validate(obj());m.innerText=a.vertices+' vértices\n'+a.tris+' triângulos\n'+a.maps+' mapas de cor\n'+a.skins+' malhas com pesos\n'+a.flat+' faces degeneradas\n'+a.missing+' sem UV ou normais'}catch(e){m.textContent=e.message}}
 update()
 btn(row(),'Exportar GLB',async()=>download(target+'.glb',await binary(obj())),'primary')
 btn(row(),'glTF incorporado',async()=>download(target+'.gltf',JSON.stringify(await binary(obj(),false))))
 btn(row(),'OBJ · geometria',()=>download(target+'.obj',new OBJExporter().parse(obj())))
 btn(row(),'Cor corporal · PNG',()=>atlas.toBlob(b=>download('Cor.png',b)))
 note('O GLB passa por reimportação em memória. Confira encaixes e deformações no destino.')
}
const wire=new T.MeshBasicMaterial({wireframe:true,color:0xffb560}),norm=new T.MeshNormalMaterial(),solid=new T.MeshStandardMaterial()
function render(now){
 requestAnimationFrame(render);tick(now)
 scene.overrideMaterial=({'Arame':wire,'Normais':norm,'Sólido':solid})[mode]||null
 renderer.render(scene,camera)
}
requestAnimationFrame(render)
function create(){}function paint(){}function fashion(){}function equipment(){}function motion(){}function rigBody(){}function recloth(){}function tick(){}function clips(){return []}function uvView(){}function undo(){}function decodeItem(){}function install(){}
async function check(){
 await wait(900);send('shot','body');await wait(450)
 project.p.ombros=120;makeBody()
 let saved=save();await load(saved);if(project.p.ombros!==120)throw Error('persistência')
 let b=await binary(root);send('done',JSON.stringify(validate(await parse(b))))
}
load(JSON.stringify(fresh())).then(()=>test&&check()).catch(fail)
