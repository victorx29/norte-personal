import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,stateView,today,voiceDraft} from '../model.js';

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
