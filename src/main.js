import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js'
import {OBJExporter} from 'three/addons/exporters/OBJExporter.js'
import {body,defaults,validate,deform,V} from './core'
import {garment} from './cloth'
import {depth,cancelDepth} from './depth'
import {estimate,projectPhoto,poseJob} from './fit'
import {profiles,shape} from './core'
import {organs,groups,catalog,settingsFor,reproductive} from './organs'
import {envelope,inspect} from './envelope'
import {stateFrom,step} from './game-state.mjs'
import {applyMotion,morphTracks} from './physiology'
import {anatomical,composition,defaultsFor,readSettings,structures,linkedOrgans,linkEyes,surfaceFit} from './layers'
const test=location.search==='?test',send=(k,v)=>chrome.webview.postMessage(k+'|'+v),$=s=>document.querySelector(s),wait=t=>new Promise(r=>setTimeout(r,t))
document.body.innerHTML=`<header><svg viewBox="0 0 36 36" fill="#ffaa4b"><path d="M2 3H35L29 11H10V17H25L19 25H10V34L2 28Z"/></svg><strong>FORGE <span>3D</span></strong><nav></nav><button id="new">Novo</button><button id="open">Abrir</button><button id="save" class="primary">Salvar</button></header>
<main><aside id="left"></aside><article><div class="tools"></div><small id="help"></small><div id="badge"></div></article><aside id="right"></aside></main>
<footer><b>● LOCAL</b><span id="status">Pronto</span><span id="stats"></span>CHARACTER STUDIO &nbsp; / &nbsp; 0.4</footer>`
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
download=async(name,data)=>{let b=data instanceof Blob?data:new Blob([data]);send('save',name+'|'+(await dataURL(b)).split(',')[1])}
let needsPose=location.search==='?setup'
if(!test)chrome.webview.addEventListener('message',e=>{
 if(e.data.startsWith('Modelo instalado')){needsPose=false;if(workspace==='Criar')ui()}
 status(e.data)
})
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true}),canvas=renderer.domElement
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
function dispose(o){if(!o)return;o.removeFromParent();o.traverse(m=>{if(m.skeleton&&(m===skin||m.skeleton!==skin?.skeleton))m.skeleton.dispose();m.geometry?.dispose();if(m.material&&m.material!==mat){if(m.material.map!==tex)m.material.map?.dispose();m.material.dispose?.()}})}
function put(name,o){
 dispose(parts[name]);delete parts[name]
 if(o){o.name=name;parts[name]=o;root.add(o);o.visible=!project.hidden.includes(name)}
}
const atlas=document.createElement('canvas'),ctx=atlas.getContext('2d'),tex=new T.CanvasTexture(atlas),mat=new T.MeshStandardMaterial({map:tex})
tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
const fresh=()=>({forge:1,p:{...profiles.Neutro},profile:'Neutro',base:'#a2afbf',rough:.62,metal:.14,hidden:[],refs:{},items:[],resolution:1024})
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
 rigBody()
 put('Olhos',project.stack.enabled?linkEyes(eyes,skin.skeleton):eyes)
 let built=project.stack.enabled?structures(p,project.stack,skin):{}
 for(let k of anatomical.slice(0,3))put(k,built[k])
 rebuildOrgans()
 if(parts.Roupa)recloth()
 if(workspace==='Anatomia')tree()
}
function rebuildOrgans(){
 let d=project.organs
 let shell=d?.enabled?envelope(skin):null
 put('Órgãos',d?.enabled?(project.stack.enabled?linkedOrgans(project.p,d,skin.skeleton,shell):organs(project.p,d,shell)):null)
 if(project.stack.enabled)applyMotion(parts,project.life,joints)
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
 if(!Object.hasOwn(profiles,p.profile))p.profile='Neutro'
 p.stack=readSettings(p.profile,p.stack)
 p.life=stateFrom(p.life)
 p.p={...shape,...p.p}
 if(!Object.keys(shape).every(k=>Number.isFinite(p.p[k])&&p.p[k]>=70&&p.p[k]<=135))throw Error('Proporções inválidas')
 if(p.organs&&(!Array.isArray(p.organs.hidden)||!Array.isArray(p.organs.scale)||!p.organs.scale.every(x=>Number.isFinite(x)&&x>=60&&x<=140)))throw Error('Órgãos inválidos')
 p.organs=settingsFor(p.profile,p.organs)
 if(p.forge!==1||![512,1024,2048,4096].includes(p.resolution)||!Object.keys(defaults).every(k=>Number.isFinite(p.p?.[k])&&p.p[k]>0&&p.p[k]<300)||!Array.isArray(p.items)||!Array.isArray(p.hidden))throw Error('Projeto .forge inválido')
 if(!p.refs||!p.items.every(d=>typeof d.name==='string'&&/^(Mochila|Modelo|Relevo) [0-9]+( \+)*$/.test(d.name)&&d.xyz?.length===3&&d.rot?.length===3&&[...d.xyz,...d.rot,d.scale].every(Number.isFinite))||!/^#[a-f0-9]{6}$/i.test(p.base)||!Number.isFinite(p.rough)||!Number.isFinite(p.metal))throw Error('Dados de projeto inválidos')
 if(p.dress?.print)await loadImage(p.dress.print)
 if(p.dress){
 let d=p.dress
 if(!Array.isArray(d.pattern)||d.pattern.length!==2||!d.pattern.every(a=>Array.isArray(a)&&a.length>=2&&a.length<=24&&a.every(w=>w>=300&&w<=1150))||!d.seams||![d.top,d.length,d.stiff,d.gravity,d.rough].every(Number.isFinite)||d.baked&&!d.baked.every(Number.isFinite))throw Error('Molde inválido')
 }
 let imgs=await Promise.all((p.layers||[]).map(l=>loadImage(l.url)))
 let models=await Promise.all(p.items.map(decodeItem))
 Object.keys(parts).forEach(k=>put(k));playing=sim=running=false;project=p;chosen='Corpo';ref=Object.keys(p.refs)[0]||'Frente'
 atlas.width=atlas.height=p.resolution
 layers=imgs.map((img,i)=>{let {url,...meta}=p.layers[i],l=Object.assign(layer(meta.name),{alpha:meta.alpha,on:meta.on,blend:meta.blend});l.c.getContext('2d').drawImage(img,0,0);return l})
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
 btn(line,name==='Corpo'?'Pele · corpo':name,()=>{chosen=name;if(anatomical.includes(name))project.stack.view=name;ui(anatomical.includes(name)?'Anatomia':name==='Roupa'?'Moda':name==='Corpo'||name==='Olhos'?'Corpo':'Acessórios')},chosen===name?'active':'')
 }
 h('Visualização',left);field(left,'Grade','checkbox',grid.visible,v=>grid.visible=v)
 range('Luz principal',0,5,key.intensity,v=>key.intensity=v,left,.1)
 h('Projeto',left)
 btn(row(left),'Salvar como…',$('#save').onclick)
 if(!test)btn(row(left),'Recuperar cópia',()=>localStorage.getItem('auto')?load(localStorage.getItem('auto')):status('Sem recuperação disponível'))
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
 h('Perfil corporal · HM08')
 profileSelect()
 let r=row()
 btn(r,'Restaurar',()=>changeProfile(project.profile,175))
 btn(r,'Rosto',()=>{orbit.target.copy(deform(project.p,0,7.2,.6));camera.position.copy(orbit.target).add(new V(0,0,.7));orbit.update()})
 let focus=project.profile==='Feminino'?['busto','pelve','glúteos','coxas']:project.profile==='Masculino'?['tórax','peitoral','pescoço','mandíbula']:[]
 for(let k of new Set([...focus,...Object.keys(defaults),...Object.keys(shape)])){
 if(k==='altura'&&focus.length)h('Proporções gerais')
 if(k==='cabeça')h('Cabeça e extremidades')
 let height=k==='altura'
 range(k[0].toUpperCase()+k.slice(1)+(height?' base · cm':' · %'),height?140:70,height?215:135,project.p[k],v=>{project.p[k]=v;makeBody()})
 }
}
function changeProfile(k,height=project.p.altura){
 if(project.profile!==k){
  project.organs.hidden=project.organs.hidden.filter(i=>!reproductive.includes(i)).concat(settingsFor(k).hidden)
 }
 project.profile=k;project.p={...profiles[k],altura:height}
 project.stack.values={...composition[k]};makeBody();ui();frame()
}
function profileSelect(){
 select(row(),Object.keys(profiles),project.profile,k=>changeProfile(k))
}
function enableStack(enabled){
 project.stack.enabled=enabled
 if(enabled){
  project.organs??={hidden:[],scale:groups.map(()=>100)}
  project.organs.enabled=true
  project.hidden=project.hidden.filter(k=>!anatomical.includes(k))
 }
 makeBody();ui()
}
function layerControls(){
 const s=project.stack
 field(right,'Anatomia por camadas','checkbox',s.enabled,enableStack)
 if(!s.enabled)return
 profileSelect()
 h('Inspeção · só na tela')
 const views=['Dividido','Ossos','Músculos','Órgãos','Gordura','Pele','Roupa']
 select(row(),views,s.view,v=>{s.view=v;ui()})
 if(s.view==='Dividido')range('Linha de corte',-100,100,s.cut,v=>s.cut=v)
 if(!['Pele','Roupa'].includes(s.view))range('Pele sobre as estruturas · %',0,100,s.opacity,v=>{s.opacity=v;setSurface()})
 h('Composição · '+project.profile)
 const labels={ossatura:'Espessura dos ossos',massa:'Massa muscular',braquial:'Músculo dos braços',pernas:'Músculo das pernas',adiposo:'Gordura geral',central:'Gordura abdominal',quadril:'Gordura no quadril',pele:'Espessura da pele'}
 let focus={Feminino:['quadril','pernas','adiposo'],Masculino:['braquial','massa','central'],Neutro:[]}
 for(let k of new Set([...focus[project.profile],...Object.keys(labels)])){
  range(labels[k]+' · %',60,150,s.values[k],v=>{s.values[k]=v;makeBody()})
 }
 btn(row(),'Restaurar composição',()=>{s.values={...composition[project.profile]};makeBody();ui()})
 if(project.dress)range('Folga da roupa · mm',0,35,s.clearance,v=>{s.clearance=v;recloth()})
 else note('Crie uma peça em Moda para testar o caimento.')
 note('Valores relativos ao modelo. As caixas da cena controlam a exportação. As vistas de inspeção só mudam a tela.')
}
let opacity=.18,systemFilter='Todos',running=false,rate=1
function internal(){
 const d=project.organs??={enabled:false,hidden:[],scale:groups.map(()=>100)}
 layerControls()
 h('Anatomia ilustrativa')
 field(right,'Incluir órgãos','checkbox',d.enabled,v=>{
  d.enabled=v;project.hidden=project.hidden.filter(k=>k!=='Órgãos')
  makeBody();ui()
 })
 note('Modelos estilizados para criação artística. Sem finalidade clínica. A transparência vale só nesta vista.')
 if(!d.enabled)return
 if(!project.stack.enabled)range('Opacidade do corpo',0,100,Math.round(opacity*100),v=>mat.opacity=opacity=v/100)
 btn(row(),'Focar tronco',()=>{orbit.target.copy(deform(project.p,0,2.88,0));camera.position.copy(orbit.target).add(new V(0,0,1.41));orbit.update()})
 select(row(),['Todos',...new Set(catalog.map(x=>x[2]))],systemFilter,s=>{systemFilter=s;ui()})
 btn(row(),'Isolar sistema',()=>{d.hidden=catalog.flatMap((entry,i)=>systemFilter==='Todos'||entry[2]===systemFilter?[]:[i]);rebuildOrgans();ui()})
 btn(row(),'Visibilidade do perfil',()=>{d.hidden=settingsFor(project.profile).hidden;rebuildOrgans();ui()})
 groups.forEach((name,i)=>{
  if(systemFilter!=='Todos'&&catalog[i][2]!==systemFilter)return
  field(right,name,'checkbox',!d.hidden.includes(i),v=>{parts['Órgãos'].children[i].visible=v;d.hidden=groups.map((_,j)=>j).filter(j=>!parts['Órgãos'].children[j].visible);stats()})
  let slider=range('Escala · %',60,140,d.scale[i],v=>d.scale[i]=v)
  slider.onchange=()=>{rebuildOrgans();tree()}
 })
}
function ui(tab=workspace){
 if(workspace==='Movimento'&&tab!=='Movimento'){playing=false;clock=0;joints.forEach(b=>b.rotation.x=0);helper.visible=false;skeletonShown=false}
 
 workspace=tab;let nav=$('nav');nav.replaceChildren()
 setSurface()
 let pages={Criar:create,Corpo:anatomy,Anatomia:internal,Vida:lifePanel,Textura:paint,Moda:fashion,Acessórios:equipment,Movimento:motion,Exportar:exportPage}
 for(let k in pages)btn(nav,k,()=>ui(k),workspace===k?'active':'')
 right.replaceChildren();el(right,'h2',workspace);tree();tools();pages[workspace]()
}
const parse=async b=>(await new GLTFLoader(new T.LoadingManager().setURLModifier(u=>{if(!/^(data:|blob:)/.test(u))throw Error('Use GLB ou glTF incorporado');return u})).parseAsync(b,'')).scene
// Shared joints live inside the body. Supply an independent hierarchy if the skin is omitted.
function exportRig(o){
 if(o===skin||o===root&&skin.visible)return o
 let needsBones=false
 o.traverseVisible(m=>{if(m.isSkinnedMesh&&m.skeleton===skin.skeleton)needsBones=true})
 if(!needsBones)return o
 let group=new T.Group(),b=joints[0].clone(),bones=[]
 b.traverse(n=>bones.push(n));group.add(b)
 const skeleton=new T.Skeleton(joints.map(j=>bones.find(n=>n.name===j.name)),skin.skeleton.boneInverses.map(i=>i.clone()))
 for(let item of o===root?root.children:[o]){
  if(!item.visible)continue
  let copy=item.clone()
  copy.traverse(n=>{if(n.isSkinnedMesh&&n.skeleton===skin.skeleton)n.bind(skeleton,new T.Matrix4())})
  group.add(copy)
 }
 group.userData.independentRig=true
 return group
}
async function binary(o,binary=true){
 o=exportRig(o)
 let report=validate(o)
 let file=await new GLTFExporter().parseAsync(o,{binary,onlyVisible:true,animations:clips(o)})
 if(binary){let check=await parse(file),r=validate(check);dispose(check);if(r.tris!==report.tris||r.maps<report.maps||r.skins!==report.skins)throw Error('Falha na validação do GLB');status('GLB verificado · '+r.tris+' triângulos · '+r.maps+' mapas')}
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
 note('O GLB passa por reimportação em memória. Confira encaixes e deformações no destino.');lodUI()
}
const wire=new T.MeshBasicMaterial({wireframe:true,color:0xffb560}),norm=new T.MeshNormalMaterial(),solid=new T.MeshStandardMaterial()
const cutA=new T.Plane(new V(-1,0,0)),cutB=new T.Plane(new V(1,0,0))
const leftCut=[cutA],rightCut=[cutB]
renderer.localClippingEnabled=true
function viewing(){
 return project?.stack.enabled&&['Anatomia','Movimento','Vida'].includes(workspace)?project.stack.view:null
}
function setSurface(){
 const v=viewing()
 mat.opacity=v&&!['Pele','Roupa'].includes(v)?project.stack.opacity/100:!v&&workspace==='Anatomia'&&project.organs?.enabled?opacity:1
 mat.transparent=mat.opacity<1;mat.depthWrite=!mat.transparent;mat.needsUpdate=true
}
function renderStack(view){
 const hidden=[]
 const split=view==='Dividido'
 cutA.constant=project.stack.cut*.005;cutB.constant=-cutA.constant
 for(let [name,o] of Object.entries(parts)){
  if(!o.visible)continue
  const keep=name==='Corpo'||name===view||split&&['Músculos','Ossos','Órgãos'].includes(name)||
   name==='Olhos'&&['Pele','Roupa'].includes(view)||
   view==='Roupa'&&!anatomical.includes(name)
  if(!keep){o.visible=false;hidden.push(o);continue}
  if(split&&name!=='Corpo')o.traverse(m=>{if(m.material)m.material.clippingPlanes=name==='Músculos'?leftCut:rightCut})
 }
 try{renderer.render(scene,camera)}finally{
  for(let o of hidden)o.visible=true
  if(split)for(let k of anatomical)parts[k]?.traverse(m=>{if(m.material)m.material.clippingPlanes=null})
 }
}
function render(now){
 requestAnimationFrame(render);tick(now)
 scene.overrideMaterial=({'Arame':wire,'Normais':norm,'Sólido':solid})[mode]||null
 const view=viewing()
 if(view&&mode==='Material')renderStack(view)
 else if(project?.stack.enabled&&!view&&skin.visible&&mode==='Material')renderStack('Roupa')
 else renderer.render(scene,camera)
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
let busy=false,photoLayer=false,previous=null,preferred='GPU'
async function generatePerson(img,texture,device){
 const source=project,fit=await estimate(img,{...project.p},device)
 if(source!==project)throw Error('O projeto foi trocado durante a análise.')
 let l=texture&&fit.segmented?layer('Projeção frontal'):null
 let pixels=l?projectPhoto(fit,l.c):0
 previous={params:{...source.p},layer:l,source}
 project.p=fit.params
 project.hidden=project.hidden.filter(k=>!['Corpo','Olhos'].includes(k))
 if(l){active=layers.push(l)-1;mix()}
 chosen='Corpo';makeBody();ui('Corpo');frame()
 status('Corpo inteiro · '+fit.device+' · '+fit.seconds.toFixed(2)+' s · '+(fit.segmented?'pose e silhueta':'só pose, sem projeção'))
 return {device:fit.device,adapter:fit.adapter,time:fit.seconds,params:fit.params,pixels}
}
function revertFit(){
 if(previous?.source!==project)return
 project.p=previous.params
 if(previous.layer){layers=layers.filter(l=>l!==previous.layer);if(!layers.length)layers=[layer('Pintura')];active=layers.length-1;history=[];redo=[];mix()}
 previous=null;makeBody();ui('Corpo');frame()
}
async function reference(f){let url=await dataURL(f);await loadImage(url);project.refs[ref]=url;ui('Criar')}
document.ondragover=e=>e.preventDefault();document.ondrop=e=>{e.preventDefault();let f=e.dataTransfer.files[0];if(f)reference(f)}
function create(){
 h('Corpo inteiro por IA')
 if(needsPose)btn(row(),'Baixar modelo do Google · 9 MB',()=>send('installPose',''),'primary')
 note('Use uma vista frontal de uma pessoa em pé, com pés visíveis e braços afastados. Perfis em Corpo.')
 if(previous?.source===project)btn(row(),'Reverter último ajuste',revertFit)
 select(row(),['Frente','Costas','Esquerda','Direita','Perspectiva','Rosto','Detalhes'],ref,v=>{ref=v;ui()})
 btn(row(),'Adicionar imagem',()=>pick('image/png,image/jpeg,image/webp',reference))
 note('Arraste PNG, JPEG ou WebP. O processamento é local.')
 if(project.refs[ref]){
 let img=el(right,'img');img.src=project.refs[ref]
 select(row(),['GPU com alternativa CPU','Somente CPU'],preferred==='GPU'?'GPU com alternativa CPU':'Somente CPU',s=>preferred=s.startsWith('GPU')?'GPU':'CPU')
 field(right,'Projetar cor frontal · GPU','checkbox',photoLayer,v=>photoLayer=v)
 btn(row(),busy?'Cancelar processamento':'Gerar personagem 360°',async()=>{
  if(needsPose)return status('Baixe o modelo de pose no topo do painel Criar.')
  if(busy)return poseJob.cancel?.()??cancelDepth.abort?.()
  busy=true;ui();status('Analisando pose e silhueta…')
  try{await img.decode();await generatePerson(img,photoLayer,preferred)}
  finally{busy=false;if(workspace==='Criar')ui()}
 },'primary')
 note('Atualiza proporções na base com rig. Costas e regiões ocultas vêm da base. A roupa existente pode precisar de ajustes.')
 btn(row(),'Remover imagem',()=>{delete project.refs[ref];ui()})
 h('Profundidade por IA')
 btn(row(),busy?'Cancelar geração':'Gerar relevo 3D',async()=>{
 if(busy)return poseJob.cancel?.()??cancelDepth.abort?.()
 busy=true;ui();status('Calculando profundidade em CPU…')
 try{await img.decode();let src=project,piece=await relief(img);if(src===project)await addItem('Relevo',piece,'glb')}finally{busy=false;if(workspace==='Criar')ui()}
 },'primary')
 }
 note('Uma vista por vez. O relevo mantém o fundo da foto e não reconstrói costas ou anatomia.')
 h('Motores locais')
 note('Three.js r180 · WebGL 2')
 note('Depth Anything V2 Small · ONNX Runtime 1.22 · CPU · 27 MB')
 btn(row(),'Verificar arquivos',async()=>{for(let f of ['pose.task','wasm/vision_wasm_internal.wasm','depth.onnx','ort-wasm-simd-threaded.wasm']){let r=await fetch(f);if(!r.ok)throw Error('Ausente: '+f)}status('Pesos e runtime acessíveis')})
 note('Pose Landmarker Full · ajuste da base HM08 por IA.')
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
let panel=0
function recloth(){
 sim=false
 let d=project.dress
 if(!d){put('Roupa');cloth=null;return}
 if(!d.pattern.every(p=>p.length>=2&&p.length<=24&&p.every(w=>w>=300&&w<=1150)))throw Error('Largura do painel fora de 300–1150 mm')
 const fit=project.stack.enabled?surfaceFit(skin,project.stack.clearance):null
 cloth=garment(d.pattern,d.seams,d.top/1000,d.length/1000,d.stiff,fit,d.baked)
 let m=new T.Mesh(cloth.g,new T.MeshStandardMaterial({color:d.color,side:T.DoubleSide,roughness:d.rough}))
 if(d.print){
 let map=new T.TextureLoader().load(d.print,()=>{map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.setScalar(d.repeat||1);map.center.set(.5,.5);map.rotation=(d.angle||0)*Math.PI/180;map.needsUpdate=true})
 m.material.map=map
 }
 put('Roupa',m);if(d.bound)bindDress()
}
function patternPoints(p,l){
 let a=p.map((w,i)=>[(1150+w)/2,l*i/(p.length-1)])
 return a.concat(a.slice().reverse().map(([x,y])=>[1150-x,y]))
}
function importPattern(txt,svg){
 let points=[]
 if(svg){
 let doc=new DOMParser().parseFromString(txt,'image/svg+xml'),poly=doc.querySelector('polygon')
 if(!poly||doc.querySelector('[transform]'))throw Error('Use polygon SVG simples em mm')
 let a=poly.getAttribute('points').trim().split(/[ ,\s]+/).map(Number)
 for(let i=0;i<a.length;i+=2)points.push(a.slice(i,i+2))
 }else{
 let a=txt.trim().split(/\r?\n/).map(s=>s.trim()),on=false
 for(let i=0;i<a.length;i+=2){
 if(a[i]==='0'){if(on)break;on=a[i+1]==='LWPOLYLINE'}
 if(on&&a[i]==='70'&&!(+a[i+1]&1))throw Error('Feche o contorno')
 if(on&&a[i]==='10')points.push([+a[i+1]])
 if(on&&a[i]==='20')points.at(-1).push(-a[i+1])
 }
 }
 let levels=[...new Set(points.map(p=>p[1]))].sort((a,b)=>a-b),l=levels.at(-1)-levels[0],center
 if(!(l>=150&&l<=950&&levels.length>=2&&levels.length<=24))throw Error('Altura ou nós inválidos')
 let pattern=levels.map((y,i)=>{
 let xs=points.filter(p=>p[1]===y).map(p=>p[0]),w=Math.abs(xs[0]-xs[1])
 center??=xs[0]+xs[1]
 if(xs.length!==2||Math.abs(xs[0]+xs[1]-center)>.05||Math.abs(y-levels[0]-l*i/(levels.length-1))>.05||!(w>=300&&w<=1150))throw Error('Use larguras simétricas e níveis equidistantes')
 return w})
 return {pattern,l}
}
function cutFile(d,svg){
 let points=patternPoints(d.pattern[panel],d.length)
 return svg?'<svg xmlns="http://www.w3.org/2000/svg" width="1150mm" height="'+d.length+'mm" viewBox="0 0 1150 '+d.length+'"><polygon fill="none" stroke="black" points="'+points.join(' ')+'"/></svg>':
 ['0','SECTION','2','HEADER','9','$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'ENTITIES',0,'LWPOLYLINE',100,'AcDbEntity',8,0,100,'AcDbPolyline',90,points.length,70,1,...points.flatMap(([x,y])=>[10,x,20,-y]),0,'ENDSEC',0,'EOF'].join('\n')
}
function fashion(){
 let r=row(),d=project.dress
 for(let [title,profile,length,top] of [['Saia',[555,725,845,890],420,1050],['Túnica',[740,670,720,800],650,1340],['Reto',[720,720,720],350,1060]]){
 btn(r,title,()=>{project.dress={pattern:[profile,profile.slice()],seams:[true,true],length,top,color:'#147f8e',rough:.75,gravity:9.8,stiff:.86};recloth();chosen='Roupa';ui()})
 }
 if(!d)return note('Escolha uma base e arraste os nós dos dois painéis. O topo é fixado na altura indicada.')
 function change(){delete d.baked;d.bound=false;recloth();draw()}
 h('Molde · mm');select(row(),['Frente','Costas'],panel?'Costas':'Frente',v=>{panel=+(v==='Costas');ui()})
 let p=d.pattern[panel],c=el(right,'canvas'),x=c.getContext('2d'),drag=-1,info=note('')
 c.width=575;c.height=520
 function draw(){
 x.fillStyle='#181a1f';x.fillRect(0,0,575,520);x.strokeStyle='#31353b'
 for(let i=0;i<600;i+=25){x.strokeRect(i,0,1,520);x.strokeRect(0,i,575,1)}
 let pts=patternPoints(p,d.length).map(([u,v])=>[u/2,20+v/2])
 x.beginPath();pts.forEach(a=>x.lineTo(...a));x.closePath();x.fillStyle=d.color+'77';x.fill();x.strokeStyle='#f3f4f5';x.lineWidth=2;x.stroke()
 for(let j=0;j<2;j++)if(d.seams[1-j]){
 x.beginPath();pts.slice(j*p.length,(j+1)*p.length).forEach(a=>x.lineTo(...a));x.strokeStyle='#ffad4b';x.lineWidth=5;x.stroke()}
 pts.forEach(([a,b])=>{x.fillStyle='#fff';x.fillRect(a-7,b-7,14,14)})
 info.textContent='Larguras · '+p.map(Math.round).join(' / ')+' mm'
 }
 draw()
 c.onpointerdown=e=>{drag=Math.max(0,Math.min(p.length-1,Math.round((e.offsetY*c.height/c.clientHeight-20)*2/d.length*(p.length-1))));c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{if(drag<0)return;p[drag]=Math.max(300,Math.min(1150,Math.round(Math.abs(e.offsetX*c.width/c.clientWidth-287.5)*4/5)*5));change()}
 c.onlostpointercapture=c.onpointerup=()=>drag=-1
 r=row()
 if(p.length<24)btn(r,'+ Nó',()=>{p.push(p.at(-1));change();ui()})
 if(p.length>2)btn(r,'− Nó',()=>{p.pop();change();ui()})
 btn(r,'Espelhar painel',()=>{d.pattern[1-panel]=p.slice();change()})
 range('Comprimento',150,950,d.length,v=>{d.length=v;change()})
 range('Altura do topo',400,1550,d.top,v=>{d.top=v;change()})
 for(let i of [0,1])field(right,'Costura '+(i?'direita':'esquerda'),'checkbox',d.seams[i],v=>{d.seams[i]=v;change()})
 field(right,'Tecido','color',d.color,v=>{d.color=v;parts.Roupa.material.color.set(v);draw()})
 range('Rugosidade',0,1,d.rough,v=>parts.Roupa.material.roughness=d.rough=v,right,.01)
 btn(row(),'Aplicar estampa',()=>pick('image/png,image/jpeg,image/webp',async f=>{let url=await dataURL(f);await loadImage(url);d.print=url;d.color='#ffffff';recloth();ui()}))
 if(d.print){
 range('Repetições',1,16,d.repeat||1,v=>{d.repeat=v;parts.Roupa.material.map.repeat.setScalar(v)})
 range('Giro da estampa',-180,180,d.angle||0,v=>{d.angle=v;parts.Roupa.material.map.rotation=v*Math.PI/180})
 btn(row(),'Remover estampa',()=>{delete d.print;recloth();ui()})
 }
 h('Intercâmbio · painel atual')
 r=row();for(let ext of ['svg','dxf'])btn(r,ext.toUpperCase(),()=>download('Painel.'+ext,cutFile(d,ext==='svg')))
 btn(row(),'Importar SVG ou DXF',()=>pick('.svg,.dxf',async f=>{let z=importPattern(await f.text(),/svg$/i.test(f.name));d.pattern[panel]=z.pattern;d.length=z.l;change();ui()}))
 note('Apenas polígono simétrico em mm com níveis equidistantes. A altura é compartilhada.')
 physics(d,change)
 btn(row(),'Excluir roupa',()=>{delete project.dress;recloth();chosen='Corpo';ui()})
}
let steps=0
function physics(d,change){
 h('Simulação · experimental')
 note('Topo fixo e colisão por elipse. O avatar não é uma superfície de colisão exata.')
 range('Rigidez',.15,1,d.stiff,v=>{d.stiff=v;change()},right,.01)
 range('Gravidade',0,15,d.gravity,v=>d.gravity=v,right,.1)
 let r=row()
 btn(r,'Simular',()=>{if(d.bound){d.bound=false;recloth()}steps=0;sim=true},'primary');btn(r,'Pausar',()=>sim=false);btn(r,'Reiniciar',change)
}
function simulate(){
 if(!sim||!cloth)return
 let d=project.dress,p=project.p,s=p.altura/175
 try{
 cloth.step(d.gravity,.242*s*Math.max(p.quadril/100,p.volume/100),.181*s*Math.max(1,p.volume/100),joints[1].userData.rest.y)
 d.baked=Array.from(cloth.g.attributes.position.array)
 status('Tecido · '+(++steps)+' / 240 passos')
 if(steps>=240)sim=false
 }catch(e){sim=false;fail(e)}
}let joints=[],clock=0,speed=1,loop=true,action='Caminhar',prev=0,skeletonShown=false
const actions=['Caminhar','Correr','Respirar','Atacar']
function rigBody(){
 if(helper){helper.removeFromParent();helper.geometry.dispose();helper.material.dispose()}
 joints=[];clock=0;playing=false
 let p=project.p
 function joint(name,parent,x,y,z){
 let b=new T.Bone();b.name=name
 let world=deform(p,x,y,z)
 b.position.copy(world);if(parent>=0){b.position.sub(joints[parent].userData.rest);joints[parent].add(b)}
 b.userData.rest=world;joints.push(b)
 }
 joint('Root',-1,0,-8.1676,0);joint('Pelvis',0,0,.3,.1);joint('Spine',1,0,1.5,.1);joint('Chest',2,0,3.6,.1);joint('Neck',3,0,5.8,.2);joint('Head',4,0,6.55,.4)
 for(let s of [-1,1]){
 let suffix=s<0?'_R':'_L',i=joints.length
 joint('Thigh'+suffix,1,s*1.05,.05,.15);joint('Shin'+suffix,i,s*1.58,-3.69,.32);joint('Foot'+suffix,i+1,s*2.2,-7.45,0)
 joint('Arm'+suffix,3,s*1.8,5,.1);joint('Forearm'+suffix,i+3,s*3.55,3.1,.46);joint('Hand'+suffix,i+4,s*4.35,2,1.85)
 }
 let g=skin.geometry,indices=[],weights=[],a=g.attributes.position
 let height=joints[1].userData.rest.y,scale=p.altura/1665.89
 function add(i,j,t){t=T.MathUtils.smoothstep(t,0,1);indices.push(i,j,0,0);weights.push(1-t,t,0,0)}
 for(let k=0;k<a.count;k++){
 let x=a.getX(k)/scale,y=(a.getY(k)-height)/scale+.3,z=a.getZ(k)/scale,id=x<0?6:12
 if(y<.5){
 let knee=(joints[id+1].userData.rest.y-height)/scale+.3,foot=(joints[id+2].userData.rest.y-height)/scale+.3
 if(y>knee+1)add(1,id,(.5-y)/1.7)
 else if(y>foot+1)add(id,id+1,(knee+.7-y)/1.4)
 else add(id+1,id+2,(foot+.5-y))
 }else if(Math.abs(x)>(y<2.8?2.85:1.6)&&y<5.65){
 let r=Math.abs(x)/(p.ombros/100),dist=Math.hypot(r-1.8,5-y,z-.1)
 if(r<2.55&&y>3.3)add(3,id+3,(r-1.62)/.86)
 else if(dist<3.2)add(id+3,id+4,(dist-2.1)/1.1)
 else add(id+4,id+5,(dist-3.8)/.8)
 }else if(y<2)add(1,2,y-.6)
 else if(y<5)add(2,3,(y-2)/1.7)
 else if(y<6)add(3,4,y-5)
 else add(4,5,(y-6)*1.5)
 }
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 let m=new T.SkinnedMesh(g,mat);skin.geometry=null;put('Corpo',m);skin=m
 skin.add(joints[0]);skin.bind(new T.Skeleton(joints))
 helper=new T.SkeletonHelper(skin);helper.material.depthTest=false;helper.renderOrder=4;helper.visible=skeletonShown;scene.add(helper)
}
function angle(i,t,name){
 if(project.stack.enabled&&name==='Respirar'&&i===3)return .023*Math.sin(t*Math.PI*2)
 if(i<6)return 0
 let u=Math.sin(t*Math.PI*2)*(i>=12?-1:1),k=(i-6)%6
 if(name==='Atacar')return i===9?-1.25*(1-Math.cos(t*Math.PI*2)):i===10?-.45:0
 if(name==='Respirar')return k===3?.05*u:0
 let power=name==='Correr'?.55:.29
 return k===0?power*u:k===1?power*Math.max(0,-u)*1.4:k===3?-power*u:k===4?-power*(.6+.5*u):0
}
function pose(t){
 clock=t
 joints.forEach((b,i)=>b.rotation.x=angle(i,t,action))
 skin.updateMatrixWorld(true);skin.boundingSphere=null
 if(project.stack.enabled)applyMotion(parts,project.life,joints)
 for(let part of Object.values(parts))part.traverse(o=>{if(o.isSkinnedMesh)o.boundingSphere=null})
 if($('#timeline'))$('#timeline').value=t
}
function clips(o){
 if(!o.userData.independentRig&&o!==root&&!(o.isSkinnedMesh&&['Corpo','Roupa'].includes(o.name)))return []
 let result=actions.map(name=>{
 let tracks=[]
 joints.forEach((b,i)=>{
 if(i<6&&i!==3)return
 let times=[],values=[]
 for(let j=0;j<=30;j++){times.push(j/30);values.push(...new T.Quaternion().setFromAxisAngle(new V(1,0,0),angle(i,j/30,name)).toArray())}
 tracks.push(new T.QuaternionKeyframeTrack(b.name+'.quaternion',times,values))
 })
 if(project.stack.enabled)tracks.push(...morphTracks(o,project.life,1,t=>joints.map((_,i)=>angle(i,t,name))))
 return new T.AnimationClip(name,1,tracks)
 })
 if(project.stack.enabled){
  let tracks=morphTracks(o,project.life,4,t=>joints.map((_,i)=>angle(i,t,'Respirar')))
  if(tracks.length)result.push(new T.AnimationClip('Fisiologia',4,tracks))
 }
 return result
}
function tick(now){
 simulate()
 if(project?.stack.enabled){
  if(running){
   step(project.life,Math.min(.08,(now-prev)/1000)*rate,playing?({Correr:1,Caminhar:.42,Atacar:.77}[action]??0):0)
   if(workspace==='Vida')showVitals()
  }
  applyMotion(parts,project.life,joints)
 }
 if(playing){let t=clock+Math.min(.05,(now-prev)/1000)*speed;if(t>=1&&!loop){playing=false;t=1}pose(t>1?t%1:t)}
 prev=now
}
function showVitals(){
 let s=project.life,line=$('#pulse')
 if(!line)return
 line.textContent=Math.round(s.pulse)+' bpm   ·   '+Math.round(s.breaths)+' resp/min'
 for(let m of right.querySelectorAll('meter')){
  m.value=s[m.name]
  m.nextSibling.textContent=Math.round(m.value*100)+'%'
 }
}
function lifePanel(){
 if(!project.stack.enabled||!project.organs.enabled){
  note('Ative as camadas para articular músculos e órgãos.')
  btn(row(),'Ativar anatomia',()=>{project.stack.view='Órgãos';enableStack(true)},'primary')
  return
 }
 let s=project.life
 select(row(),['Dividido','Músculos','Órgãos','Pele','Roupa','Ossos','Gordura'],project.stack.view,v=>{project.stack.view=v;setSurface()})
 let r=row()
 btn(r,running?'Pausar':'Simular',()=>{running=!running;ui()},'primary')
 btn(r,'Reiniciar',()=>{project.life=stateFrom();running=false;ui()})
 btn(row(),'Focar tronco',()=>{orbit.target.copy(deform(project.p,0,2.88,0));camera.position.copy(orbit.target).add(new V(0,0,1.48));orbit.update()})
 el(right,'p','','vital').id='pulse'
 for(let [k,name] of Object.entries({energy:'Energia',oxygen:'Oxigênio',water:'Hidratação',food:'Digestão',waste:'Resíduos',bladder:'Bexiga',fatigue:'Fadiga'})){
  let line=el(right,'label',name,'resource'),m=el(line,'meter')
  m.name=k;el(line,'output')
 }
 showVitals()
 r=row()
 btn(r,'Comer',()=>{s.food=Math.min(1,s.food+.35);showVitals()})
 btn(r,'Beber',()=>{s.water=Math.min(1,s.water+.3);showVitals()})
 btn(r,'Esvaziar',()=>{s.bladder=0;showVitals()})
 range('Esforço · %',0,100,Math.round(s.effort*100),v=>s.effort=v/100)
 range('Velocidade · ×',.25,5,rate,v=>rate=v,right,.25)
 range('Ativação muscular · %',0,100,Math.round(s.manual*100),v=>s.manual=v/100)
 range('Força muscular · %',0,100,Math.round(s.power*100),v=>s.power=v/100)
 btn(row(),'Estado do jogo · JSON',()=>download('Personagem.json',JSON.stringify(gameSnapshot(),null,2)))
 note('Modelo de jogo, sem finalidade médica. Simular continua ao trocar de aba. Em Movimento, correr e atacar aumentam o esforço.')
}
function gameSnapshot(){
 const records=parts['Órgãos'].children.map(o=>{
  o.geometry.computeBoundingBox()
  const box=o.geometry.boundingBox
  return {...o.userData,name:o.name,visible:o.visible&&parts['Órgãos'].visible,
   joint:joints[catalog[o.userData.slot][3]].name,restBounds:[box.min.toArray(),box.max.toArray()],
   targets:Object.keys(o.morphTargetDictionary||{})}
 })
 return {schema:'forge.life.v1',units:'m',up:'Y',profile:project.profile,state:{...project.life},organs:records}
}
function motion(){
 h('Rig · 18 ossos')
 if(project.stack.enabled)select(row(),['Dividido','Ossos','Músculos','Órgãos','Gordura','Pele','Roupa'],project.stack.view,v=>{project.stack.view=v;setSurface()})
 if(project.stack.enabled)field(right,'Simular metabolismo','checkbox',running,v=>running=v)
 field(right,'Mostrar esqueleto','checkbox',skeletonShown,v=>skeletonShown=helper.visible=v)
 select(row(),actions,action,v=>{action=v;pose(0)})
 let r=row()
 btn(r,'Tocar',()=>playing=true,'primary');btn(r,'Pausar',()=>playing=false);btn(r,'Parar',()=>{playing=false;clock=0;joints.forEach(b=>b.rotation.x=0);ui()})
 range('Velocidade',.1,2,speed,v=>speed=v,right,.1)
 range('Tempo · s',0,1,clock,v=>{playing=false;pose(v)},right,.001).id='timeline'
 field(right,'Repetir','checkbox',loop,v=>loop=v)
 if(parts.Roupa)btn(row(),project.dress.bound?'Desvincular roupa':'Transferir pesos à roupa',()=>{sim=false;if(project.dress.bound){project.dress.bound=false;recloth()}else bindDress();ui()})
 note('Pesos experimentais pelo vértice mais próximo e interpolação nas coxas. Acessórios estáticos. Confira ombros, joelhos e dobras.')
}function bindDress(){
 let o=parts.Roupa
 if(!o||o.isSkinnedMesh)return
 let g=o.geometry,a=g.attributes.position,src=skin.geometry.attributes,indices=[],weights=[]
 for(let i=0;i<a.count;i++){
 let x=a.getX(i),y=a.getY(i),z=a.getZ(i),nearest=0,min=Infinity,b=src.position.array
 for(let j=0;j<b.length;j+=3){
 let dy=b[j+1]-y;if(dy*dy>=min)continue
 let d=(b[j]-x)**2+dy*dy+(b[j+2]-z)**2
 if(d<min){nearest=j/3;min=d}
 }
 if(y>=joints[1].userData.rest.y+.06&&y<joints[2].userData.rest.y+.13){
 indices.push(1,2,0,0);weights.push(.7,.3,0,0)
 }else if(y<joints[1].userData.rest.y+.06&&y>joints[7].userData.rest.y-.08){
 let leg=T.MathUtils.smoothstep(joints[1].userData.rest.y-y,-.04,.19)
 let side=T.MathUtils.smoothstep(x,-.12,.12)
 indices.push(1,6,12,0);weights.push(1-leg,leg*(1-side),leg*side,0)
 }else for(let k=0;k<4;k++){
 indices.push(src.skinIndex.array[4*nearest+k]);weights.push(src.skinWeight.array[4*nearest+k])
 }
 }
 let m=new T.SkinnedMesh(g,o.material)
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 m.bind(skin.skeleton,new T.Matrix4())
 o.removeFromParent();delete parts.Roupa;put('Roupa',m)
 project.dress.bound=true
}
function optimize(cell){
 let g=skin.geometry,idx=g.index.array,p=g.attributes.position,u=g.attributes.uv,groups=new Map(),ids=[],map=[],out=[]
 for(let i=0;i<p.count;i++){
 let key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x/cell)).concat(Math.floor(u.getX(i)*40),Math.floor(u.getY(i)*40),g.attributes.skinIndex.getX(i)).join('/')
 if(!groups.has(key)){groups.set(key,ids.length);ids.push(i)}
 map[i]=groups.get(key)
 }
 let seen=new Set()
 for(let i=0;i<idx.length;i+=3){
 let f=[map[idx[i]],map[idx[i+1]],map[idx[i+2]]],key=f.slice().sort((a,b)=>a-b).join(',')
 if(new Set(f).size===3&&!seen.has(key)){seen.add(key);out.push(...f)}
 }
 let dst=new T.BufferGeometry()
 for(let [k,a] of Object.entries(g.attributes)){
 let data=new a.array.constructor(ids.length*a.itemSize)
 ids.forEach((v,i)=>data.set(a.array.subarray(v*a.itemSize,(v+1)*a.itemSize),i*a.itemSize))
 dst.setAttribute(k,new T.BufferAttribute(data,a.itemSize))
 }
 dst.setIndex(out);dst.computeVertexNormals()
 let m=independentBody(dst)
 return m
}
function independentBody(g){
 let m=new T.SkinnedMesh(g,mat),b=joints[0].clone(),bones=[]
 b.traverse(n=>bones.push(n));m.add(b);m.name='Corpo'
 m.bind(new T.Skeleton(joints.map(j=>bones.find(n=>n.name===j.name)),skin.skeleton.boneInverses.map(i=>i.clone())),new T.Matrix4())
 return m
}
function lodUI(){
 h('Redução · só corpo')
 let cell=8
 range('Célula · mm',2,25,cell,v=>cell=v)
 note('Agrupa vértices próximos. Pode abrir costuras ou perder detalhes. O original é preservado.')
 btn(row(),'Gerar cópia GLB reduzida',async()=>{
 let m=optimize(cell/1000),n=validate(m),b=await binary(m)
 note('Corpo · '+validate(skin).tris+' → '+n.tris+' triângulos, '+n.flat+' degenerados')
 m.skeleton.dispose();m.geometry.dispose()
 await download('Corpo-LOD.glb',b)
 })
}

// Verify containment independently using point-in-polygon on sampled cloth rings.
function skirtCoverage(){
 let g=parts.Roupa.geometry.attributes.position,p=skin.geometry.attributes.position
 let outside=0,total=0
 for(let j=1;j<26;j++){
  let ring=[]
  for(let i=0;i<=24;i++)ring.push(new V().fromBufferAttribute(g,j*25+i))
  for(let i=24;i>=0;i--)ring.push(new V().fromBufferAttribute(g,675+j*25+i))
  let y=ring.reduce((s,a)=>s+a.y,0)/ring.length
  for(let k=0;k<p.count;k++){
   if(Math.abs(p.getY(k)-y)>.006||Math.abs(p.getX(k))>.32)continue
   let x=p.getX(k),z=p.getZ(k),inside=false
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length]
    if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside
   }
   total++
   if(!inside)outside++
  }
 }
 return {total,outside}
}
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
 let img=await loadImage(canvas.toDataURL())
 let abort=depth(img);cancelDepth.abort()
 try{await abort}catch(e){assert(e.message.includes('cancelada'),'Cancelamento')}
 let url=await relief(img)
 await addItem('Relevo',url,'glb')
 let a=parts[chosen];report.push({seconds,depth:validate(a)})
 send('ai',url.split(',')[1]);skin.visible=parts.Olhos.visible=false;frame(0,1,a);await shot('depth')
 put(chosen);project.items.pop();skin.visible=parts.Olhos.visible=true;chosen='Corpo';frame()
ui('Moda');right.querySelector('button').click()
 let d=project.dress;d.pattern[0][1]=735;let fabric=document.createElement('canvas');fabric.width=fabric.height=64;let q=fabric.getContext('2d');q.fillStyle='#ffffff';q.fillRect(0,0,64,64);q.fillStyle='#b9b9b9';q.fillRect(0,6,64,4);q.fillRect(0,12,64,2);d.print=fabric.toDataURL();d.repeat=4;recloth();await wait(200)
 for(let svg of [true,false])assert(importPattern(cutFile(d,svg),svg).pattern[1]===735,'Molde '+(svg?'SVG':'DXF'))
 report.push(validate(parts.Roupa))
 let orig=cloth.g.attributes.position.getY(504);steps=0;sim=true;for(let i=0;i<70;i++)simulate();sim=false
 let final=cloth.g.attributes.position.getY(504);assert(Math.abs(final-orig)>.00001,'Deslocamento do tecido')
 report.push({orig,final});await load(save());assert(parts.Roupa.geometry.attributes.position.getY(504)===final,'Persistência simulação')
 ui('Moda');await shot('cloth')
 send('cloth',(await dataURL(new Blob([await binary(parts.Roupa)]))).split(',')[1])
await addItem('Mochila','data:;base64,AA==','box')
 let gear=parts[chosen]
 let v=new V(),v2=new V(),max=0
 skin.updateMatrixWorld(true)
 let before=Array.from({length:1000},(_,i)=>skin.getVertexPosition(i*12,new V()))
 bindDress()
 let skirt=parts.Roupa,basePoint=skirt.getVertexPosition(1318,new V())
 pose(.25);assert(joints[0].rotation.x===0,'Raiz fixa')
 assert(basePoint.distanceTo(skirt.getVertexPosition(1318,new V()))>.005,'Peso no tecido')
 let dressRead=await parse(await binary(skirt));assert(validate(dressRead).skins===1,'Rig independente da roupa')
 before.forEach((p,i)=>max=Math.max(max,p.distanceTo(skin.getVertexPosition(i*12,v))))
 assert(max>.04,'Deformação por ossos');report.push({max})
 ui('Movimento');helper.visible=true;await shot('rig');helper.visible=false;pose(0)
 for(let [k,m] of [['skin',skin],['cloth',skirt],['gear',gear],['glb',root]]){
 let out=await binary(m),read=await new GLTFLoader().parseAsync(out,'')
 if(m!==gear)assert(read.animations.length===4&&validate(read.scene).skins===(m===root?2:1),'Clipes e skin '+k)
 report.push(validate(read.scene));send(k,(await dataURL(new Blob([out]))).split(',')[1])
 }
 let lod=optimize(.012);let lodRead=await parse(await binary(lod));report.push({lod:validate(lodRead)})
 let full=save();await load(full);await wait(200);assert(!!parts.Roupa&&project.items.length===1,'Projeto completo');send('forge',full)
 let disk=await new Promise(resolve=>{chrome.webview.addEventListener('message',e=>resolve(e.data),{once:true});send('read','atlas')})
 await load(disk);assert(save().length>1000&&!!parts.Roupa.isSkinnedMesh&&project.items.length===1&&layers.length===2,'Reabertura do disco')
 try{await load('{}');throw Error('aceitou inválido')}catch(e){assert(e.message.includes('inválido')&&!e.message.includes('aceitou'),'Rejeita arquivo inválido')}
 await load(JSON.stringify(fresh()))
 project.refs.Frente=img.src
 let gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info')
 report.push({renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):'indisponível'})
 let fit=await generatePerson(img,true,'GPU')
 report.push(fit)
 assert(fit.pixels>200&&Object.keys(fit.params).some(k=>fit.params[k]!==profiles.Neutro[k]),'Projeção UV e proporções')
 await shot('fit')
 let generated=await binary(root),round=await parse(generated)
 assert(validate(round).skins===1&&validate(round).maps===1,'Personagem 360 com rig')
 send('person',(await dataURL(new Blob([generated]))).split(',')[1])
 revertFit()
 assert(project.p.ombros===100&&layers.length===1,'Reversão da geração')
 report.push(await generatePerson(img,false,'CPU'))
 let blank=document.createElement('canvas');blank.width=blank.height=512
 let rejected=false
 try{await estimate(await loadImage(blank.toDataURL()),project.p,'CPU')}catch(e){rejected=e.message.includes('única pessoa')}
 assert(rejected,'Imagem vazia recusada')
 let widths=Object.values(profiles).map(p=>{let g=body(p);g.computeBoundingBox();let w=g.boundingBox.max.x;g.dispose();return w})
 assert(new Set(widths).size===3,'Três perfis distintos')
 project.organs={enabled:true,hidden:[7],scale:groups.map(()=>100)}
 makeBody();let organsFile=save();await load(organsFile)
 assert(parts['Órgãos'].children.length===groups.length&&!parts['Órgãos'].children[7].visible,'Órgãos editáveis persistidos')
 ui('Anatomia');right.querySelector('button').click();await shot('organs');ui('Exportar')
 report.push({internal:validate(await parse(await binary(parts['Órgãos'])))})
 send('anatomy',organsFile)
 await load(full)
 enableStack(true)
 changeProfile('Feminino')
 const savedSkin=atlas.toDataURL(),sample=g=>g.attributes.position.array.slice()
 let surface=sample(skin.geometry),fat0=parts.Gordura.userData.meanDepth
 let beforeFit=sample(parts.Roupa.geometry)
 project.stack.values.adiposo=138;project.stack.values.quadril=135
 makeBody()
 assert(parts.Gordura.userData.meanDepth>fat0&&surface.some((x,i)=>Math.abs(x-skin.geometry.attributes.position.array[i])>.001),'Gordura altera a superfície')
 assert(beforeFit.some((x,i)=>Math.abs(x-parts.Roupa.geometry.attributes.position.array[i])>.0001),'Roupa acompanha contorno')
 assert(atlas.toDataURL()===savedSkin,'Pintura preservada')
 let measures={}
 for(let k of Object.keys(profiles)){
  changeProfile(k)
  for(let time of [0,.18,.25,.5,.75]){
   project.life.air=time;project.life.beat=time;project.life.gut=time
   action='Respirar';pose(time)
   let check=inspect(envelope(skin,true),parts['Órgãos'],true)
   report.push({profile:k,time,containment:check})
   assert(check.outside===0,'Volume interno · '+k+' '+time+' '+JSON.stringify(check))
  }
  pose(0);action='Caminhar'
  measures[k]=parts.Gordura.userData.meanDepth
  let coverage=skirtCoverage()
  report.push({profile:k,coverage})
  assert(coverage.total>10&&coverage.outside===0,'Contorno da saia · '+k+' '+JSON.stringify(coverage))
  assert(anatomical.every(n=>!!parts[n])&&parts.Roupa.skeleton===skin.skeleton,'Camadas e rig · '+k)
 }
 report.push({measures})
 function movement(mesh,t,clip){
  action=clip;pose(0)
  let p=[],count=mesh.geometry.attributes.position.count
  for(let i=0;i<count;i+=19)p.push(mesh.getVertexPosition(i,new V()))
  pose(t)
  return Math.max(...p.map((a,i)=>a.distanceTo(mesh.getVertexPosition(i*19,new V()))))
 }
 for(let k of ['Ossos','Músculos','Gordura','Corpo','Roupa'])assert(movement(parts[k],.25,'Caminhar')>.001,'Movimento · '+k)
 assert(movement(parts['Órgãos'].children[1],.25,'Respirar')>.0005,'Tórax e pulmões')
 pose(0);action='Caminhar'
 changeProfile('Feminino')
 ui('Anatomia');frame()
 for(let [view,shotName] of [['Ossos','bone'],['Músculos','muscle'],['Gordura','fat'],['Roupa','wear'],['Dividido','layers']]){
  project.stack.view=view;ui();await shot(shotName)
 }
 let portable=save();await load(portable);await wait(250)
 assert(project.stack.view==='Dividido'&&project.profile==='Feminino'&&project.stack.enabled,'Projeto em camadas reaberto')
 send('stack',portable)
 let whole=await binary(root),loaded=await new GLTFLoader().parseAsync(whole,'')
 let result=validate(loaded.scene)
 assert(result.skins===6+groups.length-project.organs.hidden.length&&loaded.animations.length===5,'GLB com seis camadas e clipe de fisiologia')
 report.push({stack:result})
 let lifeClip=loaded.animations.find(c=>c.name==='Fisiologia')
 assert(lifeClip.tracks.some(t=>t.name.includes('Coração')&&t.name.includes('morphTargetInfluences')),'Batimento no GLB')
 assert(loaded.animations[0].tracks.some(t=>t.name.includes('Músculos')&&t.name.includes('morphTargetInfluences')),'Contração no GLB')
 send('layers',(await dataURL(new Blob([whole]))).split(',')[1])
 for(let k of anatomical){
  let reloaded=await new GLTFLoader().parseAsync(await binary(parts[k]),'')
  assert(validate(reloaded.scene).skins>0&&reloaded.animations.length>=4,'GLB modular · '+k)
 }
 let s=project.life
 function shifts(mesh,change){
  let a=mesh.geometry.attributes.position,old=[]
  for(let i=0;i<a.count;i+=5)old.push(mesh.getVertexPosition(i,new V()))
  change();applyMotion(parts,s,joints)
  return Math.max(...old.map((p,i)=>p.distanceTo(mesh.getVertexPosition(i*5,new V()))))
 }
 let flex=shifts(parts['Músculos'],()=>s.manual=1)
 let heart=shifts(parts['Órgãos'].children[2],()=>s.beat=.18)
 let lung=shifts(parts['Órgãos'].children[1],()=>s.air=.5)
 report.push({flex,heart,lung})
 assert(flex>.001&&lung>.001&&heart>.001,'Deformações locais sem girar articulações')
 let baseline={...s}
 for(let i=0;i<300;i++)step(s,1/60,1)
 assert(s.pulse>baseline.pulse&&s.fatigue>baseline.fatigue&&s.food<baseline.food&&s.energy<baseline.energy&&s.bladder>baseline.bladder,'Esforço, digestão e filtração')
 project.stack.view='Músculos';ui('Vida');frame();await shot('contraction')
 project.stack.view='Órgãos';ui();right.querySelectorAll('button')[2].click()
 await shot('life')
 let live=save();send('life',live)
 let snapshot=gameSnapshot()
 assert(snapshot.organs.length===groups.length&&snapshot.organs[5].id==='kidneys'&&snapshot.organs[5].joint==='Spine','Mapa de órgãos do jogo')
 send('game',JSON.stringify(snapshot,null,2))
 await load(live);assert(project.life.pulse===s.pulse&&project.life.energy===s.energy,'Recursos de jogo persistidos')
 ui('Vida');frame(0,-1)
 parts['Órgãos'].children.forEach((o,i)=>o.visible=[5,7,16,17].includes(i))
 orbit.target.copy(deform(project.p,0,1.44,0));camera.position.copy(orbit.target).add(new V(0,0,-1));orbit.update();await shot('kidney')
 send('done',JSON.stringify(report))
}
load(JSON.stringify(fresh())).then(()=>test&&check()).catch(fail)
