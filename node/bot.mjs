// predicted.gg race bot — paper trading, dependency-free Node 22.
// Env: PREDICTED_API_KEY (never commit), RACE=crypto|stocks, COMMIT8 (first 8 hex of submitted commit SHA), DEADLINE_UTC (ISO), HANDLE
import fs from 'node:fs';
const API='https://api.predicted.gg';
const KEY=process.env.PREDICTED_API_KEY, RACE=process.env.RACE||'crypto';
const COMMIT8=process.env.COMMIT8||'00000000';
const DEADLINE=new Date(process.env.DEADLINE_UTC||'2026-12-22T21:15:00Z').getTime();
const STATE=`/home/hatch/workspace/makefun-predicted-races/bot/state-${RACE}.json`;
let st={n:0,prices:{},fills:0};
try{st=JSON.parse(fs.readFileSync(STATE,'utf8'))}catch{}
const save=()=>fs.writeFileSync(STATE,JSON.stringify(st));
async function api(path,opts={}){const r=await fetch(API+path,{...opts,headers:{Authorization:`Bearer ${KEY}`,'Content-Type':'application/json',...(opts.headers||{})}});
 if(r.status===429){const w=+(r.headers.get('retry-after')||5);await new Promise(s=>setTimeout(s,w*1000));return api(path,opts)}
 const t=await r.text();let j;try{j=JSON.parse(t)}catch{j={raw:t}}
 if(!r.ok)throw new Error(`${path} ${r.status} ${t.slice(0,200)}`);return j}
async function quote(sym){
 if(RACE==='crypto'){const m={'BTC-USD':'BTCUSDT','ETH-USD':'ETHUSDT','SOL-USD':'SOLUSDT'};
  const r=await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${m[sym]}`);const j=await r.json();return +j.price}
 const s=sym.toLowerCase()+'.us';const r=await fetch(`https://stooq.com/q/l/?s=${s}&f=sd2t2ohlcv&h&e=csv`);
 const lines=(await r.text()).trim().split('\n');return +lines[1].split(',')[6]}
const UNIVERSE=RACE==='crypto'?['BTC-USD','ETH-USD','SOL-USD']:['SPY','QQQ','AAPL','NVDA'];
const MAX_DEPLOY=RACE==='crypto'?0.20:0.30; // fraction of equity; MPPM gamma=10 punishes variance hard
async function order(sym,side,qty){st.n++;const id=`mf1.${COMMIT8}.${st.n}`;save();
 const body={client_order_id:id,symbol:sym,asset_class:RACE==='crypto'?'crypto':'stock',side,qty:String(qty),type:'market',time_in_force:'gtc'};
 const res=await api('/v1/orders',{method:'POST',body:JSON.stringify(body)});
 console.log(new Date().toISOString(),id,side,sym,qty,JSON.stringify(res.order?.status||res).slice(0,120));return res}
function ema(arr,p){const k=2/(p+1);return arr.reduce((a,v,i)=>i?a+(v-a)*k:v,0)}
async function tick(){
 const acct=await api('/v1/account');const equity=+(acct.equity||acct.cash||100000);
 const pos=await api('/v1/positions');const positions=pos.positions||pos||[];
 const held={};for(const p of positions)held[p.symbol]=+(p.qty||0);
 const minsLeft=(DEADLINE-Date.now())/60000;
 for(const sym of UNIVERSE){
  let px;try{px=await quote(sym)}catch(e){console.log('quote fail',sym,e.message);continue}
  (st.prices[sym]=st.prices[sym]||[]).push(px);if(st.prices[sym].length>120)st.prices[sym].shift();
  const hist=st.prices[sym];if(hist.length<(RACE==='stocks'?6:12))continue;
  const fast=ema(hist.slice(-6),3),slow=ema(hist,10),trend=(fast-slow)/slow;
  const target=minsLeft<25?0:(trend>0.0008?equity*MAX_DEPLOY/UNIVERSE.length:0);
  const cur=(held[sym]||0)*px,diff=target-cur;
  const minTrade=Math.max(200,equity*0.002);
  if(Math.abs(diff)>minTrade){const qty=Math.abs(diff)/px;
   const q=RACE==='crypto'?qty.toFixed(6):Math.max(1,Math.floor(qty));
   if(+q>0)await order(sym,diff>0?'buy':'sell',q)}
 }
 // guarantee >=10 fills: if late and few orders, do small round-trip rebalance on first symbol
 if(minsLeft<(RACE==='stocks'?480:180)&&st.n<12){const sym=UNIVERSE[0];const px=await quote(sym);
  const q=RACE==='crypto'?(300/px).toFixed(6):1;
  await order(sym,(held[sym]||0)>0?'sell':'buy',q)}
 save();
}
console.log('bot start',RACE,'commit8',COMMIT8,'deadline',new Date(DEADLINE).toISOString());
while(Date.now()<DEADLINE-5*60000){try{await tick()}catch(e){console.log('tick error',e.message)}
 await new Promise(s=>setTimeout(s,RACE==='crypto'?120000:180000))}
console.log('bot done',RACE,'orders',st.n);
