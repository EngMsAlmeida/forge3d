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
let brush={color:'#ea6426',size:22,opacity:100,hard:70,flow:85,angle:0,tool:'Pincel'},drawing=false,last=null,showUV=true
function backup(stack=history){let c=layers[active].c;stack.push({active,pixels:c.getContext('2d').getImageData(0,0,c.width,c.height)});if(stack.length>Math.min(24,Math.max(1,Math.floor(64e6/(c.width*c.width*4)))))stack.shift()}
function undo(reverse=false){let s=(reverse?redo:history).pop();if(!s)return;active=s.active;backup(reverse?history:redo);layers[active].c.getContext('2d').putImageData(s.pixels,0,0);mix();ui()}
function mutate(f){history=[];redo=[];f();mix();ui()}
function uvView(){
 let c=$('#uv');if(!c||!skin)return
 let x=c.getContext('2d'),w=c.width;x.drawImage(atlas,0,0,w,w)
 if(!showUV)return
 let g=skin.geometry,u=g.attributes.uv
 x.beginPath()
 g.index.array.forEach((i,k)=>x[k%3?'lineTo':'moveTo'](u.getX(i)*w,(1-u.getY(i))*w))
 x.strokeStyle='#0e162358';x.lineWidth=.42;x.stroke()
}
function paint(){
 h('Superfície · UV')
 let c=el(right,'canvas');c.width=c.height=600;c.id='uv';c.onpointerdown=e=>start(e,c);c.onpointermove=e=>move(e,c)
 uvView()
 let r=row();btn(r,showUV?'Ocultar UV':'Ver UV',()=>{showUV=!showUV;ui()})
 btn(r,'PNG',()=>atlas.toBlob(b=>download('Pele.png',b)))
 field(right,'Cor de base','color',project.base,v=>{project.base=v;mix()})
 r=row();select(r,['Pincel','Borracha','Conta-gotas','Decalque'],brush.tool,v=>{brush.tool=v;ui()})
 field(r,'','color',brush.color,v=>brush.color=v)
 range('Diâmetro · px',1,brush.tool==='Decalque'?atlas.width:240,brush.size,v=>brush.size=v)
 range('Opacidade',1,100,brush.opacity,v=>brush.opacity=v)
 if(brush.tool==='Decalque'){
 range('Rotação · graus',-180,180,brush.angle,v=>brush.angle=v)
 note(stamp?'Clique para aplicar a imagem.':'Importe uma imagem para usar como decalque.')
 }else{
 range('Dureza',0,100,brush.hard,v=>brush.hard=v)
 range('Fluxo',1,100,brush.flow,v=>brush.flow=v)
 }
 btn(row(),'Importar decalque',()=>pick('image/png,image/webp,image/jpeg',async f=>{stamp=await loadImage(await dataURL(f));brush.tool='Decalque';brush.size=128;ui()}))
 r=row();btn(r,'Desfazer',()=>undo());btn(r,'Refazer',()=>undo(true))
 h('Camadas')
 layers.forEach((l,i)=>{
 let a=el(right,'div','','item')
 field(a,'','checkbox',l.on,v=>{l.on=v;mix()});btn(a,l.name,()=>{active=i;ui()},active===i?'active':'')
 })
 let l=layers[active];r=row()
 btn(r,'Nova',()=>mutate(()=>active=layers.push(layer('Arte '+(layers.length+1)))-1))
 btn(r,'Copiar',()=>mutate(()=>{let n=layer(l.name+' +');n.c.getContext('2d').drawImage(l.c,0,0);active=layers.push(n)-1}))
 if(layers.length>1)btn(r,'Excluir',()=>mutate(()=>{layers.splice(active,1);active=0}))
 field(right,'Nome','text',l.name,v=>l.name=v).onchange=()=>ui()
 range('Opacidade da camada',0,100,l.alpha,v=>{l.alpha=v;mix()})
 r=row();let blends={'Normal':'source-over','Multiplicar':'multiply','Tela':'screen','Sobrepor':'overlay'}
 select(r,Object.keys(blends),Object.keys(blends).find(k=>blends[k]===l.blend),v=>{l.blend=blends[v];mix()})
 btn(r,'Ao topo',()=>mutate(()=>{layers.splice(active,1);active=layers.push(l)-1}))
 btn(row(),'Preencher camada',()=>{backup();redo=[];let x=l.c.getContext('2d');x.fillStyle=brush.color;x.fillRect(0,0,atlas.width,atlas.height);mix()})
 h('Material corporal')
 range('Rugosidade',0,1,project.rough,v=>{project.rough=v;mix()},right,.01)
 range('Metalizado',0,1,project.metal,v=>{project.metal=v;mix()},right,.01)
 h('Resolução')
 select(row(),[512,1024,2048,4096],project.resolution,v=>{
 if(!confirm('Reamostrar camadas e limpar histórico de pincel?'))return ui()
 mutate(()=>{atlas.width=atlas.height=project.resolution=+v;layers.forEach(l=>{let n=layer('').c;n.getContext('2d').drawImage(l.c,0,0,+v,+v);l.c=n});tex.dispose()})})
}
let ray=new T.Raycaster()
function point(e,c){
 let b=c.getBoundingClientRect(),u=(e.clientX-b.left)/b.width,v=(e.clientY-b.top)/b.height
 if(c===canvas){
 ray.setFromCamera({x:u*2-1,y:1-2*v},camera)
 if(!skin.visible)return
 let hit=ray.intersectObject(skin,false)[0];if(!hit)return
 u=hit.uv.x;v=1-hit.uv.y
 }
 return new T.Vector2(u*atlas.width,v*atlas.height)
}
function dab(p){
 let x=layers[active].c.getContext('2d'),r=brush.size/2
 x.save();x.translate(p.x,p.y);x.globalAlpha=brush.opacity/100
 if(brush.tool==='Decalque'){if(stamp){x.rotate(brush.angle*Math.PI/180);let h=r*stamp.height/stamp.width;x.drawImage(stamp,-r,-h,r*2,h*2)}}
 else{
 x.globalAlpha*=brush.flow/100
 if(brush.tool==='Borracha')x.globalCompositeOperation='destination-out'
 let g=x.createRadialGradient(0,0,r*brush.hard*.00999,0,0,r)
 g.addColorStop(0,brush.color);g.addColorStop(1,brush.color+'00');x.fillStyle=g;x.fillRect(-r,-r,2*r,2*r)
 }
 x.restore()
}
function start(e,c){
 if(e.button!==0||e.altKey)return
 let p=point(e,c)
 if(workspace!=='Textura'){
 if(c===canvas){let m=ray.intersectObject(root,true).find(i=>i.object.isMesh&&i.object.visible)?.object;while(m&&m.parent!==root)m=m.parent;if(m?.visible){chosen=m.name;tree()}}return
 }
 if(!p)return
 e.stopImmediatePropagation()
 if(brush.tool==='Conta-gotas'){brush.color='#'+[...ctx.getImageData(p.x,p.y,1,1).data].slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('');ui();return}
 if(!layers[active].on)return status('Ative a camada antes de pintar')
 if(brush.tool==='Decalque'&&!stamp)return status('Importe o decalque')
 backup();redo=[];last=p;dab(p);mix()
 if(brush.tool!=='Decalque'){drawing=c;c.setPointerCapture(e.pointerId)}
}
function move(e,c){
 if(drawing!==c)return
 let p=point(e,c);if(!p){last=null;return}
 let d=last?.distanceTo(p)||0,n=d>atlas.width*.08?1:Math.max(1,Math.ceil(d/Math.max(1,brush.size*.18)))
 for(let i=1;i<=n;i++)dab((last||p).clone().lerp(p,i/n))
 last=p;mix()
}
canvas.addEventListener('pointerdown',e=>start(e,canvas),true)
canvas.onpointermove=e=>move(e,canvas)
window.onpointerup=window.onpointercancel=()=>drawing=false
let busy=false
async function reference(f){let url=await dataURL(f);await loadImage(url);project.refs[ref]=url;ui('Criar')}
document.ondragover=e=>e.preventDefault();document.ondrop=e=>{e.preventDefault();let f=e.dataTransfer.files[0];if(f)reference(f)}
function create(){
 h('Referência principal')
 select(row(),['Frente','Costas','Esquerda','Direita','Perspectiva','Rosto','Detalhes'],ref,v=>{ref=v;ui()})
 btn(row(),'Adicionar imagem',()=>pick('image/png,image/jpeg,image/webp',reference))
 note('Arraste PNG, JPEG ou WebP para a janela.')
 if(project.refs[ref]){
 let img=el(right,'img');img.src=project.refs[ref]
 btn(row(),'Remover imagem',()=>{delete project.refs[ref];ui()})
 h('Profundidade por IA')
 btn(row(),busy?'Processando…':'Gerar relevo 3D',async()=>{
 if(busy)return
 busy=true;status('Calculando profundidade em CPU…')
 try{await img.decode();let src=project,piece=await relief(img);if(src===project)await addItem('Relevo',piece,'glb')}finally{busy=false}
 },'primary')
 }
 note('Uma vista por vez. O relevo mantém o fundo da foto e não reconstrói costas ou anatomia.')
 h('Motores locais')
 note('Three.js r180 · WebGL 2')
 note('Depth Anything V2 Small · ONNX Runtime 1.22 · CPU · 27 MB')
 btn(row(),'Verificar arquivos',async()=>{for(let f of ['depth.onnx','ort-wasm-simd-threaded.wasm']){let r=await fetch(f);if(!r.ok)throw Error('Ausente: '+f)}status('Pesos e runtime acessíveis')})
 note('Sem integração com Blender ou geração volumétrica.')
}
let seconds=0
async function relief(img){
 let z=await depth(img);seconds=z.seconds
 let map=new T.Texture(img);map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true
 let o=new T.Mesh(z.g,new T.MeshStandardMaterial({map,side:T.DoubleSide}));o.name='Relevo'
 status('Inferência · '+seconds.toFixed(2)+' s')
 let b=await binary(o);dispose(o);return dataURL(new Blob([b]))
}
async function decodeItem(d){
 if(!/^data:[^,]*;base64,/.test(d.url))throw Error('Recurso externo recusado')
 let b=await (await fetch(d.url)).arrayBuffer()
 if(d.type==='obj')return new OBJLoader().parse(new TextDecoder().decode(b))
 if(d.type==='box')return new T.Mesh(new T.BoxGeometry(.26,.31,.13),new T.MeshStandardMaterial({color:0xcb6430}))
 let o=await parse(b);validate(o);return o
}
function transform(o,d){o.position.fromArray(d.xyz);o.rotation.set(...d.rot.map(x=>x*Math.PI/180));o.scale.set(d.mirror?-d.scale:d.scale,d.scale,d.scale)
 if(d.color)o.traverse(n=>n.material?.color?.set(d.color))}
function install(m,d){let o=new T.Group();o.add(m);transform(o,d);put(d.name,o)}
async function addItem(title,url,type){
 let d={name:title+' '+(project.items.length+1),type,url,xyz:[0,1,-.21],rot:[0,0,0],scale:1}
 while(parts[d.name])d.name+=' +'
 if(type!=='box'&&title!=='Relevo')d.xyz=[0,0,0]
 let m=await decodeItem(d);validate(m);project.items.push(d);install(m,d);chosen=d.name;ui('Acessórios');frame()
}
function equipment(){
 btn(row(),'Importar GLB, glTF ou OBJ',()=>pick('.glb,.gltf,.obj',async f=>addItem('Modelo',await dataURL(f),f.name.toLowerCase().endsWith('.obj')?'obj':'glb')),'primary')
 btn(row(),'Adicionar mochila rígida',()=>addItem('Mochila','data:;base64,AA==','box'))
 note('Use arquivos incorporados. A mochila é uma caixa simples. Selecione o item na cena para ajustar.')
 let d=project.items.find(v=>v.name===chosen);if(!d)return
 let o=parts[d.name],apply=()=>transform(o,d)
 h(d.name)
 range('Escala',.001,4,d.scale,v=>{d.scale=v;apply()},right,.001)
 for(let k of ['xyz','rot'])for(let j=0;j<3;j++){
 let a=k==='xyz'
 range((a?'Posição · ':'Giro · ')+'XYZ'[j],a?-3:-180,a?3:180,d[k][j],v=>{d[k][j]=v;apply()},right,a?.005:1)
 }
 field(right,'Espelhar X','checkbox',d.mirror,v=>{d.mirror=v;apply()})
 field(right,'Cor','color',d.color||'#ffffff',v=>{d.color=v;apply()})
 btn(row(),'Duplicar',async()=>{let n=structuredClone(d);do n.name+=' +' ;while(parts[n.name]);let m=await decodeItem(n);project.items.push(n);install(m,n);chosen=n.name;ui()})
 btn(row(),'Remover',()=>{project.items.splice(project.items.indexOf(d),1);put(d.name);chosen='Corpo';ui()})
}
function fashion(){note('Indisponível')}function recloth(){}function motion(){note('Indisponível')}function rigBody(){}function clips(){return []}function tick(){}
async function check(){
 let report=[],shot=async k=>{await wait(550);send('shot',k);await wait(400)},assert=(b,t)=>{if(!b)throw Error(t);report.push(t)}
 await shot('body')
 let old=skin.geometry.attributes.position.array
 project.p.ombros=118;makeBody()
 assert(old.some((v,i)=>Math.abs(v-skin.geometry.attributes.position.array[i])>.001),'Deformação')
 ui('Textura');await wait(350)
 let box=canvas.getBoundingClientRect(),e={clientX:box.left+box.width*.5,clientY:box.top+box.height*.39},p=point(e,canvas)
 assert(!!p,'Raycast UV')
 layers.push(layer('Símbolo'));active=1;brush.size=50;dab(p);mix()
 let c=document.createElement('canvas');c.width=c.height=64;let x=c.getContext('2d');x.fillStyle='white';x.fillRect(20,6,24,52);x.fillRect(6,20,52,24)
 stamp=await loadImage(c.toDataURL());brush.tool='Decalque';brush.size=31;dab(p);project.metal=.31;mix()
 let saved=save();await load(saved);ui('Textura')
 assert(layers.length===2&&ctx.getImageData(p.x,p.y,1,1).data[2]===255&&mat.metalness===.31,'Camadas e decalque');await shot('paint')
 let b=await binary(root),o=await parse(b),image=o.getObjectByName('Corpo').material.map.image
 c.width=c.height=atlas.width;x.drawImage(image,0,0)
 assert([p.y,atlas.width-p.y].some(y=>x.getImageData(p.x,y,1,1).data[2]===255),'Pixel GLB')
 report.push(validate(o));send('forge',saved);send('glb',(await dataURL(new Blob([b]))).split(',')[1])
 ui('Criar');await wait(400)
 let img=await loadImage(canvas.toDataURL()),url=await relief(img)
 await addItem('Relevo',url,'glb')
 let a=parts[chosen];report.push({seconds,depth:validate(a)})
 send('ai',url.split(',')[1]);skin.visible=parts.Olhos.visible=false;frame(0,1,a);await shot('depth')
 put(chosen);project.items.pop();skin.visible=parts.Olhos.visible=true;chosen='Corpo';frame()
 send('done',JSON.stringify(report))
}
load(JSON.stringify(fresh())).then(()=>test&&check()).catch(fail)
