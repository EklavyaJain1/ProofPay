import {randomUUID,randomBytes,createHash} from 'node:crypto';
import {createIssuer,canonical} from './identity.js';
import {processInvoice} from './invoice.js';
import {providers as fixtures} from '../src/engine.js';
const hash=x=>createHash('sha256').update(typeof x==='string'?x:canonical(x)).digest('hex');
export function createService(db){
const key=name=>{const row=db.prepare('SELECT pem FROM keys WHERE name=?').get(name);const k=createIssuer(row?.pem);if(!row)db.prepare('INSERT INTO keys VALUES (?,?)').run(name,k.pem);return k};
const issuer=key('issuer'), sellers=Object.fromEntries(fixtures.map(p=>[p.id,key(p.id)]));
const providerCredentials=Object.fromEntries(fixtures.map(p=>{const row=db.prepare('SELECT data FROM credentials WHERE name=?').get(p.id);const credential=row?JSON.parse(row.data):issuer.issue({subject:sellers[p.id].did,scope:'invoice:extract',providerId:p.id,expires:Date.now()+(p.valid?365*86400000:-86400000)});if(!row)db.prepare('INSERT INTO credentials VALUES(?,?)').run(p.id,JSON.stringify(credential));return [p.id,credential]}));
const read=id=>{const r=db.prepare('SELECT data FROM sessions WHERE id=?').get(id);if(!r)throw new Error('Workspace not found. Reload the page.');return JSON.parse(r.data)};
const save=(id,data)=>db.prepare('UPDATE sessions SET data=? WHERE id=?').run(JSON.stringify(data),id);
const log=(id,type,detail)=>db.prepare('INSERT INTO events(session,at,type,detail) VALUES(?,?,?,?)').run(id,new Date().toISOString(),type,detail);
const revoked=id=>new Set(db.prepare('SELECT credential FROM revoked WHERE session=?').all(id).map(r=>r.credential));
function provider(id,providerId){const p=fixtures.find(p=>p.id===providerId);if(!p)throw new Error('Service provider not found.');const credential=providerCredentials[p.id];const result=issuer.verify(credential,revoked(id));return {...p,did:sellers[p.id].did,issuer:'ProofPay local issuer',credential,valid:result.valid,status:result.valid?'Verified':result.reason.startsWith('Expired')?'Expired':'Revoked',verification:result};}
function check(id,p,budget){
const s=read(id);if(!s.connected)throw new Error('Connect the local wallet to continue.');
if(s.revoked)throw new Error('Agent permissions are paused. Resume them in Spending controls.');
if(!issuer.verify(s.delegation).valid)throw new Error('Delegation expired. Save your allowance to renew it.');
if(!p.valid)throw new Error('Provider credential is expired or revoked. Choose a verified provider.');
if(!Number.isInteger(budget)||budget<=0||budget>10000)throw new Error('Enter a task budget between $0.01 and $100.00.');
if(p.price>budget)throw new Error('This quote exceeds your task budget.');
if(p.price>s.perPayment)throw new Error('This quote exceeds your per-payment limit.');
if(s.spent+p.price>s.limit)throw new Error('This quote exceeds your remaining spending allowance.');
return s;
}
function issueDelegation(id,s){return issuer.issue({subject:'urn:proofpay:scout:'+id,owner:'urn:proofpay:workspace:'+id,scope:'invoice:extract',limit:s.limit,perPayment:s.perPayment,network:'local-ledger',expires:Date.now()+86400000})}
const api={
newSession(){const id=randomUUID();const s={connected:false,spent:0,limit:500,perPayment:200,revoked:false,csrf:randomBytes(24).toString('hex')};s.delegation=issueDelegation(id,s);db.prepare('INSERT INTO sessions VALUES(?,?)').run(id,JSON.stringify(s));log(id,'workspace.created','Local workspace created with $5.00 in demo credits.');return id},
exists:id=>Boolean(db.prepare('SELECT id FROM sessions WHERE id=?').get(id)),
state(id){const s=read(id);return {...s,receipts:db.prepare('SELECT data FROM receipts WHERE session=? ORDER BY rowid DESC').all(id).map(r=>JSON.parse(r.data)),providers:fixtures.map(p=>provider(id,p.id)),events:db.prepare('SELECT at,type,detail FROM events WHERE session=? ORDER BY id DESC LIMIT 40').all(id),integrations:{identity:'Local Ed25519 credentials',soulverse:'Not connected',payments:'Persistent local credit ledger',ai:process.env.AI_MODE==='adaption'?(process.env.ADAPTION_API_KEY?'Adaption API configured':'Adaption key missing'):process.env.AI_MODE==='ollama'?'Ollama configured (local)':'Structured parser · no AI model',chain:'Local EVM demonstration available'},issuer:{did:issuer.did,publicKey:issuer.jwk}}},
connect(id,connected){if(typeof connected!=='boolean')throw new Error('Invalid wallet status.');const s=read(id);s.connected=connected;save(id,s);log(id,'wallet.'+(connected?'connected':'disconnected'),'Local credit wallet '+(connected?'connected.':'disconnected.'));return api.state(id)},
policy(id,changes){const s=read(id);if(changes.limit!==undefined){if(!Number.isInteger(changes.limit)||changes.limit<s.spent||changes.limit<=0||changes.limit>10000)throw new Error('Allowance must cover spending and be no more than $100.');s.limit=changes.limit}
if(changes.perPayment!==undefined){if(!Number.isInteger(changes.perPayment)||changes.perPayment<1||changes.perPayment>10000)throw new Error('Per-payment limit must be between $0.01 and $100.');s.perPayment=changes.perPayment}
if(changes.revoked!==undefined){if(typeof changes.revoked!=='boolean')throw new Error('Invalid permission status.');s.revoked=changes.revoked}
s.delegation=issueDelegation(id,s);save(id,s);log(id,'policy.updated',s.revoked?'Scout paused.':'Allowance and delegation updated.');return api.state(id)},
async quote(id,input){
const {invoice,task,budget,providerId}=input;
if(typeof task!=='string'||task.length>1000||!/(invoice|extract|line item|receipt)/i.test(task))throw new Error('Scout currently supports invoice and receipt extraction. Describe an invoice task.');
if(typeof invoice!=='string'||invoice.length<1||invoice.length>30000)throw new Error('Provide invoice text of at most 30,000 characters.');
let p,reason;const candidates=fixtures.map(p=>provider(id,p.id));
if(providerId==='auto'){p=candidates.filter(p=>p.valid).sort((a,b)=>a.price-b.price)[0];if(!p)throw new Error('No verified providers are available.');reason='Scout selected the lowest-priced verified provider for invoice extraction.'}
else{p=provider(id,providerId);reason='You selected '+p.name+'. Scout verified its credential and checked your limits.'}
check(id,p,budget);
const result=await processInvoice(invoice);
check(id,provider(id,p.id),budget);
const idQuote=randomUUID();const terms={id:idQuote,providerId:p.id,providerDid:p.did,amount:p.price,budget,invoiceHash:hash(invoice),expires:Date.now()+300000,session:id};
const signed=sellers[p.id].issue({...terms,subject:p.did,scope:'invoice:extract'});
const q={...terms,hash:hash(terms),provider:p,reason,task,result,proof:signed,trace:[{step:'Discover',detail:reason},{step:'Verify',detail:p.verification.reason},{step:'Policy',detail:'Task budget, per-payment cap and remaining allowance checked.'},{step:'Approval',detail:'Waiting for your approval. Quote expires in 5 minutes.'}]};
db.prepare('INSERT INTO quotes VALUES(?,?,?,?)').run(idQuote,id,JSON.stringify(q),'pending');log(id,'quote.created',p.name+' quoted $'+(p.price/100).toFixed(2)+'.');
const {result:hidden,...visible}=q;return visible;
},
approve(id,quoteId,quoteHash,approval){
if(approval!==true)throw new Error('Explicit human approval is required.');
db.exec('BEGIN IMMEDIATE');
try{const row=db.prepare('SELECT data,status FROM quotes WHERE id=? AND session=?').get(quoteId,id);if(!row)throw new Error('Quote not found.');
if(row.status!=='pending')throw new Error('This quote has already been processed.');
const q=JSON.parse(row.data);if(q.hash!==quoteHash)throw new Error('Quote does not match the approved terms.');
if(q.expires<=Date.now())throw new Error('Quote expired. Request a new quote.');
const p=provider(id,q.providerId);const s=check(id,p,q.budget);
if(!sellers[p.id].verify(q.proof).valid||q.proof.claims.amount!==q.amount||q.amount!==p.price)throw new Error('Provider quote signature is invalid.');
s.spent+=q.amount;save(id,s);
const r={id:q.id,at:new Date().toISOString(),provider:p,budget:q.budget,amount:q.amount,task:q.task,result:q.result,invoiceHash:q.invoiceHash,resultHash:hash(q.result),mode:'local-credit-ledger',humanApproved:true};
r.proof=sellers[p.id].issue({subject:p.did,scope:'payment:receipt',receiptId:r.id,amount:r.amount,resultHash:r.resultHash,invoiceHash:r.invoiceHash,expires:Date.now()+365*86400000});
db.prepare('INSERT INTO receipts VALUES(?,?,?)').run(r.id,id,JSON.stringify(r));
db.prepare("UPDATE quotes SET status='paid' WHERE id=?").run(q.id);log(id,'payment.approved','You approved $'+(q.amount/100).toFixed(2)+' to '+p.name+'.');
log(id,'service.delivered','Seller confirmed the local ledger payment and delivered '+q.result.items.length+' extracted items.');
db.exec('COMMIT');return r;
}catch(e){db.exec('ROLLBACK');throw e}
},
decline(id,quoteId){const result=db.prepare("UPDATE quotes SET status='declined' WHERE id=? AND session=? AND status='pending'").run(quoteId,id);if(!result.changes)throw new Error('Pending quote not found.');log(id,'payment.declined','You declined a quote. No credits moved.');return {ok:true}},
revokeProvider(id,providerId,value){const p=provider(id,providerId);if(value)db.prepare('INSERT OR IGNORE INTO revoked VALUES(?,?)').run(id,p.credential.claims.id);else db.prepare('DELETE FROM revoked WHERE session=? AND credential=?').run(id,p.credential.claims.id);log(id,'credential.updated',p.name+' credential '+(value?'revoked':'restored')+' in this workspace.');return api.state(id)},
verifyReceipt(id,receiptId){const row=db.prepare('SELECT data FROM receipts WHERE id=? AND session=?').get(receiptId,id);if(!row)throw new Error('Receipt not found.');const r=JSON.parse(row.data);const result=sellers[r.provider.id].verify(r.proof);return {valid:result.valid&&r.resultHash===hash(r.result)&&r.proof.claims.resultHash===r.resultHash&&r.proof.claims.amount===r.amount,reason:'Provider Ed25519 signature and result hash checked.',network:'local-credit-ledger'}},
reset(id){const s=read(id);s.spent=0;s.limit=500;s.perPayment=200;s.revoked=false;s.delegation=issueDelegation(id,s);db.exec('BEGIN IMMEDIATE');try{save(id,s);for(const table of ['quotes','receipts','events','revoked'])db.prepare('DELETE FROM '+table+' WHERE session=?').run(id);log(id,'workspace.reset','Local history cleared.');db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}return api.state(id)}
};return api;
}

