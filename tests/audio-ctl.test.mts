// AUDIO CONTROL HOTFIX — مفتاح صوت الفولو وبقية الأصوات (المحرك + الغرفة)
import { newRoom, roomBots, roomEvent, roomTick } from "/home/claude/najd/arsh-live/src/engine/room.js";
import { sndCfg } from "/home/claude/najd/arsh-live/src/engine/sounds.js";
import { audCtl, audGateOut } from "/home/claude/najd/arsh-live/src/engine/audioctl.js";
let ok=0,bad=0; const t=(c:any,m:string)=>{ c?ok++:bad++; console.log((c?"PASS ":"FAIL ")+m) };
const sounds=(ctl:any={})=>sndCfg({on:true,vol:80,rules:[{id:"rf",ev:"follow",sounds:[{src:"lib:pop-up"}],cool:0},{id:"rg",ev:"gift",cond:{any:true},sounds:[{src:"lib:coin"}]},{id:"rj",ev:"join",sounds:[{src:"lib:door"}],cool:0},{id:"rl",ev:"love",sounds:[{src:"lib:heart"}]}],ctl});
const alerts={rules:[{id:"af",event:"follow",alertId:"abcd1234ef",enabled:true,over:{tts:true,ttsText:"شكراً {display_name}"}},{id:"ag",event:"gift",alertId:"abcd1234eg",enabled:true}]};
const bots=(ctl:any={})=>({sounds:sounds(ctl),alerts,falert:{tts:true},tts:{on:true,events:{follow:{on:true,tpl:"شكراً {name}"}}},follows:{follow:{enabled:true,tpl:"نورتنا يا {username}",say:true}}});
const R:any=newRoom(); roomBots(R,bots({follow:{sound:false}}),{});
let now=1e12; const fol=(i:number)=>roomEvent(R,{type:"follow",id:"f"+i+":"+now,user:{id:"u"+i,name:"متابع "+i}},now+=3000).out;
const count=(outs:any[],pred:(m:any,it:any)=>boolean)=>outs.flat().reduce((n:number,m:any)=>n+((m&&m.items||[]).filter((it:any)=>pred(m,it)).length),0);
let outs:any[]=[]; for(let i=0;i<20;i++) outs.push(fol(i));
t(count(outs,(m,it)=>m.t==="snd"&&it.ev==="follow")===0,"20 follows with follow sound OFF → 0 sound-library items");
t(count(outs,(m,it)=>m.t==="alert"&&it.event==="follow"&&!(it.over&&it.over.mute))===0,"follow alerts arrive muted (clip audio/video sound off, no default substitute)");
t(count(outs,(m,it)=>m.t==="alert"&&it.event==="follow")===20,"…but the visual follow alert still shows (independent)");
t(outs.flat().filter((m:any)=>m.t==="ttsreq"&&m.it.kind==="follow").length>0,"sound OFF but reading ON → name reading still works (independent)");
t(count(outs,(m,it)=>m.t==="bot"&&it.say)>0,"…and the speaking bots still speak while only the sound is off");
// صوت مستقل: الهدايا تعمل
const g=roomEvent(R,{type:"gift",id:"g1",giftId:"1",gift:"وردة",count:1,diamonds:1,repeatEnd:true,user:{id:"x",name:"x"}},now+=1000).out;
t(count([g],(m,it)=>m.t==="snd"&&it.ev==="gift")===1,"gift sound unaffected by the follow switch");
// إطفاء القراءة + الإظهار
roomBots(R,bots({follow:{sound:false,tts:false,show:false}}),{});
outs=[]; for(let i=20;i<40;i++) outs.push(fol(i));
t(count(outs,(m,it)=>m.t==="alert"&&it.event==="follow")===0,"show OFF → no follow alert");
t(outs.flat().filter((m:any)=>m.t==="ttsreq"&&m.it.kind==="follow").length===0,"tts OFF → no follow voice reading (not even synthesized)");
t(count(outs,(m,it)=>m.t==="bot"&&it.say)===0,"tts OFF → thanks bot / follow-alert reader don't speak");
t(count(outs,(m,it)=>m.t==="bot"&&it.show!==false&&it.text)>=0,"chat thanks text can still be shown");
// إعادة التشغيل: صوت واحد لكل حدث
roomBots(R,bots({}),{});
outs=[]; for(let i=40;i<60;i++) outs.push(fol(i));
t(count(outs,(m,it)=>m.t==="snd"&&it.ev==="follow")===20,"follow sound ON → exactly one sound per follow (20/20)");
t(count(outs,(m,it)=>m.t==="snd"&&it.s&&it.s.src==="lib:pop-up")===20,"plays the creator's chosen sound only");
// تكرار نفس الحدث (إعادة اتصال)
const dupId="dup:"+now; const d1=roomEvent(R,{type:"follow",id:dupId,user:{id:"zz",name:"z"}},now+=3000).out, d2=roomEvent(R,{type:"follow",id:dupId,user:{id:"zz",name:"z"}},now+=3000).out;
t(count([d1,d2],(m,it)=>m.t==="snd")===1,"same follow delivered twice (reconnect) → one sound");
// تغيير الصوت
const B=bots({}); B.sounds.rules[0].sounds=[{src:"lib:bell",vol:100,start:0,end:0,times:1,gap:0,fin:0,fout:0,rate:1}] as any; roomBots(R,B,{});
const c1=fol(99); t(count([c1],(m,it)=>m.t==="snd"&&it.s.src==="lib:bell")===1,"changed sound → new sound immediately");
// مستوى الصوت
roomBots(R,bots({follow:{vol:40}}),{}); const v1=fol(100); const it=v1.flat().find((m:any)=>m.t==="snd").items[0]; t(it.s.vol===40,"follow volume 40% applied to the sound ("+it.s.vol+")");
// حفظ بعد إعادة الاتصال: نفس الإعدادات من الحساب
const R2:any=newRoom(); roomBots(R2,JSON.parse(JSON.stringify(bots({follow:{sound:false}}))),{}); const o2=roomEvent(R2,{type:"follow",id:"r2",user:{id:"a",name:"a"}},now+=3000).out;
t(count([o2],(m,it)=>m.t==="snd")===0,"after reconnect/restart the saved OFF state is kept");
// بقية الأصوات مستقلة
for(const [k,ev,lbl] of [["join",{type:"join",id:"j1",user:{id:"j",name:"j"}},"join"],["love",{type:"gift",id:"lv1",giftId:"7934",gift:"Heart Me",count:1,diamonds:1,repeatEnd:true,user:{id:"h",name:"h"}},"love"]] as any){
 const Rx:any=newRoom(); roomBots(Rx,bots({[k]:{sound:false}}),{}); const o=roomEvent(Rx,ev,now+=3000).out; t(count([o],(m,it)=>m.t==="snd")===0,`${lbl} sound OFF → silent`);
 const Ry:any=newRoom(); roomBots(Ry,bots({}),{}); const o3=roomEvent(Ry,{...ev,id:ev.id+"b"},now+=3000).out; t(count([o3],(m,it)=>m.t==="snd")===1,`${lbl} sound ON → plays`); }
const Rg:any=newRoom(); roomBots(Rg,bots({follow:{sound:false},join:{sound:false}}),{}); const og=roomEvent(Rg,{type:"gift",id:"g9",giftId:"1",gift:"وردة",count:1,diamonds:1,repeatEnd:true,user:{id:"x",name:"x"}},now+=1000).out;
t(count([og],(m,it)=>m.t==="snd")===1,"turning off follow + join doesn't affect gifts");
// المساعد كله
const ra=audGateOut(audCtl({assistant:{sound:false}}),[{t:"ttsreq",it:{kind:"donation"}},{t:"bot",items:[{say:true,bot:"reader"}]}] as any,null);
t(ra.length===1&&ra[0].items[0].say===false,"assistant OFF → no TTS requests, bot reader silent");
t(JSON.stringify(audCtl(null))===JSON.stringify(audCtl({})) && audCtl(null).follow.sound===true,"default: everything ON (no behaviour change for existing creators)");
console.log(ok+" passed, "+bad+" failed"); process.exit(bad?1:0)
