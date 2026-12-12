import {test} from 'node:test';
import assert from 'node:assert/strict';
test('production app serves health, page and API from one origin',async()=>{
const {createApp}=await import('../server/app.js');
const app=createApp({database:':memory:'});
await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+app.server.address().port;
try{const health=await fetch(base+'/api/health');assert.equal(health.status,200);assert.equal((await health.json()).status,'ready');
assert.equal((await fetch(base+'/')).status,200);assert.equal((await fetch(base+'/api/state')).status,200);
assert.equal((await fetch(base+'/.data/proofpay.sqlite')).status,404);
}finally{await new Promise(r=>app.server.close(r));app.close()}
});
