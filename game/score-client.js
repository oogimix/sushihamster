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
async function participant(){
 if(token())return token();
 if(!pending)pending=request('participant',{body:{},useToken:false,timeout:1200}).then(({token})=>{transient=token;try{localStorage.setItem(tk,token)}catch{}return token;}).finally(()=>{pending=null;});
 return pending;
}
window.sushiOnline={
 status:()=>status??(status=request('status',{timeout:1500,useToken:false}).catch(e=>{status=null;throw e;})),
 async board(game,mode){return request('board?'+new URLSearchParams({game,mode}),{timeout:5000});},
 async start(game,mode){
  try{
   const r=await this.status();if(!r.supported?.[game]?.includes(mode))return null;
   await participant();return await request('start',{body:{game,mode},timeout:1500});
  }catch(error){
   // Credentials belong to this browser. If an abandoned anonymous ID was pruned,
   // fall back locally now; the next eligible play can use a fresh registration.
   if(error?.message==='no_participant'){transient=null;try{localStorage.removeItem(tk);localStorage.removeItem('sushiham.rank.v1.auto-consent');}catch{}}
   return null;
  }
 },
 submit(run,name,signal){
  return request('submit',{body:{ticket:run.ticket,replay:run.replay,handle:name},timeout:7500,signal});
 }
};
})();
