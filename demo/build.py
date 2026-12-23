# يبني demo/index.html من: القالب + أنماط المشروع + محركات المشروع (مصدر واحد للكود) + كود اللوحة
import re, pathlib
root=pathlib.Path(__file__).resolve().parent; src=root.parent/'arsh-live'/'src'
eng=''
for f in ['defs','audioctl','leaderboard','clock','hotkeys','donations','latest','tops','poststats','events','chatnorm','platforms','notify','plans','battle','giftstreak','chatmod','livestats','session','duration','room','bio','socials','lb','lb_bars','lb_art','lb_ref','lb_top3','bots','chat','music','actions','followers','view','lbview','rbmotion','rb50','rboard','vgoal','vgoal80','vgoal_ref','botview','fcview','duration11','durview','statsview','fc_designs','leview','le5','le_nature','le_royal','le_space','le_fire','le_kit','le_crystal','le_gaming','le_saudi','le_b6o6','le_x','qr','brand','fachars','faview','alerts','sounds','alertview','soundview','layoutshare','dtext','dcard','chatview','musicview','battleview','actview','rotator','athkar','athview','livebardefs','livebar','udefont','svefx','tt13','studio14','recap20','subtimer','timerlib','wow','kit','rank','avframes','rank60','lux7','rank7','colorkit','mirror','designreg','rotrules','dgoalcore','dgoal24','shield','parts','tts','ttsplay','designclean']:
    t=(src/'engine'/f'{f}.js').read_text(encoding='utf-8')
    t=re.sub(r'^import .*?;\s*$','',t,flags=re.M)
    t=re.sub(r'^export (?=const|function|class|let|async function)','',t,flags=re.M)
    eng+=f'\n/* ---- engine/{f}.js ---- */\n'+t
tpl=(root/'template.html').read_text(encoding='utf-8')
head=tpl.split('/*@@ENGINE@@*/')[0]
out=head.replace('/*@@APP_CSS@@*/',(src/'styles'/'app.css').read_text(encoding='utf-8')).replace('/*@@OVERLAY_CSS@@*/',(src/'styles'/'overlay.css').read_text(encoding='utf-8'))
appsrc=(root/'app.js').read_text(encoding='utf-8').replace('</script>','\n'+(root/'sounds-ui.js').read_text(encoding='utf-8')+'\n'+(root/'float-ui.js').read_text(encoding='utf-8')+'\n'+(root/'academy-ui.js').read_text(encoding='utf-8')+'\n'+(root/'rules-ui.js').read_text(encoding='utf-8')+'\n'+(root/'rot-ui.js').read_text(encoding='utf-8')+'\n'+(root/'mir-ui.js').read_text(encoding='utf-8')+'\n'+(root/'st-ui.js').read_text(encoding='utf-8')+'\n'+(root/'studio-ui.js').read_text(encoding='utf-8')+'\n'+(root/'ranks-ui.js').read_text(encoding='utf-8')+'\n'+(root/'r6-ui.js').read_text(encoding='utf-8')+'\n'+(root/'l7-ui.js').read_text(encoding='utf-8')+'\n'+(root/'col-ui.js').read_text(encoding='utf-8')+'\n'+(root/'goals-ui.js').read_text(encoding='utf-8')+'\n'+(root/'alib-ui.js').read_text(encoding='utf-8')+'\n'+(root/'v14-ui.js').read_text(encoding='utf-8')+'\n'+(root/'v15-ui.js').read_text(encoding='utf-8')+'\n'+(root/'ck-ui.js').read_text(encoding='utf-8')+'\n'+(root/'rkb-ui.js').read_text(encoding='utf-8')+'\n'+(root/'dtx-ui.js').read_text(encoding='utf-8')+'\n'+(root/'v21-ui.js').read_text(encoding='utf-8')+'\n'+(root/'v22-ui.js').read_text(encoding='utf-8')+'\n'+(root/'v23-ui.js').read_text(encoding='utf-8')+'\n'+(root/'v24-ui.js').read_text(encoding='utf-8')+'\n'+(root/'v27-ui.js').read_text(encoding='utf-8')+'\n'+(root/'v272-ui.js').read_text(encoding='utf-8')+'\n'+(root/'v28-ui.js').read_text(encoding='utf-8')+'\n'+(root/'v282-ui.js').read_text(encoding='utf-8')+'\n'+(root/'v281-ui.js').read_text(encoding='utf-8')+'\n'+(root/'v30-ui.js').read_text(encoding='utf-8')+'\n'+(root/'ath-ui.js').read_text(encoding='utf-8')+'\n'+(root/'ude-ui.js').read_text(encoding='utf-8')+'\n'+(root/'sve-ui.js').read_text(encoding='utf-8')+'\n</script>',1)  # مكتبة الأصوات
_sx=root.parent/'arsh-live'/'public'/'sounds'/'lib'/'index.json'
_ax=root.parent/'arsh-live'/'public'/'academy'/'index.json'
out+=('window.B6O6_ACADEMY='+_ax.read_text(encoding='utf-8')+';\n' if _ax.exists() else '')
out+=('window.B6O6_SND_INDEX='+_sx.read_text(encoding='utf-8')+';\n' if _sx.exists() else '')+eng+'\n'+appsrc
(root/'index.html').write_text(out,encoding='utf-8'); print('built',len(out))

# حزمة لوحة التحكم داخل منصة Next.js (نفس الكود المختبر)
app=appsrc.split('</script>')[0]
bundle='"use strict";\n(function(){\n'+eng+'\n'+app+'\n})();\n'
pub=root.parent/'arsh-live'/'public'; pub.mkdir(exist_ok=True)
(pub/'b6o6-dashboard.js').write_text(bundle,encoding='utf-8'); print('bundle',len(bundle))
