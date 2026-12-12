import assert from 'node:assert/strict';
import {network} from 'hardhat';
import {BrowserProvider,ContractFactory,id} from 'ethers';
import {compile} from '../scripts/compile.mjs';
const connection=await network.create({network:'local'});
const provider=new BrowserProvider(connection.provider);
try{
const buyer=await provider.getSigner(0),seller=await provider.getSigner(1),stranger=await provider.getSigner(2);
const contract=await new ContractFactory(compile().abi,compile().evm.bytecode.object,buyer).deploy();await contract.waitForDeployment();
const addr=await buyer.getAddress(),recipient=await seller.getAddress(),deadline=Math.floor(Date.now()/1000)+3600;
await (await contract.mint(addr,500)).wait();
await (await contract.setPolicy(150,100,deadline)).wait();
await (await contract.setProvider(recipient,true)).wait();
await (await contract.pay(id('quote1'),recipient,75,deadline)).wait();
assert.equal(await contract.balanceOf(recipient),75n,'approved payment must credit the provider');
assert.equal((await contract.policies(addr)).spent,75n);
await assert.rejects(contract.pay(id('quote1'),recipient,75,deadline));
await assert.rejects(contract.pay(id('large'),recipient,125,deadline));
await assert.rejects(contract.pay(id('wrong'),await stranger.getAddress(),1,deadline));
await assert.rejects(contract.pay(id('expired'),recipient,1,1));
await (await contract.pause(true)).wait();
await assert.rejects(contract.pay(id('paused'),recipient,1,deadline));
await (await contract.pause(false)).wait();
await (await contract.pay(id('quote2'),recipient,75,deadline)).wait();
await assert.rejects(contract.pay(id('over-total'),recipient,1,deadline));
await assert.rejects(contract.connect(stranger).mint(await stranger.getAddress(),100));
assert.equal(await contract.balanceOf(addr),350n);
console.log('PASS: contract settlement, replay, per-payment cap, total cap, approved provider, expiry, pause and mint authorization.');
}finally{await connection.close();}

