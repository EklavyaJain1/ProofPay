import {createApp,projectRoot} from './app.js';
import {resolve} from 'node:path';
process.chdir(projectRoot);
const port=Number(process.env.PORT||5175);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('PORT must be a valid TCP port.');
const app=createApp({database:process.env.PROOFPAY_DB||resolve(projectRoot,'.data/proofpay.sqlite')});
app.server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'ProofPay port '+port+' is already in use. Open the existing app or set PORT to another port.':error.message);app.close();process.exitCode=1});
app.server.listen(port,'127.0.0.1',()=>console.log('ProofPay frontend + backend ready: http://127.0.0.1:'+port+'\nHealth: http://127.0.0.1:'+port+'/api/health'));
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>app.server.close(()=>{app.close();process.exit(0)}));

