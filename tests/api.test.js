import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {openStore} from '../server/store.js';
import {createApi} from '../server/api.js';
test('HTTP API enforces session and CSRF boundaries',async()=>{
const api=createApi({db:openStore(':memory:')});const server=createServer(api.handler);
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
try{const res=await fetch(base+'/api/state');const state=await res.json(),cookie=res.headers.get('set-cookie').split(';')[0];
assert.equal(state.spent,0);assert.equal(state.providers[0].verification.valid,true);
const bad=await fetch(base+'/api/wallet',{method:'POST',headers:{'Content-Type':'application/json',Cookie:cookie,Origin:base},body:JSON.stringify({connected:true})});assert.equal(bad.status,403);
const cross=await fetch(base+'/api/wallet',{method:'POST',headers:{'Content-Type':'application/json',Cookie:cookie,Origin:'http://evil.example','X-ProofPay-CSRF':state.csrf},body:JSON.stringify({connected:true})});assert.equal(cross.status,403);
const good=await fetch(base+'/api/wallet',{method:'POST',headers:{'Content-Type':'application/json',Cookie:cookie,Origin:base,'X-ProofPay-CSRF':state.csrf},body:JSON.stringify({connected:true})});assert.equal(good.status,200);assert.equal((await good.json()).connected,true);
const other=await fetch(base+'/api/state');assert.equal((await other.json()).connected,false);
}finally{await new Promise(resolve=>server.close(resolve));api.close()}
});

