import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractWithAdaption} from '../server/adaption.js';
test('Adaption adapter rejects missing configuration without a network call',async()=>{await assert.rejects(extractWithAdaption('invoice',{key:'',fetcher:()=>{throw new Error('Unexpected call')}}),/key is missing/)});
test('Adaption sends only invoice extraction with storage and tools disabled',async()=>{
let request;const parsed=await extractWithAdaption('Pens x 2 @ 1.00',{key:'test-key',fetcher:async(url,options)=>{request={url,...options};return {ok:true,json:async()=>({output:[{type:'message',content:[{type:'output_text',text:'{"invoice":"A","items":[{"name":"Pens","quantity":2,"unitPrice":1}]}'}]}]})}}});
assert.equal(parsed.items[0].name,'Pens');const body=JSON.parse(request.body);assert.equal(body.store,false);assert.deepEqual(body.tools,[]);assert.equal(request.headers.Authorization,'Bearer test-key');assert.equal(request.url,'https://api.prod.adaptionlabs.ai/api/v1/responses');
});
test('Adaption failure is not replaced with fabricated results',async()=>await assert.rejects(extractWithAdaption('x',{key:'test',fetcher:async()=>({ok:false,status:401})}),/401/));

