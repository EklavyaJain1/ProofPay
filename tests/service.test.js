import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openStore} from '../server/store.js';
import {createService} from '../server/service.js';
const invoice='description,quantity,unitPrice\nCustom item,3,7.25';
const setup=()=>{const db=openStore(':memory:');const service=createService(db);const id=service.newSession();service.connect(id,true);return {db,service,id}};
test('server quotes, settles and returns a signed result from submitted data',async()=>{
const {db,service:s,id}=setup();try{const q=await s.quote(id,{invoice,task:'Extract invoice',budget:200,providerId:'auto'});assert.equal(q.provider.id,'folio');const r=s.approve(id,q.id,q.hash,true);assert.equal(r.result.total,2175);assert.equal(s.state(id).spent,75);assert.equal(s.verifyReceipt(id,r.id).valid,true);assert.throws(()=>s.approve(id,q.id,q.hash,true),/already|processed/)}finally{db.close()}});
test('server requires approval and exact quote hash',async()=>{
const {db,service:s,id}=setup();try{const q=await s.quote(id,{invoice,task:'Extract invoice',budget:200,providerId:'folio'});assert.throws(()=>s.approve(id,q.id,q.hash,false),/approval/i);assert.throws(()=>s.approve(id,q.id,'tampered',true),/quote/i);assert.equal(s.state(id).spent,0)}finally{db.close()}});
test('pausing after a quote blocks settlement',async()=>{
const {db,service:s,id}=setup();try{const q=await s.quote(id,{invoice,task:'Extract invoice',budget:200,providerId:'folio'});s.policy(id,{revoked:true});assert.throws(()=>s.approve(id,q.id,q.hash,true),/paused/i)}finally{db.close()}});
test('revoking provider after quote blocks settlement',async()=>{
const {db,service:s,id}=setup();try{const q=await s.quote(id,{invoice,task:'Extract invoice',budget:200,providerId:'folio'});s.revokeProvider(id,'folio',true);assert.throws(()=>s.approve(id,q.id,q.hash,true),/credential|revoked/i)}finally{db.close()}});
test('another session cannot approve or read an order',async()=>{
const {db,service:s,id}=setup();try{const q=await s.quote(id,{invoice,task:'Extract invoice',budget:200,providerId:'folio'});const other=s.newSession();assert.throws(()=>s.approve(other,q.id,q.hash,true),/not found/i)}finally{db.close()}});
test('declined quote cannot be paid',async()=>{
const {db,service:s,id}=setup();try{const q=await s.quote(id,{invoice,task:'Extract invoice',budget:200,providerId:'folio'});s.decline(id,q.id);assert.throws(()=>s.approve(id,q.id,q.hash,true),/processed/i)}finally{db.close()}});
test('unsupported document does not create a charge',async()=>{
const {db,service:s,id}=setup();try{await assert.rejects(s.quote(id,{invoice:'hello',task:'Extract invoice',budget:200,providerId:'auto'}),/format/i);assert.equal(s.state(id).spent,0)}finally{db.close()}});
test('cumulative limit cannot be bypassed with two pending quotes',async()=>{
const {db,service:s,id}=setup();try{s.policy(id,{limit:100});const a=await s.quote(id,{invoice,task:'Extract invoice',budget:200,providerId:'folio'});const b=await s.quote(id,{invoice,task:'Extract invoice',budget:200,providerId:'folio'});s.approve(id,a.id,a.hash,true);assert.throws(()=>s.approve(id,b.id,b.hash,true),/allowance/i);assert.equal(s.state(id).spent,75)}finally{db.close()}});


test('per-payment ceiling is enforced before a quote',async()=>{
const {db,service:s,id}=setup();try{s.policy(id,{perPayment:50});await assert.rejects(s.quote(id,{invoice,task:'Extract invoice',budget:200,providerId:'folio'}),/per-payment/i);assert.equal(s.state(id).spent,0)}finally{db.close()}});
test('expired quote cannot settle',async()=>{
const {db,service:s,id}=setup();try{const q=await s.quote(id,{invoice,task:'Extract invoice',budget:200,providerId:'folio'});const row=db.prepare('SELECT data FROM quotes WHERE id=?').get(q.id);const saved=JSON.parse(row.data);saved.expires=1;db.prepare('UPDATE quotes SET data=? WHERE id=?').run(JSON.stringify(saved),q.id);assert.throws(()=>s.approve(id,q.id,q.hash,true),/expired/i)}finally{db.close()}});
test('issuer keys and revoked provider status survive service restart',()=>{
const {db,service:s,id}=setup();try{const did=s.state(id).providers[0].did;s.revokeProvider(id,'folio',true);const restarted=createService(db);assert.equal(restarted.state(id).providers[0].did,did);assert.equal(restarted.state(id).providers[0].valid,false)}finally{db.close()}});

