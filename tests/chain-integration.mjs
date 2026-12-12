import assert from 'node:assert/strict';
import {runLocalChainSettlement} from '../server/chain.js';
await assert.rejects(runLocalChainSettlement({approval:false}),/approval/);
const result=await runLocalChainSettlement({approval:true,amount:125});
assert.equal(result.confirmed,true);assert.equal(result.sellerBalance,125);assert.match(result.transactionHash,/^0x[0-9a-f]{64}$/);
console.log('PASS: backend deploys contract, submits approved synthetic payment, verifies seller Paid event and balance.');

