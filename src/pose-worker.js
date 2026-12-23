import {PoseLandmarker, FilesetResolver} from '@mediapipe/tasks-vision'

self.onmessage=async({data:{image,device}})=>{
 const diagnostics=[]
 console.error=(...items)=>diagnostics.push(items.join(' '))
 try{
  const files=await FilesetResolver.forVisionTasks(new URL('/wasm',location.href).href)
  const surface=new OffscreenCanvas(1,1)
  const gl=surface.getContext('webgl2',{powerPreference:'high-performance'})
  const ext=gl?.getExtension('WEBGL_debug_renderer_info')
  const adapter=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'desconhecido'
  const model=await PoseLandmarker.createFromOptions(files,{
   canvas:surface,
   baseOptions:{modelAssetPath:new URL('/pose.task',location.href).href,delegate:device},
   outputSegmentationMasks:device==='GPU',numPoses:2,runningMode:'IMAGE',
   minPoseDetectionConfidence:.45,minPosePresenceConfidence:.48
  })
  const canvas=new OffscreenCanvas(image.width,image.height)
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0)
  const result=model.detect(device==='CPU'?ctx.getImageData(0,0,image.width,image.height):image)
  const mask=result.segmentationMasks?.[0]
  const pixels=mask?.getAsFloat32Array().slice()
  postMessage({landmarks:result.landmarks,adapter,mask:mask&&{width:mask.width,height:mask.height},pixels},pixels?[pixels.buffer]:[])
  result.close();model.close()
 }catch(error){postMessage({error:String(error)+' '+diagnostics.join(' ').slice(-800)})}
}
