import * as A from "/home/claude/najd/arsh-live/src/engine/alerts.js";
let ok=0,bad=0; const t=(n,c)=>{ if(c) ok++; else { bad++; console.log("FAIL",n) } };
const lib=A.alLib({trig:[
 {id:"d10",alertId:"a1",kind:"donation",mode:"min",value:10},{id:"d50",alertId:"a2",kind:"donation",mode:"min",value:50},{id:"d100",alertId:"a3",kind:"donation",mode:"min",value:100},{id:"d500",alertId:"a4",kind:"donation",mode:"min",value:500},
 {id:"r",alertId:"a5",kind:"donation",mode:"range",value:10,max:49,prio:0},
 {id:"c5k",alertId:"b1",kind:"coins",mode:"min",value:5000,scope:"single"},{id:"c1",alertId:"b0",kind:"coins",mode:"min",value:1,scope:"single"},
 {id:"cu",alertId:"b2",kind:"coins",mode:"min",value:10000,scope:"user"},
 {id:"rose",alertId:"g1",kind:"gift",gifts:[{id:"5655",name:"Rose"}]},{id:"rose30",alertId:"g2",kind:"gift",gifts:[{id:"5655",name:"Rose"}],count:30},
 {id:"lion",alertId:"g3",kind:"gift",gifts:[{name:"Lion"}]},
 {id:"l1k",alertId:"l1",kind:"likes",value:1000},{id:"l5k",alertId:"l2",kind:"likes",value:5000},
 {id:"f",alertId:"f1",kind:"follow"},{id:"lv",alertId:"h1",kind:"love"},{id:"kw",alertId:"k1",kind:"custom",cmode:"comment",kw:"بطوط"}]});
const cfg=A.alCfg({lib}); const st=A.alNewState(); let now=1e12;
const run=ev=>A.alertsOnEvent(cfg,st,{platform:"tiktok",...ev},now+=1000,{totalLikes:ev.tot||0});
let o=run({id:"x1",type:"donation",amount:500,currency:"USD",verified:true,user:{id:"u",name:"U"}}); t("don500 one",o.length===1&&o[0].alertId==="a4");
o=run({id:"x2",type:"donation",amount:20,currency:"USD",verified:true}); t("don20 range wins? (best by thr: range thr 10, d10 thr 10 → later at)",o.length===1);
o=run({id:"x3",type:"donation",amount:5,currency:"USD",verified:true}); t("don5 none",o.length===0);
o=run({id:"x3b",type:"donation",amount:75,currency:"SAR",verified:true}); t("SAR75=20USD→1",o.length===1);
o=run({id:"x4",type:"donation",amount:100,currency:"USD"}); t("unverified none",o.length===0);
// rose streak: 30 increments of 1
let fired=[]; for(let i=1;i<=31;i++){ const r=run({id:"gs:u1|5655|#0:"+i,type:"gift",gift:"Rose",giftId:"5655",diamonds:1,count:1,value:1,streakTotal:i,user:{id:"u1"}}); fired.push(...r.map(x=>x.alertId)) }
t("rose once + rose30 once, coins c1 once",JSON.stringify(fired.filter(x=>x[0]==="g"))==='["g1","g2"]'); console.log(" rose fired:",fired.join(","));
o=run({id:"gl",type:"gift",gift:"Lion",giftId:"6",diamonds:29999,count:1,value:29999,user:{id:"u2"}}); console.log(" lion:",o.map(x=>x.alertId).join(",")); t("lion: gift wins over coins (gvc gift)",o.length===1&&o[0].alertId==="g3");
o=run({id:"gu",type:"gift",gift:"Universe",giftId:"9",diamonds:34999,count:1,value:34999,user:{id:"u3"}}); console.log(" universe:",o.map(x=>x.alertId).join(",")); t("universe one coins alert (highest threshold)",o.length===1&&o[0].alertId==="b2");
o=run({id:"lk1",type:"like",count:6000,tot:6000}); t("likes crossing both → 5k only",o.length===1&&o[0].alertId==="l2"); o=run({id:"lk2",type:"like",count:100,tot:6100}); t("no refire",o.length===0);
o=run({id:"f1",type:"follow",user:{id:"z"}}); t("follow",o.length===1); o=run({id:"f2",type:"follow",user:{id:"z"}}); t("follow dedupe",o.length===0);
o=run({id:"h",type:"gift",gift:"Heart Me",giftId:"7934",diamonds:1,count:1,value:1,user:{id:"q"}}); t("love only",o.length===1&&o[0].alertId==="h1");
o=run({id:"cm",type:"comment",text:"يا بطوط تحية",user:{id:"c"}}); t("kw",o.length===1);
o=run({id:"x1",type:"donation",amount:500,currency:"USD",verified:true}); t("dup id",o.length===0);
// both
const lib2=A.alLib({...lib,prio:{gvc:"both"}}); const o2=A.alertsOnEvent(A.alCfg({lib:lib2}),A.alNewState(),{id:"q",type:"gift",gift:"Lion",diamonds:29999,count:1,value:29999,user:{id:"k"}},now,{}); t("gvc both",o2.length===2);
const tt=A.alTrigTest(lib,"d50",now,{}); t("test item flagged",tt.length===1&&tt[0].test&&tt[0].over.hideAv&&tt[0].vars.amount==="50");
t("ids include trig",A.alLibAlertIds(lib).includes("g3"));
t("text",A.alTrigText(lib.trig[4])==="$10 – $49"); console.log(A.alTrigText(lib.trig[7]),"|",A.alTrigText(lib.trig[9]));
// queue anti-starvation
const Q=A.alQueue(); A.alQueuePush(Q,{id:"n1",priority:0}); for(let i=0;i<5;i++) A.alQueuePush(Q,{id:"h"+i,priority:9}); t("starvation guard",Q.q.findIndex(x=>x.id==="n1")===3);
console.log("ok",ok,"bad",bad);
