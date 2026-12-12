import {test} from 'node:test';
import assert from 'node:assert/strict';
import {extractInvoice} from '../server/invoice.js';
import {createIssuer} from '../server/identity.js';
test('extracts actual CSV invoice values in cents',()=>{
const r=extractInvoice('description,quantity,unitPrice\nBlue pens,3,2.50\nNotebook,2,4.00');
assert.equal(r.total,1550);assert.equal(r.items[0].name,'Blue pens');assert.equal(r.items[0].total,750);
});
test('rejects unsupported input without inventing output',()=>assert.throws(()=>extractInvoice('some unrelated text'),/format|items/i));
test('rejects negative quantities',()=>assert.throws(()=>extractInvoice('description,quantity,unitPrice\nPens,-2,4.00'),/quantity/i));
test('verifies a signed credential and rejects changed claims',()=>{
const issuer=createIssuer();const credential=issuer.issue({subject:'agent:folio',scope:'invoice:extract',expires:Date.now()+10000});
assert.equal(issuer.verify(credential).valid,true);
const changed={...credential,claims:{...credential.claims,scope:'funds:unlimited'}};
assert.equal(issuer.verify(changed).valid,false);
});
test('rejects expired and revoked credentials',()=>{
const issuer=createIssuer();const credential=issuer.issue({subject:'agent:folio',scope:'invoice:extract',expires:Date.now()-1});
assert.equal(issuer.verify(credential).valid,false);
const current=issuer.issue({subject:'agent:folio',scope:'invoice:extract',expires:Date.now()+10000});
assert.equal(issuer.verify(current,new Set([current.claims.id])).valid,false);
});
