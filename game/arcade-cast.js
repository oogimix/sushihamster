(() => {
  const root = document.querySelector('.arcade');
  const game = root.classList.contains('arcade--pon') ? 'pon' : 'merge';
  const slots = ['leftChar','rightChar'].map(id => {
    const tile = document.getElementById(id);
    return {tile, img:tile.querySelector('img'), source:tile.querySelector('source'), label:tile.querySelector('figcaption'), fx:tile.querySelector('.cast-fx')};
  });
  const heads = ['sushihamster','sushifairy'];
  const guests = game === 'pon' ? ['recordolphin','kakapop','vibestar'] : ['kakapop','vibestar','recordolphin'];
  let turn=0, last=-Infinity, timer=0;
  const set = (slot, name) => {
    if(slot.tile.dataset.cast === name) return;
    slot.tile.dataset.cast=name;
    slot.source.srcset='../cast/'+name+'-move.webp';
    slot.img.src='../cast/'+name+'.webp';
    slot.label.textContent=name;
  };
  const reset=() => {
    clearTimeout(timer);
    slots.forEach((s,i)=>{ set(s,heads[i]); s.tile.dataset.action=''; });
  };
  const animate=(s,action,caption) => {
    s.tile.dataset.action='';
    // Restart only on a game event. No animation loop or canvas renderer.
    void s.tile.offsetWidth;
    s.fx.textContent=caption;
    s.tile.dataset.action=action;
  };
  window.arcadeCastReaction = (kind, value) => {
    if(kind==='reset'||kind==='gameover'){ reset(); if(kind==='reset'){turn=0;last=-Infinity;} return; }
    if(!['merge','bigjump','celebrate','chain','combo'].includes(kind)) return;
    const now=performance.now(), big=kind==='celebrate'||value===99;
    if(!big && now-last<540) return;
    last=now;
    clearTimeout(timer);
    const i=turn%2, current=slots[i], other=slots[1-i];
    const guest=guests[turn%guests.length];
    turn++;
    set(other, heads[1-i]); other.tile.dataset.action='';
    set(current,guest);
    animate(current,big?'big':'cheer', big?'★': kind==='chain' ? '×'+value : kind==='combo' ? '+'+value : '✦');
    timer=setTimeout(reset,1900);
  };
})();
