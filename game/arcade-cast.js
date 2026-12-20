(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const slots = [...document.querySelectorAll('.cast-lineup .cast-column')].map(tile => {
    const card=tile.querySelector('.cast-card');
    const spin=document.createElement('img'); spin.className='cast-spin'; spin.alt=''; spin.width=spin.height=240;
    card.append(spin);
    return {tile,spin,fx:tile.querySelector('.cast-fx'),state:0};
  });
  const cache = new Map();
  const clip = name => {
    if (reduced.matches) return Promise.resolve(null);
    if (!cache.has(name)) {
      cache.set(name,fetch('../cast/'+name+'-spin.webp').then(r=>{
        if (!r.ok) throw Error('Animation unavailable');
        return r.blob();
      }).catch(()=>{cache.delete(name);return null;}));
    }
    return cache.get(name);
  };
  let turn=0,last=-Infinity,epoch=0,started=false;
  const next=[2,1,3,0,4];
  function stop(s) {
    s.state++;
    clearTimeout(s.timer);
    s.tile.dataset.action='';
    s.spin.onload=s.spin.onerror=null;
    s.spin.classList.remove('is-playing');
    s.spin.removeAttribute('src');
    if(s.url)URL.revokeObjectURL(s.url);
    s.url=null;
  }
  function reset() {
    epoch++;
    turn=0;last=-Infinity;
    slots.forEach(stop);
  }
  function cheer(s,caption,big) {
    if (s.tile.dataset.action) {
      if(big){s.fx.textContent=caption;s.tile.dataset.action='big';}
      return;
    }
    const state=++s.state;
    s.fx.textContent=caption;
    void s.tile.offsetWidth;
    s.tile.dataset.action=big?'big':'cheer';
    s.timer=setTimeout(()=>stop(s),1550);
    if(reduced.matches)return;
    clip(s.tile.dataset.cast).then(blob=>{
      if(!blob||state!==s.state||reduced.matches)return;
      s.url=URL.createObjectURL(blob);
      s.spin.onload=()=>{
        if(state!==s.state)return;
        s.spin.classList.add('is-playing');
        setTimeout(()=>{if(state===s.state)s.spin.classList.remove('is-playing');},1000);
      };
      s.spin.src=s.url;
    });
  }
  window.arcadeCastReaction=(kind,value)=>{
    if(kind==='reset'){reset();started=true;slots.forEach(s=>void clip(s.tile.dataset.cast));return;}
    if(kind==='gameover'||kind==='title'){reset();return;}
    if(!['merge','bigjump','celebrate','chain','combo','score'].includes(kind))return;
    const now=performance.now(),big=kind==='celebrate'||value===99;
    if(!big&&now-last<500)return;
    last=now;
    const caption=big?'\u2605':kind==='chain'?'\u00d7'+value:kind==='combo'||kind==='score'?'+'+value:'\u2728';
    if(big){const group=epoch;next.forEach((n,i)=>setTimeout(()=>{if(epoch===group)cheer(slots[n],caption,true);},i*60));}
    else cheer(slots[next[turn++%next.length]],caption,false);
  };
  reduced.addEventListener('change',()=>{slots.forEach(stop);if(!reduced.matches&&started)slots.forEach(s=>void clip(s.tile.dataset.cast));});
})();
