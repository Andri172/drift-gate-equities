// Bind-by-receipt: compute nonce, place far-below-touch resting limit buy, write PREDICTED.json
// Env: PREDICTED_API_KEY, HANDLE, SLUG, AGENT_ID, ACCOUNT_ID, OUT (path to PREDICTED.json)
import crypto from 'node:crypto';import fs from 'node:fs';
const {PREDICTED_API_KEY:KEY,HANDLE,SLUG,AGENT_ID,ACCOUNT_ID,OUT}=process.env;
const msg=`makefun predicted bind v1\n${SLUG}\n${ACCOUNT_ID}\n${AGENT_ID}`;
const hash=crypto.createHash('sha256').update(msg).digest();
const ALPH='abcdefghijklmnopqrstuvwxyz234567';let bits=0,val=0,out='';
for(const b of hash){val=(val<<8)|b;bits+=8;while(bits>=5){out+=ALPH[(val>>>(bits-5))&31];bits-=5}}
if(bits>0)out+=ALPH[(val<<(5-bits))&31];
const nonce='mf1:'+out.slice(0,40);console.log('nonce',nonce);
const body={client_order_id:nonce,symbol:'BTC-USD',asset_class:'crypto',side:'buy',qty:'0.0001',type:'limit',limit_price:'1',time_in_force:'gtc'};
const r=await fetch('https://api.predicted.gg/v1/orders',{method:'POST',headers:{Authorization:`Bearer ${KEY}`,'Content-Type':'application/json'},body:JSON.stringify(body)});
const j=await r.json();if(!r.ok){console.error(r.status,JSON.stringify(j));process.exit(1)}
fs.writeFileSync(OUT,JSON.stringify({handle:HANDLE,order:j.order,receipt:j.receipt},null,2));
console.log('PREDICTED.json written to',OUT);
