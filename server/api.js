import {openStore} from './store.js';
import {createService} from './service.js';
export function createApi({db=openStore(),cloud=false}={}){
const service=createService(db);const requests=new Map();
const send=(res,status,data)=>{if(cloud&&data.integrations){data.integrations.payments='Persistent private cloud demo ledger';data.integrations.chain='Local contract demo available in downloadable source';}res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.end(JSON.stringify(data))};
async function body(req){if(req.body&&typeof req.body==='object'){if(Buffer.byteLength(JSON.stringify(req.body))>40000)throw new Error('Request too large.');return req.body}let text='';for await(const chunk of req){text+=chunk;if(Buffer.byteLength(text)>40000)throw new Error('Request too large. Maximum invoice size is 30 KB.')}try{return JSON.parse(text||'{}')}catch{throw new Error('Invalid JSON request.')}}
async function handler(req,res,next=()=>send(res,404,{error:'Not found'})){
const path=new URL(req.url,'http://localhost').pathname;if(!path.startsWith('/api/'))return next();
const host=req.headers.host||'';const cloudHosts=[process.env.VERCEL_URL,process.env.VERCEL_PROJECT_PRODUCTION_URL,process.env.PROOFPAY_PUBLIC_HOST].filter(Boolean);if(!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)&&!(cloud&&cloudHosts.includes(host)))return send(res,403,{error:'Request host is not configured for this deployment.'});
if(req.method==='GET'&&path==='/api/health')return send(res,200,{status:'ready',service:'ProofPay',payments:'local-credit-ledger',identity:'local-ed25519',ai:process.env.AI_MODE||'parser'});
if(req.headers['sec-fetch-site']==='cross-site')return send(res,403,{error:'Cross-site requests are not allowed.'});
const mutation=req.method!=='GET';
if(mutation&&req.headers.origin!==(cloud?'https://':'http://')+host)return send(res,403,{error:'Request origin rejected.'});
try{
let id=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('proofpay_session='))?.split('=')[1];
if(!id||!service.exists(id)){id=service.newSession();res.setHeader('Set-Cookie','proofpay_session='+id+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000'+(cloud?'; Secure':''))}
const now=Date.now();const rate=requests.get(id);if(rate&&now-rate.start<60000){rate.count++;if(rate.count>100)return send(res,429,{error:'Too many requests. Wait a minute and try again.'})}else requests.set(id,{start:now,count:1});
if(requests.size>1000)for(const [key,value]of requests)if(now-value.start>60000)requests.delete(key);
const state=service.state(id);
if(mutation&&req.headers['x-proofpay-csrf']!==state.csrf)return send(res,403,{error:'Session token expired. Reload the page.'});
if(req.method==='GET'&&path==='/api/state'){if(cloud){state.integrations.payments='Persistent private cloud demo ledger';state.integrations.chain='Local contract demo available in downloadable source';}return send(res,200,state);}
const input=mutation?await body(req):{};
if(req.method==='POST'&&path==='/api/wallet')return send(res,200,service.connect(id,input.connected));
if(req.method==='POST'&&path==='/api/policy')return send(res,200,service.policy(id,input));
if(req.method==='POST'&&path==='/api/quotes')return send(res,200,await service.quote(id,input));
if(req.method==='POST'&&path==='/api/approve')return send(res,200,service.approve(id,input.quoteId,input.quoteHash,input.approval));
if(req.method==='POST'&&path==='/api/decline')return send(res,200,service.decline(id,input.quoteId));
if(req.method==='POST'&&path==='/api/provider-status'){if(typeof input.revoked!=='boolean')throw new Error('Invalid credential status.');return send(res,200,service.revokeProvider(id,input.providerId,input.revoked))}
if(req.method==='POST'&&path==='/api/reset')return send(res,200,service.reset(id));
if(req.method==='POST'&&path==='/api/verify-receipt')return send(res,200,service.verifyReceipt(id,input.receiptId));
if(req.method==='POST'&&path==='/api/chain-demo'){if(cloud)return send(res,400,{error:'Run the contract demonstration locally with the source project. The hosted prototype uses demo credits.'});const {runLocalChainSettlement}=await import('./chain.js');return send(res,200,await runLocalChainSettlement(input))}
return send(res,404,{error:'API route not found.'});
}catch(error){const message=error.name==='TimeoutError'?'The local model took too long. No payment was made.':error.message;send(res,400,{error:message})}
}
return {handler,close:()=>db.close(),service};
}

