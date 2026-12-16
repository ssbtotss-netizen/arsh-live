// سوق آيرتات المجتمع — المحرك النقي (بدون DOM ولا شبكة): الخصوصية، الأحداث، الشروط، المتغيرات، الطابور، الترتيب
// يُستخدم في الخادم (التحقق من الصلاحيات) وفي الغرفة (تشغيل القواعد) وفي لوحة التحكم (العرض)

/** الأحداث المدعومة. avail: هل يرسلها TikTok LIVE فعلاً عبر الاتصال الحالي — لا نعرض حدثاً غير متوفر على أنه يعمل */
export const AL_EVENTS={
 love:{label:"هدية أحبني ❤️",icon:"❤️",field:null,avail:{tiktok:true},note:"هدية Heart Me (أحبني) فقط — لا تعمل مع أي هدية أخرى أو دونيشن"},
 follow:{label:"متابعة جديدة",icon:"➕",field:null,avail:{tiktok:true}},
 sound:{label:"صوت — مكتبة الأصوات",icon:"🔊",field:null,avail:{tiktok:true},hidden:true,note:"صوت مشارك من مكتبة الأصوات (ليس آيرتاً) — يظهر في قسم «أصوات المجتمع» بعد المراجعة البشرية"},
 like_user:{label:"تكبيس مستخدم (لايكات شخص واحد)",icon:"❤️",field:"likes",avail:{tiktok:true},note:"مجموع لايكات المستخدم نفسه في البث الحالي — منفصل عن المجموع العام"},
 like_total:{label:"مجموع لايكات البث",icon:"💗",field:"total_likes",avail:{tiktok:true},note:"مجموع كل اللايكات في البث — منفصل عن لايكات كل مستخدم"},
 gift:{label:"هدية",icon:"🎁",field:"gift_count",avail:{tiktok:true}},
 gift_value:{label:"هدية بقيمة (عملات)",icon:"💎",field:"diamonds",avail:{tiktok:true}},
 first_gift:{label:"أول هدية من مستخدم",icon:"🥇",field:null,avail:{tiktok:true}},
 first_comment:{label:"أول تعليق للمستخدم في البث",icon:"🗨️",field:null,avail:{tiktok:true}},
 comment_count:{label:"وصول مستخدم لعدد تعليقات",icon:"💬",field:"comments",avail:{tiktok:true}},
 stream_end:{label:"نهاية البث",icon:"⏹️",field:null,avail:{tiktok:true},note:"يُطلق عند انتهاء البث أو انقطاع الاتصال بـ TikTok"},
 manual:{label:"آيرت يدوي (زر في اللوحة)",icon:"🖐️",field:null,avail:{tiktok:true,donation:true}},
 share:{label:"مشاركة البث",icon:"🔁",field:null,avail:{tiktok:true},note:"تصل من مكتبة غير رسمية — قد لا تصل كل مشاركة"},
 join:{label:"دخول مشاهد",icon:"👋",field:null,avail:{tiktok:true},note:"لا يصل دخول كل مشاهد من TikTok"},
 comment:{label:"تعليق (كلمة مفتاحية)",icon:"💬",field:null,avail:{tiktok:true}},
 subscribe:{label:"اشتراك",icon:"⭐",field:null,avail:{tiktok:true},note:"فقط للحسابات المفعّل لها الاشتراك في TikTok"},
 donation:{label:"دونيشن (تبرع مالي مؤكد)",icon:"💰",field:"amount",avail:{tiktok:true,donation:true}},
 live_start:{label:"بداية البث",icon:"🔴",field:null,avail:{tiktok:true}},
 time_added:{label:"إضافة وقت للسبثون",icon:"⏩",field:"seconds",avail:{tiktok:true}},
 time_removed:{label:"خصم وقت من السبثون",icon:"⏪",field:"seconds",avail:{tiktok:true}},
 resub:{label:"تجديد اشتراك",icon:"🔄",field:null,avail:{tiktok:false},note:"غير متوفر: TikTok LIVE لا يرسل حدث تجديد الاشتراك عبر الاتصال الحالي"},
 viewer_goal:{label:"هدف عدد المشاهدين",icon:"👀",field:null,avail:{tiktok:false},note:"غير متوفر: عدد المشاهدين اللحظي غير مربوط بعد"},
 vip_join:{label:"دخول VIP/مشرف",icon:"👑",field:null,avail:{tiktok:false},note:"غير مضمون: صفة المشرف لا تصل دائماً من TikTok — مُعطّل حتى يتأكد"},
};
export const AL_OPS={eq:"يساوي",gt:"أكبر من",gte:"أكبر أو يساوي",lt:"أقل من",lte:"أقل أو يساوي",between:"بين",every:"كل",any:"أي قيمة"};
export const AL_KINDS={video:"فيديو (MP4/WebM)",gif:"GIF متحرك",image:"صورة (PNG/JPG/WebP)",lottie:"Lottie (JSON)",audio:"صوت فقط",template:"قالب جاهز من المنصة"};
/** طابع التصميم (مستقل عن نوع الحدث): Follow + Enemy = «Enemy Follow Alert» */
export const AL_STYLES={enemy:"⚔️ Enemy",money:"💰 Money",fire:"🔥 Fire",diamond:"💎 Diamond",royal:"👑 Royal",butterfly:"🦋 Butterfly",flowers:"🌸 Flowers",lightning:"⚡ Lightning",ice:"❄️ Ice",gaming:"🎮 Gaming",robot:"🤖 Robot",galaxy:"🌌 Galaxy",hearts:"❤️ Hearts",animals:"🦁 Animals",saudi:"🇸🇦 Saudi",stars:"✨ Stars",anime:"🎭 Anime",funny:"😂 Funny",cinematic:"🎬 Cinematic",minimal:"🫧 Minimal",b6o6:"✦ B6O6 Exclusive"};
/** مجموعات نوع الحدث للمكتبة */
export const AL_EVENT_GROUPS={love:["❤️ أحبني",["love"]],likes:["👆 التكبيس",["like_total","like_user"]],donations:["💵 الدونيشن",["donation"]],gifts:["🎁 الهدايا",["gift","gift_value","first_gift"]]}; // مكتبة الدعم فقط: لا متابعة ولا تعليقات ولا دخول
export function alEventGroup(ev){ for(const [k,[,list]] of Object.entries(AL_EVENT_GROUPS)) if(list.includes(ev)) return k; return "" }
/** أحداث الدعم المسموحة في المكتبة (رفع مقطع جديد ونشره للمجتمع) */
export const AL_SUPPORT_EVENTS=["love","like_total","donation","gift"];
/** اقتراح الطابع من اسم الملف فقط (اقتراح يعدّله المستخدم — لا نعتمد عليه لتحديد نوع الحدث) */
const AL_STYLE_KW={enemy:["enemy","عدو","monster","وحش"],money:["money","cash","coin","dollar","فلوس","عملة","مال"],fire:["fire","flame","نار"],diamond:["diamond","gem","الماس","ألماس"],royal:["royal","king","crown","ملك","تاج"],butterfly:["butterfl","فراش"],flowers:["flower","rose","ورد","زهر"],lightning:["lightning","thunder","bolt","برق"],ice:["ice","snow","frozen","ثلج","جليد"],gaming:["game","gaming","pixel","العاب","قيم"],robot:["robot","cyber","روبوت"],galaxy:["galaxy","space","star","مجرة","فضاء"],hearts:["heart","love","قلب"],animals:["lion","tiger","cat","dog","animal","اسد","أسد","حيوان"],saudi:["saudi","ksa","سعود"],anime:["anime","انمي","أنمي"],funny:["funny","meme","lol","ضحك"],cinematic:["cinema","epic","movie","سينما"],minimal:["minimal","simple","basic","بسيط"],b6o6:["b6o6","btot","بطوط"]};
export function alSuggestStyle(name){ const n=String(name||"").toLowerCase(); for(const [k,kw] of Object.entries(AL_STYLE_KW)) if(kw.some(w=>n.includes(w))) return k; return "" }
/** رسائل أخطاء الرفع الواضحة (للخادم والواجهة) */
export const AL_ERR={empty:"الملف فارغ أو تالف",too_large:"الملف أكبر من الحد المسموح",bad_type:"صيغة غير مدعومة أو ملف تالف — المدعوم: MP4, WebM, MOV, GIF, APNG, PNG, WebP, MP3, WAV, OGG, Lottie JSON",quota:"تعذر الحفظ مؤقتاً — حاول مرة أخرى",platform_storage:"تخزين المنصة يحتاج توسعة الآن — أُبلغت الإدارة، ومقاطعك الحالية سليمة. حاول بعد قليل",bad_lottie:"ملف Lottie غير صالح (ليس JSON صحيحاً أو بنيته ناقصة)",lottie_expressions:"ملف Lottie يحتوي تعابير برمجية — غير مسموح لأسباب أمنية",lottie_external:"ملف Lottie يحمّل ملفات من الإنترنت — غير مسموح",too_complex:"ملف Lottie معقد جداً",not_playable:"الفيديو بترميز لا يشغّله المتصفح/OBS ولم ينجح تحويله",convert_failed:"فشل تحويل الفيديو إلى صيغة قابلة للتشغيل",no_converter:"هذا الترميز يحتاج تحويلاً والمحوّل غير متوفر على الخادم حالياً — صدّر الملف بصيغة MP4 (H.264) أو WebM",corrupt:"الملف تالف — لم يمكن قراءة الفيديو",too_long:"المقطع أطول من 60 ثانية",rate_limited:"رفعت ملفات كثيرة — انتظر دقيقة",bad_form:"لم يصل الملف — أعد المحاولة",unauthorized:"سجّل الدخول أولاً",network:"انقطع الاتصال أثناء الرفع — أعد المحاولة",too_heavy:"الفيديو أثقل من قدرة الخادم الحالي على التحويل — صدّره WebM أو MP4 (H.264) بدقة 1080p أو أقل، أو رقِّ خطة الخادم",server_error:"خطأ في الخادم أثناء حفظ الملف — أعد المحاولة",gateway:"الخادم لم يرد (HTTP 502/504) — غالباً أُعيد تشغيله، أعد المحاولة بعد دقيقة"};
export const AL_CATS={celebrate:"احتفال",funny:"مضحك",gaming:"ألعاب",royal:"ملكي",anime:"أنمي",minimal:"بسيط",saudi:"سعودي",neon:"نيون",cute:"لطيف",other:"أخرى",...AL_STYLES}; // التصنيفات القديمة تبقى صالحة للآيرتات القديمة
export const AL_LIMITS={media:50*1024*1024,audio:5*1024*1024,cover:2*1024*1024,quota:200*1024*1024,name:60,desc:400,tags:8,durMin:1,durMax:24*3600}; // لا حد عملي لمدة الآيرت — مدة الفيديو كاملة
export const AL_VARS=["currency_symbol","service","donor_total","username","display_name","avatar","likes","total_likes","gift_name","gift_image","gift_count","diamonds","amount","currency","message","platform","rank","level","time_added","time_removed","goal","progress"];
/** إطارات الصورة الشخصية (32) */
export const AL_FRAMES=[["none","شفاف بالكامل"],["circle","دائرة بسيطة"],["ring","حلقة"],["gold","ذهبي"],["silver","فضي"],["neon","نيون"],["fire","ناري"],["ice","جليدي"],["crown","تاج"],["hex","سداسي"],["square","مربع"],["rounded","مربع ناعم"],["diamond","ماسي"],["star","نجمة"],["heart","قلب"],["shield","درع"],["rainbow","قوس قزح"],["pulse","نابض"],["glitch","جليتش"],["spin","دوار"],["double","حلقتان"],["dash","متقطع"],["glow","توهج"],["shadow","ظل"],["leaf","أوراق"],["galaxy","مجرة"],["pixel","بكسل"],["royal","ملكي"],["saudi","أخضر سعودي"],["pink","وردي"],["cyber","سايبربنك"],["b6o6","B6O6"],["butterfly","فراشات"],["lightning","برق"],["rose","ورد"],["wings","أجنحة"],["crystal","كريستال"],["chrome","كروم"],["cloud","سحابي"],["crescent","هلال"],["sun","شمس"],["emerald","زمرد"],["pearl","لؤلؤ"],["falcon","صقر"],["lion","أسد"],["dragon","تنين"]];
/** حركات الظهور (24) والخروج (18) والتأثيرات المصاحبة (8) = 50 حركة */
export const AL_IN=[["cinema","ظهور سينمائي"],["fadeIn","ظهور تدريجي"],["zoomIn","تكبير"],["popIn","قفزة"],["slideUp","من الأسفل"],["slideDown","من الأعلى"],["slideRight","من اليمين"],["slideLeft","من اليسار"],["bounceIn","ارتداد"],["flipX","قلب أفقي"],["flipY","قلب عمودي"],["rotateIn","دوران"],["swing","تأرجح"],["elastic","مطاط"],["blurIn","من الضباب"],["dropIn","سقوط"],["rise","صعود ناعم"],["spiral","حلزون"],["stretch","تمدد"],["shake","اهتزاز"],["glitchIn","جليتش"],["neonOn","إضاءة نيون"],["unfold","انفتاح"],["roll","تدحرج"],["heartbeat","نبض"]];
export const AL_OUT=[["fadeOut","تلاشي"],["zoomOut","تصغير"],["slideUp","للأعلى"],["slideDown","للأسفل"],["slideRight","لليمين"],["slideLeft","لليسار"],["flipOut","قلب"],["rotateOut","دوران"],["blurOut","ضباب"],["shrink","انكماش"],["dropOut","سقوط"],["fly","طيران"],["spiralOut","حلزون"],["popOut","فرقعة"],["squeeze","عصر"],["glitchOut","جليتش"],["neonOff","انطفاء"],["fold","انطواء"]];
export const AL_FX=[["none","بدون"],["confetti","قصاصات"],["hearts","قلوب"],["stars","نجوم"],["sparkle","لمعان"],["fireworks","ألعاب نارية"],["coins","عملات"],["snow","ثلج"],["butterflies","فراشات"],["diamonds","مطر ألماس"],["petals","بتلات ورد"],["meteors","شهب"],["lightning","برق"],["crowns","نزول تاج"],["smoke","دخان ناعم"]];

const alS=(v,n)=>String(v??"").slice(0,n);
const alN=(v,d=0)=>{ const x=+v; return Number.isFinite(x)?x:d };

/* ------------------------------------------------------------------ الخصوصية والصلاحيات */
/** viewer: {id, admin} أو null للزائر. a: {ownerId, visibility, review, removed} */
export function alIsListed(a){ return !!a&&a.visibility==="public"&&a.review==="approved"&&!a.removed }
export function alCanView(a,viewer){ if(!a) return false; const v=viewer||{}; if(v.id&&a.ownerId===v.id) return true; if(v.admin) return true; return alIsListed(a) }
/** التعديل والحذف لصاحب الآيرت فقط (المشرف يراجع ويخفي من الإدارة، لا يعدّل محتوى غيره) */
export function alCanEdit(a,viewer){ return !!(a&&viewer&&viewer.id&&a.ownerId===viewer.id) }
export function alCanModerate(viewer){ return !!(viewer&&viewer.admin) }
/** الاستخدام في البث: صاحبه دائماً (حتى لو خاص)، وغيره فقط إن كان عاماً ومعتمداً وغير محذوف */
/** opt.adopted: المستخدم أضافه سابقاً وهو عام — يحتفظ بنسخته المرخصة حتى لو أصبح خاصاً، ما لم يُحذف لمخالفة أو يُرفض */
export function alCanUse(a,viewer,opt={}){ if(!a||a.removed) return false; if(viewer&&viewer.id&&a.ownerId===viewer.id) return true; if(alIsListed(a)) return true; return !!(opt.adopted&&a.review!=="rejected") }
/** ما يراه الآخرون من الآيرت العام: بدون أي حقل داخلي */
export function alPublicView(a){ if(!a) return null; const {id,name,description,kind,event,durationSec,category,tags,designerName,ownerId,uses,likes,favs,ratingSum,ratingCount,publishedAt,createdAt,coverId,mediaId,audioId,previewId,meta,config}=a;
 return {id,name,description,kind,event,durationSec,category,tags,designerName,ownerId,previewId,meta:alMeta(meta),uses:uses|0,likes:likes|0,favs:favs|0,rating:ratingCount?Math.round(ratingSum/ratingCount*10)/10:0,ratingCount:ratingCount|0,publishedAt,createdAt,coverId,mediaId,audioId,config} }
/** تغيير الخصوصية: العام يحتاج تأكيد الحقوق ويدخل المراجعة؛ الخاص يُسحب من العرض العام فوراً */
export function alVisibilityPatch(a,to,opt={}){
 if(to==="private") return {ok:true,patch:{visibility:"private",review:"none",publishedAt:null}};
 if(to!=="public") return {ok:false,error:"bad_visibility"};
 if(!(opt.rightsConfirmed||a&&a.rightsConfirmed)) return {ok:false,error:"rights_required"};
 // أصوات المكتبة: مراجعة بشرية دائماً (لا اعتماد تلقائي) — لا يوجد فحص آلي للكلام المنطوق في المنصة
 const review=opt.autoApprove&&opt.event!=="sound"&&!(a&&a.event==="sound")?"approved":"pending";
 return {ok:true,patch:{visibility:"public",rightsConfirmed:true,review,publishedAt:review==="approved"?new Date(opt.now||Date.now()):null}} }
/** تعديل محتوى آيرت عام معتمد يعيده للمراجعة (حتى لا يُستبدل الملف بعد الاعتماد) */
export function alEditNeedsReview(a,changed){ return !!(a&&a.visibility==="public"&&a.review==="approved"&&changed&&(changed.mediaId||changed.audioId||changed.coverId||changed.name||changed.description)) }
/** فلترة القائمة العامة (دفاع إضافي فوق استعلام قاعدة البيانات) */
export function alPublicList(list){ return (list||[]).filter(alIsListed).map(alPublicView) }

/* ------------------------------------------------------------------ التحقق من المدخلات والملفات */
export function alValidate(b,opt={}){ const e=[]; const name=alS(b.name,AL_LIMITS.name).trim(), description=alS(b.description,AL_LIMITS.desc).trim();
 if(!name) e.push("اسم الآيرت مطلوب"); // الوصف اختياري
 const kind=AL_KINDS[b.kind]?b.kind:""; if(!kind) e.push("نوع الآيرت مطلوب");
 const event=AL_EVENTS[b.event]?b.event:""; if(!event) e.push("الحدث مطلوب");
 const durationSec=Math.round(alN(b.durationSec,5)); if(durationSec<AL_LIMITS.durMin||durationSec>AL_LIMITS.durMax) e.push("مدة العرض يجب أن تكون ثانية أو أكثر");
 if(kind&&kind!=="template"&&kind!=="audio"&&!b.mediaId) e.push("ملف الآيرت مطلوب"); if(kind==="audio"&&!b.audioId&&!b.mediaId) e.push("الملف الصوتي مطلوب");
 if(kind==="template"&&!alS(b.config&&b.config.template,40)) e.push("اختر القالب");
 const category=AL_CATS[b.category]?b.category:""; if(!AL_STYLES[b.category]&&!(opt.legacy&&category)) e.push("تصنيف التصميم مطلوب");
 const tags=[...new Set((Array.isArray(b.tags)?b.tags:String(b.tags||"").split(/[,،#\s]+/)).map(t=>alS(t,24).trim()).filter(Boolean))].slice(0,AL_LIMITS.tags);
 const visibility=b.visibility==="public"?"public":"private"; // الافتراضي خاص
 if(visibility==="public"&&!b.rightsConfirmed) e.push("للنشر العام يجب تأكيد أنك تملك حقوق الملفات");
 return {ok:!e.length,errors:e,value:{name,description,kind,event,durationSec,category,tags,visibility,rightsConfirmed:!!b.rightsConfirmed,designerName:alS(b.designerName,40).trim(),previewId:b.previewId||null,meta:alMeta(b.meta),mediaId:b.mediaId||null,audioId:b.audioId||null,coverId:b.coverId||null,config:alConfig(b.config)}} }
/** تخصيص مستقل لكل قاعدة (مكان/لون/خط النصوص) يُدمج فوق إعدادات الآيرت دون تعديل الأصل */
export function alOverCfg(o){ const out={}; for(const k of ["avatar","title","sub","msg"]) if(o[k]&&typeof o[k]==="object") out[k]=o[k]; for(const k of ["font","textEnter","fx","volume","videoSound","enter","exit"]) if(o[k]!=null) out[k]=o[k]; return JSON.parse(JSON.stringify(out)) }
export function alMergeCfg(base,over){ if(!over) return alConfig(base); const b=JSON.parse(JSON.stringify(base||{})); for(const [k,v] of Object.entries(over)) b[k]=v&&typeof v==="object"&&!Array.isArray(v)?{...(b[k]||{}),...v}:v; return alConfig(b) }
/** إعدادات العرض (الطبقات) — قيم محصورة فقط */
export function alConfig(c){ c=c&&typeof c==="object"?c:{}; const lay=(o,d)=>{ o=o&&typeof o==="object"?o:{}; return {show:o.show!==undefined?!!o.show:d.show,x:Math.max(0,Math.min(100,alN(o.x,d.x))),y:Math.max(0,Math.min(100,alN(o.y,d.y))),size:Math.max(4,Math.min(100,alN(o.size,d.size))),color:/^#[0-9a-f]{3,8}$/i.test(o.color||"")?o.color:d.color,text:alS(o.text??d.text,140)} };
 const pick=(v,list,d)=>list.some(x=>x[0]===v)?v:d;
 return {template:alS(c.template,40),lvl:alS(c.lvl,20),
  avatar:{...lay(c.avatar,{show:true,x:50,y:30,size:22,color:"#ffffff",text:""}),frame:pick(c.avatar&&c.avatar.frame,AL_FRAMES,"ring")},
  title:lay(c.title,{show:true,x:50,y:66,size:7,color:"#ffffff",text:"{display_name}"}),
  sub:lay(c.sub,{show:true,x:50,y:80,size:4.5,color:"#ffd76a",text:AL_DEFAULT_SUB}),
  msg:lay(c.msg,{show:false,x:50,y:91,size:3.5,color:"#ffffff",text:"{message}"}),
  textEnter:pick(c.textEnter,AL_IN,"rise"),
  enter:pick(c.enter,AL_IN,"popIn"),exit:pick(c.exit,AL_OUT,"fadeOut"),fx:pick(c.fx,AL_FX,"none"),
  fit:c.fit==="cover"?"cover":"contain",volume:Math.max(0,Math.min(1,alN(c.volume,.8))),
  chroma:{on:!!(c.chroma&&c.chroma.on),mode:c.chroma&&c.chroma.mode==="luma"?"luma":"green",color:/^#[0-9a-f]{6}$/i.test(c.chroma&&c.chroma.color||"")?c.chroma.color:"#00ff00",tol:Math.max(5,Math.min(200,alN(c.chroma&&c.chroma.tol,90)))},
  tts:{on:!!(c.tts&&c.tts.on),text:alS(c.tts&&c.tts.text||"",160)},
  videoSound:c.videoSound!==false,audioDelay:Math.max(0,Math.min(10000,alN(c.audioDelay,0))),speed:Math.max(.25,Math.min(3,alN(c.speed,1))),frameAnim:c.frameAnim!==false,
  layerOrder:c.layerOrder==="behind"?"behind":"front",
  font:AL_FONTS.some(f=>f[0]===c.font)?c.font:"default"} }
export const AL_FONTS=[["default","افتراضي"],["kufi","كوفي عريض"],["naskh","نسخ أنيق"],["mono","أحادي"],["serif","كلاسيكي"],["round","دائري"]];
export const AL_FONT_CSS={default:"inherit",kufi:"'Segoe UI Black','Arial Black',Tahoma,sans-serif",naskh:"'Traditional Arabic','Times New Roman',serif",mono:"ui-monospace,Consolas,monospace",serif:"Georgia,'Times New Roman',serif",round:"'Trebuchet MS','Segoe UI',sans-serif"};
const AL_DEFAULT_SUB="";
/** فحص البايتات الحقيقية للملف (لا نثق بالامتداد أو نوع المتصفح) */
export function alSniff(b){ if(!b||b.length<4) return ""; const h=(i)=>b[i];
 if(h(0)===0x89&&h(1)===0x50&&h(2)===0x4e&&h(3)===0x47) return "image/png";
 if(h(0)===0xff&&h(1)===0xd8&&h(2)===0xff) return "image/jpeg";
 if(h(0)===0x47&&h(1)===0x49&&h(2)===0x46&&h(3)===0x38) return "image/gif";
 if(b.length>12&&h(0)===0x52&&h(1)===0x49&&h(2)===0x46&&h(3)===0x46){ const t=String.fromCharCode(b[8],b[9],b[10],b[11]); if(t==="WEBP") return "image/webp"; if(t==="WAVE") return "audio/wav" }
 if(h(0)===0x1a&&h(1)===0x45&&h(2)===0xdf&&h(3)===0xa3) return "video/webm";
 if(b.length>12&&String.fromCharCode(b[4],b[5],b[6],b[7])==="ftyp"){ const br=String.fromCharCode(b[8],b[9],b[10],b[11]); return /^M4A/.test(br)?"audio/mp4":br==="qt  "?"video/quicktime":"video/mp4" }
 if(b.length>12&&String.fromCharCode(b[4],b[5],b[6],b[7])==="moov"||String.fromCharCode(b[4],b[5],b[6],b[7])==="wide"||String.fromCharCode(b[4],b[5],b[6],b[7])==="mdat") return "video/quicktime";
 if(h(0)===0xff&&(h(1)===0xf1||h(1)===0xf9)) return "audio/aac";
 if(h(0)===0x4f&&h(1)===0x67&&h(2)===0x67&&h(3)===0x53) return "audio/ogg";
 if(h(0)===0x49&&h(1)===0x44&&h(2)===0x33||h(0)===0xff&&(h(1)&0xe0)===0xe0) return "audio/mpeg";
 let i=0; while(i<b.length&&i<64&&(b[i]===0x20||b[i]===0x0a||b[i]===0x0d||b[i]===0x09||b[i]===0xef||b[i]===0xbb||b[i]===0xbf)) i++; if(b[i]===0x7b) return "application/json";
 return "" }
export const AL_SLOT_MIMES={media:["video/mp4","video/webm","video/quicktime","audio/mpeg","audio/wav","audio/ogg","audio/mp4","audio/aac","image/gif","image/png","image/jpeg","image/webp","application/json"],audio:["audio/mpeg","audio/wav","audio/ogg","audio/mp4","audio/aac"],cover:["image/png","image/jpeg","image/webp","image/gif"]};
export function alCheckFile(slot,bytes){ const lim=AL_LIMITS[slot]; if(!lim) return {ok:false,error:"bad_slot"}; if(!bytes||!bytes.length) return {ok:false,error:"empty"}; if(bytes.length>lim) return {ok:false,error:"too_large",max:lim};
 const mime=alSniff(bytes); if(!mime||!AL_SLOT_MIMES[slot].includes(mime)) return {ok:false,error:"bad_type"};
 if(mime==="application/json"){ let j; try{ j=JSON.parse(typeof TextDecoder!=="undefined"?new TextDecoder().decode(bytes):String(bytes)) }catch(e){ return {ok:false,error:"bad_lottie"} } const r=alLottieSafe(j); if(!r.ok) return r }
 return {ok:true,mime} }
/** فحص سريع لخصائص الملف من البايتات: الحركة والشفافية للصور (الفيديو يُفحص بـ FFmpeg/المتصفح) */
export function alInspect(b){ const mime=alSniff(b), r={mime,family:/^video/.test(mime)?"video":/^audio/.test(mime)?"audio":mime==="application/json"?"lottie":/^image/.test(mime)?"image":"",animated:false,alpha:null,size:b?b.length:0};
 const str=(i,n)=>String.fromCharCode(...b.slice(i,i+n));
 if(mime==="image/png"){ r.alpha=b[25]===6||b[25]===4; let i=8; while(i+8<b.length&&i<4e6){ const len=(b[i]<<24|b[i+1]<<16|b[i+2]<<8|b[i+3])>>>0, t=str(i+4,4); if(t==="acTL") r.animated=true; if(t==="tRNS") r.alpha=true; if(t==="IDAT") break; i+=12+len } if(r.animated) r.apng=true }
 if(mime==="image/webp"&&str(12,4)==="VP8X"){ r.animated=!!(b[20]&2); r.alpha=!!(b[20]&16) } else if(mime==="image/webp") r.alpha=str(12,4)==="VP8L"?null:false;
 if(mime==="image/gif"){ let n=0; for(let i=13;i<b.length-1&&n<3;i++) if(b[i]===0x21&&b[i+1]===0xf9){ n++; if(b[i+3]&1) r.alpha=true } r.animated=n>1; if(r.alpha===null) r.alpha=false }
 if(r.family==="image") r.kind=mime==="image/gif"||r.animated?"gif":"image"; else r.kind=r.family==="video"?"video":r.family==="lottie"?"lottie":r.family==="audio"?"audio":"";
 return r }
/** وصف الوسائط المحفوظ مع الآيرت (أرقام محصورة فقط) */
export function alMeta(m){ m=m&&typeof m==="object"?m:{}; const n=(v,mx)=>Number.isFinite(+v)&&+v>=0?Math.min(+v,mx):null;
 return {w:n(m.w,10000),h:n(m.h,10000),duration:n(m.duration,86400),fps:n(m.fps,240),size:n(m.size,1e9),hasAudio:m.hasAudio==null?null:!!m.hasAudio,alpha:m.alpha==null?null:!!m.alpha,codec:alS(m.codec,30),mime:alS(m.mime,40),converted:!!m.converted,animated:m.animated==null?null:!!m.animated} }
/** Lottie آمن: بنية صحيحة، بدون تعابير برمجية (expressions) ولا روابط خارجية ولا حجم مبالغ */
export function alLottieSafe(j){ if(!j||typeof j!=="object"||!Array.isArray(j.layers)||!(alN(j.w)>0)||!(alN(j.h)>0)) return {ok:false,error:"bad_lottie"};
 let bad=null, n=0; const walk=(o,d)=>{ if(bad||d>60) return; if(++n>400000){ bad="too_complex"; return } if(Array.isArray(o)){ for(const x of o) walk(x,d+1); return } if(o&&typeof o==="object"){ for(const k in o){ const v=o[k]; if(k==="x"&&typeof v==="string"){ bad="lottie_expressions"; return } if(k==="u"&&typeof v==="string"&&/^(https?:|\/\/|javascript:)/i.test(v)){ bad="lottie_external"; return } if(k==="p"&&typeof v==="string"&&/^(https?:|\/\/|javascript:)/i.test(v)){ bad="lottie_external"; return } walk(v,d+1) } } };
 walk(j,0); return bad?{ok:false,error:bad}:{ok:true} }

/* ------------------------------------------------------------------ القواعد (الشروط) لكل مستخدم */
export function alRule(r){ r=r&&typeof r==="object"?r:{}; const c=r.cond||{};
 return {id:alS(r.id||"r"+Math.random().toString(36).slice(2,8),40),alertId:alS(r.alertId,40),event:AL_EVENTS[r.event]?r.event:"follow",enabled:r.enabled!==false,label:alS(r.label,40),level:alS(r.level,30),
  cond:{currency:/^[A-Z]{3}$/.test(String(c.currency||"").toUpperCase())?String(c.currency).toUpperCase():"",op:AL_OPS[c.op]?c.op:"any",value:alN(c.value,0),value2:alN(c.value2,0),user:alS(c.user,60).trim().replace(/^@/,"").toLowerCase(),gift:alS(c.gift,60).trim().toLowerCase(),keyword:alS(c.keyword,60).trim().toLowerCase(),platform:alS(c.platform,20),role:["","mod","sub","follower"].includes(c.role)?c.role:""},
  once:["none","user","session"].includes(r.once)?r.once:"none",priority:Math.max(0,Math.min(100,Math.round(alN(r.priority,10)))),cooldownSec:Math.max(0,Math.min(3600,alN(r.cooldownSec,0))),also:!!r.also,
  over:{title:alS(r.over&&r.over.title,140),sub:alS(r.over&&r.over.sub,140),volume:r.over&&r.over.volume!=null?Math.max(0,Math.min(1,alN(r.over.volume,.8))):null,durationSec:r.over&&r.over.durationSec?Math.max(1,Math.min(AL_LIMITS.durMax,alN(r.over.durationSec,5))):null,tts:!!(r.over&&r.over.tts),ttsText:alS(r.over&&r.over.ttsText,200),cfg:r.over&&r.over.cfg&&typeof r.over.cfg==="object"?alOverCfg(r.over.cfg):null}} }
/** إعدادات الدونيشن: الحد الأدنى، عملة الشرائح، التحويل بأسعار موثوقة */
export function alDonCfg(d){ d=d&&typeof d==="object"?d:{}; const rates={}; if(d.rates&&typeof d.rates==="object") for(const [k,v] of Object.entries(d.rates)) if(/^[A-Z]{3}$/.test(k)&&+v>0) rates[k]=+v;
 return {mode:d.mode==="advanced"?"advanced":"simple",min:Math.max(0,alN(d.min,0)),base:/^[A-Z]{3}$/.test(d.base||"")?d.base:"USD",convert:d.convert!==false,rates,ratesAt:alS(d.ratesAt,40),ratesSrc:alS(d.ratesSrc,80),multi:!!d.multi} }
export function alCfg(c){ c=c&&typeof c==="object"?c:{}; return {don:alDonCfg(c.don),enabled:c.enabled!==false,rules:(Array.isArray(c.rules)?c.rules:[]).slice(0,200).map(alRule),gapMs:Math.max(0,Math.min(10000,alN(c.gapMs,600))),maxQueue:Math.max(1,Math.min(100,alN(c.maxQueue,30))),mergeLikes:c.mergeLikes!==false,tts:!!c.tts,lib:c.lib&&typeof c.lib==="object"?alLib(c.lib):null} }
export function alNewState(){ return {once:{},last:{},ul:{},tl:0,gifted:{},commented:{},uc:{},n:0} }
const cmpOp=(op,x,a,b)=>op==="any"||op==="eq"&&x===a||op==="gt"&&x>a||op==="gte"&&x>=a||op==="lt"&&x<a||op==="lte"&&x<=a||op==="between"&&x>=Math.min(a,b)&&x<=Math.max(a,b);
/** هل القيمة تعبر العتبة الآن؟ (للايكات: من prev إلى cur) — حتى لا يتكرر الآيرت عند كل لايك */
function crossOp(op,prev,cur,a,b){ if(op==="every") return a>0&&Math.floor(cur/a)>Math.floor(prev/a);
 if(op==="gte"||op==="eq"||op==="gt"){ const th=op==="gt"?a+1e-9:a; return prev<th&&cur>=th } if(op==="between") return cmpOp("between",cur,a,b)&&!cmpOp("between",prev,a,b); if(op==="any") return cur>prev; return cmpOp(op,cur,a,b)&&!cmpOp(op,prev,a,b) }
function fmtSec(ms){ const s=Math.round(Math.abs(ms)/1000), m=Math.floor(s/60), h=Math.floor(m/60); return h?`${h}:${String(m%60).padStart(2,"0")}:${String(s%60).padStart(2,"0")}`:`${m}:${String(s%60).padStart(2,"0")}` }
/** المتغيرات من بيانات الحدث الحقيقية فقط — ما لا يصل يبقى فارغاً ولا نخترعه */
export function alVars(ev,x={}){ const u=(ev&&ev.user)||{}, v={};
 if(u.id) v.username=String(u.id); if(u.name) v.display_name=String(u.name); if(u.avatar) v.avatar=String(u.avatar);
 if(ev){ if(ev.platform) v.platform=ev.platform==="tiktok"?"TikTok":String(ev.platform);
  if(ev.type==="gift"){ if(ev.gift) v.gift_name=String(ev.gift); if(ev.giftImage||ev.image) v.gift_image=String(ev.giftImage||ev.image); v.gift_count=String(ev.count||1); if(ev.value) v.diamonds=String(ev.value) }
  if(ev.type==="donation"){ if(!v.display_name) v.display_name=ev.anonymous||!ev.name?"داعم مجهول":String(ev.name); if(!v.avatar&&ev.avatar&&!ev.anonymous) v.avatar=String(ev.avatar); v.amount=alAmt(ev.amount); v.currency_symbol=AL_CUR_SYM[String(ev.currency||"").toUpperCase()]||String(ev.currency||""); if(ev.provider) v.service=AL_SERVICES[ev.provider]||String(ev.provider); v.platform=v.service||"دونيشن"; if(ev.currency) v.currency=ev.currency; if(ev.message) v.message=alS(ev.message,200); if(!v.display_name&&ev.name) v.display_name=String(ev.name) }
  if(ev.type==="comment"&&ev.text) v.message=alS(ev.text,200) }
 for(const k of AL_VARS) if(x[k]!=null&&x[k]!=="") v[k]=String(x[k]);
 return v }
export const AL_CUR_SYM={USD:"$",SAR:"ر.س",EUR:"€",GBP:"£",AED:"د.إ",KWD:"د.ك",QAR:"ر.ق",BHD:"د.ب",OMR:"ر.ع",EGP:"ج.م",TRY:"₺",CAD:"C$",AUD:"A$",JPY:"¥"};
export const AL_SERVICES={streamlabs:"Streamlabs",streamelements:"StreamElements",moyasar:"ميسّر",test:"تجربة"};
const alAmt=a=>{ const n=+a||0; return Number.isInteger(n)?String(n):n.toFixed(2) };
/** العملات المربوطة رسمياً بالدولار (سعر ثابت من البنوك المركزية) — تُستخدم إن لم تتوفر أسعار محدّثة */
export const AL_PEGGED={USD:1,SAR:3.75,AED:3.6725,QAR:3.64,OMR:0.3845,BHD:0.376};
/** تحويل مبلغ إلى عملة الشرائح. يرجع null إن لم يتوفر سعر موثوق (لا نفترض أن العملات متساوية) */
export function alConvert(amount,from,to,rates){ from=String(from||"").toUpperCase(); to=String(to||"USD").toUpperCase(); const a=+amount||0; if(from===to) return a;
 const R={...AL_PEGGED,...(rates||{})}; if(!(R[from]>0)||!(R[to]>0)) return null; return Math.round(a/R[from]*R[to]*100)/100 }
export function alFill(t,v){ return String(t||"").replace(/\{([a-z_]+)\}/g,(m,k)=>AL_VARS.includes(k)?(v&&v[k]!=null?v[k]:""):m).replace(/\s{2,}/g," ").trim() }
/** المتغيرات المطلوبة في النص وغير المتوفرة لهذا الحدث — للتنبيه في المحرر */
export function alMissing(t,event){ const have=new Set(["username","display_name","avatar","platform","level","rank"]); const by={like_user:["likes","total_likes"],like_total:["total_likes","goal","progress"],gift:["gift_name","gift_image","gift_count","diamonds"],gift_value:["gift_name","gift_image","gift_count","diamonds"],first_gift:["gift_name","gift_image","gift_count","diamonds"],donation:["amount","currency","message"],comment:["message"],time_added:["time_added"],time_removed:["time_removed"]};
 for(const k of by[event]||[]) have.add(k); if(event==="live_start"||event==="like_total"){ have.delete("username"); have.delete("display_name"); have.delete("avatar") }
 return [...String(t||"").matchAll(/\{([a-z_]+)\}/g)].map(m=>m[1]).filter(k=>AL_VARS.includes(k)&&!have.has(k)) }
const lc=s=>String(s||"").toLowerCase();
function filt(r,ev){ const c=r.cond; if(!ev) return true; const u=ev.user||{};
 if(c.user&&lc(u.id).replace(/^@/,"")!==c.user&&lc(u.name)!==c.user) return false;
 if(c.gift&&lc(ev.gift)!==c.gift&&String(ev.giftId||"")!==c.gift) return false;
 if(c.platform&&ev.platform!==c.platform) return false;
 if(c.role==="mod"&&!(u.mod||u.isModerator)) return false; if(c.role==="sub"&&!(u.sub||u.isSubscriber)) return false; if(c.role==="follower"&&!(u.follower||u.followRole>=1)) return false; // بيانات غير متوفرة ← لا يعمل الشرط (لا نفترض)
 return true }
/** مطابقة كل القواعد لحدث واحد ← عناصر الآيرت (بدون تكرار) */
function emit(cfg,st,cands,now,base){ if(!cands.length) return []; cands.sort((a,b)=>b.r.priority-a.r.priority); const out=[], taken={};
 // لكل حدث: أعلى قاعدة أولوية فقط (المستويات)، والقواعد المعلَّمة "إضافية" تعمل فوقها
 for(const {r,vars} of cands){ if(!r.also&&taken[r.event]) continue;
  const uid=lc(vars.username||vars.display_name||""); const ok=r.once==="user"?uid&&!st.once[r.id+":"+uid]:r.once==="session"?!st.once[r.id]:true; if(!ok) continue;
  if(r.cooldownSec&&st.last[r.id]&&now-st.last[r.id]<r.cooldownSec*1000) continue;
  if(r.once==="user") st.once[r.id+":"+uid]=1; if(r.once==="session") st.once[r.id]=1; st.last[r.id]=now; st.n++;
  if(r.level) vars.level=r.level;
  const ov=r.over&&(r.over.title||r.over.sub||r.over.volume!=null||r.over.durationSec||r.over.cfg)?{title:r.over.title,sub:r.over.sub,volume:r.over.volume,durationSec:r.over.durationSec,cfg:r.over.cfg||null}:undefined;
  out.push({id:(base.id||"a"+now)+":"+r.id,ruleId:r.id,alertId:r.alertId,event:r.event,vars,over:ov,priority:r.priority,at:now,test:!!base.test,mergeKey:r.event==="like_user"?r.id+":"+uid:r.event==="like_total"?r.id:""}); if(!r.also) taken[r.event]=1 }
 return out }
export function alertsOnEvent(cfg,st,ev,now,ctx){ if(!cfg||!cfg.enabled||!ev) return []; if(cfg.lib) return alLibOnEvent(cfg,st,ev,now,ctx); const rules=cfg.rules.filter(r=>r.enabled&&r.alertId&&AL_EVENTS[r.event]&&AL_EVENTS[r.event].avail[ev.platform==="donation"?"donation":"tiktok"]!==false); if(!rules.length&&ev.type!=="like") return [];
 const cands=[], u=ev.user||{}, uid=lc(u.id||u.name);
 if(ev.type==="like"){ const n=Math.max(0,+ev.count||0); if(!n) return []; const p=st.ul[uid]||0, c=p+n; st.ul[uid]=c; const tp=st.tl, tc=tp+n; st.tl=tc;
  for(const r of rules){ if(r.event==="like_user"&&filt(r,ev)&&crossOp(r.cond.op,p,c,r.cond.value,r.cond.value2)) cands.push({r,vars:alVars(ev,{likes:c,total_likes:tc})});
   if(r.event==="like_total"&&crossOp(r.cond.op,tp,tc,r.cond.value,r.cond.value2)){ const g=r.cond.op==="every"?Math.floor(tc/r.cond.value)*r.cond.value:r.cond.value; cands.push({r,vars:alVars(null,{total_likes:tc,goal:g||"",progress:g?Math.min(100,Math.round(tc/g*100))+"%":""})}) } } }
 else for(const r of rules){ if(!filt(r,ev)) continue; const c=r.cond;
  if(r.event==="follow"&&ev.type==="follow") cands.push({r,vars:alVars(ev)});
  else if(r.event==="share"&&ev.type==="share") cands.push({r,vars:alVars(ev)});
  else if(r.event==="join"&&ev.type==="join") cands.push({r,vars:alVars(ev)});
  else if(r.event==="subscribe"&&ev.type==="subscribe") cands.push({r,vars:alVars(ev)});
  else if(r.event==="first_comment"&&ev.type==="comment"){ if(!st.commented[uid]) cands.push({r,vars:alVars(ev)}) }
  else if(r.event==="comment_count"&&ev.type==="comment"){ const n=(st.uc[uid]||0)+1; if(crossOp(c.op==="any"?"gte":c.op,n-1,n,c.value,c.value2)) cands.push({r,vars:alVars(ev)}) }
  else if(r.event==="comment"&&ev.type==="comment"){ if(!c.keyword||lc(ev.text).includes(c.keyword)) cands.push({r,vars:alVars(ev)}) }
  else if(r.event==="gift"&&ev.type==="gift"){ if(cmpOp(c.op,+ev.count||1,c.value,c.value2)) cands.push({r,vars:alVars(ev)}) }
  else if(r.event==="gift_value"&&ev.type==="gift"){ if(cmpOp(c.op,+ev.value||0,c.value,c.value2)) cands.push({r,vars:alVars(ev)}) }
  else if(r.event==="first_gift"&&ev.type==="gift"){ if(!st.gifted[uid]) cands.push({r,vars:alVars(ev)}) }
  else if(r.event==="donation"&&ev.type==="donation"&&(ev.verified||ev.test)&&!ev.refunded){ // دعم مؤكد من المزوّد فقط (أو تجربة معلّمة)
   const D=cfg.don, cur=String(ev.currency||"").toUpperCase();
   let amt; if(c.currency) amt=cur===c.currency?+ev.amount||0:null; // قاعدة لعملة محددة
   else amt=D.convert?alConvert(ev.amount,cur,D.base,D.rates):(cur===D.base||!cur?+ev.amount||0:null);
   if(amt==null) continue; if(D.min>0&&!c.currency&&amt<D.min) continue; // الحد الأدنى لتشغيل الآيرت (لا يمنع الدفع نفسه)
   if(cmpOp(c.op,amt,c.value,c.value2)) cands.push({r,vars:alVars(ev,{donor_total:ev.donorTotal})}) } }
 if(ev.type==="gift"&&uid) st.gifted[uid]=1; if(ev.type==="comment"&&uid){ st.commented[uid]=1; st.uc[uid]=(st.uc[uid]||0)+1 }
 return emit(cfg,st,cands,now,{id:ev.id,test:ev.test}) }
/** سجلات السبثون (وقت مضاف/مخصوم) */
export function alertsOnLogs(cfg,st,logs,now){ if(!cfg||!cfg.enabled||cfg.lib||!logs||!logs.length) return []; const out=[];
 for(const l of logs){ const d=+l.deltaMs||0; if(!d) continue; const ev=d>0?"time_added":"time_removed", sec=Math.abs(d)/1000;
  const cands=cfg.rules.filter(r=>r.enabled&&r.alertId&&r.event===ev&&cmpOp(r.cond.op,sec,r.cond.value,r.cond.value2)).map(r=>({r,vars:alVars(l.user?{user:{name:l.user,avatar:l.avatar||""}}:null,{[ev]:fmtSec(d)})}));
  out.push(...emit(cfg,st,cands,now,{id:"log"+(l.subathonId||"")+":"+(l.seq||now),test:!!l.test})) }
 return out }
/** بداية البث: يصفّر عدادات الجلسة (مرة لكل مستخدم/جلسة) ويطلق آيرت بداية البث */
export function alertsOnLive(cfg,st,live,now){ if(!live) return []; const fresh=alNewState(); Object.keys(st).forEach(k=>delete st[k]); Object.assign(st,fresh);
 if(!cfg||!cfg.enabled||cfg.lib) return []; const cands=cfg.rules.filter(r=>r.enabled&&r.alertId&&r.event==="live_start").map(r=>({r,vars:alVars(null,{})})); return emit(cfg,st,cands,now,{id:"live"+now}) }

/** نهاية البث */
export function alertsOnEnd(cfg,st,now){ if(!cfg||!cfg.enabled||cfg.lib) return []; return emit(cfg,st,cfg.rules.filter(r=>r.enabled&&r.alertId&&r.event==="stream_end").map(r=>({r,vars:alVars(null,{})})),now,{id:"end"+now}) }
/** آيرت يدوي من اللوحة: حدث حقيقي يقرره صانع المحتوى (ليس تجربة) */
export function alertsManual(cfg,st,ruleId,now){ if(cfg&&cfg.lib) return []; const r=cfg&&cfg.rules.find(x=>x.id===ruleId&&x.alertId); if(!r) return []; return [{id:"man:"+now+":"+r.id,ruleId:r.id,alertId:r.alertId,event:r.event,vars:r.level?{level:r.level}:{},priority:r.priority,at:now,test:false}] }
/* ------------------------------------------------------------------ الطابور (في رابط OBS) */
export function alQueue(){ return {q:[],seen:{},played:0} }
/** إضافة مع: منع التكرار، دمج اللايكات المتتالية لنفس المستخدم، الأولوية، حد أقصى للطول */
export function alQueuePush(Q,it,opt={}){ if(!it||!it.id) return false; if(Q.seen[it.id]) return false; Q.seen[it.id]=1; const ks=Object.keys(Q.seen); if(ks.length>3000) for(const k of ks.slice(0,1000)) delete Q.seen[k];
 if(opt.mergeLikes!==false&&it.mergeKey){ const ex=Q.q.find(x=>x.mergeKey===it.mergeKey); if(ex){ Object.assign(ex.vars,it.vars); ex.merged=(ex.merged||1)+1; return true } }
 let i=Q.q.findIndex(x=>(x.priority|0)<(it.priority|0)&&(x.jumped|0)<3); if(i<0) i=Q.q.length; for(let j=i;j<Q.q.length;j++) Q.q[j].jumped=(Q.q[j].jumped|0)+1; Q.q.splice(i,0,it); /* الأولوية تتقدّم — والتنبيه العادي لا يُتجاوز أكثر من 3 مرات */
 const max=opt.maxQueue||30; while(Q.q.length>max){ let lo=Q.q.length-1; for(let j=Q.q.length-1;j>=0;j--) if((Q.q[j].priority|0)<(Q.q[lo].priority|0)) lo=j; Q.q.splice(lo,1) } return true }
export function alQueueNext(Q){ const it=Q.q.shift(); if(it) Q.played++; return it||null }

/* ------------------------------------------------------------------ الترتيب والأقسام والشارات */
export const AL_SECTIONS=[["all","الكل"],["official","الرسمية"],["community","المجتمع"],["new","الأحدث"],["used","الأكثر استخداماً"],["liked","الأكثر إعجاباً"],["rated","الأعلى تقييماً"],["trending","الرائج"],["week","أفضل الأسبوع"],["month","أفضل الشهر"],["packs","📦 الحزم"],["favs","المفضلة"],["mine","آيرتاتي"],["using","أستخدمها"],["designers","المصممون"]];
export function alRating(a){ return a.ratingCount?a.ratingSum/a.ratingCount:0 }
/** الرائج: نشاط حديث مع تخفيف زمني (لا يكفي العدد الكلي القديم) — التقييم بمتوسط بايزي حتى لا يتصدر تقييم واحد */
export function alScore(a,now,mode){ const age=Math.max(1,(now-new Date(a.publishedAt||a.createdAt||now).getTime())/36e5);
 const bayes=(alRating(a)*a.ratingCount+3.5*5)/((a.ratingCount|0)+5);
 if(mode==="rated") return bayes; if(mode==="used") return a.uses|0;
 return ((a.uses|0)*3+(a.likes|0)*2+(a.favs|0)*2+bayes*(a.ratingCount|0))/Math.pow(age+2,1.4) }
export function alSort(list,mode,now=Date.now()){ const L=[...list], t=a=>new Date(a.publishedAt||a.createdAt||0).getTime();
 if(mode==="liked") return L.sort((a,b)=>(b.likes|0)-(a.likes|0)||(b.favs|0)-(a.favs|0));
 if(mode==="new") return L.sort((a,b)=>t(b)-t(a));
 if(mode==="week"||mode==="month"){ const lim=now-(mode==="week"?7:30)*864e5; return L.filter(a=>t(a)>=lim).sort((a,b)=>alScore(b,now,"used")+alScore(b,now,"rated")-alScore(a,now,"used")-alScore(a,now,"rated")) }
 if(mode==="used"||mode==="rated"||mode==="trending") return L.sort((a,b)=>alScore(b,now,mode)-alScore(a,now,mode));
 return L }
export function alSearch(list,q){ q=lc(q).trim(); if(!q) return list; return list.filter(a=>lc(a.name).includes(q)||lc(a.description).includes(q)||lc(a.designerName).includes(q)||lc(a.category).includes(q)||lc(AL_CATS[a.category]).includes(q)||(a.tags||[]).some(t=>lc(t).includes(q))) }
export function alDesignerBadges(d){ const b=[]; if(d.verified) b.push(["verified","✔️ مصمم موثّق"]); if((d.uses|0)>=100) b.push(["popular","🔥 الأكثر استخداماً"]); if((d.count|0)>=10) b.push(["prolific","🎨 مصمم نشِط"]); if(d.rating>=4.5&&(d.ratingCount|0)>=10) b.push(["top","⭐ تقييم ممتاز"]); if(d.since&&Date.now()-new Date(d.since).getTime()<30*864e5) b.push(["new","🆕 جديد"]); return b }
/** شارات الخصوصية/المراجعة في "آيرتاتي" */
export function alBadge(a){ if(a.removed) return ["❌","محذوف من الإدارة","removed"]; if(a.visibility!=="public") return ["🔒","خاص","private"]; if(a.review==="pending") return ["⏳","بانتظار المراجعة","pending"]; if(a.review==="rejected") return ["❌","مرفوض","rejected"]; return ["🌍","عام","public"] }
export const AL_REPORT_REASONS={copyright:"انتهاك حقوق",inappropriate:"محتوى غير لائق",broken:"لا يعمل",spam:"مزعج/مكرر",other:"أخرى"};
export const AL_REPORT_HIDE=5; // بلاغات مستقلة تعيد الآيرت للمراجعة تلقائياً
/** الآيرتات الرسمية: قوالب المنصة الجاهزة (معرّف tpl:<تصميم>) — لا تحتاج رفع ملفات ومتاحة للجميع */
export function alIsOfficial(id){ return /^tpl:[a-z0-9_]{2,40}$/i.test(String(id||"")) }
export function alOfficialDef(id,name){ if(!alIsOfficial(id)) return null; return {id,name:name||"قالب رسمي",kind:"template",event:"follow",durationSec:6,official:true,config:alConfig({template:String(id).slice(4)})} }
/** تعريف الآيرت كما يحتاجه صندوق OBS (بدون حقول داخلية) — روابط الملفات يضيفها الخادم موقّعة */
export function alBoxDef(a,urls){ return {id:a.id,name:a.name,kind:a.kind,event:a.event,durationSec:a.durationSec,config:alConfig(a.config),mediaUrl:urls&&urls.media||"",audioUrl:urls&&urls.audio||"",coverUrl:urls&&urls.cover||""} }

/* ================================================================== مكتبة مقاطع الدعم (4 أقسام مستقلة تماماً)
 * ❤️ أحبني: هدية Heart Me فقط   👆 التكبيس: مستويات مجموع تكبيسات البث   💵 الدونيشن: مستويات مالية   🎁 الهدايا: هدية محددة أو فئة قيمة
 * كل حدث يذهب لقسم واحد فقط — لا يُشغَّل مقطع قسم بحدث قسم آخر. */
export const AL_LIB_SECS={
 love:{label:"قائمة أحبني",icon:"❤️",event:"love",desc:"مقاطع هدية «أحبني» (Heart Me) فقط — لا تعمل مع دونيشن أو أي هدية أخرى"},
 taps:{label:"قائمة التكبيس",icon:"👆",event:"like_total",desc:"مستويات حسب مجموع تكبيسات البث — كل مستوى يعمل مرة واحدة عند بلوغه"},
 don:{label:"قائمة الدونيشن",icon:"💵",event:"donation",desc:"مستويات مالية تحددها أنت — دونيشن مؤكد من خدمة الدفع فقط، مستقل عن الهدايا والتكبيس"},
 gifts:{label:"قائمة الهدايا",icon:"🎁",event:"gift",desc:"مقطع لهدية محددة أو لفئة هدايا حسب قيمتها — يعمل فقط عند وصول الهدية المطابقة"}};
export const AL_TAP_LEVELS=[1000,2000,5000,10000,20000,50000,100000];
/** مستويات الدونيشن الافتراضية: «X$ وأكثر» — يُشغَّل أعلى مستوى مفعّل يصل له المبلغ. صانع المحتوى يضيف أي عدد وأي مبلغ */
export const AL_DON_DEFAULT=[[1,"داعم"],[5,"دعم جميل"],[10,"دعم رائع"],[20,"دعم قوي"],[50,"دعم أسطوري"],[100,"دعم ملكي"],[200,"دعم ذهبي"],[500,"دعم ماسي"],[1000,"دعم خارق"]].map(([min,label])=>({id:"d"+min,label,min,max:0}));
export const AL_DON_MAX_LEVELS=100;
/** أسماء هدية أحبني كما يرسلها TikTok (الإنجليزية والعربية) — يمكن لصانع المحتوى إضافة معرّف الهدية من قائمة هدايا بثه */
export const AL_LOVE_NAMES=["heart me","أحبني"];
const alLvlKey=s=>String(s||"").slice(0,40).replace(/[^\w\-]/g,"");
/** مقطع داخل مستوى: الآيرت + الصوت + الحجم والمكان + حركة الظهور والاختفاء */
export function alClip(c){ c=c&&typeof c==="object"?c:{}; const pick=(v,list,d)=>list.some(x=>x[0]===v)?v:d;
 return {id:alLvlKey(c.id)||"c"+Math.random().toString(36).slice(2,9),alertId:alS(c.alertId,60),enabled:c.enabled!==false,volume:Math.max(0,Math.min(1,alN(c.volume,.8))),size:Math.max(10,Math.min(100,alN(c.size,100))),x:Math.max(0,Math.min(100,alN(c.x,50))),y:Math.max(0,Math.min(100,alN(c.y,50))),enter:pick(c.enter,AL_IN,"popIn"),exit:pick(c.exit,AL_OUT,"fadeOut")} }
/** مستوى: تفعيل، مقاطع (أكثر من مقطع ← عشوائي أو بالترتيب)، وما يظهر على الإشعار */
export function alLevel(l){ l=l&&typeof l==="object"?l:{}; const sh=l.show&&typeof l.show==="object"?l.show:{};
 return {enabled:l.enabled!==false,order:l.order==="seq"?"seq":"random",clips:(Array.isArray(l.clips)?l.clips:[]).slice(0,20).map(alClip),show:{name:sh.name!==false,gift:sh.gift!==false,amount:sh.amount!==false,avatar:sh.avatar!==false,message:sh.message!==false},textDelay:Math.max(0,Math.min(60,Math.round((+l.textDelay||0)*10)/10)),textDur:Math.max(0,Math.min(120,Math.round((+l.textDur||0)*10)/10)),textShift:Math.max(-48,Math.min(48,Math.round(+l.textShift||0))),textScale:Math.max(40,Math.min(250,Math.round(+l.textScale||100)))} }
export function alLib(raw){ raw=raw&&typeof raw==="object"?raw:{}; const lv=raw.love||{}, tp=raw.taps||{}, dn=raw.don||{}, gf=raw.gifts||{};
 const love={...alLevel(lv),match:{ids:(Array.isArray(lv.match&&lv.match.ids)?lv.match.ids:[]).map(x=>String(x).slice(0,20)).filter(Boolean).slice(0,10),names:(Array.isArray(lv.match&&lv.match.names)?lv.match.names:[]).map(x=>alS(x,40).trim().toLowerCase()).filter(Boolean).slice(0,10)}};
 const taps={levels:{}}; for(const n of AL_TAP_LEVELS) taps.levels[n]=alLevel(tp.levels&&tp.levels[n]);
 const dl=Array.isArray(dn.levels)&&dn.levels.length?dn.levels:AL_DON_DEFAULT;
 const don={currency:/^[A-Z]{3}$/.test(dn.currency||"")&&!(dn.currency==="SAR"&&!raw.usd)?dn.currency:"USD",levels:dl.slice(0,AL_DON_MAX_LEVELS).map((x,i)=>({...alLevel(x),id:alLvlKey(x.id)||"d"+i,label:alS(x.label,40).trim()||"مستوى "+(i+1),min:Math.max(0,alN(x.min,0)),max:Math.max(0,alN(x.max,0)),
  cur:/^[A-Z]{3}$/.test(x.cur||"")?x.cur:"" /* عملة المستوى (فارغ = عملة القسم) */,color:/^#[0-9a-f]{6}$/i.test(x.color||"")?x.color:"",fx:AL_FX.some(f=>f[0]===x.fx)?x.fx:"",sound:alS(x.sound,60)})),txt:alDonTxt(dn.txt)};
 const gifts={items:(Array.isArray(gf.items)?gf.items:[]).slice(0,60).map((x,i)=>({...alLevel(x),id:alLvlKey(x.id)||"g"+i,kind:x.kind==="value"?"value":"gift",giftId:x.giftId==null||x.giftId===""?"":String(x.giftId).slice(0,20),name:alS(x.name,60).trim(),image:/^https:\/\//.test(x.image||"")?alS(x.image,400):"",label:alS(x.label,40).trim(),min:Math.max(0,alN(x.min,0)),max:Math.max(0,alN(x.max,0))}))};
 const trig=(Array.isArray(raw.trig)?raw.trig:[]).slice(0,300).map(alTrig), pr=raw.prio&&typeof raw.prio==="object"?raw.prio:{};
 return {v:1,usd:1,love,taps,don,gifts,trig,prio:{gvc:AL_GVC.some(x=>x[0]===pr.gvc)?pr.gvc:"gift"}} }
/** هل الهدية هي «أحبني»؟ بالاسم الرسمي أو بمعرّف أضافه صانع المحتوى من قائمة هدايا بثه */
export function alIsLove(lib,ev){ if(!ev||ev.type!=="gift") return false; const n=lc(ev.gift).trim(), id=ev.giftId==null?"":String(ev.giftId);
 const L=lib&&lib.love&&lib.love.match||{ids:[],names:[]}; return AL_LOVE_NAMES.includes(n)||L.names.includes(n)||!!id&&L.ids.includes(id) }
const alInRange=(v,min,max)=>v>=min&&(!(max>0)||v<max);
/** مطابقة قسم الهدايا: الهدية المحددة أولاً (بالمعرّف أو الاسم)، ثم فئات القيمة — مستوى واحد فقط */
export function alGiftItem(lib,ev){ const items=lib.gifts.items, n=lc(ev.gift).trim(), id=ev.giftId==null?"":String(ev.giftId);
 const exact=items.find(x=>x.kind==="gift"&&(x.giftId&&x.giftId===id||!x.giftId&&x.name&&lc(x.name)===n)); if(exact) return exact;
 const v=+ev.value||0; let best=null; for(const x of items) if(x.kind==="value"&&alInRange(v,x.min,x.max)&&(!best||x.min>best.min)) best=x; return best }
/** مستوى الدونيشن: المبلغ بعد التحويل لعملة المستويات بسعر موثوق — أعلى مستوى ينطبق */
/** مستوى الدونيشن: المبلغ (بعملة القسم بعد التحويل) ← أعلى مستوى مفعّل وفيه مقطع يصل له المبلغ.
 * المستوى المعطّل أو الفارغ يُتخطى إلى أقرب مستوى أدنى مفعّل. حدود كل مستوى تُحوَّل من عملته لعملة القسم. مستوى واحد فقط لكل دعم */
export function alDonLevel(lib,amt,rates,opts={}){ const base=lib.don.currency; let best=null, bestMin=-1;
 for(const x of lib.don.levels){ if(opts.ready&&!(x.enabled&&x.clips.some(c=>c.enabled&&c.alertId))) continue;
  const cur=x.cur||base, mn=cur===base?x.min:alConvert(x.min,cur,base,rates), mx=!(x.max>0)?0:cur===base?x.max:alConvert(x.max,cur,base,rates); if(mn==null||mx==null) continue;
  if(alInRange(amt,mn,mx)&&mn>bestMin){ best=x; bestMin=mn } } return best }
/** اختيار المقطع: عشوائي أو بالترتيب — المقاطع المفعّلة والمتاحة فقط */
function alPickClip(L,st,key){ const cl=L.clips.filter(c=>c.enabled&&c.alertId); if(!cl.length) return null; if(cl.length===1) return cl[0];
 if(L.order==="seq"){ st.seq=st.seq||{}; const i=(st.seq[key]||0)%cl.length; st.seq[key]=i+1; return cl[i] } return cl[Math.floor(Math.random()*cl.length)] }
/** عنصر الطابور لمقطع: النصوص الظاهرة حسب اختيار صانع المحتوى (الاسم / الهدية / القيمة) */
export function alLibItem(sec,key,L,clip,vars,base,now,lib){ const sh=L.show, dn=sec==="don";
 const sub=sec==="don"?(sh.amount?"{currency_symbol}{amount}":""):sec==="taps"?(sh.amount?"{total_likes} تكبيسة":""):(sh.gift?"{gift_count} × {gift_name}":"");
 const cfg={volume:clip.volume,enter:clip.enter,exit:clip.exit,title:{show:sec==="taps"?false:sh.name,...(L.color?{color:L.color}:{})},sub:{show:!!sub,text:sub,...(L.color?{color:L.color}:{})},...(L.fx?{fx:L.fx}:{})};
 return {id:(base.id||"e"+now)+":"+sec+":"+key,ruleId:"lib:"+sec+":"+key,alertId:clip.alertId,event:AL_LIB_SECS[sec].event,sec,level:String(key),vars,over:{volume:clip.volume,sub,cfg,place:{x:clip.x,y:clip.y,size:clip.size},...(L.sound?{sound:L.sound}:{}),...(sh.avatar===false||dn?{hideAv:true}:{}),...(dn?{dtx:alDonTxt(lib&&lib.don&&lib.don.txt),dshow:{name:sh.name!==false,amount:sh.amount!==false,msg:sh.message!==false},...(L.color?{dcolor:L.color}:{})}:{}),...(L.textDelay>0?{textDelay:L.textDelay}:{}),...(L.textDur>0?{textDur:L.textDur}:{}),...(L.textShift?{textShift:L.textShift}:{}),...(L.textScale&&L.textScale!==100?{textScale:L.textScale}:{})},priority:10,at:now,test:!!base.test} }
/** المحرك: حدث حقيقي واحد ← قسم واحد ← مستوى واحد ← مقطع واحد (التكبيس: كل مستوى يُعبَر في الدفعة) */
export function alLibOnEvent(cfg,st,ev,now,ctx){ const lib=cfg.lib, out=[]; st.libIds=st.libIds||{}; st.taps=st.taps||{};
 if(ev.id){ if(st.libIds[ev.id]) return []; st.libIds[ev.id]=1; const ks=Object.keys(st.libIds); if(ks.length>4000) for(const k of ks.slice(0,1000)) delete st.libIds[k] } /* منع تكرار نفس الحدث */
 const TR=alTrigOnEvent(lib,st,ev,now,ctx,cfg.don&&cfg.don.rates); out.push(...TR.out); /* V21: قواعد الأليرتات الذكية أولاً — القسم القديم لنفس الفئة لا يعمل معها */
 const push=(sec,key,L,vars)=>{ if(!L||!L.enabled||TR.used.has(sec)) return; const c=alPickClip(L,st,sec+":"+key); if(c) out.push(alLibItem(sec,key,L,c,vars,{id:ev.id,test:ev.test},now,lib)) };
 if(ev.type==="gift"){ if(alIsLove(lib,ev)) push("love","love",lib.love,alVars(ev)); /* أحبني لا تمر على قسم الهدايا */
  else { const g=alGiftItem(lib,ev); if(g){ st.lgs=st.lgs||{}; const k=g.id+"|"+alStreakId(ev); if(!st.lgs[k]){ st.lgs[k]=now; for(const x of Object.keys(st.lgs)) if(now-st.lgs[x]>300000) delete st.lgs[x]; push("gifts",g.id,g,alVars(ev)) } } } }
 else if(ev.type==="like"){ const n=Math.max(0,+ev.count||0); if(!n) return out; const total=ctx&&+ctx.totalLikes>0?+ctx.totalLikes:(st.tl||0)+n, prev=Math.max(0,total-n); st.tl=total;
  for(const lv of AL_TAP_LEVELS) if(prev<lv&&total>=lv&&!st.taps[lv]){ st.taps[lv]=1; push("taps",lv,lib.taps.levels[lv],alVars(null,{total_likes:lv.toLocaleString("en-US"),goal:lv})) } }
 else if(ev.type==="donation"&&(ev.verified||ev.test)&&!ev.refunded){ const D=cfg.don, cur=String(ev.currency||"").toUpperCase()||lib.don.currency;
  const amt=alConvert(ev.amount,cur,lib.don.currency,D&&D.rates); if(amt==null) return out; /* لا سعر موثوق ← لا نخمّن المستوى */
  const L=alDonLevel(lib,amt,D&&D.rates,{ready:true}); if(L) push("don",L.id,L,alVars(ev,{donor_total:ev.donorTotal})) }
 return out }
/** تجربة مستوى من اللوحة: بيانات تجريبية واضحة، لا تُسجّل كدعم ولا تدخل الإحصائيات */
export function alLibTest(cfg,st,sec,key,now,tv){ const lib=cfg&&cfg.lib; if(!lib||!AL_LIB_SECS[sec]) return [];
 const L=sec==="love"?lib.love:sec==="taps"?lib.taps.levels[key]:sec==="don"?lib.don.levels.find(x=>x.id===key):lib.gifts.items.find(x=>x.id===key); if(!L) return [];
 const c=alPickClip({...L,enabled:true},st,"test:"+sec+":"+key); if(!c) return [];
 const sym=AL_CUR_SYM[lib.don.currency]||lib.don.currency;
 const v=sec==="taps"?{total_likes:Number(key).toLocaleString("en-US"),goal:String(key)}:sec==="don"?{display_name:"داعم تجريبي",message:"شكراً على البث الرائع 🌟 استمر يا بطل!",amount:String(L.min||5),currency:L.cur||lib.don.currency,currency_symbol:AL_CUR_SYM[L.cur||lib.don.currency]||L.cur||sym,service:"تجربة",platform:"تجربة"}:{display_name:"مشاهد تجريبي",username:"test_user",platform:"TikTok",gift_name:sec==="love"?"أحبني":(L.name||L.label||"هدية"),gift_count:"1"};
 for(const [k,x] of Object.entries(tv||{})) if(typeof x==="string"&&x&&x.length<200&&AL_VARS.includes(k)) v[k]=x;
 return [alLibItem(sec,key,L,c,v,{id:"test:"+now,test:true},now,lib)] }
/** ترحيل القواعد القديمة لمكتبة الأقسام (مرة واحدة): هدايا/دونيشن/تكبيس فقط — القواعد نفسها تبقى محفوظة كما هي */
export function alLibFromRules(rules){ const lib=alLib({}); const R=(rules||[]).map(alRule).filter(r=>r.alertId);
 const clip=r=>alClip({alertId:r.alertId,volume:r.over.volume!=null?r.over.volume:.8});
 for(const r of R.filter(r=>r.event==="like_total"&&AL_TAP_LEVELS.includes(r.cond.value))) lib.taps.levels[r.cond.value].clips.push(clip(r));
 const dr=R.filter(r=>r.event==="donation"&&!r.cond.currency&&["gte","gt","between","eq"].includes(r.cond.op)).sort((a,b)=>a.cond.value-b.cond.value);
 if(dr.length) lib.don.levels=dr.map((r,i)=>({...alLevel({clips:[clip(r)],enabled:r.enabled}),id:"m"+i,label:r.label||r.level||"مستوى "+(i+1),min:r.cond.value,max:r.cond.op==="between"?r.cond.value2:(dr[i+1]?dr[i+1].cond.value:0)}));
 for(const r of R.filter(r=>r.event==="gift"&&r.cond.gift)) lib.gifts.items.push({...alLevel({clips:[clip(r)]}),id:"m"+lib.gifts.items.length,kind:"gift",giftId:"",name:r.cond.gift,image:"",label:r.label,min:0,max:0});
 for(const r of R.filter(r=>r.event==="gift_value"&&r.cond.op!=="any")) lib.gifts.items.push({...alLevel({clips:[clip(r)]}),id:"m"+lib.gifts.items.length,kind:"value",giftId:"",name:"",image:"",label:r.label||r.level,min:r.cond.value,max:r.cond.op==="between"?r.cond.value2:0});
 return alLib(lib) }
/** معرّفات الآيرتات المستخدمة في المكتبة (لصندوق OBS) */
export function alLibAlertIds(lib){ if(!lib) return []; const L=[lib.love,...Object.values(lib.taps.levels),...lib.don.levels,...lib.gifts.items]; return [...new Set([...L.flatMap(x=>x.enabled?[...x.clips.filter(c=>c.enabled&&c.alertId).map(c=>c.alertId),...(x.sound?[x.sound]:[])]:[]),...(lib.trig||[]).flatMap(t=>t.enabled&&t.alertId?[t.alertId,...(t.sound?[t.sound]:[])]:[])])] }

/* ====== Donation Alert — Text Only: اسم الداعم + المبلغ + الرسالة فقط (بدون صورة) ======
   إعدادات مستقلة لكل عنصر: اللون والخط والحجم والموقع والحدود والظل والحركة ومدة الظهور، وإخفاء أي عنصر. */
export const AL_DTX_FONTS=[["alex","Alexandria — فاخر عريض"],["readex","Readex Pro — عصري"],["plex","IBM Plex Arabic — واضح"],["changa","Changa — رياضي"],["amiri","Amiri — عربي كلاسيكي"],["cinzel","Cinzel — ملكي إنجليزي"],["oswald","Oswald — سينمائي"]];
const DTX_EMO=",system-ui,'Segoe UI',Tahoma,Arial,sans-serif,'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji'";
export const AL_DTX_FONT_CSS={alex:"'Alexandria','Readex Pro'"+DTX_EMO,readex:"'Readex Pro','Alexandria'"+DTX_EMO,plex:"'IBM Plex Sans Arabic','Readex Pro'"+DTX_EMO,changa:"'Changa','Readex Pro'"+DTX_EMO,amiri:"'Amiri','IBM Plex Sans Arabic'"+DTX_EMO,cinzel:"'Cinzel','Amiri'"+DTX_EMO,oswald:"'Oswald','Changa'"+DTX_EMO};
export const AL_DTX_DEF={x:50,y:66,gap:1.4,maxW:88,
 name:{show:true,color:"#ffffff",font:"alex",size:7.5,weight:800,stroke:0,strokeC:"#000000",shadow:1,anim:"rise",delay:0,dur:0,dx:0,dy:0},
 amount:{show:true,color:"#f2c443",font:"readex",size:9,weight:900,stroke:0,strokeC:"#3a2604",shadow:1.2,anim:"popIn",delay:.18,dur:0,dx:0,dy:0},
 msg:{show:true,color:"#ffffff",font:"plex",size:4.6,weight:700,stroke:2,strokeC:"#000000",shadow:.8,anim:"fadeIn",delay:.36,dur:0,dx:0,dy:0}};
export function alDonTxt(t){ t=t&&typeof t==="object"?t:{}; const D=AL_DTX_DEF, n=(v,d,a,b)=>Math.max(a,Math.min(b,Number.isFinite(+v)&&v!==""&&v!=null?+v:d)), col=(v,d)=>/^#[0-9a-f]{6}$/i.test(v||"")?v:d;
 const el=k=>{ const o=t[k]&&typeof t[k]==="object"?t[k]:{}, d=D[k]; return {show:o.show!==undefined?!!o.show:d.show,color:col(o.color,d.color),font:AL_DTX_FONTS.some(f=>f[0]===o.font)?o.font:d.font,size:n(o.size,d.size,1.5,30),weight:[400,500,600,700,800,900].includes(+o.weight)?+o.weight:d.weight,stroke:n(o.stroke,d.stroke,0,12),strokeC:col(o.strokeC,d.strokeC),shadow:n(o.shadow,d.shadow,0,3),anim:AL_IN.some(a=>a[0]===o.anim)?o.anim:d.anim,delay:n(o.delay,d.delay,0,30),dur:n(o.dur,d.dur,0,120),dx:n(o.dx,0,-50,50),dy:n(o.dy,0,-50,50)} };
 return {x:n(t.x,D.x,0,100),y:n(t.y,D.y,0,100),gap:n(t.gap,D.gap,0,15),maxW:n(t.maxW,D.maxW,30,100),name:el("name"),amount:el("amount"),msg:el("msg")} }
/** نص المبلغ: الرمز قبل الرقم للعملات اللاتينية وبعده للعربية */
export function alDonAmountText(V){ if(!V||V.amount==null||V.amount==="") return ""; const sym=String(V.currency_symbol||""), cur=String(V.currency||""); if(!sym) return `${V.amount} ${cur}`.trim(); return /[\u0600-\u06FF]/.test(sym)?`${V.amount} ${sym}`:`${sym}${V.amount}` }

/* ====== V21 — Smart Alerts: قواعد تشغيل مستقلة لكل أليرت (أليرت واحد ← عدة قواعد) ======
 * كل قاعدة = أليرت + نوع حدث + شرط. مصادر الأحداث منفصلة تماماً:
 * الدونيشن المالي ≠ كوينز تيك توك ≠ الهدايا ≠ أحبني ≠ الفولو. حدث واحد ← أليرت واحد لكل فئة (أعلى أولوية ثم أعلى حد). */
export const AL_TRIG_KINDS=[["donation","💵 دونيشن مالي","مبلغ بالدولار أو العملة المحددة"],["coins","🪙 كوينز تيك توك","عدد كوينز الدعم داخل البث"],["gift","🎁 هدية محددة","وصول هدية أو أكثر تختارها"],["likes","👆 التكبيس","الوصول لعدد تكبيسات"],["follow","➕ فولو","متابع جديد"],["sub","⭐ اشتراك","مشترك جديد"],["love","❤️ أحبني","هدية Heart Me فقط"],["custom","🧩 مخصص","كلمة في التعليق أو مشاركة البث"]];
export const AL_TRIG_KIND_IDS=AL_TRIG_KINDS.map(k=>k[0]);
export const AL_TRIG_MODES=[["min","يساوي القيمة أو أكثر"],["exact","مبلغ مطابق"],["range","ضمن نطاق"],["any","أي قيمة"]];
export const AL_DON_PRESETS=[2,5,10,20,30,40,50,100,200,300,500,1000];
export const AL_COIN_PRESETS=[1,10,50,100,500,1000,2000,5000,10000,20000,30000,50000];
export const AL_LIKE_PRESETS=[1000,5000,10000,50000,100000,500000,1000000];
export const AL_COIN_SCOPES=[["single","قيمة الهدية الواحدة"],["combo","مجموع الهدايا المتتالية (كومبو)"],["user","إجمالي دعم المستخدم خلال البث"],["cycle","إجمالي دعم المستخدم في دورة العدادات الحالية"]];
export const AL_GVC=[["gift","أليرت الهدية المحددة أولاً"],["coins","أليرت قيمة الكوينز أولاً"],["both","تشغيل الاثنين"]];
export const AL_COMBO_MS=12000;
export function alTrig(t){ t=t&&typeof t==="object"?t:{}; const pick=(v,L,d)=>L.some(x=>x[0]===v)?v:d, kind=AL_TRIG_KIND_IDS.includes(t.kind)?t.kind:"donation";
 const sh=t.show&&typeof t.show==="object"?t.show:{};
 return {id:alLvlKey(t.id)||"t"+Math.random().toString(36).slice(2,9),alertId:alS(t.alertId,60),enabled:t.enabled!==false,kind,label:alS(t.label,40).trim(),
  mode:kind==="donation"||kind==="coins"?pick(t.mode,AL_TRIG_MODES,"min"):kind==="likes"?"min":"any",value:Math.max(0,alN(t.value,0)),max:Math.max(0,alN(t.max,0)),
  currency:/^[A-Z]{3}$/.test(t.currency||"")?t.currency:"USD",scope:pick(t.scope,AL_COIN_SCOPES,"single"),
  gifts:(Array.isArray(t.gifts)?t.gifts:[]).slice(0,30).map(g=>({id:g&&g.id!=null&&g.id!==""?String(g.id).slice(0,20):"",name:alS(g&&g.name,60).trim(),image:/^https:\/\//.test((g&&g.image)||"")?alS(g.image,400):"",coins:Math.max(0,alN(g&&g.coins,0))})).filter(g=>g.id||g.name),
  count:Math.max(0,Math.round(alN(t.count,0))),cmode:t.cmode==="share"?"share":"comment",kw:alS(t.kw,60).trim(),prio:Math.max(0,Math.min(9,Math.round(alN(t.prio,0)))),
  volume:Math.max(0,Math.min(1,alN(t.volume,.8))),mute:!!t.mute,size:Math.max(10,Math.min(100,alN(t.size,100))),x:Math.max(0,Math.min(100,alN(t.x,50))),y:Math.max(0,Math.min(100,alN(t.y,50))),
  enter:pick(t.enter,AL_IN,"popIn"),exit:pick(t.exit,AL_OUT,"fadeOut"),dur:Math.max(0,Math.min(600,Math.round(alN(t.dur,0)*10)/10)),sound:alS(t.sound,60),
  show:{name:sh.name!==false,amount:sh.amount!==false,msg:sh.msg!==false},txt:t.txt&&typeof t.txt==="object"?alDonTxt(t.txt):null,
  textDelay:Math.max(0,Math.min(60,alN(t.textDelay,0))),at:alN(t.at,0),...(t.pack?{pack:alS(t.pack,40)}:{})} }
/** نص شرط القاعدة كما يظهر في «أليرتاتي المفعلة» */
export function alTrigText(t){ const n=v=>Number(v||0).toLocaleString("en-US"), sym=AL_CUR_SYM[t.currency]||t.currency;
 const money=v=>/[؀-ۿ]/.test(sym)?`${n(v)} ${sym}`:`${sym}${n(v)}`;
 if(t.kind==="donation") return t.mode==="any"?"أي دونيشن":t.mode==="exact"?`${money(t.value)} بالضبط`:t.mode==="range"?`${money(t.value)} – ${money(t.max)}`:`${money(t.value)} فأكثر`;
 if(t.kind==="coins"){ const sc={single:"",combo:" (كومبو)",user:" (إجمالي البث)",cycle:" (الدورة الحالية)"}[t.scope]; return (t.mode==="any"?"أي دعم":t.mode==="exact"?`${n(t.value)} كوين بالضبط`:t.mode==="range"?`${n(t.value)} – ${n(t.max)} كوين`:`${n(t.value)} كوين فأكثر`)+sc }
 if(t.kind==="gift") return (t.gifts.length?t.gifts.map(g=>g.name||("#"+g.id)).join("، "):"لم تُحدد هدية")+(t.count>1?` × ${n(t.count)}`:"");
 if(t.kind==="likes") return `${n(t.value)} تكبيسة`; if(t.kind==="follow") return "متابع جديد"; if(t.kind==="sub") return "مشترك جديد"; if(t.kind==="love") return "هدية أحبني";
 return t.cmode==="share"?"مشاركة البث":`تعليق فيه «${t.kw||"…"}»` }
const alTrigOk=t=>t.enabled&&t.alertId;
/** المطابقة الرقمية: مطابق / حد أدنى / نطاق / أي */
export function alTrigNum(t,v){ if(t.mode==="any") return v>0||t.kind!=="coins"; if(t.mode==="exact") return Math.abs(v-t.value)<0.005; if(t.mode==="range") return v>=t.value&&(!(t.max>0)||v<=t.max); return v>=t.value }
/** اختيار قاعدة واحدة: أعلى أولوية ثم أعلى حد (عند استخدام قواعد «فأكثر» لا تُشغَّل كل المستويات) */
export function alTrigBest(L){ let b=null; for(const x of L) if(!b||x.t.prio>b.t.prio||x.t.prio===b.t.prio&&(x.thr>b.thr||x.thr===b.thr&&(x.t.at||0)>(b.t.at||0))) b=x; return b }
const alGiftHit=(t,ev)=>{ const n=lc(ev.gift).trim(), id=ev.giftId==null?"":String(ev.giftId); return t.gifts.some(g=>g.id&&g.id===id||!g.id&&g.name&&lc(g.name)===n||g.id&&!id&&g.name&&lc(g.name)===n) };
/** معرّف سلسلة الهدية (الهدايا المتكررة تصل كتحديثات لنفس السلسلة) */
export function alStreakId(ev){ const id=String(ev.id||""); return /^gs:/.test(id)?id.replace(/:\d+$/,""):id||("u:"+((ev.user&&ev.user.id)||"?")+":"+(ev.giftId??ev.gift)) }
/** المحرك: يرجع العناصر + الفئات التي شُغّلت (حتى لا يعمل قسم المكتبة القديم لنفس الحدث) */
export function alTrigOnEvent(lib,st,ev,now,ctx,rates){ const T=(lib.trig||[]).filter(alTrigOk), out=[], used=new Set(); if(!T.length) return {out,used};
 st.tf=st.tf||{}; st.tu=st.tu||{}; st.tc=st.tc||{}; st.cb=st.cb||{}; st.sk=st.sk||{}; st.fol=st.fol||{};
 const uid=String((ev.user&&(ev.user.id||ev.user.name))||"?"), fire=(x,vars,cat)=>{ out.push(alTrigItem(x.t,vars,{id:ev.id,test:ev.test},now,lib)); used.add(cat) };
 const once=(k)=>{ if(st.tf[k]) return false; st.tf[k]=1; return true };
 if(ev.type==="gift"){ const love=alIsLove(lib,ev);
  if(love){ const b=alTrigBest(T.filter(t=>t.kind==="love").map(t=>({t,thr:0}))); if(b&&once("lv:"+b.t.id+":"+alStreakId(ev))) fire(b,alVars(ev),"love"); return {out,used} }
  const sid=alStreakId(ev), unit=+ev.diamonds>0?+ev.diamonds:(+ev.count>0&&+ev.value>0?(+ev.value)/(+ev.count):0), val=+ev.value||0, total=+ev.streakTotal||+ev.count||1;
  const sk=st.sk[sid]||(st.sk[sid]={c0:Math.max(0,total-(+ev.count||1)),v:0,at:now}); sk.v+=val; sk.at=now;
  const cb=st.cb[uid]&&now-st.cb[uid].at<=AL_COMBO_MS?st.cb[uid]:(st.cb[uid]={v:0,id:now.toString(36)}); const cbPrev=cb.v; cb.v+=val; cb.at=now;
  const uPrev=st.tu[uid]||0; st.tu[uid]=uPrev+val; const cPrev=st.tc[uid]||0; st.tc[uid]=cPrev+val;
  for(const k of Object.keys(st.sk)) if(now-st.sk[k].at>120000) delete st.sk[k]; for(const k of Object.keys(st.cb)) if(now-st.cb[k].at>AL_COMBO_MS*3) delete st.cb[k];
  // هدية محددة: مرة واحدة لكل سلسلة — أو عند عبور العدد المطلوب (مثل 30 وردة)
  const G=[]; for(const t of T.filter(t=>t.kind==="gift"&&alGiftHit(t,ev))){ const need=Math.max(1,t.count); if(need<=1){ if(!st.tf["g:"+t.id+":"+sid]) G.push({t,thr:1,k:"g:"+t.id+":"+sid}) } else if(sk.c0<need&&total>=need&&!st.tf["g:"+t.id+":"+sid]) G.push({t,thr:need,k:"g:"+t.id+":"+sid}) }
  // كوينز: حسب نطاق الاحتساب
  const C=[]; for(const t of T.filter(t=>t.kind==="coins")){ let hit=false, key="";
   if(t.scope==="single"){ hit=unit>0&&alTrigNum(t,unit)&&!(sk.gift&&((lib.prio&&lib.prio.gvc)||"gift")!=="both"); key="c:"+t.id+":"+sid }
   else { const [prev,cur,tag]=t.scope==="combo"?[cbPrev,cb.v,"cb"+cb.id]:t.scope==="user"?[uPrev,st.tu[uid],"u"]:[cPrev,st.tc[uid],"y"]; const thr=t.mode==="any"?0.0001:t.value; hit=prev<thr&&cur>=thr&&(t.mode!=="range"||!(t.max>0)||cur<=t.max); key="c:"+t.id+":"+uid+":"+tag }
   if(hit&&!st.tf[key]) C.push({t,thr:t.value,k:key}) }
  const g=alTrigBest(G), c=alTrigBest(C), gvc=(lib.prio&&lib.prio.gvc)||"gift";
  const pick=g&&c?(gvc==="both"?[g,c]:gvc==="coins"?[c]:[g]):[g||c].filter(Boolean);
  if(g&&pick.includes(g)) sk.gift=true; for(const x of pick){ st.tf[x.k]=1; fire(x,alVars(ev,x.t.kind==="gift"&&x.t.count>1?{gift_count:x.t.count}:{}),x.t.kind==="gift"?"gifts":"coins") }
  if(g||c) used.add("gifts"); return {out,used} }
 if(ev.type==="donation"){ if(!(ev.verified||ev.test)||ev.refunded) return {out,used}; if(ev.id&&!once("d:"+ev.id)) return {out,used}; /* V35.1: نفس الدونيشن لو وصل مرتين (إعادة إرسال من مزود الدعم) يشتغل مرة وحدة */ const cur=String(ev.currency||"USD").toUpperCase(), M=[];
  for(const t of T.filter(t=>t.kind==="donation")){ const a=alConvert(ev.amount,cur,t.currency,rates); if(a==null) continue; if(alTrigNum(t,a)) M.push({t,thr:t.mode==="any"?-1:alConvert(t.value,t.currency,"USD",rates)??t.value}) }
  const b=alTrigBest(M); if(b) fire(b,alVars(ev,{donor_total:ev.donorTotal}),"don"); return {out,used} }
 if(ev.type==="like"){ const n=Math.max(0,+ev.count||0); if(!n) return {out,used}; const total=ctx&&+ctx.totalLikes>0?+ctx.totalLikes:(st.tlk||0)+n, prev=Math.max(0,total-n); st.tlk=total; const M=[];
  for(const t of T.filter(t=>t.kind==="likes")) if(t.value>0&&prev<t.value&&total>=t.value&&!st.tf["l:"+t.id]){ st.tf["l:"+t.id]=1; M.push({t,thr:t.value}) } // عبور عدة مستويات بدفعة واحدة ← أعلاها فقط
  const b=alTrigBest(M); if(b) fire(b,alVars(null,{total_likes:b.t.value.toLocaleString("en-US"),goal:b.t.value}),"taps"); return {out,used} }
 if(ev.type==="follow"){ if(st.fol[uid]) return {out,used}; st.fol[uid]=1; const b=alTrigBest(T.filter(t=>t.kind==="follow").map(t=>({t,thr:0}))); if(b) fire(b,alVars(ev),"follow"); return {out,used} }
 if(ev.type==="subscribe"){ const b=alTrigBest(T.filter(t=>t.kind==="sub").map(t=>({t,thr:0}))); if(b&&once("s:"+(ev.id||uid+now))) fire(b,alVars(ev),"sub"); return {out,used} }
 if(ev.type==="comment"||ev.type==="share"){ const txt=lc(ev.text||"");
  const b=alTrigBest(T.filter(t=>t.kind==="custom"&&(ev.type==="share"?t.cmode==="share":t.cmode==="comment"&&t.kw&&txt.includes(lc(t.kw)))).map(t=>({t,thr:t.kw.length})));
  if(b&&once("x:"+b.t.id+":"+uid+":"+(ev.type==="share"?"s":Math.floor(now/30000)))) fire(b,alVars(ev),"custom") }
 return {out,used} }
/** عنصر الطابور لقاعدة: الدونيشن والكوينز «كتابة فقط» بدون صورة الداعم + أولوية الطابور */
export function alTrigItem(t,vars,base,now,lib){ const money=t.kind==="donation", coins=t.kind==="coins", txt=money||coins;
 let v=vars; if(coins){ v={...vars}; if(v.diamonds&&!v.amount){ v.amount=Number(v.diamonds).toLocaleString("en-US"); v.currency_symbol="🪙"; v.currency="" } }
 const sub=money?(t.show.amount?"{currency_symbol}{amount}":""):coins?(t.show.amount?"{diamonds} كوين":""):t.kind==="likes"?"{total_likes} تكبيسة":t.kind==="gift"||t.kind==="love"?"{gift_count} × {gift_name}":"";
 const cfg={volume:t.mute?0:t.volume,enter:t.enter,exit:t.exit,title:{show:t.kind!=="likes"&&t.show.name},sub:{show:!!sub,text:sub}};
 const prio=Math.min(99,(t.prio||0)*10+(money?Math.min(9,Math.floor(Math.log10(1+(+t.value||0))*2)):coins?Math.min(9,Math.floor(Math.log10(1+(+t.value||0)))):0));
 const sec={donation:"don",coins:"gifts",gift:"gifts",likes:"taps",love:"love"}[t.kind]||"trig", evn={donation:"donation",coins:"gift_value",gift:"gift",likes:"like_total",follow:"follow",sub:"subscribe",love:"love",custom:t.cmode==="share"?"share":"comment"}[t.kind];
 return {id:(base.id||"e"+now)+":trig:"+t.id,ruleId:"trig:"+t.id,alertId:t.alertId,event:evn,sec,level:t.id,vars:v,priority:prio,test:!!base.test,
  over:{volume:t.mute?0:t.volume,sub,cfg,place:{x:t.x,y:t.y,size:t.size},...(t.dur>0?{durationSec:t.dur}:{}),...(t.sound?{sound:t.sound}:{}),...(txt?{hideAv:true,dtx:alDonTxt(t.txt||(lib&&lib.don&&lib.don.txt)),dshow:{name:t.show.name,amount:t.show.amount,msg:money&&t.show.msg}}:{}),...(t.textDelay>0?{textDelay:t.textDelay}:{})}} }
/** تجربة قاعدة: بيانات تجريبية واضحة — لا تدخل الدعم ولا الإحصائيات ولا السبثون ولا عدادات القواعد */
export function alTrigTest(lib,id,now,tv){ const t=(lib&&lib.trig||[]).find(x=>x.id===id); if(!t||!t.alertId) return [];
 const sym=AL_CUR_SYM[t.currency]||t.currency, amt=t.kind==="donation"||t.kind==="coins"?(t.mode==="any"?(t.kind==="coins"?100:5):t.value||1):0;
 const v={display_name:"تجربة — داعم",username:"test_user",platform:t.kind==="donation"?"تجربة":"TikTok"};
 if(t.kind==="donation") Object.assign(v,{amount:alAmt(amt),currency:t.currency,currency_symbol:sym,service:"تجربة",message:"رسالة تجريبية — شكراً على البث 🌟"});
 if(t.kind==="coins") Object.assign(v,{diamonds:String(amt),gift_name:"هدية",gift_count:"1"});
 if(t.kind==="gift"){ const g=t.gifts[0]||{}; Object.assign(v,{gift_name:g.name||"هدية",gift_count:String(Math.max(1,t.count)),...(g.image?{gift_image:g.image}:{})}) }
 if(t.kind==="love") Object.assign(v,{gift_name:"أحبني",gift_count:"1"}); if(t.kind==="likes") Object.assign(v,{total_likes:Number(t.value||1000).toLocaleString("en-US"),goal:String(t.value||1000)});
 if(t.kind==="custom"&&t.cmode==="comment") v.message=t.kw||"تعليق";
 for(const [k,x] of Object.entries(tv||{})) if(typeof x==="string"&&x&&x.length<200&&AL_VARS.includes(k)) v[k]=x;
 const it=alTrigItem(t,v,{id:"test:"+now,test:true},now,lib); return [it] }
/** محاكاة حدث كامل عبر محرك القواعد (للتجربة): حالة منفصلة تماماً عن البث */
export function alTrigSim(lib,ev,now,rates,st){ return alTrigOnEvent(lib,st||{},{...ev,test:true,id:ev.id||"sim:"+now},now,{totalLikes:ev.type==="like"?+ev.total||+ev.count:0},rates).out }
