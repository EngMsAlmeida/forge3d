importScripts('ort.wasm.min.js')
ort.env.wasm.numThreads=1
ort.env.wasm.wasmPaths=new URL('.',self.location.href).href
onmessage=async e=>{
 try{
 let session=await ort.InferenceSession.create('depth.onnx',{executionProviders:['wasm']})
 let result=await session.run({[session.inputNames[0]]:new ort.Tensor('float32',e.data,[1,3,518,518])})
 let out=result[session.outputNames[0]]
 postMessage({a:out.data,w:out.dims.at(-1),h:out.dims.at(-2)})
 }catch(ex){postMessage({error:String(ex)})}
}
