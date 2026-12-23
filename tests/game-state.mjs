import assert from 'node:assert/strict'
import {stateFrom,step} from '../src/game-state.mjs'
const a=stateFrom(),b=stateFrom()
for(let i=0;i<600;i++){step(a,1/60,1);step(b,1/60,0)}
assert.ok(a.pulse>b.pulse&&a.energy<b.energy&&a.oxygen<b.oxygen&&a.fatigue>b.fatigue)
assert.ok(a.food<.55&&a.bladder>.25)
const tired=a.fatigue
for(let i=0;i<1800;i++)step(a,1/60,0)
assert.ok(a.fatigue<tired)
for(let i=0;i<36000;i++)step(b,1/60,(i%200)/200)
assert.deepEqual(stateFrom(JSON.parse(JSON.stringify(b))),b)
assert.throws(()=>step(a,-1))
assert.throws(()=>stateFrom({energy:1.1}))
console.log('OK · esforço, recuperação, digestão, filtração, persistência e limites')
