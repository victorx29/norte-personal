import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,stateView,today,voiceDraft,conversion,exchangeComparison,dayTotals,flow} from '../model.js';

test('emergency is protected regardless of the amount',()=>{
 const result=evaluate({amount:1,date:today(),fund:'Emergencia',view:{wishes:[],debts:[],calendar:[]},events:[]});
 assert.equal(result.level,'no');
});
test('an unconfirmed balance does not approve a purchase',()=>{
 const result=evaluate({amount:10,date:today(),fund:'Caprichos',view:{wishes:[],debts:[],calendar:[]},events:[],confirmed:{}});
 assert.equal(result.level,'maybe');
});
test('debt payments reduce debt balance',()=>{
 const v=stateView(null,[{id:'d',type:'debt',date:'2027-01-01',amount:20},{id:'p',type:'debt_payment',ref:'d',amount:5,date:'2027-01-02'}]);
 assert.equal(v.debts[0].remaining,15);
});
test('Spanish voice draft parses decimal amount',()=>{
 assert.equal(voiceDraft('Gasté 4,50 dólares en comida').amount,4.5);
});
test('VES conversion uses operation rate, not current reference',()=>{
 assert.deepEqual(conversion(9800,'VES',980),{amount:10,currency:'VES',original:9800,rate:980});
 assert.equal(conversion(100,'USDT',1080).amount,100);
 assert.throws(()=>conversion(9800,'VES',''),/tasa/);
});
test('exchange differential is not new income',()=>{
 const r=exchangeComparison(100,980,1080);
 assert.equal(r.ves,108000);assert.ok(Math.abs(r.differenceUSD-10.20408163265)<1e-8);
 const v=stateView(null,[{id:'fx',type:'exchange',date:'2027-01-01',differenceUSD:r.differenceUSD}]);
 assert.equal(v.tx.length,0);assert.equal(v.exchanges.length,1);
});
test('calendar distinguishes cash flows and internal allocations',()=>{
 const t=dayTotals([{type:'Ingreso',amount:100,status:'Pendiente'},{type:'Pagar',amount:10,status:'Realizado'},{type:'Ahorrar',amount:90,status:'Pendiente'}]);
 assert.deepEqual(t,{in:100,out:10,allocation:90,pending:2,done:1});assert.equal(flow({type:'Reservar'}),'allocation');
});
test('calendar completion creates one reconciled transaction and reopening removes it',()=>{
 const p={calendar:[{id:'plan-7',type:'Pagar',name:'Pago',date:'2027-01-01',amount:10,status:'Pendiente'}]};
 const e={id:'one',type:'calendar_status',ref:'plan-7',status:'Realizado',date:'2027-01-02',actualDate:'2027-01-01',amount:10,recordMovement:true};
 assert.equal(stateView(p,[e,{...e,id:'two',amount:12}]).tx[0].amount,12);
 assert.equal(stateView(p,[e,{...e,id:'two',amount:12}]).tx.length,1);
 assert.equal(stateView(p,[e,{...e,id:'two',status:'Pendiente'}]).tx.length,0);
});
test('dictation preserves VES and USDT',()=>{
 assert.equal(voiceDraft('Gasté 9.800 bolívares').original,9800);
 assert.equal(voiceDraft('Gasté 9.800 bolívares').currency,'VES');
 assert.equal(voiceDraft('Recibí 100 USDT').currency,'USDT');
});
