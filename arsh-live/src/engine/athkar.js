// ====== الأذكار الذكية — B6O6 SMART ATHKAR (المنطق الصافي: النصوص، المدن، التوقيت، مواقيت الصلاة، الجدولة) ======
// - كل ذكر مع مصدره (للمراجعة) — النصوص من الصحيحين والسنن وكتاب «حصن المسلم» والقرآن الكريم، بدون تشكيل كامل لتجنب أخطاء الحركات.
// - التذكيرات (الجمعة/رمضان/الصلاة) مكتوبة كتذكير وليست أحاديث، إلا ما نُقل بلفظه مع مصدره.
// - الجدولة حتمية من الساعة: نفس الذكر يظهر في كل الروابط والمعاينات بنفس اللحظة بدون حالة محفوظة، ولا تنحرف بعد إعادة التحميل.
// - مواقيت الصلاة تُحسب محلياً بالمعادلات الفلكية المعتمدة (طريقة أم القرى وغيرها) مع تصحيح يدوي لكل صلاة.

/* ================= مكتبة الأذكار ================= */
// cat: morning | evening | istighfar | tasbih | tahlil | takbir | salawat | dua | friday | ramadan | general
export const ATH_CATS={
 morning:{ar:"أذكار الصباح",ic:"🌅"}, evening:{ar:"أذكار المساء",ic:"🌇"}, istighfar:{ar:"الاستغفار",ic:"🤲"},
 tasbih:{ar:"التسبيح",ic:"📿"}, tahlil:{ar:"التهليل",ic:"☝️"}, takbir:{ar:"التكبير",ic:"✨"},
 salawat:{ar:"الصلاة على النبي ﷺ",ic:"💚"}, dua:{ar:"أدعية مأثورة",ic:"🕊️"}, general:{ar:"أذكار عامة",ic:"🌙"},
 friday:{ar:"تذكيرات يوم الجمعة",ic:"🕌"}, ramadan:{ar:"تذكيرات رمضان",ic:"🏮"}, custom:{ar:"أذكاري الخاصة",ic:"✍️"}
};
export const ATH_DB=[
 // أذكار الصباح
 {id:"m1",cat:"morning",t:"أصبحنا وأصبح الملك لله، والحمد لله",src:"صحيح مسلم (2723)"},
 {id:"m2",cat:"morning",t:"اللهم بك أصبحنا، وبك أمسينا، وبك نحيا، وبك نموت، وإليك النشور",src:"سنن الترمذي (3391) وأبو داود (5068)"},
 {id:"m3",cat:"morning",t:"أصبحنا على فطرة الإسلام، وعلى كلمة الإخلاص، وعلى دين نبينا محمد ﷺ، وعلى ملة أبينا إبراهيم حنيفاً مسلماً وما كان من المشركين",src:"مسند أحمد (15360)"},
 {id:"m4",cat:"morning",t:"بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم",src:"سنن أبي داود (5088) والترمذي (3388)",note:"ثلاث مرات"},
 {id:"m5",cat:"morning",t:"رضيت بالله رباً، وبالإسلام ديناً، وبمحمد ﷺ نبياً",src:"سنن أبي داود (5072)",note:"ثلاث مرات"},
 {id:"m6",cat:"morning",t:"يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله، ولا تكلني إلى نفسي طرفة عين",src:"السنن الكبرى للنسائي (10405) والحاكم"},
 {id:"m7",cat:"morning",t:"سبحان الله وبحمده",src:"صحيح مسلم (2692)",note:"مئة مرة صباحاً ومساءً"},
 {id:"m8",cat:"morning",t:"اللهم إني أسألك العافية في الدنيا والآخرة",src:"سنن أبي داود (5074) وابن ماجه (3871)"},
 // أذكار المساء
 {id:"e1",cat:"evening",t:"أمسينا وأمسى الملك لله، والحمد لله",src:"صحيح مسلم (2723)"},
 {id:"e2",cat:"evening",t:"اللهم بك أمسينا، وبك أصبحنا، وبك نحيا، وبك نموت، وإليك المصير",src:"سنن الترمذي (3391) وأبو داود (5068)"},
 {id:"e3",cat:"evening",t:"أمسينا على فطرة الإسلام، وعلى كلمة الإخلاص، وعلى دين نبينا محمد ﷺ، وعلى ملة أبينا إبراهيم حنيفاً مسلماً وما كان من المشركين",src:"مسند أحمد (15360)"},
 {id:"e4",cat:"evening",t:"أعوذ بكلمات الله التامات من شر ما خلق",src:"صحيح مسلم (2709)",note:"ثلاث مرات"},
 {id:"e5",cat:"evening",t:"بسم الله الذي لا يضر مع اسمه شيء في الأرض ولا في السماء وهو السميع العليم",src:"سنن أبي داود (5088) والترمذي (3388)",note:"ثلاث مرات"},
 {id:"e6",cat:"evening",t:"رضيت بالله رباً، وبالإسلام ديناً، وبمحمد ﷺ نبياً",src:"سنن أبي داود (5072)",note:"ثلاث مرات"},
 {id:"e7",cat:"evening",t:"يا حي يا قيوم برحمتك أستغيث، أصلح لي شأني كله، ولا تكلني إلى نفسي طرفة عين",src:"السنن الكبرى للنسائي (10405) والحاكم"},
 {id:"e8",cat:"evening",t:"سبحان الله وبحمده",src:"صحيح مسلم (2692)",note:"مئة مرة صباحاً ومساءً"},
 // الاستغفار
 {id:"s1",cat:"istighfar",t:"أستغفر الله وأتوب إليه",src:"صحيح البخاري (6307)"},
 {id:"s2",cat:"istighfar",t:"رب اغفر لي وتب علي إنك أنت التواب الرحيم",src:"سنن أبي داود (1516) والترمذي (3434)"},
 {id:"s3",cat:"istighfar",t:"أستغفر الله",src:"صحيح مسلم (591)"},
 {id:"s4",cat:"istighfar",t:"اللهم أنت ربي لا إله إلا أنت، خلقتني وأنا عبدك، وأنا على عهدك ووعدك ما استطعت، أعوذ بك من شر ما صنعت، أبوء لك بنعمتك علي، وأبوء بذنبي فاغفر لي، فإنه لا يغفر الذنوب إلا أنت",src:"صحيح البخاري (6306) — سيد الاستغفار",long:true},
 // التسبيح
 {id:"t1",cat:"tasbih",t:"سبحان الله وبحمده، سبحان الله العظيم",src:"صحيح البخاري (6406) ومسلم (2694)"},
 {id:"t2",cat:"tasbih",t:"سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر",src:"صحيح مسلم (2137)"},
 {id:"t3",cat:"tasbih",t:"سبحان الله وبحمده عدد خلقه، ورضا نفسه، وزنة عرشه، ومداد كلماته",src:"صحيح مسلم (2726)"},
 {id:"t4",cat:"tasbih",t:"سبحان الله",src:"صحيح مسلم (2137)"},
 {id:"t5",cat:"tasbih",t:"الحمد لله",src:"صحيح مسلم (223)"},
 // التهليل
 {id:"h1",cat:"tahlil",t:"لا إله إلا الله وحده لا شريك له، له الملك وله الحمد، وهو على كل شيء قدير",src:"صحيح البخاري (6403) ومسلم (2691)"},
 {id:"h2",cat:"tahlil",t:"لا إله إلا الله",src:"سنن الترمذي (3383)"},
 {id:"h3",cat:"tahlil",t:"لا حول ولا قوة إلا بالله",src:"صحيح البخاري (4205) ومسلم (2704)"},
 // التكبير
 {id:"k1",cat:"takbir",t:"الله أكبر كبيراً، والحمد لله كثيراً، وسبحان الله بكرة وأصيلاً",src:"صحيح مسلم (601)"},
 {id:"k2",cat:"takbir",t:"الله أكبر",src:"صحيح مسلم (2137)"},
 // الصلاة على النبي ﷺ
 {id:"p1",cat:"salawat",t:"اللهم صل وسلم على نبينا محمد",src:"﴿إن الله وملائكته يصلون على النبي﴾ الأحزاب: 56"},
 {id:"p2",cat:"salawat",t:"اللهم صل على محمد وعلى آل محمد، كما صليت على إبراهيم وعلى آل إبراهيم، إنك حميد مجيد",src:"صحيح البخاري (3370)"},
 {id:"p3",cat:"salawat",t:"اللهم صل على محمد",src:"صحيح مسلم (408)"},
 // الأدعية المأثورة
 {id:"d1",cat:"dua",t:"ربنا آتنا في الدنيا حسنة وفي الآخرة حسنة وقنا عذاب النار",src:"البقرة: 201 — صحيح البخاري (6389)"},
 {id:"d2",cat:"dua",t:"يا مقلب القلوب ثبت قلبي على دينك",src:"سنن الترمذي (2140)"},
 {id:"d3",cat:"dua",t:"اللهم إني أسألك الهدى والتقى والعفاف والغنى",src:"صحيح مسلم (2721)"},
 {id:"d4",cat:"dua",t:"اللهم أعني على ذكرك وشكرك وحسن عبادتك",src:"سنن أبي داود (1522)"},
 {id:"d5",cat:"dua",t:"رب زدني علماً",src:"طه: 114"},
 {id:"d6",cat:"dua",t:"حسبي الله لا إله إلا هو عليه توكلت وهو رب العرش العظيم",src:"التوبة: 129"},
 {id:"d7",cat:"dua",t:"ربنا لا تزغ قلوبنا بعد إذ هديتنا وهب لنا من لدنك رحمة إنك أنت الوهاب",src:"آل عمران: 8"},
 // أذكار عامة
 {id:"g1",cat:"general",t:"سبحان الله وبحمده",src:"صحيح مسلم (2692)"},
 {id:"g2",cat:"general",t:"لا حول ولا قوة إلا بالله",src:"صحيح البخاري (4205) ومسلم (2704)"},
 {id:"g3",cat:"general",t:"أستغفر الله وأتوب إليه",src:"صحيح البخاري (6307)"},
 {id:"g4",cat:"general",t:"سبحان الله، والحمد لله، ولا إله إلا الله، والله أكبر",src:"صحيح مسلم (2137)"},
 {id:"g5",cat:"general",t:"اللهم صل وسلم على نبينا محمد",src:"الأحزاب: 56"},
 {id:"g6",cat:"general",t:"لا إله إلا الله وحده لا شريك له، له الملك وله الحمد، وهو على كل شيء قدير",src:"صحيح البخاري (6403) ومسلم (2691)"},
 // تذكيرات يوم الجمعة (تذكير — وليست نصوص أحاديث إلا ما ذُكر مصدره بلفظه)
 {id:"f1",cat:"friday",t:"أكثِروا من الصلاة على النبي ﷺ في يوم الجمعة",src:"تذكير — «أكثروا علي من الصلاة يوم الجمعة» سنن أبي داود (1047)"},
 {id:"f2",cat:"friday",t:"لا تنسَ قراءة سورة الكهف يوم الجمعة",src:"تذكير — المستدرك للحاكم (3392) والسنن الكبرى للبيهقي"},
 {id:"f3",cat:"friday",t:"في يوم الجمعة ساعة إجابة — أكثِروا من الدعاء",src:"تذكير — صحيح البخاري (935) ومسلم (852)"},
 {id:"f4",cat:"friday",t:"اللهم صل وسلم على نبينا محمد",src:"الأحزاب: 56"},
 {id:"f5",cat:"friday",t:"أستغفر الله وأتوب إليه",src:"صحيح البخاري (6307)"},
 {id:"f6",cat:"friday",t:"جمعة مباركة — لا تنسَ الاغتسال والتبكير إلى صلاة الجمعة",src:"تذكير — صحيح البخاري (877) و(881)"},
 // تذكيرات رمضان
 {id:"r1",cat:"ramadan",t:"اللهم إنك عفو تحب العفو فاعف عني",src:"سنن الترمذي (3513) وابن ماجه (3850)"},
 {id:"r2",cat:"ramadan",t:"ذهب الظمأ وابتلت العروق وثبت الأجر إن شاء الله",src:"سنن أبي داود (2357) — دعاء الإفطار"},
 {id:"r3",cat:"ramadan",t:"من صام رمضان إيماناً واحتساباً غفر له ما تقدم من ذنبه",src:"صحيح البخاري (38) ومسلم (760)"},
 {id:"r4",cat:"ramadan",t:"رمضان شهر القرآن — لا تنسَ وِردك اليومي",src:"تذكير — ﴿شهر رمضان الذي أنزل فيه القرآن﴾ البقرة: 185"},
 {id:"r5",cat:"ramadan",t:"رمضان كريم — تقبّل الله منا ومنكم صالح الأعمال",src:"تهنئة"}
];
export const ATH_BY_ID=Object.fromEntries(ATH_DB.map(x=>[x.id,x]));

/* ================= المدن والمناطق الزمنية ================= */
// [id, الاسم, الدولة, lat, lng, tz, طريقة الحساب الافتراضية]
export const ATH_CITIES=[
 ["riyadh","الرياض","السعودية",24.7136,46.6753,"Asia/Riyadh","umm"],["jeddah","جدة","السعودية",21.4858,39.1925,"Asia/Riyadh","umm"],
 ["makkah","مكة المكرمة","السعودية",21.4225,39.8262,"Asia/Riyadh","umm"],["madinah","المدينة المنورة","السعودية",24.4672,39.6112,"Asia/Riyadh","umm"],
 ["dammam","الدمام","السعودية",26.4207,50.0888,"Asia/Riyadh","umm"],["khobar","الخبر","السعودية",26.2172,50.1971,"Asia/Riyadh","umm"],
 ["dhahran","الظهران","السعودية",26.2361,50.0393,"Asia/Riyadh","umm"],["qatif","القطيف","السعودية",26.5196,50.0115,"Asia/Riyadh","umm"],
 ["jubail","الجبيل","السعودية",27.0174,49.6225,"Asia/Riyadh","umm"],["ahsa","الأحساء","السعودية",25.3830,49.5860,"Asia/Riyadh","umm"],
 ["hafar","حفر الباطن","السعودية",28.4328,45.9708,"Asia/Riyadh","umm"],["taif","الطائف","السعودية",21.2703,40.4158,"Asia/Riyadh","umm"],
 ["yanbu","ينبع","السعودية",24.0895,38.0618,"Asia/Riyadh","umm"],["rabigh","رابغ","السعودية",22.7986,39.0349,"Asia/Riyadh","umm"],
 ["qunfudhah","القنفذة","السعودية",19.1264,41.0789,"Asia/Riyadh","umm"],["buraidah","بريدة","السعودية",26.3260,43.9750,"Asia/Riyadh","umm"],
 ["unaizah","عنيزة","السعودية",26.0844,43.9935,"Asia/Riyadh","umm"],["rass","الرس","السعودية",25.8694,43.4973,"Asia/Riyadh","umm"],
 ["hail","حائل","السعودية",27.5219,41.6907,"Asia/Riyadh","umm"],["tabuk","تبوك","السعودية",28.3838,36.5550,"Asia/Riyadh","umm"],
 ["ula","العلا","السعودية",26.6085,37.9232,"Asia/Riyadh","umm"],["sakaka","سكاكا","السعودية",29.9697,40.2064,"Asia/Riyadh","umm"],
 ["arar","عرعر","السعودية",30.9753,41.0381,"Asia/Riyadh","umm"],["qurayyat","القريات","السعودية",31.3317,37.3428,"Asia/Riyadh","umm"],
 ["abha","أبها","السعودية",18.2164,42.5053,"Asia/Riyadh","umm"],["khamis","خميس مشيط","السعودية",18.3000,42.7333,"Asia/Riyadh","umm"],
 ["bisha","بيشة","السعودية",20.0005,42.6052,"Asia/Riyadh","umm"],["baha","الباحة","السعودية",20.0129,41.4677,"Asia/Riyadh","umm"],
 ["jazan","جازان","السعودية",16.8892,42.5511,"Asia/Riyadh","umm"],["najran","نجران","السعودية",17.4924,44.1277,"Asia/Riyadh","umm"],
 ["sharurah","شرورة","السعودية",17.4667,47.1167,"Asia/Riyadh","umm"],["kharj","الخرج","السعودية",24.1556,47.3346,"Asia/Riyadh","umm"],
 ["majmaah","المجمعة","السعودية",25.9043,45.3456,"Asia/Riyadh","umm"],["dawadmi","الدوادمي","السعودية",24.5077,44.3924,"Asia/Riyadh","umm"],
 ["wadi","وادي الدواسر","السعودية",20.4667,44.7833,"Asia/Riyadh","umm"],
 ["kuwait","الكويت","الكويت",29.3759,47.9774,"Asia/Kuwait","kuwait"],["dubai","دبي","الإمارات",25.2048,55.2708,"Asia/Dubai","dubai"],
 ["abudhabi","أبوظبي","الإمارات",24.4539,54.3773,"Asia/Dubai","dubai"],["sharjah","الشارقة","الإمارات",25.3463,55.4209,"Asia/Dubai","dubai"],
 ["alain","العين","الإمارات",24.2075,55.7447,"Asia/Dubai","dubai"],["doha","الدوحة","قطر",25.2854,51.5310,"Asia/Qatar","qatar"],
 ["manama","المنامة","البحرين",26.2285,50.5860,"Asia/Bahrain","gulf"],["muscat","مسقط","عُمان",23.5880,58.3829,"Asia/Muscat","gulf"],
 ["salalah","صلالة","عُمان",17.0151,54.0924,"Asia/Muscat","gulf"],
 ["cairo","القاهرة","مصر",30.0444,31.2357,"Africa/Cairo","egypt"],["alex","الإسكندرية","مصر",31.2001,29.9187,"Africa/Cairo","egypt"],
 ["amman","عمّان","الأردن",31.9454,35.9284,"Asia/Amman","jordan"],["quds","القدس","فلسطين",31.7683,35.2137,"Asia/Jerusalem","jordan"],
 ["baghdad","بغداد","العراق",33.3152,44.3661,"Asia/Baghdad","mwl"],["basra","البصرة","العراق",30.5085,47.7804,"Asia/Baghdad","mwl"],
 ["damascus","دمشق","سوريا",33.5138,36.2765,"Asia/Damascus","mwl"],["beirut","بيروت","لبنان",33.8938,35.5018,"Asia/Beirut","mwl"],
 ["sanaa","صنعاء","اليمن",15.3694,44.1910,"Asia/Aden","mwl"],["aden","عدن","اليمن",12.7855,45.0187,"Asia/Aden","mwl"],
 ["khartoum","الخرطوم","السودان",15.5007,32.5599,"Africa/Khartoum","egypt"],["tripoli","طرابلس","ليبيا",32.8872,13.1913,"Africa/Tripoli","egypt"],
 ["tunis","تونس","تونس",36.8065,10.1815,"Africa/Tunis","tunisia"],["algiers","الجزائر","الجزائر",36.7538,3.0588,"Africa/Algiers","algeria"],
 ["rabat","الرباط","المغرب",34.0209,-6.8416,"Africa/Casablanca","morocco"],["casa","الدار البيضاء","المغرب",33.5731,-7.5898,"Africa/Casablanca","morocco"],
 ["nouakchott","نواكشوط","موريتانيا",18.0735,-15.9582,"Africa/Nouakchott","mwl"],
 ["istanbul","إسطنبول","تركيا",41.0082,28.9784,"Europe/Istanbul","turkey"],["london","لندن","بريطانيا",51.5074,-0.1278,"Europe/London","mwl"],
 ["paris","باريس","فرنسا",48.8566,2.3522,"Europe/Paris","uoif"],["berlin","برلين","ألمانيا",52.5200,13.4050,"Europe/Berlin","mwl"],
 ["stockholm","ستوكهولم","السويد",59.3293,18.0686,"Europe/Stockholm","mwl"],["newyork","نيويورك","أمريكا",40.7128,-74.0060,"America/New_York","isna"],
 ["la","لوس أنجلوس","أمريكا",34.0522,-118.2437,"America/Los_Angeles","isna"],["toronto","تورونتو","كندا",43.6532,-79.3832,"America/Toronto","isna"],
 ["karachi","كراتشي","باكستان",24.8607,67.0011,"Asia/Karachi","karachi"],["kl","كوالالمبور","ماليزيا",3.1390,101.6869,"Asia/Kuala_Lumpur","singapore"],
 ["jakarta","جاكرتا","إندونيسيا",-6.2088,106.8456,"Asia/Jakarta","singapore"],["sydney","سيدني","أستراليا",-33.8688,151.2093,"Australia/Sydney","mwl"]
];
export const ATH_CITY=Object.fromEntries(ATH_CITIES.map(c=>[c[0],{id:c[0],ar:c[1],country:c[2],lat:c[3],lng:c[4],tz:c[5],method:c[6]}]));

/* ================= طرق حساب مواقيت الصلاة ================= */
// fajr/isha = زاوية انخفاض الشمس بالدرجات، أو ishaMin = دقائق بعد المغرب
export const ATH_METHODS={
 umm:{ar:"أم القرى (السعودية)",fajr:18.5,ishaMin:90,ramadanIshaMin:120},
 mwl:{ar:"رابطة العالم الإسلامي",fajr:18,isha:17},
 egypt:{ar:"الهيئة المصرية العامة للمساحة",fajr:19.5,isha:17.5},
 kuwait:{ar:"الكويت",fajr:18,isha:17.5},
 qatar:{ar:"قطر",fajr:18,ishaMin:90},
 dubai:{ar:"الإمارات (الهيئة العامة للشؤون الإسلامية)",fajr:18.2,isha:18.2},
 gulf:{ar:"دول الخليج",fajr:19.5,ishaMin:90},
 jordan:{ar:"الأردن",fajr:18,isha:18},
 turkey:{ar:"تركيا (رئاسة الشؤون الدينية)",fajr:18,isha:17},
 morocco:{ar:"المغرب",fajr:19,isha:17},
 algeria:{ar:"الجزائر",fajr:18,isha:17},
 tunisia:{ar:"تونس",fajr:18,isha:18},
 karachi:{ar:"جامعة العلوم الإسلامية بكراتشي",fajr:18,isha:18},
 isna:{ar:"أمريكا الشمالية (ISNA)",fajr:15,isha:15},
 uoif:{ar:"فرنسا (UOIF)",fajr:12,isha:12},
 singapore:{ar:"سنغافورة وماليزيا وإندونيسيا",fajr:20,isha:18}
};
export const ATH_PRAYERS=[["fajr","الفجر"],["dhuhr","الظهر"],["asr","العصر"],["maghrib","المغرب"],["isha","العشاء"]];
export const ATH_PRAYER_AR=Object.fromEntries(ATH_PRAYERS);

/* ================= التوقيت المحلي (المنطقة الزمنية IANA — يدعم التوقيت الصيفي) ================= */
const ATH_DTF={};
function athDtf(tz){ if(ATH_DTF[tz]) return ATH_DTF[tz]; try{ ATH_DTF[tz]=new Intl.DateTimeFormat("en-US",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric",second:"numeric",weekday:"short"}) }catch(e){ ATH_DTF[tz]=null } return ATH_DTF[tz] }
const ATH_WD={Sun:0,Mon:1,Tue:2,Wed:3,Thu:4,Fri:5,Sat:6};
/** أجزاء الوقت المحلي في منطقة زمنية: {y,mo,d,h,mi,s,wd} — wd: 0=الأحد … 5=الجمعة */
export function athLocal(ms,tz){ const f=athDtf(tz||"Asia/Riyadh"); if(!f){ const x=new Date(ms); return {y:x.getFullYear(),mo:x.getMonth()+1,d:x.getDate(),h:x.getHours(),mi:x.getMinutes(),s:x.getSeconds(),wd:x.getDay()} }
 const p={}; for(const it of f.formatToParts(new Date(ms))) p[it.type]=it.value; return {y:+p.year,mo:+p.month,d:+p.day,h:(+p.hour)%24,mi:+p.minute,s:+p.second,wd:ATH_WD[p.weekday]??0} }
/** فرق المنطقة الزمنية عن UTC بالدقائق في لحظة معيّنة */
export function athTzOffset(ms,tz){ const a=athLocal(ms,tz); return Math.round((Date.UTC(a.y,a.mo-1,a.d,a.h,a.mi,a.s)-Math.floor(ms/1000)*1000)/60000) }
/** لحظة (ms) لبداية يوم محلي + ساعات عشرية */
function athLocalToMs(y,mo,d,hours,tz){ const guess=Date.UTC(y,mo-1,d)+hours*3600e3; const off=athTzOffset(guess,tz); let ms=guess-off*60e3; const off2=athTzOffset(ms,tz); if(off2!==off) ms=guess-off2*60e3; return ms }

/* ================= حساب مواقيت الصلاة (المعادلات الفلكية القياسية) ================= */
const ATH_RAD=Math.PI/180, ath_dsin=d=>Math.sin(d*ATH_RAD), ath_dcos=d=>Math.cos(d*ATH_RAD), ath_dtan=d=>Math.tan(d*ATH_RAD),
 ath_darcsin=x=>Math.asin(x)/ATH_RAD, ath_darccos=x=>Math.acos(x)/ATH_RAD, ath_darctan2=(y,x)=>Math.atan2(y,x)/ATH_RAD, ath_darccot=x=>Math.atan(1/x)/ATH_RAD,
 athFix=(a,b)=>{ a=a-b*Math.floor(a/b); return a<0?a+b:a };
function athJulian(y,m,d){ if(m<=2){ y-=1; m+=12 } const A=Math.floor(y/100), B=2-A+Math.floor(A/4); return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5 }
function athSunPos(jd){ const D=jd-2451545.0, g=athFix(357.529+0.98560028*D,360), q=athFix(280.459+0.98564736*D,360), L=athFix(q+1.915*ath_dsin(g)+0.020*ath_dsin(2*g),360), e=23.439-0.00000036*D;
 const RA=ath_darctan2(ath_dcos(e)*ath_dsin(L),ath_dcos(L))/15, eqt=q/15-athFix(RA,24), decl=ath_darcsin(ath_dsin(e)*ath_dsin(L)); return {decl,eqt} }
/**
 * مواقيت يوم محلي: يرجع لحظات ms لكل وقت {fajr,sunrise,dhuhr,asr,maghrib,isha}
 * o = {lat,lng,tz,method,asr:"std"|"hanafi",ramadan,adj:{fajr:+min,…}}
 */
export function athPrayerTimes(y,mo,d,o){ const M=ATH_METHODS[o.method]||ATH_METHODS.umm, lat=+o.lat, lng=+o.lng, tz=o.tz||"Asia/Riyadh";
 const noonMs=athLocalToMs(y,mo,d,12,tz), tzH=athTzOffset(noonMs,tz)/60, jd0=athJulian(y,mo,d)-lng/(15*24);
 const at=(t)=>athSunPos(jd0+t/24);
 const mid=(t)=>athFix(12-at(t).eqt,24);
 const angleT=(angle,t,ccw)=>{ const s=at(t), noon=mid(t); const c=(-ath_dsin(angle)-ath_dsin(s.decl)*ath_dsin(lat))/(ath_dcos(s.decl)*ath_dcos(lat)); if(c<-1||c>1) return NaN; const T=ath_darccos(c)/15; return noon+(ccw?-T:T) };
 const asrT=(f,t)=>{ const s=at(t); return angleT(-ath_darccot(f+ath_dtan(Math.abs(lat-s.decl))),t) };
 // تقريب أولي ثم تكرار لتحسين الدقة
 let T={fajr:5,sunrise:6,dhuhr:12,asr:13,sunset:18,isha:18};
 for(let k=0;k<2;k++){ const p={}; for(const n in T) p[n]=T[n]/24;
  T={fajr:angleT(M.fajr,p.fajr*24,true),sunrise:angleT(0.833,p.sunrise*24,true),dhuhr:mid(p.dhuhr*24),asr:asrT(o.asr==="hanafi"?2:1,p.asr*24),sunset:angleT(0.833,p.sunset*24),isha:M.ishaMin?NaN:angleT(M.isha,p.isha*24)} }
 // خطوط العرض العالية: إذا تعذّر الفجر/العشاء نستخدم نسبة الليل (طريقة الزاوية)
 const night=athFix(T.sunrise-T.sunset,24);
 if(isNaN(T.fajr)||athFix(T.sunrise-T.fajr,24)>(M.fajr/60)*night) T.fajr=T.sunrise-(M.fajr/60)*night;
 if(M.ishaMin){ T.isha=T.sunset+((o.ramadan&&M.ramadanIshaMin)?M.ramadanIshaMin:M.ishaMin)/60 }
 else if(isNaN(T.isha)||athFix(T.isha-T.sunset,24)>(M.isha/60)*night) T.isha=T.sunset+(M.isha/60)*night;
 const tzFix=tzH-lng/15; const adj=o.adj||{};
 // احتياط معتاد في التقاويم: +1 دقيقة للظهر والمغرب (مثل جداول أم القرى)
 const base={fajr:T.fajr,sunrise:T.sunrise,dhuhr:T.dhuhr+1/60,asr:T.asr,maghrib:T.sunset+1/60,isha:T.isha+(M.ishaMin?1/60:0)};
 const out={}; for(const k in base){ const h=base[k]+tzFix+(+adj[k]||0)/60; out[k]=Math.round((Date.UTC(y,mo-1,d)+h*3600e3-tzH*3600e3)/60000)*60000 }
 return out }
/** مواقيت اليوم الحالي في المدينة المحددة (مع الكاش لكل يوم) */
const ATH_PT_CACHE=new Map();
export function athTodayTimes(now,c){ const loc=athLoc(c); if(!loc) return null; const a=athLocal(now,loc.tz); const ram=athIsRamadan(now,loc.tz);
 const key=[a.y,a.mo,a.d,loc.lat,loc.lng,loc.tz,c.athMethod||loc.method,c.athAsr||"std",ram?1:0,JSON.stringify(c.athAdj||{})].join("|");
 let v=ATH_PT_CACHE.get(key); if(!v){ v=athPrayerTimes(a.y,a.mo,a.d,{lat:loc.lat,lng:loc.lng,tz:loc.tz,method:c.athMethod||loc.method,asr:c.athAsr,ramadan:ram,adj:c.athAdj}); if(ATH_PT_CACHE.size>40) ATH_PT_CACHE.clear(); ATH_PT_CACHE.set(key,v) } return v }

/* ================= الهجري: رمضان ================= */

function athHijriFmt(tz){ try{ return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura",{timeZone:tz,day:"numeric",month:"numeric",year:"numeric"}) }catch(e){ return null } }
/** الشهر الهجري (أم القرى) — مع حساب جدولي احتياطي */
export function athHijri(ms,tz){ try{ const f=athHijriFmt(tz||"Asia/Riyadh"); if(f){ const p={}; for(const it of f.formatToParts(new Date(ms))) p[it.type]=it.value; if(+p.month) return {d:+p.day,m:+p.month,y:parseInt(p.year)} } }catch(e){}
 const jd=Math.floor(ms/86400e3)+2440588, l0=jd-1948440+10632, n=Math.floor((l0-1)/10631), l1=l0-10631*n+354, j=Math.floor((10985-l1)/5316)*Math.floor(50*l1/17719)+Math.floor(l1/5670)*Math.floor(43*l1/15238), l2=l1-Math.floor((30-j)/15)*Math.floor(17719*j/50)-Math.floor(j/16)*Math.floor(15238*j/43)+29, m=Math.floor(24*l2/709);
 return {d:l2-Math.floor(709*m/24),m,y:30*n+j-30} }
export function athIsRamadan(ms,tz){ return athHijri(ms,tz).m===9 }

/* ================= الإعدادات الافتراضية ================= */
export const ATH_EVERY=[[30,"كل 30 ثانية"],[60,"كل دقيقة"],[180,"كل 3 دقائق"],[300,"كل 5 دقائق"],[600,"كل 10 دقائق"],[900,"كل 15 دقيقة"],[1800,"كل 30 دقيقة"],[3600,"كل ساعة"]];
export const ATH_ANIMS={fade:"ظهور واختفاء تدريجي",type:"كتابة النص حرفياً",right:"دخول من اليمين",left:"دخول من اليسار",up:"ظهور من الأسفل",glow:"إضاءة هادئة",cinema:"تحريك سينمائي بسيط",none:"بدون مؤثرات"};
export const ATH_DEFAULTS={athOn:true,athDesign:"goldLux",athAnim:"fade",athEvery:300,athHold:10,athFadeIn:1.2,athFadeOut:1.6,athSpeed:1,
 athCity:"riyadh",athLat:24.7136,athLng:46.6753,athTz:"Asia/Riyadh",athMethod:"",athAsr:"std",athAdj:{},
 athCats:{morning:true,evening:true,istighfar:true,tasbih:true,tahlil:true,takbir:true,salawat:true,dua:true,general:true,friday:true,ramadan:true,custom:true},
 athOff:[],athOrder:"random",athNoRepeat:true,athCustom:[],athSets:[],athMorningIds:[],athEveningIds:[],
 athTimed:true,athMorningFrom:"fajr",athEveningFrom:"asr",athFriday:true,athFridayEve:false,athRamadan:true,
 athPrayer:false,athPrayerPre:0,athPrayerHold:60,athPrayerList:{fajr:true,dhuhr:true,asr:true,maghrib:true,isha:true},
 athSound:false,athSoundKind:"chime",athSoundVol:.35,athSoundIds:[],athSoundFrom:"00:00",athSoundTo:"23:59",athSoundClips:{},
 athFont:"",athFs:1,athColor:"",athStroke:"",athStrokeW:-1,athShadow:-1,athGlow:-1,athOpacity:1,athAlign:"center",
 athWordGap:0,athLetterGap:0,athBg:"design",athBgColor:"#000000",athBgA:.45,athOrn:true,athLines:"multi",athShowSrc:false,athShowCat:false,athTest:0};

/** موقع صانع المحتوى (مدينة من القائمة أو مخصص) */
export function athLoc(c){ if(!c) return null; if(c.athCity&&c.athCity!=="custom"&&ATH_CITY[c.athCity]) return ATH_CITY[c.athCity];
 const lat=+c.athLat, lng=+c.athLng; if(!isFinite(lat)||!isFinite(lng)) return null; return {id:"custom",ar:c.athCityName||"موقع مخصص",country:"",lat,lng,tz:c.athTz||"Asia/Riyadh",method:c.athMethod||"mwl"} }

/* ================= سياق اللحظة: الفترة + الجمعة + رمضان + الصلاة ================= */
const athHm=(s)=>{ const m=/^(\d{1,2}):(\d{2})$/.exec(String(s||"")); return m?(+m[1])*60+(+m[2]):null };
/**
 * ctx = {period:"morning"|"evening"|"day", friday, ramadan, times, local, prayer:{kind:"now"|"pre",id,at}|null}
 */
export function athContext(now,c){ const loc=athLoc(c)||ATH_CITY.riyadh, a=athLocal(now,loc.tz), mins=a.h*60+a.mi, times=athTodayTimes(now,c);
 let period="day";
 if(c.athTimed!==false){
  if(times){ const mFrom=c.athMorningFrom==="sunrise"?times.sunrise:times.fajr, mTo=times.dhuhr, eFrom=c.athEveningFrom==="maghrib"?times.maghrib:times.asr, eTo=times.isha+60*60e3;
   if(now>=mFrom&&now<mTo) period="morning"; else if(now>=eFrom&&now<eTo) period="evening" }
  else { if(mins>=240&&mins<660) period="morning"; else if(mins>=900&&mins<1200) period="evening" } }
 // الجمعة حسب المنطقة الزمنية (اختياري: من مغرب الخميس)
 let friday=a.wd===5; if(!friday&&c.athFridayEve&&a.wd===4&&times&&now>=times.maghrib) friday=true;
 const ramadan=athIsRamadan(now,loc.tz);
 // تنبيه الصلاة: عند دخول الوقت (لمدة athPrayerHold ثانية) أو قبله بـ athPrayerPre دقيقة
 let prayer=null;
 if(c.athPrayer&&times){ const list=c.athPrayerList||{}, hold=(+c.athPrayerHold||60)*1000, pre=(+c.athPrayerPre||0)*60e3;
  for(const [id] of ATH_PRAYERS){ if(list[id]===false) continue; const t=times[id];
   if(now>=t&&now<t+hold){ prayer={kind:"now",id,at:t}; break }
   if(pre&&now>=t-pre&&now<t-pre+Math.min(hold,pre)){ prayer={kind:"pre",id,at:t,mins:Math.round((t-now)/60e3)}; break } } }
 return {period,friday,ramadan,times,local:a,loc,prayer} }

/** كل الأذكار المتاحة (المكتبة + المخصصة) */
export function athAll(c){ return ATH_DB.concat((c.athCustom||[]).filter(x=>x&&x.t).map((x,i)=>({id:x.id||("c"+i),cat:"custom",t:String(x.t).slice(0,240),src:x.src||"ذكر مخصص"}))) }

/** قائمتان لهذه اللحظة: a = أولوية الفترة (الصباح/المساء/الجمعة) — b = البقية. نصوص فريدة بدون تكرار */
export function athPools(c,ctx){ const cats=c.athCats||ATH_DEFAULTS.athCats, off=new Set(c.athOff||[]), all=athAll(c);
 const ok=(x)=>!off.has(x.id)&&cats[x.cat]!==false;
 const pick=(cat,ids)=>{ let L=all.filter(x=>x.cat===cat&&ok(x)); if(ids&&ids.length){ const s=new Set(ids); const L2=all.filter(x=>s.has(x.id)&&!off.has(x.id)); if(L2.length) L=L2 } return L };
 let A=[], B=all.filter(x=>!["morning","evening","friday","ramadan"].includes(x.cat)&&ok(x));
 if(ctx.friday&&c.athFriday!==false&&cats.friday!==false) A=A.concat(pick("friday"));
 if(ctx.period==="morning"&&cats.morning!==false) A=A.concat(pick("morning",c.athMorningIds));
 else if(ctx.period==="evening"&&cats.evening!==false) A=A.concat(pick("evening",c.athEveningIds));
 if(ctx.ramadan&&c.athRamadan!==false&&cats.ramadan!==false) B=B.concat(pick("ramadan"));
 const seen=new Set(), uniq=(L)=>L.filter(x=>{ const k=x.t.replace(/\s+/g," ").trim(); if(seen.has(k)) return false; seen.add(k); return true });
 A=uniq(A); B=uniq(B);
 if(!A.length&&!B.length) B=uniq(all.filter(x=>ok(x)&&!["friday","ramadan","morning","evening"].includes(x.cat)));
 if(!A.length&&!B.length) B=[ATH_BY_ID.g1];
 return {a:A,b:B} }
/** قائمة مسطّحة (للعرض في اللوحة والاختبارات) */
export function athPool(c,ctx){ const P=athPools(c,ctx); return P.a.concat(P.b) }

/* ================= الجدولة الحتمية ================= */
function athHash(n){ n=(n^61)^(n>>>16); n=n+(n<<3); n=n^(n>>>4); n=Math.imul(n,0x27d4eb2d); n=n^(n>>>15); return n>>>0 }
function athShuf(L,seed,c){ const r=L.slice(); if(c.athOrder==="seq") return r; for(let i=r.length-1;i>0;i--){ const j=athHash((seed*31+i)>>>0)%(i+1); const t=r[i]; r[i]=r[j]; r[j]=t } return r }
/** دورة رقم b: الأولوية تتناوب مع البقية (أ، ب، أ، ب…) — كل نص مرة واحدة على الأقل لكل دورة */
function athBlock(P,b,c){ const a=athShuf(P.a,b*2+1,c), o=athShuf(P.b,b*2+2,c); if(!a.length) return o; if(!o.length) return a;
 const n=Math.max(a.length,o.length), out=[]; for(let i=0;i<n;i++){ out.push(a[i%a.length]); out.push(o[i%o.length]) } return out }
const ATH_BLK=new Map();
/** الذكر رقم K (حتمي) — بدون تكرار نفس النص مباشرة حتى عند حدود الدورات */
export function athPickAt(K,P,c){ const key=(x)=>x.t; const get=(b)=>{ const id=b+"|"+c.athOrder+"|"+P.a.map(key).join("¦")+"‖"+P.b.map(key).join("¦"); let v=ATH_BLK.get(id); if(!v){ v=athBlock(P,b,c); if(ATH_BLK.size>64) ATH_BLK.clear(); ATH_BLK.set(id,v) } return v };
 const L0=get(0).length||1, b=Math.floor(K/L0), i=((K%L0)+L0)%L0, blk=get(b).slice();
 if(c.athNoRepeat!==false&&blk.length>1){ const prevBlk=get(b-1), last=prevBlk[prevBlk.length-1]; if(last&&blk[0].t===last.t){ const j=blk.findIndex((x,k)=>k>0&&x.t!==last.t&&(k+1>=blk.length||blk[k+1].t!==blk[0].t)&&blk[k-1].t!==blk[0].t); if(j>0){ const t=blk[0]; blk[0]=blk[j]; blk[j]=t } } }
 return blk[i] }
/** للتوافق: فهرس بسيط (لمعاينات اللوحة) */
export function athIndex(k,n,c){ if(n<=1) return 0; if(c.athOrder==="seq") return ((k%n)+n)%n; return athHash(k*2654435761>>>0)%n }
/** ذكر الدورة — مع مقارنة بما ظهر فعلاً في الدورة السابقة (حتى عند تغيّر الفترة أو منتصف الليل) — مخزّن لكل دورة */
const ATH_CYC=new Map();
function athCycleItem(start,every,c,ctx,P,k){ const sig=start+"|"+every+"|"+JSON.stringify([c.athOrder,c.athNoRepeat,c.athOff,c.athCats,c.athCustom,c.athCity,c.athTz,c.athFriday,c.athFridayEve,c.athRamadan,c.athTimed,c.athMorningFrom,c.athEveningFrom,c.athMethod,c.athAdj]);
 const hit=ATH_CYC.get(sig); if(hit) return hit; const K=k+(ctx.local.y*400+ctx.local.mo*32+ctx.local.d)*2000; let item=athPickAt(K,P,c);
 if(c.athNoRepeat!==false){ const pc=athContext(start-every/2,c), pd=athLocalToMs(pc.local.y,pc.local.mo,pc.local.d,0,pc.loc.tz), pk=Math.floor((start-every/2-pd)/every);
  const prev=athPickAt(pk+(pc.local.y*400+pc.local.mo*32+pc.local.d)*2000,athPools(c,pc),c);
  for(let n=1;n<12&&prev&&item.t===prev.t;n++) item=athPickAt(K+n*7919,P,c) }
 if(ATH_CYC.size>400) ATH_CYC.clear(); ATH_CYC.set(sig,item); return item }
/**
 * حالة العرض الآن: {show, item, k, start, end, prayer, ctx}
 * - كل athEvery ثانية يظهر ذكر لمدة athHold ثانية (يبدأ العدّ من منتصف الليل المحلي — ثابت لكل الروابط)
 * - athTest: تجربة فورية من لوحة التحكم
 */
const ATH_ST=new WeakMap();
export function athState(now,c){ const sec=Math.floor(now/1000), m=ATH_ST.get(c); if(m&&m.sec===sec&&m.test===c.athTest) return m.v; const v=athStateRaw(now,c); ATH_ST.set(c,{sec,test:c.athTest,v}); return v }
function athStateRaw(now,c){ const ctx=athContext(now,c);
 if(c.athOn===false&&!(c.athTest&&now-c.athTest<(+c.athHold||10)*1000+3000)) return {show:false,ctx};
 if(ctx.prayer){ const p=ctx.prayer, txt=p.kind==="now"?`حان الآن وقت صلاة ${ATH_PRAYER_AR[p.id]}`:`بقي ${p.mins} ${p.mins>10?"دقيقة":"دقائق"} على صلاة ${ATH_PRAYER_AR[p.id]}`;
  return {show:true,prayer:p,item:{id:"pr_"+p.kind+"_"+p.id,cat:"prayer",t:txt,src:"مواقيت الصلاة"},k:"pr"+p.at+p.kind,start:p.kind==="now"?p.at:p.at-(+c.athPrayerPre||0)*60e3,end:(p.kind==="now"?p.at:p.at-(+c.athPrayerPre||0)*60e3)+(+c.athPrayerHold||60)*1000,ctx} }
 const every=Math.max(10,+c.athEvery||300)*1000, hold=Math.min(every-1000,Math.max(3,+c.athHold||10)*1000);
 const P=athPools(c,ctx);
 if(c.athTest&&now>=c.athTest&&now<c.athTest+hold){ const k=Math.floor(c.athTest/1000); const item=athPickAt(k,P,c); return {show:true,item,k:"t"+k,start:c.athTest,end:c.athTest+hold,ctx,test:true} }
 const dayStart=athLocalToMs(ctx.local.y,ctx.local.mo,ctx.local.d,0,ctx.loc.tz), k=Math.floor((now-dayStart)/every), start=dayStart+k*every;
 const item=athCycleItem(start,every,c,ctx,P,k);
 return {show:now<start+hold,item,k:ctx.local.d+":"+k,start,end:start+hold,next:start+every,ctx} }

/* ================= الأوضاع الجاهزة ================= */
const ATH_ALL_ON={morning:true,evening:true,istighfar:true,tasbih:true,tahlil:true,takbir:true,salawat:true,dua:true,general:true,friday:true,ramadan:true,custom:true};
export const ATH_PRESETS=[
 {id:"daily",ar:"الأذكار اليومية",ic:"📿",desc:"تسبيح واستغفار وتهليل وصلاة على النبي ﷺ طوال اليوم — كل 5 دقائق لمدة 10 ثوانٍ",p:{athOn:true,athTimed:false,athCats:{...ATH_ALL_ON,morning:false,evening:false},athEvery:300,athHold:10,athAnim:"fade"}},
 {id:"me",ar:"أذكار الصباح والمساء",ic:"🌅",desc:"أذكار الصباح من الفجر للظهر، وأذكار المساء من العصر للعشاء، وأذكار عامة بقية اليوم",p:{athOn:true,athTimed:true,athCats:{...ATH_ALL_ON},athEvery:180,athHold:12,athAnim:"fade"}},
 {id:"friday",ar:"وضع يوم الجمعة",ic:"🕌",desc:"يوم الجمعة: الصلاة على النبي ﷺ وسورة الكهف والدعاء والاستغفار — من مغرب الخميس",p:{athOn:true,athFriday:true,athFridayEve:true,athDesign:"friday",athEvery:300,athHold:12}},
 {id:"ramadan",ar:"وضع رمضان",ic:"🏮",desc:"تذكيرات رمضان ودعاء الإفطار مع الأذكار — يتفعل تلقائياً في شهر رمضان",p:{athOn:true,athRamadan:true,athDesign:"ramadan",athEvery:300,athHold:12}},
 {id:"prayer",ar:"التذكير بالصلاة",ic:"🕋",desc:"تنبيه أنيق عند دخول وقت كل صلاة، وتذكير قبلها بعشر دقائق",p:{athPrayer:true,athPrayerPre:10,athPrayerHold:60}},
 {id:"calm",ar:"الوضع الهادئ",ic:"🍃",desc:"ذكر كل 10 دقائق لمدة 8 ثوانٍ، ظهور ناعم بدون زخارف وخط أبيض شفاف",p:{athOn:true,athEvery:600,athHold:8,athAnim:"fade",athDesign:"whiteGlass",athOrn:false,athFadeIn:2,athFadeOut:2.4}},
 {id:"custom",ar:"الوضع المخصص",ic:"✍️",desc:"أذكارك الخاصة فقط بالترتيب الذي تحدده",p:{athOn:true,athOrder:"seq",athCats:{morning:false,evening:false,istighfar:false,tasbih:false,tahlil:false,takbir:false,salawat:false,dua:false,general:false,friday:false,ramadan:false,custom:true}}}
];

/** نص قصير يصف الإعدادات (للمعاينة قبل تفعيل وضع جاهز) */
export function athSummary(c){ const loc=athLoc(c), ev=ATH_EVERY.find(x=>x[0]===+c.athEvery);
 const cats=Object.entries(c.athCats||{}).filter(([,v])=>v).map(([k])=>ATH_CATS[k]&&ATH_CATS[k].ar).filter(Boolean);
 return [`التوقيت: ${loc?loc.ar:"—"}${loc&&loc.country?" · "+loc.country:""}`,`الظهور: ${ev?ev[1]:"كل "+c.athEvery+" ثانية"} لمدة ${c.athHold} ثوانٍ`,`الأنواع: ${cats.join("، ")||"—"}`,
  `الصباح والمساء: ${c.athTimed!==false?"حسب مواقيت الصلاة":"معطّل"}`,`يوم الجمعة: ${c.athFriday!==false?(c.athFridayEve?"من مغرب الخميس":"مفعّل"):"معطّل"}`,`رمضان: ${c.athRamadan!==false?"تلقائي":"معطّل"}`,
  `التذكير بالصلاة: ${c.athPrayer?("مفعّل"+(+c.athPrayerPre?` + قبلها بـ ${c.athPrayerPre} دقائق`:"")):"معطّل"}`,`الصوت: ${c.athSound?"مفعّل":"مغلق"}`] }

/** هل يُشغّل الصوت لهذا الذكر الآن؟ */
export function athSoundFor(c,item,now){ if(!c.athSound||!item) return false; const ids=c.athSoundIds||[]; if(ids.length&&!ids.includes(item.id)&&item.cat!=="prayer") return false;
 const loc=athLoc(c)||ATH_CITY.riyadh, a=athLocal(now,loc.tz), m=a.h*60+a.mi, f=athHm(c.athSoundFrom), t=athHm(c.athSoundTo); if(f==null||t==null) return true; return f<=t?(m>=f&&m<=t):(m>=f||m<=t) }
