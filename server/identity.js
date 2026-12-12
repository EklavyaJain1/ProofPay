import {generateKeyPairSync,createPrivateKey,createPublicKey,sign,verify,randomUUID} from 'node:crypto';
export const canonical=value=>JSON.stringify(sort(value));
function sort(value){if(Array.isArray(value))return value.map(sort);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,sort(value[k])]));return value}
const base58=bytes=>{const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';let n=BigInt('0x'+Buffer.from(bytes).toString('hex')),s='';while(n){s=alphabet[Number(n%58n)]+s;n/=58n}for(const b of bytes){if(b!==0)break;s='1'+s}return s};
export function createIssuer(pem){
const privateKey=pem?createPrivateKey(pem):generateKeyPairSync('ed25519').privateKey;
const publicKey=createPublicKey(privateKey);const jwk=publicKey.export({format:'jwk'});
const did='did:key:z'+base58(Buffer.concat([Buffer.from([0xed,0x01]),Buffer.from(jwk.x,'base64url')]));
return {did,jwk,pem:privateKey.export({type:'pkcs8',format:'pem'}),
issue(data){const claims={...data,id:randomUUID(),issuer:did,issued:Date.now()};return {claims,signature:sign(null,Buffer.from(canonical(claims)),privateKey).toString('base64url'),algorithm:'Ed25519'}},
verify(envelope,revoked=new Set()){
try{const c=envelope.claims;if(c.issuer!==did)return {valid:false,reason:'Untrusted issuer'};
if(!verify(null,Buffer.from(canonical(c)),publicKey,Buffer.from(envelope.signature,'base64url')))return {valid:false,reason:'Invalid signature'};
if(!Number.isFinite(c.expires)||c.expires<=Date.now())return {valid:false,reason:'Expired credential'};
if(c.issued>Date.now()+30000)return {valid:false,reason:'Credential issued in the future'};
if(revoked.has(c.id))return {valid:false,reason:'Revoked credential'};
return {valid:true,reason:'Signature, issuer, expiry and status verified'};
}catch{return {valid:false,reason:'Malformed credential'}}
}};
}

