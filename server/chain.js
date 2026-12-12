let active;
export async function runLocalChainSettlement({amount=75,approval=false}={}){
if(approval!==true)throw new Error('Explicit approval is required for the local chain demonstration.');
if(!Number.isInteger(amount)||amount<1||amount>10000)throw new Error('Invalid demo credit amount.');
if(active)throw new Error('A local chain demonstration is already running. Try again shortly.');
active=true;let connection;
try{
const [{network},{BrowserProvider,ContractFactory,id},{compile}]=await Promise.all([import('hardhat'),import('ethers'),import('../scripts/compile.mjs')]);
connection=await network.create({network:'local'});
const provider=new BrowserProvider(connection.provider);
const buyer=await provider.getSigner(0),seller=await provider.getSigner(1);
const buyerAddress=await buyer.getAddress(),sellerAddress=await seller.getAddress();
const compiled=compile();const contract=await new ContractFactory(compiled.abi,compiled.evm.bytecode.object,buyer).deploy();await contract.waitForDeployment();
const block=await provider.getBlock('latest'),deadline=block.timestamp+3600;
await(await contract.mint(buyerAddress,10000)).wait();await(await contract.setPolicy(10000,amount,deadline)).wait();await(await contract.setProvider(sellerAddress,true)).wait();
const quoteId=id(crypto.randomUUID());const tx=await contract.pay(quoteId,sellerAddress,amount,deadline);const receipt=await tx.wait();
const event=receipt.logs.map(log=>{try{return contract.interface.parseLog(log)}catch{return null}}).find(log=>log?.name==='Paid');
if(!event||event.args.amount!==BigInt(amount)||event.args.provider!==sellerAddress||receipt.status!==1)throw new Error('Seller could not confirm the expected payment event.');
return {network:'Hardhat local EVM (ephemeral)',chainId:31337,contract:await contract.getAddress(),transactionHash:receipt.hash,blockNumber:receipt.blockNumber,buyer:buyerAddress,seller:sellerAddress,amount,confirmed:true,sellerBalance:Number(await contract.balanceOf(sellerAddress)),quoteId,notice:'Separate synthetic credit demonstration. This chain is discarded after the run. It is not a public testnet payment or the workspace ledger.'};
}finally{if(connection)await connection.close();active=false}
}

