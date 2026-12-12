import solc from 'solc';
import fs from 'node:fs';
export function compile(){
const source=fs.readFileSync('contracts/ProofPayCredits.sol','utf8');
const output=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'ProofPayCredits.sol':{content:source}},settings:{optimizer:{enabled:true,runs:200},evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}})));
const errors=(output.errors||[]).filter(e=>e.severity==='error');if(errors.length)throw new Error(errors.map(e=>e.formattedMessage).join('\n'));
return output.contracts['ProofPayCredits.sol'].ProofPayCredits;
}
if(process.argv[1]?.endsWith('compile.mjs')){fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/ProofPayCredits.json',JSON.stringify(compile(),null,2));console.log('Compiled ProofPayCredits with solc '+solc.version());}

