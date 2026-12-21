// Shared code for ranked Nigiriko. Inject the same pinned Matter.js in both engines.
export const STEP_MS = 1000 / 60;
const MAX_TICKS = 60 * 60 * 12;
const MAX_DROPS = 950;
const BW = 360, BH = 560, DEAD_LINE = Math.round(BH * .135);
const RADII = [.042,.054,.072,.090,.112,.138,.164,.190,.220,.250,.284].map(r => r * BW);
const DROP_COOLDOWN_MS = 380, OVERFLOW_GRACE = 120;
export function createNigiriko(Matter, seed) {
  if (!Matter || !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw new TypeError('Invalid runtime or seed');
  const {Engine, Bodies, Body, Composite, Events} = Matter;
  let id = (seed >>> 0) || 0x9e3779b9;
  const rng = () => {
    id ^= id << 13; id ^= id >>> 17; id ^= id << 5;
    return (id >>> 0) / 4294967296;
  };
  const pick = () => Math.floor(rng() * 5);
  const engine = Engine.create();
  engine.world.gravity.y = 1;
  engine.positionIterations = engine.velocityIterations = 8;
  const t = 60, wall = {isStatic:true, restitution:.1, friction:.6};
  // The pinned engine shares its internal ID counter across games.
  // Stable body IDs let the simulation use the same collision pair order.
  let bodyId=1;
  const add=b=>{b.id=bodyId++;Composite.add(engine.world,b);return b;};
  add(Bodies.rectangle(BW/2, BH+t/2, BW+t*2, t, wall));
  add(Bodies.rectangle(-t/2, BH/2, t, BH*2, wall));
  add(Bodies.rectangle(BW+t/2, BH/2, t, BH*2, wall));
  const fruits = [];
  let currentTier=pick(), nextTier=pick(), score=0, tick=0, cooldown=0, overflow=0, over=false, nearDanger=false, events=[];
  function fruit(tier, x, y) {
    const b = Bodies.circle(x, y, RADII[tier], {restitution:.12,friction:.55,frictionStatic:.7,density:.0012,slop:.02});
    b.tier=tier; b.merging=false; b.bornTick=tick;
    add(b); fruits.push(b);
    return b;
  }
  function remove(b) {
    Composite.remove(engine.world,b);
    fruits.splice(fruits.indexOf(b), 1);
  }
  Events.on(engine,'collisionStart',({pairs}) => {
    for (const {bodyA:a,bodyB:b} of pairs) {
      if (a.tier===undefined || a.tier!==b.tier || a.merging || b.merging) continue;
      a.merging=b.merging=true;
      const x=(a.position.x+b.position.x)/2, y=(a.position.y+b.position.y)/2;
      const nt=a.tier+1;
      remove(a); remove(b);
      let gained;
      if (nt < RADII.length) {
        const nb=fruit(nt,x,y);
        Body.setVelocity(nb,{x:(rng()-.5)*1.5,y:-1.5});
        gained=(nt+1)*(nt+1)*10;
      } else gained=3000;
      score+=gained;
      events.push({kind:'merge',tier:nt,gained,x,y});
    }
  });
  function step(dropX100=null) {
    if (over) return false;
    events=[];
    if (dropX100!==null) {
      if (!Number.isInteger(dropX100) || dropX100<0 || dropX100>BW*100 || cooldown>0) return false;
      const r=RADII[currentTier];
      const x=Math.max(r+2,Math.min(BW-r-2,dropX100/100));
      const b=fruit(currentTier,x,DEAD_LINE*.4);
      Body.setVelocity(b,{x:0,y:.5});
      currentTier=nextTier; nextTier=pick(); cooldown=DROP_COOLDOWN_MS;
      events.push({kind:'drop',x});
    }
    cooldown=Math.max(0,cooldown-STEP_MS);
    Engine.update(engine,STEP_MS);
    ++tick;
    const settled=fruits.filter(b => b.velocity.x*b.velocity.x+b.velocity.y*b.velocity.y<.81 && (tick-b.bornTick)*STEP_MS>800);
    const hasOverflow=settled.some(b=>b.position.y<DEAD_LINE);
    nearDanger=settled.some(b=>b.position.y-b.circleRadius<DEAD_LINE+b.circleRadius*1.5);
    overflow=hasOverflow?overflow+STEP_MS:Math.max(0,overflow-STEP_MS*2.5);
    over=overflow>=OVERFLOW_GRACE;
    return true;
  }
  return {step,state() { return {currentTier,nextTier,tick,over,score,overflow,nearDanger,canDrop:!over&&cooldown<=0,fruits,events}; }};
}
export function verifyNigiriko(Matter,replay,{mode,seed,duration}={}) {
  const fail=(kind)=>{console.warn('nigiriko replay rejected:',kind);return {failure:kind};};
  if (!Number.isFinite(duration) || duration<0 || (Number.isInteger(replay?.ticks) && replay.ticks*STEP_MS>duration+1000)) return fail('clock');
  if (!Number.isInteger(seed) || seed<0 || seed>0xffffffff) return fail('seed');
  if (mode!=='main' || !replay || replay._v!==3 || !Number.isInteger(replay.ticks)
      || replay.ticks<1 || replay.ticks>MAX_TICKS || !Array.isArray(replay.drops)
      || replay.drops.length<1 || replay.drops.length>MAX_DROPS
      || !Number.isFinite(duration) || duration<0 || replay.ticks*STEP_MS>duration+1000
      || !Number.isInteger(seed) || seed<0 || seed>0xffffffff) return fail('shape');
  let prior=-1;
  for (const e of replay.drops) {
    if (!Array.isArray(e) || e.length!==2 || !Number.isInteger(e[0]) || e[0]<=prior || e[0]>=replay.ticks
        || !Number.isInteger(e[1]) || e[1]<0 || e[1]>36000) return fail('event_shape');
    prior=e[0];
  }
  const sim=createNigiriko(Matter,seed);
  let i=0;
  const limit=replay.ticks;
  for (let t=0; t<limit; t++) {
    const drop=replay.drops[i]?.[0]===t?replay.drops[i++][1]:null;
    if (!sim.step(drop)) return fail('event_rejected');
    const s=sim.state();
    if (s.over) return s.tick===replay.ticks&&i===replay.drops.length ? {score:s.score} : fail('terminal_disagreement');
  }
  return fail('no_terminal');
}
