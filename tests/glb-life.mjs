import fs from 'node:fs'
import assert from 'node:assert/strict'
const file=fs.readFileSync(new URL('../examples/layers.glb',import.meta.url))
assert.equal(file.toString('ascii',0,4),'glTF')
const n=file.readUInt32LE(12),g=JSON.parse(file.toString('utf8',20,20+n)),base=28+n
const found=new Set()
for(const animation of g.animations){
 for(const channel of animation.channels.filter(c=>c.target.path==='weights')){
  const node=g.nodes[channel.target.node],mesh=g.meshes[node.mesh]
  const count=mesh.primitives[0].targets.length
  const track=animation.samplers[channel.sampler]
  const output=g.accessors[track.output],view=g.bufferViews[output.bufferView]
  assert.equal(output.count,g.accessors[track.input].count*count)
  const values=new Float32Array(file.buffer,file.byteOffset+base+(view.byteOffset||0)+(output.byteOffset||0),output.count)
  assert.ok(values.every(v=>Number.isFinite(v)&&v>=0&&v<=1))
  if(values.some((v,i)=>Math.abs(v-values[i%count])>.001))found.add(node.name)
 }
}
for(let key of ['Músculos','Coração','Pulmões','Diafragma','Intestino delgado'])assert.ok(found.has(key),key)
console.log('Canais de deformação com variação real:',[...found].join(', '))
