// Run against the disposable Oracle copy only. Never use a shared ERP.
const assert = require('node:assert/strict');
const root = 'http://127.0.0.1:18087/api/v1/';
const secret = require('node:fs').readFileSync(0,'utf8').trim();
async function request(path, body, token) {
  const start = performance.now();
  const res = await fetch(root + path, {method:body?'POST':'GET',
    headers:{'Content-Type':'application/json', ...(token?{Authorization:'Bearer '+token}:{})},
    body:JSON.stringify(body), signal:AbortSignal.timeout(15000)});
  const result=await res.json();
  return {status:res.status, data:result.data, ms:performance.now()-start};
}
async function run() {
 const login=await request('auth/login',{username:'admin',password:secret});
 assert.equal(login.status,200);
 const api=(path,body)=>request(path,body,login.data.token);
 async function ok(path,body) {
   const r=await api(path,body);
   assert.ok(r.status>=200 && r.status<300,path+' '+r.status);
   return r.data;
 }
 async function race(path,body){
   const results=await Promise.all(Array.from({length:6},()=>api(path,body)));
   console.log(path,results.map(r=>r.status));
   assert.equal(results.filter(r=>r.status===200).length,1);
   assert.ok(results.every(r=>[200,400,409].includes(r.status)));
 }
 const balances=async()=> (await ok('inventory/balances?productId=1')).content;
 const stock=(rows,id)=>Number(rows.find(r=>r.warehouseId===id)?.currentQuantity||0);
 const before=await balances();
 assert.ok(stock(before,1)>0);
 const po=await ok('purchase-orders',{supplierId:1,targetWarehouseId:1,items:[{productId:1,quantity:3,unitPrice:10}]});
 const p='purchase-orders/'+po.poId;
 await race(p+'/approve',{});
 const receipt=q=>({items:[{poItemId:po.items[0].poItemId,quantityReceived:q}]});
 assert.equal((await ok(p+'/receive',receipt(1))).status,'PARTIALLY_RECEIVED');
 await race(p+'/receive',receipt(2));
 assert.equal((await ok(p)).status,'RECEIVED');
 const t=await ok('transfers',{sourceWarehouseId:1,destinationWarehouseId:2,items:[{productId:1,quantity:2}]});
 await race('transfers/'+t.transferId+'/complete',{});
 const after=await balances();
 assert.equal(stock(after,1),stock(before,1)+1);
 assert.equal(stock(after,2),stock(before,2)+2);
 console.log('stock verified',stock(after,1),stock(after,2));
 const paths=['products','inventory/balances','dashboard/summary','purchase-orders','transfers','inventory/kardex'];
 for(const path of paths) await ok(path);
 for(const c of [1,6]){
   let samples=[],errors=0;
   const start=performance.now();
   await Promise.all(Array.from({length:c}, async(_,i)=>{
     for(let n=0;n<60 || (c===6 && performance.now()-start<60000);n++){
       const r=await api(paths[(n+i)%paths.length]);
       if(r.status!==200) errors++;
       samples.push(r.ms);
     }
   }));
   samples.sort((a,b)=>a-b);
   const p=x=>Math.round(samples[Math.ceil(samples.length*x)-1]);
   console.log({c,requests:samples.length,errors,p50:p(.5),p95:p(.95),p99:p(.99),rps:+(samples.length*1000/(performance.now()-start)).toFixed(1)});
   assert.equal(errors,0);
 }
}
run().catch(e=>{console.error(e.message);process.exitCode=1});
