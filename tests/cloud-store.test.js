import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dumpStore,restoreStore} from '../server/cloud-store.js';
import {createService} from '../server/service.js';
test('cloud snapshot retains receipts, credentials and replay protection across instances',async()=>{
const db=restoreStore();const s=createService(db);const id=s.newSession();s.connect(id,true);const q=await s.quote(id,{invoice:'Pens x 2 @ 1.00',task:'Extract invoice',budget:200,providerId:'auto'});s.approve(id,q.id,q.hash,true);
const next=restoreStore(dumpStore(db));const restored=createService(next);
assert.equal(restored.state(id).spent,75);assert.equal(restored.verifyReceipt(id,q.id).valid,true);assert.throws(()=>restored.approve(id,q.id,q.hash,true),/processed/);db.close();next.close();
});
