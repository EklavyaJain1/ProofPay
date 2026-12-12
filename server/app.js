import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createApi} from './api.js';
import {openStore} from './store.js';
export const projectRoot=fileURLToPath(new URL('../',import.meta.url));
export function createApp({database,root=resolve(projectRoot,'dist')}={}){
const api=createApi({db:openStore(database)});
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json'};
const server=createServer((req,res)=>{Promise.resolve(api.handler(req,res,async()=>{
try{if(!['GET','HEAD'].includes(req.method)){res.statusCode=405;res.end();return}
let path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(path==='/')path='/index.html';
const file=resolve(root,'.'+path),rel=relative(root,file);
if(rel.startsWith('..')||isAbsolute(rel)||rel.split(/[\\/]/).some(p=>p.startsWith('.')))throw new Error('Invalid path');
const data=await readFile(file);res.setHeader('Content-Type',types[extname(file)]||'application/octet-stream');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Cache-Control',extname(file)==='.html'?'no-cache':'public, max-age=3600');res.end(req.method==='HEAD'?undefined:data);
}catch{res.statusCode=404;res.end('Not found')}
})).catch(()=>{if(!res.headersSent)res.statusCode=500;res.end('Request failed')})});
return {server,close:api.close};
}

