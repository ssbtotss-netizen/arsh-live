// V24: هدف الدونيشن — الاحتساب الحقيقي فقط، الأهداف المتتالية، مؤثرات المراحل مرة واحدة، التجديد بدون مسح السجلات
import { goalProgress, emptyDonations, applyDonation, newGoal, defaultDonCfg } from "../arsh-live/src/engine/donations.js";
import { dgStage, dgFxOnDonation, dgProgress } from "../arsh-live/src/engine/dgoalcore.js";
import { newRoom, roomEvent, roomCounterReset } from "../arsh-live/src/engine/room.js";
let pass=0,fail=0; const ok=(c:any,m:string)=>{ if(c) pass++; else { fail++; console.log("FAIL",m) } };
const DN=emptyDonations(); const T0=Date.now(); let n=0; const don=(a:number,cur="USD",x:any={})=>applyDonation(DN,{type:"donation",id:"d"+(++n),provider:"test",verified:true,amount:a,currency:cur,name:"x",...x},T0+n);
const g=newGoal({target:100,currency:"USD"}); don(30); don(5,"USD",{test:true,id:"test:1"}); don(37.5,"SAR");
const p=goalProgress(g,DN,T0+100); ok(p.current===40,"real only, SAR converted, test excluded: "+p.current); ok(p.tests===5,"tests reported separately");
ok(goalProgress({...g,countTests:true},DN,T0+100).current===45,"countTests opt-in");
// متتالية
const c=dgStage({seq:true,steps:[100,200,500,1000]},{current:250}); ok(c.i===2&&c.target===500&&c.cur===250,"cumulative stage 3 of 4");
const f=dgStage({seq:true,seqMode:"fresh",steps:[100,200,500]},{current:350}); ok(f.i===2&&f.cur===50&&f.target===500,"fresh: carry-over 350-100-200=50 in stage 3 "+JSON.stringify(f));
const f2=dgStage({seq:true,seqMode:"fresh",steps:[100,200]},{current:120}); ok(f2.i===1&&f2.cur===20,"fresh stage 2 keeps the extra 20");
const one=dgStage({},{current:150,target:100}); ok(one.reached&&one.over===50&&one.pct===100,"single goal over");
// مؤثرات المراحل
const DC={...defaultDonCfg(),goals:[{...newGoal({id:"G",target:100,currency:"USD"}),fx:{on:true}}]}; const st:any={}; const DN2=emptyDonations(); let k=0; const d2=(a:number)=>applyDonation(DN2,{type:"donation",id:"x"+(++k),provider:"test",verified:true,amount:a,currency:"USD",name:"y"},T0+k);
d2(10); ok(dgFxOnDonation(DC,DN2,st,{now:T0+50}).length===0,"10% → nothing");
d2(45); let F=dgFxOnDonation(DC,DN2,st,{now:T0+60}); ok(F.length===1&&F[0].m===50,"55% → only highest (50%), not 25 too: "+JSON.stringify(F.map(x=>x.m)));
ok(dgFxOnDonation(DC,DN2,st,{now:T0+61}).length===0,"no repeat on refresh/reconnect");
d2(60); F=dgFxOnDonation(DC,DN2,st,{now:T0+70}); ok(F.length===1&&F[0].m===100,"100% once");
// الغرفة: dgfx من الخادم + التجديد
const R:any=newRoom("r"); R.botCtx={donCfg:{...defaultDonCfg(),goals:[{...newGoal({id:"G2",target:50,currency:"USD"}),fx:{on:true}}]}};
let r=roomEvent(R,{type:"donation",id:"rd1",provider:"streamlabs",verified:true,amount:30,currency:"USD",name:"z"},T0+200); ok(r.out.some((o:any)=>o.t==="dgfx"&&o.m===50),"room emits dgfx at 60%");
r=roomEvent(R,{type:"donation",id:"rd1",provider:"streamlabs",verified:true,amount:30,currency:"USD",name:"z"},T0+201); ok(!r.out.some((o:any)=>o.t==="dgfx"),"duplicate donation id → no double count / no fx");
r=roomEvent(R,{type:"donation",id:"rt",test:true,provider:"test",amount:100,currency:"USD",name:"t"},T0+202); ok(!r.out.some((o:any)=>o.t==="dgfx"),"test donation → no fx");
const listLen=R.DN.list.length; roomCounterReset(R,T0+300,["donGoal"]); ok(R.DN.gEpoch===T0+300&&R.DN.list.length===listLen,"donGoal reset keeps all donation records");
const pr=dgProgress(R.botCtx.donCfg.goals[0],R.DN,R.botCtx.donCfg,{now:T0+400,epoch:R.DN.gEpoch}); ok(pr.p.current===0,"after reset goal counts from now");
console.log(`donation-goals-v24: ${pass} passed, ${fail} failed`); if(fail) process.exit(1);
