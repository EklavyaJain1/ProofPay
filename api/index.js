import {get,put,BlobPreconditionFailedError} from '@vercel/blob';
import {createApi} from '../server/api.js';
import {dumpStore,restoreStore} from '../server/cloud-store.js';
import {createRateLimiter} from '../server/rate-limit.js';
const allowRequest=createRateLimiter();
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export default async function handler(req,res){
if(req.url.split('?')[0]==='/api/health'){res.setHeader('Cache-Control','no-store');return res.status(200).json({status:'ready',service:'ProofPay',storage:'private-vercel-blob',payments:'synthetic-demo-credits'})}
const client=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim();
if(!allowRequest(client)){res.setHeader('Retry-After','60');return res.status(429).json({error:'Too many requests. Wait a minute and try again.'})}
let api;
try{
let id=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('proofpay_session='))?.slice(17);
if(!uuid.test(id||''))id=null;
let snapshot=null,etag;
if(id){const stored=await get('workspaces/'+id+'.json',{access:'private',useCache:false,headers:{'accept-encoding':'identity'}});if(stored?.stream){snapshot=await new Response(stored.stream).json();etag=stored.blob.etag.replace(/^W\//,'');}}
const db=restoreStore(snapshot);api=createApi({db,cloud:true});
const headers={};const buffered={statusCode:200,setHeader(k,v){headers[k]=v},end(value){this.body=value}};
await api.handler(req,buffered);
if(buffered.statusCode<400){
const cookie=headers['Set-Cookie'];if(cookie)id=cookie.match(/proofpay_session=([^;]+)/)?.[1];
if(!id)throw new Error('Workspace cookie missing.');
const data=JSON.stringify(dumpStore(db));
if(Buffer.byteLength(data)>1500000){res.status(413).json({error:'Workspace is full. Reset it in Spending controls.'});return}
if(!snapshot||JSON.stringify(snapshot)!==data)await put('workspaces/'+id+'.json',data,{access:'private',addRandomSuffix:false,allowOverwrite:Boolean(etag),...(etag?{ifMatch:etag}:{}),contentType:'application/json',cacheControlMaxAge:60});
}
for(const [k,v]of Object.entries(headers))res.setHeader(k,v);
res.statusCode=buffered.statusCode;res.end(buffered.body);
}catch(error){const conflict=error instanceof BlobPreconditionFailedError;res.setHeader('Cache-Control','no-store');res.statusCode=conflict?409:503;res.setHeader('Content-Type','application/json');res.end(JSON.stringify({error:conflict?'Workspace changed in another tab. Reload before retrying.':'Cloud workspace temporarily unavailable. Please retry.'}));console.error('Cloud workspace:',error.name,error.message?.replace(/vercel_blob_[^\s]+/g,'[redacted]'))}
finally{api?.close()}
}

