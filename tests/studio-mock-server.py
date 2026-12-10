# خادم محاكاة لاختبارات بطوط ستوديو (واجهة + مسرح + إضافات بمحرك التجربة الحقيقي). للاختبار فقط.
import http.server, json, os, sys, urllib.parse, base64
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB=os.path.join(ROOT,'arsh-live','public')
STUDIO_DIR=os.environ.get('STUDIO_DIR','')
PORT=int(os.environ.get('PORT','8790'))
STATE={'rev':0,'data':{}}
ME={'layouts':[{'id':'l_main','name':'تخطيطي الأساسي','canvas':'vertical','widgets':[{'id':'w_top','type':'rank','name':'أعلى الداعمين','x':.05,'y':.1,'w':.5,'h':.3},{'id':'w_sa','type':'subathon','name':'مؤقت السابثون','x':.1,'y':.5,'w':.6,'h':.12},{'id':'w_likes','type':'rank','name':'أعلى المكبسين','rkSrc':'likes','rkN':5,'rkD':'l7_crystalEye','x':.05,'y':.1,'w':.48,'h':.32},{'id':'w_gifts','type':'rank','name':'أعلى الداعمين','rkSrc':'gifts','rkN':5,'rkD':'l7_royalGold','x':.05,'y':.1,'w':.48,'h':.32},{'id':'w_timer','type':'subathon','name':'مؤقت السابثون','design':'st_goldenLine','x':.1,'y':.5,'w':.8,'h':.12},{'id':'w_chat','type':'uchat','name':'شات المشاهدين','design':'glass','x':.1,'y':.5,'w':.4,'h':.4}]}]}
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=PUB,**k)
    def log_message(s,*a): pass
    def j(s,code,o):
        b=json.dumps(o,ensure_ascii=False).encode(); s.send_response(code); s.send_header('content-type','application/json'); s.send_header('content-length',str(len(b))); s.end_headers(); s.wfile.write(b)
    def do_GET(s):
        u=urllib.parse.urlparse(s.path)
        if u.path=='/api/studio/session': return s.j(200,{'ok':True,'platform':'29.2.0','user':{'id':'u1','name':'صانع محتوى','email':'c@x.com'},'sub':{'state':'trial','label':'فترة تجربة مجانية','full':True,'daysLeft':9},'room':'roomtok123','key':'k','overlayToken':'roomtok123'})
        if u.path=='/api/studio/profile': return s.j(200,{'data':STATE['data'],'rev':STATE['rev']})
        if u.path=='/api/me': return s.j(200,ME)
        if u.path=='/demoidx':
            b=open(os.path.join(ROOT,'demo','index.html'),'rb').read(); s.send_response(200); s.send_header('content-type','text/html; charset=utf-8'); s.end_headers(); s.wfile.write(b); return
        if u.path.startswith('/overlay/') and os.environ.get('REAL'):
            q=urllib.parse.parse_qs(u.query); w=None
            if 'pw' in q: w=json.loads(base64.b64decode(q['pw'][0]).decode())
            else:
                wid=q.get('only',[''])[0]
                for x in (STATE['data'].get('plugins',{}).get('widgets',[]) if STATE['data'] else [])+[x for l in ME['layouts'] for x in l['widgets']]:
                    if x['id']==wid: w=dict(x)
            if not w: w={'type':'rank'}
            w=dict(w); w['id']='pv_'+str(w.get('id','x')).replace('pv_',''); w.update({'x':0,'y':0,'w':1,'h':1,'visible':True})
            cv=q.get('cv',['horizontal'])[0]
            lay={'id':'pvl','name':'pv','canvas':cv,'widgets':[w]}
            enc=base64.b64encode(json.dumps(lay,ensure_ascii=False).encode()).decode().replace('+','-').replace('/','_').rstrip('=')
            s.send_response(302); s.send_header('location','/demoidx#/overlay?d='+enc+''.join('&'+k+'='+q[k][0] for k in ('studio','demo') if k in q)); s.end_headers(); return
        if u.path.startswith('/overlay/'):
            q=urllib.parse.parse_qs(u.query); label=q.get('only',[''])[0]
            if 'pw' in q:
                w=json.loads(base64.b64decode(q['pw'][0]).decode()); label=w.get('type','')+' '+str(w.get('design',w.get('rkD','')))
            b=f'<html><body style="margin:0;background:transparent"><div style="position:absolute;inset:4%;border-radius:24px;background:linear-gradient(135deg,#2a1f08cc,#0b1020cc);border:3px solid #e9c46a;color:#fff;font:800 60px Alexandria,sans-serif;display:grid;place-items:center">{label}</div></body></html>'.encode()
            s.send_response(200); s.send_header('content-type','text/html; charset=utf-8'); s.end_headers(); s.wfile.write(b); return
        if STUDIO_DIR and u.path.startswith('/studio/'):
            f=os.path.join(STUDIO_DIR,u.path[len('/studio/'):] or 'app.html')
            if os.path.isfile(f):
                b=open(f,'rb').read(); ct='text/html; charset=utf-8' if f.endswith('.html') else 'application/javascript' if f.endswith('.js') else 'text/css' if f.endswith('.css') else 'application/json' if f.endswith('.json') else 'application/octet-stream'
                s.send_response(200); s.send_header('content-type',ct); s.send_header('content-length',str(len(b))); s.end_headers(); s.wfile.write(b); return
        return super().do_GET()
    def do_PUT(s):
        n=int(s.headers.get('content-length',0)); b=json.loads(s.rfile.read(n))
        if s.path=='/api/studio/profile':
            if b.get('rev',0)!=STATE['rev']: return s.j(409,{'ok':False,'error':'conflict','current':{'data':STATE['data'],'rev':STATE['rev']}})
            STATE['data']=b['data']; STATE['rev']+=1; return s.j(200,{'ok':True,'rev':STATE['rev']})
        s.j(404,{})
    def do_POST(s):
        n=int(s.headers.get('content-length',0)); s.rfile.read(n)
        if s.path=='/api/studio/speedtest': return s.j(200,{'ok':True,'bytes':n})
        s.j(404,{})
http.server.ThreadingHTTPServer(('127.0.0.1',PORT),H).serve_forever()
