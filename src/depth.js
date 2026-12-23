import * as T from 'three'
export async function depth(img){
 const start=performance.now(),n=518,c=document.createElement('canvas')
 c.width=c.height=n
 let ctx=c.getContext('2d');ctx.drawImage(img,0,0,n,n)
 let pixels=ctx.getImageData(0,0,n,n).data,data=new Float32Array(n*n*3)
 for(let i=0;i<n*n;i++)for(let j=0;j<3;j++)data[i+j*n*n]=(pixels[i*4+j]/255-[.485,.456,.406][j])/[.229,.224,.225][j]
 ort.env.wasm.numThreads=1
 let session=await ort.InferenceSession.create('depth.onnx',{executionProviders:['wasm']})
 try{
 let result=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',data,[1,3,n,n])})
 let out=result[session.outputNames[0]],a=out.data,w=out.dims.at(-1),h=out.dims.at(-2)
 let min=a.reduce((x,y)=>Math.min(x,y)),max=a.reduce((x,y)=>Math.max(x,y))
 if(!(max>min))throw Error('Profundidade inválida')
 let g=new T.PlaneGeometry(img.width/img.height,1,150,150),p=g.attributes.position
 for(let i=0;i<p.count;i++)p.setZ(i,.24*(a[Math.round((i%151)*(w-1)/150)+Math.round(Math.floor(i/151)*(h-1)/150)*w]-min)/(max-min))
 g.computeVertexNormals()
 return {g,seconds:(performance.now()-start)/1000}
 }finally{await session.release()}
}
