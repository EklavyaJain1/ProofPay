import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRateLimiter} from '../server/rate-limit.js';
test('shared limiter bounds successive requests and recovers after its window',()=>{
let clock=0;const allow=createRateLimiter({limit:2,windowMs:1000,now:()=>clock});
assert.equal(allow('client'),true);assert.equal(allow('client'),true);assert.equal(allow('client'),false);assert.equal(allow('other'),true);clock=1000;assert.equal(allow('client'),true);
});
