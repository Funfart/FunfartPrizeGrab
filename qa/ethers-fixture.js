// Browser-only fixture; not deployed. No network or signing.
window.__fixture = { mints:0, redemptions:0, burns:0, lastBurn:null, balances:{'1':4,'2':1,'3':1,'4':1,'10':3,'11':1,'12':1,'13':1} };
class BN { constructor(n){ this.n=BigInt(n instanceof BN?n.n:n) } toString(){return String(this.n)} toNumber(){return Number(this.n)} valueOf(){return Number(this.n)} eq(x){return this.n===new BN(x).n} gt(x){return this.n>new BN(x).n} lt(x){return this.n<new BN(x).n} isZero(){return this.n===0n} mul(x){return new BN(this.n*new BN(x).n)} }
const bn=n=>new BN(n), ids=[1,2,3,4,10,11,12,13], wallet='0x1111111111111111111111111111111111111111', proxy='0xd373e3b1574013C29bBE9286C7968039a8bC0cA5';
const f=window.__fixture;
class Contract {
 constructor(){this.provider={getCode:async()=> '0x1234'};this.interface={parseLog:log=>log.parsed};}
 on(){} removeAllListeners(){}
 async mintInfo(){return {price:bn('1000000000000000'),isPaused:false,availableWeightTotal:bn(100),registeredPrizes:bn(ids.length)}}
 async prizeCount(){return bn(ids.length)} async prizeIdAt(i){return bn(ids[i])}
 async getPrize(id){return {metadataURI:`ipfs://fixture/${id}.json`,maxSupply:bn(50),minted:bn(5),remaining:bn(45),weight:bn(4),active:true}}
 async balanceOf(addr,id){return bn(f.balances[String(id)]||0)} async balanceOfBatch(addresses,ids){return ids.map(id=>bn(f.balances[String(id)]||0))}
 async ticketTypes(){return {value:bn(10),enabled:true,exists:true}} async prizeRedemptionCost(){return bn(10)} async ticketReserve(){return '0x2222222222222222222222222222222222222222'}
 async prizeBurnTicketId(){return bn(10)} async prizeBurnTicketsPerUnit(){return bn(2)}
 async mint(options){if(f.delayMs)await new Promise(r=>setTimeout(r,f.delayMs));if(String(options.value)!=='1000000000000000')throw Error('wrong price');f.mints++;f.balances['1']++;return {hash:'0x'+'a'+f.mints.toString(16).padStart(63,'0'),from:wallet,wait:async()=>({status:1,logs:[{address:proxy,parsed:{name:'PrizeMinted',args:{recipient:wallet,tokenId:bn(1),mintNumber:bn(f.mints)}}}]})}}
 async redeem(ids,counts,id){if(String(ids[0])!=='10'||counts[0]!==1||String(id)!=='11')throw Error('wrong redemption');f.redemptions++;f.balances['10']--;f.balances['11']++;return {hash:'0x'+'b'+f.redemptions.toString(16).padStart(63,'0'),from:wallet,wait:async()=>({status:1,logs:[]})}}
 async burnPrizeForTickets(id,amount){f.burns++;f.lastBurn=[id,String(amount)];f.balances[String(id)]-=Number(amount);f.balances['10']+=Number(amount)*2;return {hash:'0x'+'c'.repeat(64),wait:async()=>({status:1,logs:[]})}}
}
window.ethers={BigNumber:{from:bn},utils:{isAddress:x=>/^0x[a-f0-9]{40}$/i.test(x),formatEther:()=> '0.001'},constants:{AddressZero:'0x'+'0'.repeat(40)},providers:{JsonRpcProvider:class{},Web3Provider:class{getSigner(){return {getAddress:async()=>wallet}}}},Contract};
