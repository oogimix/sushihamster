(()=> {
'use strict';
const game=document.body.dataset.rankGame, isPon=game==='sushipon';
const { lang: rankingLang, t }=window.sushiRankI18n;
const modes=isPon?{stage:t('stage'),extra:t('extra'),endless:t('endless')}:{main:t('score')};
const startMode=isPon?'endless':'main', base='sushiham.rank.v1.', handleKey=base+'handle', autoKey=base+'auto-consent';
const jst=new Date(Date.now()+9*3600000);jst.setUTCDate(jst.getUTCDate()-((jst.getUTCDay()+6)%7));
const monday=jst.toISOString().slice(0,10), sunday=new Date(jst.getTime()+6*864e5).toISOString().slice(0,10);
const weekRange=monday.slice(5).replace('-', '/')+'〜'+sunday.slice(5).replace('-', '/');
const F=n=>Number(n).toLocaleString(rankingLang);
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const key=(s,k)=>base+game+'.'+(s.demo?'demo.':'play.')+s.mode+'.'+k;
const handle=()=>read(handleKey);
const online=window.sushiOnline;
const pref=()=>read(autoKey);
const running=new Set();
const rankedMode=m=>isPon?m==='endless':m==='main';
function abortAuto(){
 for(const item of running)if(item.automatic)item.controller.abort();
}

function best(s){const b=read(key(s,'best'));return Number.isFinite(b)&&b>=0?b:null;}
function week(s){const r=read(key(s,'this-week'));return r?.week===monday?r:null;}
function row(r,i,demo){
 const li=document.createElement('li');if(r.own)li.className='rank-own';
 const place=document.createElement('b'), label=document.createElement('span'), tag=document.createElement('small'), n=document.createElement('strong');
 place.textContent=String(i+1).padStart(2,'0');label.textContent=r.name;tag.textContent=r.own?t('own'):'';n.textContent=F(r.score);
 if(tag.textContent)label.append(tag);li.append(place,label,n);return li;
}
function updateAll(){ boards.forEach(b=>b.paint());}
function create(screen,name){
 const layer=document.getElementById(screen);if(!layer)return null;
 const card=document.createElement('section');
 card.className='rank-card';card.setAttribute('aria-labelledby','rank-h-'+screen);
 card.innerHTML='<header><div><h2 id="rank-h-'+screen+'">今週のトップ10</h2><p class="rank-dates"></p></div><div class="rank-best"><span>自分のベスト</span><strong></strong></div></header><ol class="rank-list"></ol><div class="rank-foot"><span class="rank-note"></span><button class="rank-expand" type="button" aria-expanded="false">10位まで見る</button></div>'+'<div class="rank-setting" hidden><span class="rank-setting-label"></span><button class="rank-toggle" type="button"></button></div>'+(name!=='top'?'<div class="rank-submit"><button class="rank-action" type="button">このスコアを登録</button><form class="rank-form" hidden><label>ハンドルネーム<input maxlength="16" required autocomplete="nickname" type="text"></label><small class="rank-explain"></small><div><button class="rank-confirm" type="submit">登録する</button><button class="rank-cancel" type="button">今回はしない</button></div></form><p class="rank-status" role="status"></p></div>':'');
 if(name==='top'){
  const how=layer.querySelector('.howto');layer.insertBefore(card,how);
  if(isPon){
   const sel=document.createElement('select');sel.className='rank-mode';sel.setAttribute('aria-label',t('mode'));
   for(const [v,t] of Object.entries(modes)){const o=document.createElement('option');o.value=v;o.textContent=t;sel.append(o)}
   sel.value=startMode;card.querySelector('header > div').append(sel);
  }
 }else{
  const anchor=layer.querySelector('#retryBtn,#allToExtraBtn');layer.insertBefore(card,anchor);
 }
 const E=q=>card.querySelector(q);
 E('h2').textContent=t('top');E('.rank-best span').textContent=t('best');
 E('.rank-expand').textContent=t('show10');
 if(name!=='top'){
   E('.rank-action').textContent=t('submit');E('label').firstChild.textContent=t('handle');
   E('.rank-confirm').textContent=t('register');E('.rank-cancel').textContent=t('skip');
 }
 const b={layer,card,s:{mode:startMode,demo:false},expanded:false,paint};
 const submit=E('.rank-action'), form=E('form'), input=E('input'), stat=E('.rank-status'), more=E('.rank-expand'), setting=E('.rank-setting'), toggle=E('.rank-toggle');
 E('.rank-dates').textContent=weekRange+'（JST）';
 function say(t){if(stat)stat.textContent=t;}
 function current(s){return b.s===s&&!s.detached;}
 function setPref(value){return put(autoKey,value);}
 toggle.addEventListener('click',()=>{
  if(pref()==='on'){
   if(!setPref('off'))return;
   abortAuto();if(!b.s.demo)say(t('offNote'));
  }else if(pref()==='off'){
   if(name!=='top'&&b.s.run&&!b.s.finished&&!b.s.pending&&!b.s.demo){
    showForm(true);return;
   }
   if(!setPref(null))return;
  }
  updateAll();
 });

 function paint(){
  const s=b.s, h=best(s), saved=week(s); const net=b.network;
  E('.rank-best strong').textContent=h===null?t('none'):F(h);
  E('.rank-note').textContent=s.demo?t('sample'):net?.own!=null?t('weekly',F(net.own)):net?.state==='pending'?t('loading'):net?.state==='offline'?t('offline'):net?.supported===false?(isPon?t('local'):t('unavailable')):net?.rows?.length?'':t('empty');
  if(isPon&&name!=='top')E('.rank-dates').textContent=modes[s.mode]+' / '+weekRange+'（JST）';
  const all=(net?.rows??[]).map(n=>({name:n.handle,score:n.score,own:n.own}));
  all.sort((a,b)=>b.score-a.score||Number(!!b.own)-Number(!!a.own));
  E('.rank-list').replaceChildren(...all.slice(0,b.expanded?10:3).map((r,i)=>row(r,i,s.demo)));
  more.hidden=all.length<=3;more.setAttribute('aria-expanded',String(b.expanded));more.textContent=b.expanded?t('show3'):t('show10');
  const consent=pref(), chosen=handle();
  setting.hidden=s.demo||(!chosen&&!consent)||(name==='top'&&consent===null);
  E('.rank-setting-label').textContent=consent==='on'?t('autoOn'):consent==='off'?t('autoOff'):t('askAuto');
  toggle.hidden=!consent||(name==='top'&&consent!=='on');
  toggle.textContent=consent==='on'?t('off'):t('on');
  if(submit){
   submit.hidden=(!s.demo&&(!s.run||s.score<=0))||!form.hidden||!!s.finished;
   submit.textContent=s.pending?t('saving'):s.retry?t('retry'):consent==='off'&&!s.demo?t('submitOnce'):t('submit');
   submit.disabled=!!s.pending;
   if(chosen)submit.title=t('displayName',chosen);
   if(s.retry&&Number.isFinite(s.run?.expiry)&&Date.now()>s.run.expiry){submit.hidden=true;}
  }
 }
 more.addEventListener('click',()=>{b.expanded=!b.expanded;paint();});
 E('select')?.addEventListener('change',e=>{b.s.mode=e.target.value;b.expanded=false;b.refresh();});
 b.refresh=async()=>{if(b.s.demo){paint();return;}const mode=b.s.mode,tick=(b.refreshID??0)+1;b.refreshID=tick;b.network={state:'pending'};paint();try{const n=await online.board(game,mode);if(b.refreshID===tick)b.network=n;}catch{if(b.refreshID===tick)b.network={state:'offline'};}if(b.refreshID===tick)paint();};
 card.addEventListener('keydown',e=>e.stopPropagation());
 function showForm(consent,focus=true){
  const s=b.s;if(s.pending||s.finished)return;
  s.askConsent=consent;
  form.hidden=false;input.value=handle()||'';say('');
  E('.rank-confirm').textContent=consent?t('register'):t('registerDemo');
  E('.rank-explain').textContent=consent?t('consent'):t('demoConsent');
  paint();if(focus)input.focus();
 }
 async function save(n,{automatic=false,consent=false}={}){
  const s=b.s;
  if(s.detached||s.pending||s.finished)return;
  if(!n||Array.from(n).length>16||/[\p{Cc}\p{Cf}]/u.test(n)){say(t('invalidName'));return;}
  if(!s.demo){
   if(!s.run||s.score<=0||!rankedMode(s.mode))return;
   if(Number.isFinite(s.run.expiry)&&Date.now()>s.run.expiry){s.finished=true;form.hidden=true;paint();say(t('expired'));return;}
   if(consent){
    if(!put(handleKey,n)||!setPref('on')){say(t('settingsError'));return;}
    form.hidden=true;updateAll();
   }
   if(automatic&&pref()!=='on')return;
   // No scheduled background retries. Returning to play never blocks the game.
   const task={automatic,controller:new AbortController()};
   running.add(task);s.pending=true;s.retry=false;paint();say(t('savingRank'));
   try{
    const r=await online.submit(s.run,n,task.controller.signal);
    s.finished=true;
    if(current(s)){
     form.hidden=true;paint();
     say(r.improved===false?t('unchanged',F(r.best)):t('done',F(r.verified)));
     b.refresh();
    }
    top.refresh();
   }catch(error){
    if(error.message==='invalid_replay'||error.message==='run_closed'){s.finished=true;}
    else s.retry=!s.run.expiry||Date.now()<s.run.expiry;
    if(current(s))say(task.controller.signal.aborted?t('stopped'):error.message==='run_closed'?t('expired'):error.message==='invalid_replay'?t('rejected'):error.message==='slow_down'?t('slow'):t('failed'));
   }finally{running.delete(task);s.pending=false;if(current(s))paint();}
   return;
  }
  const existing=week(s);
  if(existing?.score>s.score){say(t('demoUnchanged'));return;}
  if(!put(key(s,'this-week'),{week:monday,name:n,score:s.score})){say(t('demoError'));return;}
  s.finished=true;form.hidden=true;paint();say(t('demoDone'));
 }
 submit?.addEventListener('click',()=>{
  const s=b.s,n=handle();
  if(s.demo){showForm(false);return;}
  if(!n||pref()===null){showForm(true);return;}
  void save(n);
 });
 form?.addEventListener('submit',e=>{e.preventDefault();void save(input.value.trim().replace(/\s+/gu,' '),{consent:!!b.s.askConsent});});
 E('.rank-cancel')?.addEventListener('click',()=>{form.hidden=true;say('');paint();submit.focus();});
 b.didLeave=()=>{b.s.detached=true;form&&(form.hidden=true);};
 b.setResult=s=>{
  if(s.run?.ticket&&s.run.ticket===b.s.run?.ticket)return;
  b.s=s;b.expanded=false;form.hidden=true;input.value='';say('');
  const previousBest=best(s); if(previousBest===null||s.score>previousBest)put(key(s,'best'),s.score);
  updateAll();
  if(!s.demo){
   b.refresh();
   if(!s.run||s.score<=0)say(t('localRound'));
   else if(rankedMode(s.mode)&&pref()==='on'&&handle())void save(handle(),{automatic:true});
   else if(rankedMode(s.mode)&&(!handle()||pref()===null))showForm(true,false);
  }
 };

 return b;
}
const top=create('titleScreen','top'), over=create('gameoverScreen','result'), clear=create('allclearScreen','result');
const boards=[top,over,clear].filter(Boolean);
window.sushiRankResult=(target,mode,score,run)=>{
 if(!Object.hasOwn(modes,mode)||!Number.isFinite(score)||score<0)return;
 (target==='allclearScreen'?clear:over)?.setResult({mode,score:Math.floor(score),demo:false,run});
};
for(const [board,selectors] of [[over,'#toTitleBtn,#retryBtn'],[clear,'#allToTitleBtn,#allToExtraBtn']]){
 board?.layer.querySelectorAll(selectors).forEach(button=>button.addEventListener('click',()=>{board.didLeave();},true));
}
window.addEventListener('storage',e=>{if(e.key===autoKey||e.key===handleKey){if(pref()!=='on')abortAuto();updateAll();}});

updateAll();top.refresh();
})();
