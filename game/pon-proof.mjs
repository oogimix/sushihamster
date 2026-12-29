// Generated from the Sushi Pon Endless game rules; no browser dependencies.
export const PON_DT=16, PON_CELL=44, PON_MAX_TICKS=112500, PON_MAX_ACTIONS=12000; // 30 min, bounded replay
export function createPonRandom(seed){ let a; if(typeof seed==="number") a=seed>>>0; else if(typeof seed==="string" && seed.length<=128 && seed.length){ a=2166136261; for(let i=0;i<seed.length;i++) a=Math.imul(a^seed.charCodeAt(i),16777619)>>>0; } else return null; return ()=>{a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;}; }
export function createPonRun(seed,version=1){ const random=createPonRandom(seed); if(!random)return null;
const COLS = 6;
const ROWS_VISIBLE = 9;      // visible rows
const ROWS = ROWS_VISIBLE + 1; // +1 incoming row at bottom (partial)
const TYPES = ['maguro','salmon','tamago','ebi','kappa','nori']; // 6 types
const ST_IDLE='idle', ST_SWAP='swap', ST_FALL='fall', ST_MATCH='match', ST_POP='pop';
const SWAP_MS = 70;
const FALL_PER_CELL = 50;
const FLASH_MS = 200;
const POP_EACH_MS = 80;
const LAND_SQUASH_MS = 110;
const GAMEOVER_GRACE = 2000; // ms top-row overflow tolerated (reduced by level)
const CELL=PON_CELL, gameMode="endless", order=null, stage=1, TYPE_COLORS={};
let grid,nextRow,cursor={c:2,r:ROWS-4},score=0,level=1,raiseOffset=0,stopTimer=0,dangerTimer=0,elapsed=0,chainCounter=0,raiseLockTimer=0,needMatchCheck=false,pendingActiveChain=false,gameState="playing",stageRemain=0,raiseSpeed=baseRaiseSpeed();
let manualRaiseHeld=false, manualRaiseRemaining=0, manualRaiseCredit=0;
const MANUAL_RAISE_ROWS_PER_SEC=3.2;
function playSwap(){}
function playChain(){}
function playCombo(){}
function playClear(){}
function showPopup(){}
function showScorePopup(){}
function charNotify(){}
function spawnParticles(){}
function updateHUD(){}
function stepParticles(){}
function clearFallMarks(){}
function noteWave(){}
function stageClear(){}
function gameOver(){gameState="over";}
function newCell(type){
  return {type, state:ST_IDLE, t:0,
    swapDX:0,        // animation offset for swap (in cells, animated to 0)
    fallY:0,         // pixel offset during fall (positive = above target)
    squash:0,        // squash animation 0..1
    chain:false,     // part of a chain (for active-chain flagging)
    popIndex:0, popDelay:0 // for staggered pop
  };
}

function makeNextRow(){
  // Generate a row that won't immediately create 3-in-a-row with itself
  // or with the existing bottom rows (vertical).
  const avail = activeTypes();
  const row = new Array(COLS).fill(null);
  for(let c=0;c<COLS;c++){
    let tries=0, t;
    do{
      t = avail[(random()*avail.length)|0];
      tries++;
    }while(tries<40 && badPlacement(row, c, t));
    row[c]=t;
  }
  return row;
}

function badPlacement(row, c, t){
  // horizontal: two same to the left
  if(c>=2 && row[c-1]===t && row[c-2]===t) return true;
  // vertical: would create 3 with the two existing bottom rows above the incoming row
  const r0 = ROWS-1;            // incoming row index
  const above1 = grid[r0-1] && grid[r0-1][c] ? grid[r0-1][c].type : null;
  const above2 = grid[r0-2] && grid[r0-2][c] ? grid[r0-2][c].type : null;
  if(above1===t && above2===t) return true;
  return false;
}

function activeTypes(){
  if(gameMode==='stage'){
    return stage>=4 ? TYPES : TYPES.slice(0,5);
  }
  return level>=4 ? TYPES : TYPES.slice(0,5);
}

function initGrid(){
  grid = [];
  for(let r=0;r<ROWS;r++){ grid.push(new Array(COLS).fill(null)); }
  // Fill bottom ~5 rows with safe random panels (no 3-in-a-row at start)
  const startRows = 5;
  const avail = activeTypes();
  for(let r=ROWS-2; r>=ROWS-1-startRows; r--){
    for(let c=0;c<COLS;c++){
      let tries=0, t;
      do{
        t = avail[(random()*avail.length)|0]; tries++;
      }while(tries<40 && wouldMatchAt(r,c,t));
      grid[r][c]=newCell(t);
    }
  }
}

function wouldMatchAt(r,c,t){
  // check if placing t at r,c forms a 3 with already-placed left/below
  // horizontal left
  if(c>=2 && grid[r][c-1] && grid[r][c-1].type===t && grid[r][c-2] && grid[r][c-2].type===t) return true;
  // vertical below (rows below are higher r index)
  if(grid[r+1] && grid[r+1][c] && grid[r+1][c].type===t &&
     grid[r+2] && grid[r+2][c] && grid[r+2][c].type===t) return true;
  // vertical above
  if(grid[r-1] && grid[r-1][c] && grid[r-1][c].type===t &&
     grid[r-2] && grid[r-2][c] && grid[r-2][c].type===t) return true;
  return false;
}

function baseRaiseSpeed(){ return CELL * 0.18; } // px/s baseline; scales with level

function clampCursor(){
  cursor.c = Math.max(0, Math.min(COLS-2, cursor.c));
  cursor.r = Math.max(0, Math.min(ROWS-2, cursor.r)); // can't target the incoming row (ROWS-1)
}

function moveCursor(dx,dy){
  cursor.c += dx; cursor.r += dy; clampCursor();
}

function trySwap(){
  if(gameState!=='playing') return;
  const r=cursor.r, c=cursor.c;
  const a = grid[r][c], b = grid[r][c+1];
  // Can't swap if either is mid-animation (match/pop/fall) — but allow swapping
  // idle cells or with empty. We allow swap with empty space.
  if(a && (a.state===ST_MATCH||a.state===ST_POP)) return;
  if(b && (b.state===ST_MATCH||b.state===ST_POP)) return;
  if(a && a.state===ST_FALL) return;
  if(b && b.state===ST_FALL) return;
  if(!a && !b) return; // nothing to swap
  if(order){if(a)a.afterPop=0;if(b)b.afterPop=0;}
  // perform swap
  grid[r][c]=b; grid[r][c+1]=a;
  if(b){ b.state=ST_SWAP; b.t=0; b.swapDX=1; }   // b moved left -> came from +1
  if(a){ a.state=ST_SWAP; a.t=0; a.swapDX=-1; }  // a moved right
  pendingActiveChain = true; // a swap may connect a chain when nearby cells land
  playSwap();
}

function manualRaise(){
  if(gameState!=='playing') return;
  if(version===3){queueManualRaise();return;}
  if(isBusy()) return; // don't manual-raise during resolve
  if(raiseLockTimer>0) return;
  raiseOffset += CELL; // will be normalized in update -> commits a row
  score += 1; // small bonus for manual raise
  raiseLockTimer = 120;
}
function queueManualRaise(){
  if(isBusy()||raiseLockTimer>0||topRowOccupied())return;
  manualRaiseRemaining=Math.max(manualRaiseRemaining,CELL);
  raiseLockTimer=120;
}
function setManualRaiseHeld(held){
  if(held===manualRaiseHeld)return;
  if(held&&gameState!=='playing')return;
  manualRaiseHeld=held;
  if(held)manualRaiseRemaining=0;
}
function stepManualRaise(dt){
  if(topRowOccupied()){manualRaiseRemaining=0;return false;}
  if(!manualRaiseHeld&&manualRaiseRemaining<=0)return false;
  if(isBusy())return false;
  const maxDelta=CELL*MANUAL_RAISE_ROWS_PER_SEC*dt/1000;
  const delta=manualRaiseHeld?maxDelta:Math.min(maxDelta,manualRaiseRemaining);
  if(!manualRaiseHeld)manualRaiseRemaining=Math.max(0,manualRaiseRemaining-delta);
  raiseOffset+=delta;
  manualRaiseCredit+=delta;
  while(manualRaiseCredit+1e-9>=CELL){manualRaiseCredit=Math.max(0,manualRaiseCredit-CELL);score++;}
  return delta>0;
}

function isBusy(){
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    const cell=grid[r][c];
    if(cell && cell.state!==ST_IDLE) return true;
  }
  return false;
}

function anyMatchingOrPopping(){
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    const cell=grid[r][c];
    if(cell && (cell.state===ST_MATCH||cell.state===ST_POP)) return true;
  }
  return false;
}

function commitRaise(){
  // Shift everything up by one row: row r becomes row r-1
  // Top row must be empty (checked before).
  for(let r=0;r<ROWS-1;r++){
    grid[r] = grid[r+1];
  }
  // new incoming row at bottom from nextRow
  grid[ROWS-1] = nextRow.map(t=> newCell(t));
  nextRow = makeNextRow();
  raiseOffset -= CELL;
  // cursor moves up with the board
  cursor.r = Math.max(0, cursor.r-1);
  clampCursor();
  // a freshly raised row could already match -> check
  scheduleMatchCheck();
}

function scheduleMatchCheck(){ needMatchCheck=true; }

function findMatches(){
  // Returns array of {r,c} sets to clear, and clears flagging.
  const clear = [];
  const mark = [];
  for(let r=0;r<ROWS;r++){ mark.push(new Array(COLS).fill(false)); }
  const matchable = (cell)=> cell && cell.state===ST_IDLE;

  // horizontal
  for(let r=0;r<ROWS;r++){
    let run=1;
    for(let c=1;c<=COLS;c++){
      const cur = c<COLS ? grid[r][c] : null;
      const prev = grid[r][c-1];
      if(c<COLS && matchable(cur) && matchable(prev) && cur.type===prev.type){
        run++;
      }else{
        if(run>=3){ for(let k=c-run;k<c;k++) mark[r][k]=true; }
        run=1;
      }
    }
  }
  // vertical
  for(let c=0;c<COLS;c++){
    let run=1;
    for(let r=1;r<=ROWS;r++){
      const cur = r<ROWS ? grid[r][c] : null;
      const prev = grid[r-1][c];
      if(r<ROWS && matchable(cur) && matchable(prev) && cur.type===prev.type){
        run++;
      }else{
        if(run>=3){ for(let k=r-run;k<r;k++) mark[k][c]=true; }
        run=1;
      }
    }
  }
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++) if(mark[r][c]) clear.push({r,c});
  return clear;
}

function resolveMatches(){
  const matched = findMatches();
  if(matched.length===0){
    if(order)clearFallMarks();
    // No matches: chain ends. Clear all chain flags so resting tiles
    // don't falsely extend a future, unrelated chain.
    chainCounter = 0;
    for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
      if(grid[r][c]) grid[r][c].chain=false;
    }
    return false;
  }
  // Determine if this is a chain link: any matched cell flagged chain==true
  let isChain=false;
  for(const {r,c} of matched){ if(grid[r][c].chain){ isChain=true; break; } }
  if(isChain) chainCounter++;
  else chainCounter = 1; // first link

  if(order)noteWave(matched);
  const count = matched.length;
  // Scoring
  let gained = count*10;
  // combo bonus (>=4 simultaneous)
  if(count>=4){
    const comboBonus = {4:20,5:30,6:60,7:100,8:150,9:220,10:300};
    gained += comboBonus[Math.min(count,10)] || (300 + (count-10)*100);
  }
  // chain bonus
  if(chainCounter>=2){
    gained += chainBonus(chainCounter);
  }
  score += gained;

  // Popups
  if(count>=4){
    showPopup(matched, count+' COMBO!', '#ffd34d', 1.0);
  }
  if(chainCounter>=2){
    showPopup(matched, chainCounter+' CHAIN!', '#ff7a7a', 1.25);
  }

  // STOP timer (パネポン-style board freeze)
  stopTimer = Math.max(stopTimer, 800);                              // base: any match
  if(chainCounter>=2) stopTimer = Math.max(stopTimer, 800 + chainCounter*400); // chain bonus
  if(count>=4)        stopTimer = Math.max(stopTimer, 800 + count*140);         // combo bonus

  // small score popup at centroid
  showScorePopup(matched, '+'+gained);

  // Sound
  if(chainCounter>=2) playChain(chainCounter);
  else if(count>=4)   playCombo(count);
  else                playClear(count, 1);

  // Character reactions
  if(chainCounter<2 && count<4) charNotify('score', gained);
  if(chainCounter>=2) charNotify('chain', chainCounter);
  if(count>=4) charNotify('combo', count);

  // particles
  for(const {r,c} of matched){
    spawnParticles(c, r, TYPE_COLORS[grid[r][c].type]);
  }

  // Begin flash -> staggered pop. Order pop by row then col (top-left first)
  const ordered = matched.slice().sort((a,b)=> a.r-b.r || a.c-b.c);
  ordered.forEach((p,i)=>{
    const cell=grid[p.r][p.c];
    cell.state=ST_MATCH;
    cell.t=0;
    cell.popIndex=i;
    cell.popDelay = FLASH_MS + i*POP_EACH_MS;
  });
  return true;
}

function chainBonus(n){
  // 2:+50,3:+80,4:+150,5:+300, then +400 each
  const tbl={2:50,3:80,4:150,5:300};
  if(tbl[n]!==undefined) return tbl[n];
  return 300 + (n-5)*400;
}

function applyGravity(){
  // For each column, any idle cell with empty space below should start falling.
  // We move cells down to fill gaps, marking them ST_FALL with fallY offset.
  let started=false;
  for(let c=0;c<COLS;c++){
    // from bottom-1 up, but don't move the incoming row (ROWS-1) and don't fall into it region issues:
    // cells fall within the board including resting on incoming row top? incoming row is part of grid bottom.
    for(let r=ROWS-2; r>=0; r--){
      const cell=grid[r][c];
      if(!cell || cell.state!==ST_IDLE) continue;
      // find lowest empty below
      let nr=r;
      while(nr+1<ROWS && grid[nr+1][c]===null){ nr++; }
      if(nr!==r){
        if(order){let depth=0;for(const gap of released[c])if(r<gap.r)depth=Math.max(depth,gap.depth);cell.afterPop=depth;}
        grid[nr][c]=cell; grid[r][c]=null;
        cell.state=ST_FALL;
        cell.fallY = (nr-r)*CELL; // it must visually travel down this many px from above
        cell.t=0;
        started=true;
      }
    }
  }
  if(order)for(const col of released)col.length=0;
  return started;
}

function update(dt){
  if(gameState!=='playing') return;

  if(raiseLockTimer>0) raiseLockTimer-=dt;

  // advance elapsed & level (endless mode only; stage speed is fixed per stage)
  elapsed += dt/1000;
  if(gameMode==='endless'){
    const newLevel = 1 + Math.floor(elapsed/25); // level up every 25s
    if(newLevel!==level){
      level = Math.min(newLevel, 12);
      raiseSpeed = baseRaiseSpeed() * (1 + (level-1)*0.32);
      updateHUD();
    }
  }

  // animations first (swap/fall/match/pop progress; sets needMatchCheck on completions)
  stepAnimations(dt);

  // Single resolution path, only when no cells are mid match/pop animation:
  // 1) let gaps fall;  2) once nothing is falling and a check is pending, resolve matches.
  if(!anyMatchingOrPopping()){
    const fell = applyGravity();          // start any pending falls
    if(!fell && !anyFalling() && needMatchCheck){
      needMatchCheck=false;
      resolveMatches();                   // clears or, if no match, ends chain
    }
  }

  if(order && !needMatchCheck && !isBusy() && remainingGoals()){stageClear();return;}

  // Preserve legacy replay semantics for scores from older cached game pages.
  const resolving = anyMatchingOrPopping() || anyFalling();
  const stopped = stopTimer > 0;
  if(version===1){
    if(stopTimer>0) stopTimer -= dt;
  }else if(!resolving && stopped){
    stopTimer = Math.max(0, stopTimer - dt);
  }

  // Raising
  const manuallyRaising=version===3&&stepManualRaise(dt);
  if(!manuallyRaising && !resolving && (version===1 ? stopTimer<=0 : !stopped)){
    raiseOffset += raiseSpeed * dt/1000;
  }
  // commit a row when offset exceeds a cell
  while(raiseOffset >= CELL){
    // need top row empty to raise
    if(topRowOccupied()){
      raiseOffset = CELL; // hold at the edge -> overflow / danger handled below
      break;
    }
    commitRaise();
  }

  // danger / game over
  handleDanger(dt, resolving || (version>=2 && stopped));

  // particles
  stepParticles(dt);
}

function anyFalling(){
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    const cell=grid[r][c]; if(cell && cell.state===ST_FALL) return true;
  }
  return false;
}

function topRowOccupied(){
  for(let c=0;c<COLS;c++) if(grid[0][c]) return true;
  return false;
}

function stepAnimations(dt){
  let busy=false;
  for(let r=0;r<ROWS;r++) for(let c=0;c<COLS;c++){
    const cell=grid[r][c]; if(!cell) continue;
    if(cell.state===ST_SWAP){
      // swapDX holds the constant initial direction (+1/-1); render interpolates via t.
      cell.t+=dt; busy=true;
      if(cell.t>=SWAP_MS){
        cell.state=ST_IDLE; cell.swapDX=0; cell.t=0;
        cell.chain=false; // a deliberate swap-origin clears chain flag
        scheduleMatchCheck();
      }
    } else if(cell.state===ST_FALL){
      cell.t+=dt; busy=true;
      const dist = (dt/FALL_PER_CELL)*CELL;
      cell.fallY -= dist;
      if(cell.fallY<=0){
        cell.fallY=0; cell.state=ST_IDLE; cell.squash=1; cell.t=0;
        cell.chain=true; // landed via gravity -> eligible to extend chain
        scheduleMatchCheck();
      }
    } else if(cell.state===ST_MATCH){
      cell.t+=dt; busy=true;
      if(cell.t>=cell.popDelay){
        cell.state=ST_POP; cell.t=0;
      }
    } else if(cell.state===ST_POP){
      cell.t+=dt; busy=true;
      if(cell.t>=POP_EACH_MS){
        grid[r][c]=null; // removed
        if(order && gameState==='playing'){
          tally.panels++;if(cell.plate)tally.gold++;
          released[c].push({r,depth:cell.waveDepth||1});
          stageRemain=Math.max(0,stageTarget-tally.panels);
        }else if(gameMode==='stage' && gameState==='playing' && stageRemain>0){
          stageRemain--;
          if(stageRemain<=0){ stageRemain=0; stageClear(); }
        }
        scheduleMatchCheck(); // ensure a re-check (gravity / chain termination) follows
      }
    } else if(cell.squash>0){
      cell.squash -= dt/LAND_SQUASH_MS;
      if(cell.squash<0) cell.squash=0;
    }
  }
  return busy;
}

function handleDanger(dt, resolving){
  // Determine the highest occupied row (lowest r index with a cell)
  let topMost = ROWS;
  for(let r=0;r<ROWS;r++){
    let occ=false;
    for(let c=0;c<COLS;c++) if(grid[r][c]){occ=true;break;}
    if(occ){ topMost=r; break; }
  }
  // overflow when occupied in row 0 (top visible row). Danger when in rows 0..1
  const inDanger = (topMost<=1);
  const overflow = (topMost===0);
  const diff = (gameMode==='stage') ? stage : level;
  const grace = order ? (stage<=20?2200:1700) : Math.max(800, GAMEOVER_GRACE - (diff-1)*120);

  if(order){
    // A warning at the next-to-top row is not a loss. Only sustained occupied top row counts.
    if(!overflow)dangerTimer=0; else if(!resolving)dangerTimer+=dt;
  }else if(overflow && !resolving){
    dangerTimer += dt;
  }else if(!inDanger){
    dangerTimer = Math.max(0, dangerTimer - dt*2);
  }else{
    // in danger but not overflow & not resolving: hold
    if(!resolving) dangerTimer += dt*0.4;
  }

  if((version===1 || !resolving) && dangerTimer>=grace){ gameOver(); }
}
initGrid();nextRow=makeNextRow();
return { act(op,c,r){ if(gameState!=="playing")return; if(op===0)moveCursor(-1,0); else if(op===1)moveCursor(1,0); else if(op===2)moveCursor(0,-1); else if(op===3)moveCursor(0,1); else if(op===4)trySwap(); else if(op===5)manualRaise(); else if(op===6){cursor.c=c;cursor.r=r;clampCursor();} else if(version===3&&op===7)setManualRaiseHeld(true); else if(version===3&&op===8)setManualRaiseHeld(false);}, step(){update(PON_DT);}, get score(){return score;}, get over(){return gameState==="over";} };
}
export function verifyPon(replay,{mode,seed,duration}={}){
 if(mode!=="endless" || !replay || (replay.v!==1 && replay.v!==2 && replay.v!==3) || !Number.isInteger(replay.ticks) || replay.ticks<1 || replay.ticks>(replay.v===3?PON_MAX_TICKS:37500) || !Array.isArray(replay.actions) || replay.actions.length>(replay.v===3?PON_MAX_ACTIONS:2800) || !Number.isFinite(duration) || duration+300<replay.ticks*PON_DT) return false;
 let prev=-1, n=0;
 for(const a of replay.actions){if(!Array.isArray(a)||a.length<2||!Number.isInteger(a[0])||a[0]<prev||a[0]<0||a[0]>=replay.ticks||!Number.isInteger(a[1])||a[1]<0||a[1]>(replay.v===3?8:6))return false; const absolute=a[1]===6; if(absolute?(a.length!==4||!Number.isInteger(a[2])||a[2]<0||a[2]>4||!Number.isInteger(a[3])||a[3]<0||a[3]>8):a.length!==2)return false; n=a[0]===prev?n+1:1;if(n>16)return false;prev=a[0];}
 const run=createPonRun(seed,replay.v);if(!run)return false;let i=0;
 for(let tick=0;tick<replay.ticks;tick++){if(run.over)return false;while(i<replay.actions.length&&replay.actions[i][0]===tick){const [,op,c,r]=replay.actions[i++];run.act(op,c,r);}run.step();}
 return run.over?{score:run.score}:false;
}

