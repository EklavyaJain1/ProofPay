import './style.css';
import {gsap} from 'gsap';
import {createIcons, LayoutGrid, Bot, ArrowLeftRight, SlidersHorizontal, ArrowUpRight, Wallet, FlaskConical, ShieldCheck, ArrowRight, Pause, Sparkles, FileText, Fingerprint, Sprout, Info, Download, ReceiptText, Check, RotateCcw, X, LoaderCircle, Play, ScanText, Layers, Zap, BadgeCheck, CircleAlert} from 'lucide';
const icons={LayoutGrid,Bot,ArrowLeftRight,SlidersHorizontal,ArrowUpRight,Wallet,FlaskConical,ShieldCheck,ArrowRight,Pause,Sparkles,FileText,Fingerprint,Sprout,Info,Download,ReceiptText,Check,RotateCcw,X,LoaderCircle,Play,ScanText,Layers,Zap,BadgeCheck,CircleAlert};
import {money} from './engine.js';
import {api} from './api.js';
let providers=[];
const sampleInvoice='Invoice: DEMO-042\nDesign notebooks x 4 @ 12.00\nDesk organizers x 2 @ 18.00\nShipping x 1 @ 6.00\nTotal: 90.00';
let invoiceText=sampleInvoice,taskText='Extract the line items and total from my supplier invoice.',lastResult=null;

const $ = s => document.querySelector(s);
const icon = (name,cls='') => '<i data-lucide="'+name+'" class="'+cls+'"></i>';
let state={connected:false,spent:0,limit:500,perPayment:200,revoked:false,receipts:[],events:[],integrations:{}};
let view='overview', selected='auto', pending=null, taskBudget=200, busy=false, scene=null;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const refreshIcons=()=>createIcons({icons,attrs:{'stroke-width':1.7}});
const toast=message=>{const el=$('#toast');el.textContent=message;el.classList.add('visible');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('visible'),4000)};

$('#app').innerHTML=`
<aside class="sidebar">
<a class="brand" href="#" aria-label="ProofPay home"><span class="brand-symbol">p<span></span></span>proofpay<span class="brand-dot">.</span></a>
<div class="workspace-label">WORKSPACE <span>DEMO</span></div>
<nav aria-label="Main navigation">
<button class="nav-item active" data-view="overview">${icon('layout-grid')}Overview</button>
<button class="nav-item" data-view="agents">${icon('bot')}Agent directory<span class="nav-count">3</span></button>
<button class="nav-item" data-view="transactions">${icon('arrow-left-right')}Transactions</button>
<button class="nav-item" data-view="controls">${icon('sliders-horizontal')}Spending controls</button>
</nav>
<div class="sidebar-bottom">
<div class="sandbox-note"><span class="small-spark">✳</span><strong>A safe place to explore.</strong><p>Try agent payments with demo funds. Your money stays yours.</p><button id="how-it-works">How it works ${icon('arrow-up-right')}</button></div>
<div class="profile"><span class="avatar">Y</span><div><strong>Your workspace</strong><small>Personal playground</small></div><span class="profile-dot"></span></div>
</div></aside>
<div class="app-shell">
<header class="topbar"><div class="breadcrumb">Workspace <span>/</span> <strong id="crumb">Overview</strong></div><div class="top-actions"><span class="network"><span></span>Local credits</span><button class="wallet-button" id="wallet">${icon('wallet')}<span>Connect demo wallet</span></button></div></header>
<main id="main"></main>
<footer><span>Built for a more thoughtful agent economy.</span><span>Code Relay 5.0 <span class="footer-dot">·</span> AI × Web3</span></footer>
</div>
<dialog id="dialog" aria-labelledby="dialog-title"><div id="dialog-content"></div></dialog>
<div id="toast" role="status"></div>`;

const stats=()=>`<section class="stats" aria-label="Workspace summary">
<div class="stat"><span class="stat-icon mint">${icon('wallet')}</span><div><span>Available allowance</span><strong>$${money(state.limit-state.spent)} <small>demo USD</small></strong></div><button class="icon-button" data-go="controls" aria-label="Edit allowance">${icon('arrow-up-right')}</button></div>
<div class="stat"><span class="stat-icon lilac">${icon('bot')}</span><div><span>Your buyer agent</span><strong>Scout <small class="status-text">${state.revoked?'Paused':'Ready to help'}</small></strong></div><span class="tiny-status ${state.revoked?'paused':''}"></span></div>
<div class="stat"><span class="stat-icon peach">${icon('shield-check')}</span><div><span>Approved payments</span><strong>${String(state.receipts.length).padStart(2,'0')} <small>always in your control</small></strong></div></div>
</section>`;
const providerCard=p=>`<button class="provider ${selected===p.id?'selected':''}" data-provider="${p.id}" aria-pressed="${selected===p.id}"><span class="provider-avatar ${p.color}">${icon(p.icon)}</span><span class="provider-text"><strong>${p.name} <span class="credential ${p.valid?'':'expired'}">${icon(p.valid?'badge-check':'circle-alert')}${p.status}</span></strong><small>${p.category}</small></span><span class="provider-price">$${money(p.price)}<small>/ task</small></span><span class="radio-mark"></span></button>`;
function overview(){
return `<div class="page-heading"><div><p class="eyebrow">YOUR AGENTS. YOUR RULES.</p><h1>Good things, on autopilot<span class="coral-dot">.</span></h1><p>Give your agents room to work. Keep every payment in your hands.</p></div><span class="date-label">${icon('flask-conical')} Interactive playground</span></div>
<section class="hero"><div class="hero-copy"><span class="hero-kicker"><span></span>THE FUTURE OF AGENT PAYMENTS</span><h2>A little autonomy.<br>A lot of <em>control.</em></h2><p>Your agent finds the right service.<br>You give the final go-ahead.</p><button class="primary" id="start-task">Let’s put Scout to work ${icon('arrow-up-right')}</button><div class="hero-footnote">${icon('shield-check')} Verified providers. Clear limits. Your approval.</div></div>
<div class="hero-art" id="scene-wrap" role="img" aria-label="Animated three-dimensional mint payment ring connecting a buyer agent and verified provider"><div class="art-grid"></div><div id="scene"></div><div class="floating-tag tag-top"><span class="tag-icon">${icon('bot')}</span><div><small>YOUR BUYER AGENT</small><strong>Scout <span class="green-dot"></span></strong></div></div><div class="floating-tag tag-bottom"><span class="tag-icon coral">${icon('check')}</span><div><small>EVERY PAYMENT</small><strong>Approved by you</strong></div></div><span class="orbit-label">TRUST IS PART OF THE TRANSACTION</span><button class="motion-button" id="motion" aria-label="Pause 3D animation">${icon('pause')}</button></div></section>
${stats()}
<div class="work-grid"><section class="panel task-panel" id="task-panel"><div class="panel-title"><div><h2>Give Scout a task</h2><p>Supply an invoice. Scout checks the provider and the terms.</p></div><span class="step-label">TRY IT OUT ${icon('sparkles')}</span></div>
<label class="field-label" for="task">What would you like done?</label><textarea id="task" rows="2">${escape(taskText)}</textarea>
<details class="invoice-editor" open><summary>Invoice document <span>Synthetic test data only</span></summary><textarea id="invoice" rows="6" aria-label="Invoice contents" maxlength="30000">${escape(invoiceText)}</textarea><div class="invoice-tools"><label class="upload-button" for="invoice-upload">${icon('file-text')} Upload TXT, CSV or JSON<input type="file" id="invoice-upload" accept=".txt,.csv,.json" hidden/></label><button class="text-button" id="sample">Use sample</button></div><small>CSV: description,quantity,unitPrice · Text: Notebooks x 4 @ 12.00</small></details>
<div class="choose-heading"><label class="field-label">Choose a service agent</label><span>Signed local credentials</span></div><button class="auto-provider ${selected==='auto'?'selected':''}" data-provider="auto" aria-pressed="${selected==='auto'}">${icon('sparkles')} Let Scout choose <span>Lowest verified quote</span></button><div class="providers">${providers.map(providerCard).join('')}</div>
<div class="task-bottom"><label for="budget">Task budget <span class="budget-input"><span>$</span><input id="budget" type="number" min="0.01" max="100" step="0.25" value="${(taskBudget/100).toFixed(2)}" aria-describedby="budget-unit"/><small id="budget-unit">demo USD</small></span></label><button class="primary" id="review">Find & review service ${icon('arrow-right')}</button></div><p id="task-error" class="form-error" role="alert"></p></section>
<aside class="right-stack"><section class="panel journey-panel"><div class="panel-title"><h2>Trust at every step</h2><span class="outline-icon">${icon('shield-check')}</span></div><ol class="journey"><li><span>1</span><div><strong>Discover</strong><p>Find an agent for the job.</p></div></li><li><span>2</span><div><strong>Verify</strong><p>Check identity and spending limits.</p></div></li><li><span>3</span><div><strong>You approve</strong><p>See the price. Make the call.</p></div></li><li><span>4</span><div><strong>Pay & receive</strong><p>Get the result and a clear receipt.</p></div></li></ol><div class="human-note">${icon('fingerprint')} The final decision is always human.</div></section>
<section class="allowance-card"><div><span class="eyebrow">A LITTLE PEACE OF MIND</span>${icon('sprout')}</div><h3>Big possibilities.<br>Small spending limits.</h3><div class="allowance-row"><span>$${money(state.spent)} spent</span><strong>$${money(state.limit)} limit</strong></div><div class="budget-track"><span style="width:${Math.min(100,state.spent/state.limit*100)}%"></span></div><button class="text-button" data-go="controls">Manage your allowance ${icon('arrow-right')}</button></section><section class="panel local-status"><span class="eyebrow">PROTOTYPE WORKSPACE</span><h2>A workspace you can inspect.</h2><p>${escape(state.integrations.ai)}. Use synthetic invoice data for this prototype.</p><div><span class="green-dot"></span> Ed25519 credential verification</div><div><span class="green-dot"></span> Persistent payment ledger</div><button class="text-button" data-go="controls">View connections ${icon('arrow-up-right')}</button></section></aside></div>${activityPanel()}`;
}
function agents(){
return `<div class="page-heading"><div><p class="eyebrow">GOOD COMPANY FOR YOUR AGENT</p><h1>Meet the specialists<span class="coral-dot">.</span></h1><p>Explore the demo providers Scout can work with.</p></div></div><div class="notice">${icon('info')} These local identities use real Ed25519 signatures. They are issued by this app, not Soulverse.</div><div class="directory">${providers.map(p=>`<article class="panel agent-card"><span class="provider-avatar ${p.color}">${icon(p.icon)}</span><span class="credential ${p.valid?'':'expired'}">${icon(p.valid?'badge-check':'circle-alert')}${p.status}</span><h2>${p.name}</h2><p>${p.description}</p><dl><dt>Service</dt><dd>${p.category}</dd><dt>Provider DID</dt><dd>${p.did}</dd><dt>Credential issuer</dt><dd>${p.issuer}</dd><dt>Price per task</dt><dd>$${money(p.price)} demo USD</dd></dl><div class="agent-actions"><button class="secondary" data-select="${p.id}">Try this agent ${icon('arrow-right')}</button><button class="text-button" data-credential="${p.id}">Inspect credential</button></div></article>`).join('')}</div>`;
}
function transactions(){
return `<div class="page-heading"><div><p class="eyebrow">EVERY PAYMENT HAS A STORY</p><h1>Your paper trail<span class="coral-dot">.</span></h1><p>Signed receipts from your persistent local credit ledger.</p></div><button class="secondary" id="export">${icon('download')} Export receipts</button></div>${stats()}<section class="panel receipt-panel">${state.receipts.length ? `<div class="table-wrap"><table><thead><tr><th>Service agent</th><th>Date</th><th>Amount</th><th>Status</th><th>Receipt</th></tr></thead><tbody>${state.receipts.map(r=>`<tr><td><strong>${escape(r.provider.name)}</strong><small>Invoice extraction</small></td><td>${new Date(r.at).toLocaleDateString('en-IN',{day:'numeric',month:'short'})}</td><td>$${money(r.provider.price)}</td><td><span class="credential">Local settlement</span></td><td><button class="text-button" data-receipt="${escape(r.id)}">View ${icon('arrow-up-right')}</button></td></tr>`).join('')}</tbody></table></div>`:`<div class="empty-state"><span class="stat-icon mint">${icon('receipt-text')}</span><h2>A fresh start.</h2><p>Your first approved demo payment will appear here.</p><button class="primary" data-go="overview">Try a task ${icon('arrow-right')}</button></div>`}</section>`;
}
function controls(){
return `<div class="page-heading"><div><p class="eyebrow">YOU SET THE BOUNDARIES</p><h1>A little room to work<span class="coral-dot">.</span></h1><p>Control Scout’s allowance and pause permission whenever you need.</p></div></div><div class="controls-grid"><section class="panel"><h2>Spending allowance</h2><p>The maximum Scout can spend across all tasks in this demo.</p><form id="limit-form"><label class="field-label" for="limit">Total allowance in demo USD</label><input class="large-input" id="limit" type="number" min="${Math.max(.01,state.spent/100)}" max="100" step=".01" value="${money(state.limit)}" required/><label class="field-label" for="per-payment">Maximum per payment in demo USD</label><input class="large-input" id="per-payment" type="number" min=".01" max="100" step=".01" value="${money(state.perPayment)}" required/><p>$${money(state.spent)} used · $${money(state.limit-state.spent)} remaining</p><button class="primary" type="submit">Save allowance ${icon('check')}</button></form></section><section class="panel"><h2>Agent permissions</h2><p>Pausing Scout blocks new payments immediately.</p><div class="permission-row"><span class="provider-avatar mint">${icon('bot')}</span><div><strong>Scout</strong><small>${state.revoked?'Permissions paused':'Ready for approved tasks'}</small></div><button class="toggle ${!state.revoked?'on':''}" id="permissions" role="switch" aria-label="Allow Scout to request payments" aria-checked="${!state.revoked}"><span></span></button></div><div class="human-note">${icon('shield-check')} Every payment still needs your approval.</div></section></div><section class="panel reset-panel"><div><h2>Start a fresh demo</h2><p>Clear this workspace’s server history and restore the $5.00 allowance.</p></div><button class="secondary" id="reset">Reset playground ${icon('rotate-ccw')}</button></section>${integrationPanel()}`;
}
let renderVersion=0;
async function render(){
const version=++renderVersion;
scene?.dispose();scene=null;
$('#main').innerHTML=({overview,agents,transactions,controls}[view])();
$('#crumb').textContent=({overview:'Overview',agents:'Agent directory',transactions:'Transactions',controls:'Spending controls'})[view];
document.querySelectorAll('[data-view]').forEach(el=>{el.classList.toggle('active',el.dataset.view===view);el.setAttribute('aria-current',el.dataset.view===view?'page':'false')});
refreshIcons();
if(!reduced.matches) gsap.from('#main > *',{y:14,opacity:0,duration:.55,stagger:.07,ease:'power2.out'});
if(view==='overview'){
try{const {createScene}=await import('./scene.js');if(version===renderVersion && $('#scene')) scene=createScene($('#scene'),reduced.matches);}catch{if($('#scene'))$('#scene').innerHTML='<div class="fallback-art"><span>✓</span></div>'}
}
}
function capture(){if($('#invoice'))invoiceText=$('#invoice').value;if($('#task'))taskText=$('#task').value;if($('#budget'))taskBudget=Math.round(Number($('#budget').value)*100)}
function go(next){capture();view=next;render();window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'})}
function modal(content){$('#dialog-content').innerHTML=content;refreshIcons();$('#dialog').showModal();if(!reduced.matches)gsap.fromTo('#dialog',{opacity:0,y:18,scale:.97},{opacity:1,y:0,scale:1,duration:.25});}
const closeButton=()=>'<button class="icon-button modal-close" data-close aria-label="Close dialog">'+icon('x')+'</button>';

function download(name,data){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}

function showReceipt(r){
lastResult=r.result;
modal(`${closeButton()}<span class="receipt-check">${icon('check')}</span><p class="eyebrow">LOCAL PAYMENT SETTLED</p><h2 id="dialog-title">One task. All taken care of.</h2><p>${escape(r.provider.name)} received $${money(r.amount)} in synthetic demo credits.</p><div class="receipt-detail"><span>Receipt</span><code>${escape(r.id.slice(0,16))}</code><span>Document</span><strong>${escape(r.result.invoice)}</strong><span>Processing engine</span><strong>${r.result.engine==='adaption'?'Adaption AI':r.result.engine==='ollama'?'Local AI (Ollama)':'Structured invoice parser'}</strong></div><h3>Extracted invoice result</h3><div class="invoice-result">${r.result.items.map(item=>`<div><span>${escape(item.name)} × ${item.quantity}</span><strong>$${money(item.total)}</strong></div>`).join('')}<div class="invoice-total"><span>Total</span><strong>$${money(r.result.total)}</strong></div></div>${r.result.warnings.map(w=>`<p class="modal-note">${escape(w)}</p>`).join('')}<div class="receipt-proof"><small>RESULT SHA-256</small><code>${r.resultHash}</code><button class="text-button" data-verify="${r.id}">${icon('shield-check')} Verify receipt signature</button></div><p class="modal-note">Signed by the provider · Saved in your prototype workspace · No real funds</p><button class="primary full" id="download-result">${icon('download')} Download extracted result</button>`);
}
function activityPanel(){return `<section class="panel activity-panel"><div class="panel-title"><div><h2>Workspace activity</h2><p>A clear record of every decision.</p></div><span class="credential">Server-backed</span></div>${state.events.length?state.events.slice(0,6).map(e=>`<div class="event-row"><span class="event-dot"></span><div><strong>${escape(e.detail)}</strong><small>${escape(e.type)}</small></div><time>${new Date(e.at).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</time></div>`).join(''):'<p>Your next action will appear here.</p>'}</section>`}
function integrationPanel(){return `<section class="panel integration-panel"><h2>What’s connected</h2><p>Execution modes and external connections are shown below.</p><div class="integration-list">${Object.entries(state.integrations).map(([key,value])=>`<div><strong>${escape(key)}</strong><span>${escape(value)}</span></div>`).join('')}</div><div class="chain-lab" ${state.integrations.chain.includes("downloadable")?'hidden':''}><h3>Local contract demonstration</h3><p>Deploy the credit contract to a temporary local EVM, approve 0.75 demo credits, and let the seller verify the payment event.</p><button class="secondary" id="chain-run">Approve local chain demo ${icon('arrow-right')}</button><div id="chain-result" aria-live="polite"></div></div><div class="notice">Soulverse SDK access is supplied separately by the organizers. Local credentials demonstrate the signature and policy flow without claiming Soulverse integration.</div><button class="text-button" id="delegation">Inspect Scout’s delegation ${icon('arrow-up-right')}</button></section>`}
async function sync(){state=await api('state');providers=state.providers;walletLabel()}
function walletLabel(){const el=$('#wallet');el.querySelector('span').textContent=state.connected?'Demo wallet connected':'Connect local wallet';el.classList.toggle('connected',state.connected)}
function inspectCredential(p){
modal(`${closeButton()}<p class="eyebrow">LOCAL CREDENTIAL · ED25519</p><h2 id="dialog-title">${escape(p.name)}’s identity</h2><p>${escape(p.verification.reason)}. The issuer is this local app.</p><div class="credential-data"><span>Provider DID</span><code>${escape(p.did)}</code><span>Credential expires</span><strong>${new Date(p.credential.claims.expires).toLocaleString()}</strong><span>Authorized capability</span><strong>invoice:extract</strong></div><details><summary>Signed credential data</summary><pre>${escape(JSON.stringify(p.credential,null,2))}</pre></details><div class="modal-actions"><button class="secondary" data-download-credential="${p.id}">Download</button>${p.id!=='quickscan'?`<button class="primary" data-revoke="${p.id}" data-status="${p.valid}">${p.valid?'Revoke for my workspace':'Restore credential'}</button>`:''}</div><p class="modal-note">Revocation is local to your workspace and takes effect before the next payment.</p>`);
}
document.addEventListener('click',async e=>{
const el=e.target.closest('button,a');if(!el)return;
try{
if(el.dataset.view){e.preventDefault();go(el.dataset.view)}
if(el.classList.contains('brand')){e.preventDefault();go('overview')}
if(el.dataset.go)go(el.dataset.go);
if(el.hasAttribute('data-close')){$('#dialog').close();pending=null}
if(el.dataset.provider){selected=el.dataset.provider;document.querySelectorAll('[data-provider]').forEach(p=>{p.classList.toggle('selected',p.dataset.provider===selected);p.setAttribute('aria-pressed',String(p.dataset.provider===selected))});$('#task-error').textContent=''}
if(el.dataset.select){selected=el.dataset.select;go('overview');setTimeout(()=>$('#task-panel')?.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'}),100)}
if(el.id==='wallet'){el.disabled=true;try{state=await api('wallet',{connected:!state.connected});providers=state.providers;walletLabel();toast(state.connected?'Local credit wallet ready. No real funds are connected.':'Local wallet disconnected.')}finally{el.disabled=false}}
if(el.id==='start-task'){$('#task-panel').scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});$('#task').focus({preventScroll:true})}
if(el.id==='motion'){const paused=scene?.toggle();el.setAttribute('aria-label',paused?'Play 3D animation':'Pause 3D animation');el.innerHTML=icon(paused?'play':'pause');refreshIcons()}
if(el.id==='how-it-works')modal(`${closeButton()}<p class="eyebrow">YOUR LOCAL WORKSPACE</p><h2 id="dialog-title">A complete task, with you in control.</h2><p>Supply a test invoice as text, CSV or JSON. Scout selects the lowest-priced verified provider. The server checks signed credentials, expiry and spending limits before requesting your approval.</p><p>After approval, the seller confirms the local ledger payment and releases the extracted result with a signed receipt.</p><div class="notice">Payments use demo credits. Identity is locally issued. AI runs only if you configure a local Ollama model; otherwise the app uses its structured invoice parser.</div><button class="primary full" data-close>Got it ${icon('arrow-right')}</button>`);
if(el.id==='sample'){invoiceText=sampleInvoice;$('#invoice').value=invoiceText;toast('Sample invoice restored.')}
if(el.id==='review'){
if(busy)return;
capture();const reviewVersion=renderVersion;
busy=true;el.disabled=true;el.innerHTML=icon('loader-circle')+' Discovering & verifying…';refreshIcons();$('#task-error').textContent='';
try{
const q=await api('quotes',{invoice:invoiceText,task:taskText,budget:taskBudget,providerId:selected});
if(reviewVersion!==renderVersion)return;
pending=q;
modal(`${closeButton()}<span class="modal-icon mint">${icon('fingerprint')}</span><p class="eyebrow">YOUR CALL, ALWAYS</p><h2 id="dialog-title">Ready to give the go-ahead?</h2><p>${escape(q.reason)}</p><div class="quote-provider"><span class="provider-avatar ${q.provider.color}">${icon(q.provider.icon)}</span><div><strong>${q.provider.name}</strong><small>Signed credential verified</small></div><strong>$${money(q.amount)}</strong></div><div class="quote-trace">${q.trace.slice(0,3).map(t=>`<div>${icon('check')}<span><strong>${t.step}</strong> ${escape(t.detail)}</span></div>`).join('')}</div><div class="receipt-detail"><span>Your task budget</span><strong>$${money(q.budget)}</strong><span>Payment type</span><strong>Synthetic demo credits</strong><span>Quote expires</span><strong>${new Date(q.expires).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</strong></div><p class="modal-note">Approval is bound to this provider, price and document. No real funds move.</p><div class="modal-actions"><button class="secondary" id="decline">Decline</button><button class="primary" id="approve">Approve $${money(q.amount)} ${icon('arrow-right')}</button></div>`);
}catch(error){if($('#task-error'))$('#task-error').textContent=error.message;else toast(error.message)}
finally{busy=false;el.disabled=false;el.innerHTML='Find & review service '+icon('arrow-right');refreshIcons()}
}
if(el.id==='decline'&&pending){await api('decline',{quoteId:pending.id});pending=null;$('#dialog').close();await sync();toast('Payment declined. Your allowance is unchanged.')}
if(el.id==='approve'&&pending){
el.disabled=true;const q=pending;el.textContent='Settling & receiving…';
try{const receipt=await api('approve',{quoteId:q.id,quoteHash:q.hash,approval:true});pending=null;$('#dialog').close();await sync();render();showReceipt(receipt)}catch(error){pending=null;$('#dialog').close();await sync();toast(error.message)}
}
if(el.id==='download-result'&&lastResult)download('proofpay-invoice-result.json',lastResult);
if(el.dataset.receipt){const r=state.receipts.find(r=>r.id===el.dataset.receipt);if(r)showReceipt(r)}
if(el.dataset.verify){const result=await api('verify-receipt',{receiptId:el.dataset.verify});el.textContent=result.valid?'Signature and result hash verified':'Verification failed';el.disabled=true;}
if(el.id==='export'){download('proofpay-receipts.json',{mode:'local-credit-ledger',receipts:state.receipts});toast('Signed local receipts exported.')}
if(el.id==='permissions'){state=await api('policy',{revoked:!state.revoked});providers=state.providers;render();toast(state.revoked?'Scout’s payment permissions are paused.':'Scout’s payment permissions are active.')}
if(el.dataset.credential)inspectCredential(providers.find(p=>p.id===el.dataset.credential));
if(el.dataset.downloadCredential)download('proofpay-'+el.dataset.downloadCredential+'-credential.json',providers.find(p=>p.id===el.dataset.downloadCredential).credential);
if(el.dataset.revoke){state=await api('provider-status',{providerId:el.dataset.revoke,revoked:el.dataset.status==='true'});providers=state.providers;$('#dialog').close();render();toast('Provider credential status updated.')}
if(el.id==='chain-run'){el.disabled=true;el.textContent='Deploying & confirming…';try{const proof=await api('chain-demo',{approval:true,amount:75});$('#chain-result').innerHTML='<p class="credential">Seller confirmed payment</p><dl><dt>Network</dt><dd>'+escape(proof.network)+'</dd><dt>Transaction hash</dt><dd><code>'+escape(proof.transactionHash)+'</code></dd><dt>Contract</dt><dd><code>'+escape(proof.contract)+'</code></dd><dt>Seller balance</dt><dd>'+money(proof.sellerBalance)+' demo credits</dd></dl><p>'+escape(proof.notice)+'</p>';}finally{el.disabled=false;el.textContent='Approve another local chain demo'}}
if(el.id==='delegation')modal(`${closeButton()}<p class="eyebrow">SCOPED, EXPIRING AUTHORITY</p><h2 id="dialog-title">Scout’s delegation</h2><p>Local issuer signature binds this workspace, spending caps, service capability and expiry.</p><pre>${escape(JSON.stringify(state.delegation,null,2))}</pre><button class="secondary full" id="download-delegation">Download delegation</button>`);
if(el.id==='download-delegation')download('scout-delegation.json',state.delegation);
if(el.id==='reset')modal(`${closeButton()}<h2 id="dialog-title">Start fresh?</h2><p>This deletes this workspace’s local quotes, receipts and activity and restores the $5.00 allowance.</p><div class="modal-actions"><button class="secondary" data-close>Keep my workspace</button><button class="primary" id="confirm-reset">Reset workspace</button></div>`);
if(el.id==='confirm-reset'){state=await api('reset',{});providers=state.providers;$('#dialog').close();render();toast('Your workspace is fresh and ready.')}
if(el.id==='retry-backend')await boot();
}catch(error){toast(error.message)}
});
document.addEventListener('submit',async e=>{
if(e.target.id!=='limit-form')return;e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;
try{state=await api('policy',{limit:Math.round(Number($('#limit').value)*100),perPayment:Math.round(Number($('#per-payment').value)*100)});providers=state.providers;render();toast('Spending policy saved. Delegation renewed for 24 hours.')}catch(error){toast(error.message);button.disabled=false}
});
document.addEventListener('change',async e=>{
if(e.target.id!=='invoice-upload')return;const file=e.target.files[0];if(!file)return;
if(file.size>30000){toast('Choose a text invoice smaller than 30 KB.');return}
if(!/\.(txt|csv|json)$/i.test(file.name)){toast('Choose a TXT, CSV or JSON document.');return}
invoiceText=await file.text();$('#invoice').value=invoiceText;toast(file.name+' loaded. Review it before requesting a quote.');
});
$('#dialog').addEventListener('cancel',()=>pending=null);
$('#dialog').addEventListener('click',e=>{if(e.target===$('#dialog')){$('#dialog').close();pending=null}});
async function boot(){
$('#main').innerHTML='<div class="empty-state"><h2>Opening your workspace…</h2><p>Connecting to the local payment service.</p></div>';
try{await sync();await render()}catch(error){$('#main').innerHTML='<div class="empty-state"><h2>The backend is unavailable.</h2><p>'+escape(error.message)+'</p><button class="primary" id="retry-backend">Try again</button></div>'}
}
boot();

