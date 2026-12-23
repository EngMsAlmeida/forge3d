// Dimensionless game resources. Coefficients are gameplay choices, not clinical parameters.
export const initial={effort:.15,power:.85,pulse:72,breaths:15,energy:.85,oxygen:.97,water:.8,food:.55,waste:.16,bladder:.25,fatigue:0,beat:0,air:0,gut:0,manual:0}
export function stateFrom(data){
 let state={...initial}
 for(let k in initial){
  let v=data?.[k]??initial[k]
  if(!Number.isFinite(v)||v<0||v>({pulse:220,breaths:55}[k]??1))throw Error('Estado inválido de '+k)
  state[k]=v
 }
 return state
}
export const unit=v=>Math.min(1,Math.max(0,v)),wave=t=>.5-.5*Math.cos(2*Math.PI*t)
export function step(s,dt,activity=0){
 if(!Number.isFinite(dt)||dt<0||dt>1||!Number.isFinite(activity))throw Error('Passo inválido')
 const load=unit(Math.max(s.effort,activity,s.manual*.6))
 const follow=(key,target,rate)=>s[key]+=(target-s[key])*(1-Math.exp(-dt*rate))
 follow('pulse',68+load*99+20*s.fatigue,.57)
 follow('breaths',13+26*load+8*s.fatigue,.4)
 const supply=s.water*(s.pulse/100),demand=.009+.055*load
 follow('oxygen',unit(.88+s.breaths*.013-load*.51-.25*(1-s.water)),.43)
 const digested=Math.min(s.food,.007*dt*(1-.4*load))
 s.food-=digested
 s.energy=unit(s.energy+digested*1.36-demand*dt*.5)
 const filtered=Math.min(s.waste,.015*supply*dt*(1-s.bladder))
 s.waste=unit(s.waste+dt*load*.008+digested*.21-filtered)
 s.water=unit(s.water-dt*(.0008+.0025*load)-filtered*.18)
 s.bladder=unit(s.bladder+filtered*.79)
 s.fatigue=unit(s.fatigue+dt*(load*.04+.03*s.waste+.04*(1-s.oxygen)-.039*(1-load)*s.energy))
 s.beat=(s.beat+s.pulse*dt/60)%1;s.air=(s.air+s.breaths*dt/60)%1;s.gut=(s.gut+dt*.18)%1
}
