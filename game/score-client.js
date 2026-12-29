(()=>{
'use strict';
const base='https://sushihamster-scoreboard.vibes-takachan.chatgpt.site/api/score/', tk='sushiham.rank.network.v1.token';
let pending, status;
const load=()=>{try{return localStorage.getItem(tk)}catch{return null}};
let transient;
function token(){return load()??transient;}
async function request(path,{body,timeout=2000,useToken=true,signal}={}){
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),timeout);
 const stop=()=>controller.abort();
 if(signal?.aborted)stop();else signal?.addEventListener('abort',stop,{once:true});
 const headers={'Accept':'application/json'};
 if(useToken&&token())headers.Authorization='Bearer '+token();
 if(body!==undefined)headers['Content-Type']='application/json';
 try{
 const res=await fetch(base+path,{method:body===undefined?'GET':'POST',headers,body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',cache:'no-store',signal:controller.signal});
 let r;try{r=await res.json()}catch{throw new Error('offline');}
 if(!res.ok)throw new Error(r?.error??'offline');
 return r;
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',stop);}
}
async function participant(timeout=1200){
 if(token())return token();
 if(!pending)pending=request('participant',{body:{},useToken:false,timeout}).then(({token})=>{transient=token;try{localStorage.setItem(tk,token)}catch{}return token;}).finally(()=>{pending=null;});
 return pending;
}
window.sushiOnline={
 status:(timeout=1500)=>status??(status=request('status',{timeout,useToken:false}).catch(e=>{status=null;throw e;})),
 async board(game,mode){return request('board?'+new URLSearchParams({game,mode}),{timeout:5000});},
 async start(game,mode){
  const isPon=game==='sushipon', timeout=isPon?3500:1500;
  try{
   const r=await this.status(timeout);if(!r.supported?.[game]?.includes(mode))return null;
   await participant(isPon?3500:1200);
   try{return await request('start',{body:{game,mode},timeout});}
   catch(error){
    if(error?.message!=='no_participant')throw error;
    transient=null;try{localStorage.removeItem(tk);localStorage.removeItem('sushiham.rank.v1.auto-consent');}catch{}
    if(!isPon)return null;
    // Recover a pruned browser token once, before starting the game.
    await participant(3500);return await request('start',{body:{game,mode},timeout});
   }
  }catch{return null;}
 },
 submit(run,name,signal){
  return request('submit',{body:{ticket:run.ticket,replay:run.replay,handle:name},timeout:7500,signal});
 }
};
})();

