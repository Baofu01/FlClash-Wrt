#!/usr/bin/python3
import os, sys, json, subprocess as sp, time, signal, secrets, re, ipaddress
from pathlib import Path
from urllib import request,parse
os.umask(0o077)
D=Path('/etc/flw')
T=Path('/tmp/flw')
C='/usr/lib/flw/mihomo'
I='/etc/init.d/flw'
S=D/'state.json'
P=D/'profile.yaml'
R=T/'config.json'
def put(p,v):
    q=p.with_name(p.name+'.new'+secrets.token_hex(5))
    q.write_text(v)
    q.replace(p)
RETRY_CHOICES=('recommend','15','30','60','120','360')
RETRY_LADDER=(15*60,30*60,60*60,120*60,360*60)
STALL_CHOICES=(15,30,60,120)
GAME_HOLD_CHOICES=(10,20,30,60)
CRON_DAILY='/usr/libexec/rpcd/flw daily'
GAME_HOST=re.compile(r'(steam|steampowered|steamcontent|steamstatic|steamserver|riotgames|pvp\.net|leagueoflegends|valorant|epicgames|easyanticheat|battle\.net|blizzard|origin\.com|ea\.com|ubisoft|uplay|xboxlive|xboxservices|playstation|mihoyo|hoyoverse|genshin|nexon|wargaming|garena|pubg|wegame|lol\.qq|codm|cf\.qq|speed\.qq|igamecj|anticheatexpert|gcloud\.|qcloud|rockstargames|activision|callofduty|fortnite|nintendo)',re.I)
def state():
    return json.loads(S.read_text()) if S.exists() else dict(mode='smart',devices='',iface='br-lan',scope='all',autoheal=True,daily=True,daily_hour=4,daily_minute=17,retry_interval='recommend',game_watch=True,game_hold=20,quiet=False,quiet_start='19:00',quiet_end='23:00',stall_watch=True,stall_minutes=30)
def retry_wait(s,streak=0):
    mode=str(s.get('retry_interval','recommend') or 'recommend')
    if mode not in RETRY_CHOICES: mode='recommend'
    if mode=='recommend': return RETRY_LADDER[min(max(int(streak),0),len(RETRY_LADDER)-1)]
    return int(mode)*60
def mark_refresh(ok,s=None):
    s=s or state()
    hist=saved('cool6')
    now=int(time.time())
    hist['refresh']=now
    if ok:
        hist['refresh_streak']=0
        hist['refresh_next']=0
    else:
        streak=int(hist.get('refresh_streak',0))+1
        hist['refresh_streak']=streak
        hist['refresh_next']=now+retry_wait(s,streak-1)
    put(T/'cool6',json.dumps(hist))
    return hist
def parse_hm(text,default):
    try:
        h,m=str(text).strip().split(':')
        h,m=int(h),int(m)
        if 0<=h<=23 and 0<=m<=59: return h,m
    except Exception: pass
    return default
def require_hm(text,label):
    h,m=parse_hm(text,(-1,-1))
    if h<0: raise ValueError('请填写有效的'+label)
    return h,m
def minutes_of(h,m): return h*60+m
def quiet_hours(s):
    if not s.get('quiet',False): return False
    sh,sm=parse_hm(s.get('quiet_start','19:00'),(19,0))
    eh,em=parse_hm(s.get('quiet_end','23:00'),(23,0))
    start,end=minutes_of(sh,sm),minutes_of(eh,em)
    if start==end: return False
    now=time.localtime()
    cur=minutes_of(now.tm_hour,now.tm_min)
    return start<=cur<end if start<end else (cur>=start or cur<end)
def is_game_conn(x):
    meta=x.get('metadata') or {}
    host=str(meta.get('host') or '')
    tip=str(meta.get('destinationIP') or '')
    net=str(meta.get('network') or '').lower()
    try: port=int(meta.get('destinationPort') or 0)
    except Exception: port=0
    if host and GAME_HOST.search(host): return True
    if tip and GAME_HOST.search(tip): return True
    if net=='udp' and (port==3074 or port in (7777,7778,27015,27016) or 27000<=port<=27100 or 6112<=port<=6119): return True
    return False
def touch_game(s,reason=''):
    hold=int(s.get('game_hold',20) or 20)
    if hold not in GAME_HOLD_CHOICES: hold=20
    put(T/'game7',json.dumps({'until':int(time.time())+hold*60,'ts':int(time.time()),'reason':reason or 'game'}))
def scan_game(s):
    if not s.get('game_watch',True): return False
    try: data=api('connections').get('connections') or []
    except OSError: data=[]
    hit=next((x for x in data if is_game_conn(x)),None)
    if hit:
        meta=hit.get('metadata') or {}
        touch_game(s,str(meta.get('host') or meta.get('destinationIP') or meta.get('destinationPort') or 'game'))
        return True
    return False
def gaming_now(s):
    if not s.get('game_watch',True): return False
    scan_game(s)
    return int((json.loads((T/'game7').read_text()) if (T/'game7').exists() else {}).get('until',0) or 0)>int(time.time())
def in_quiet(s):
    return gaming_now(s) or quiet_hours(s)
def sync_cron(s):
    path=Path('/etc/crontabs/root')
    lines=[ln for ln in (path.read_text().splitlines() if path.exists() else []) if CRON_DAILY not in ln]
    if s.get('daily') and s.get('url'):
        h=int(s.get('daily_hour',4)); m=int(s.get('daily_minute',17))
        if not (0<=h<=23 and 0<=m<=59): h,m=4,17
        lines.append('%d %d * * * %s'%(m,h,CRON_DAILY))
    put(path,'\n'.join(lines)+('\n' if lines else ''))
    sp.run(['/etc/init.d/cron','reload'],stdout=sp.DEVNULL,stderr=sp.DEVNULL,timeout=10)
def conn_age_sec(x):
    st=x.get('start')
    if st is None: return None
    if isinstance(st,(int,float)):
        t=float(st)
        if t>1e11: t/=1000.0
        return max(0,time.time()-t)
    try:
        from datetime import datetime,timezone
        raw=str(st).replace('Z','+00:00')
        dt=datetime.fromisoformat(raw)
        if dt.tzinfo is None: dt=dt.replace(tzinfo=timezone.utc)
        return max(0,time.time()-dt.timestamp())
    except Exception:
        return None
def refresh_ready(s,hist=None):
    hist=hist if hist is not None else saved('cool6')
    return int(time.time())>=int(hist.get('refresh_next',0) or 0)
def stall_trigger(s):
    if not s.get('stall_watch',True) or not s.get('url') or in_quiet(s): return False
    mins=int(s.get('stall_minutes',30) or 30)
    if mins not in STALL_CHOICES: mins=30
    limit=mins*60
    try: data=api('connections').get('connections') or []
    except OSError: return False
    hist=saved('stall6')
    prev=hist.get('bytes') or {}
    cur={}; stalled=0
    for x in data:
        if 'DIRECT' in (x.get('chains') or []): continue
        cid=x.get('id')
        if not cid: continue
        total=int(x.get('download',0) or 0)+int(x.get('upload',0) or 0)
        cur[cid]=total
        age=conn_age_sec(x)
        if age is None or age<limit: continue
        if cid in prev and total<=int(prev.get(cid) or 0): stalled+=1
    put(T/'stall6',json.dumps({'bytes':cur,'ts':int(time.time()),'stalled':stalled}))
    return bool(prev) and stalled>=3
def devices(s):
    if not re.fullmatch(r'[a-zA-Z0-9_.-]{1,15}',s['iface']): raise ValueError('接口名称无效')
    ips=[ipaddress.IPv4Address(i) for i in s['devices'].replace(',',' ').split()]
    nets=['10.0.0.0/8','192.168.0.0/16','172.16.0.0/12']
    if any(not any(i in ipaddress.ip_network(n) for n in nets) for i in ips): raise ValueError('请填内网 IPv4')
    return ', '.join(map(str,ips))
# R7 routing and local learning
BUNDLE=Path('/usr/lib/flw/rules')
SETS={'openai':'AI','anthropic':'AI','youtube':'Media','netflix':'Media','github':'Dev','telegram':'Social','google':'Web','bilibili':'DIRECT','cn':'DIRECT','geolocation-!cn':'Web'}
BASE={'AI':'chatgpt.com openai.com oaistatic.com oaistatsig.com oaiusercontent.com claude.ai anthropic.com gemini.google.com generativelanguage.googleapis.com','Media':'googlevideo.com youtube.com ytimg.com netflix.com disneyplus.com tiktok.com tiktokcdn.com','Social':'telegram.org t.me x.com twitter.com discord.com discord.gg whatsapp.com instagram.com','Dev':'github.com githubusercontent.com githubassets.com gitlab.com docker.com docker.io','Web':'google.com googleapis.com gstatic.com googleusercontent.com wikipedia.org','DIRECT':'cn qq.com weixin.com wechatpay.cn qpic.cn gtimg.com qqmusic.qq.com qlogo.cn 163.com 126.net 163yun.com 126.com netease.com taobao.com tmall.com alipay.com alicdn.com aliyun.com jd.com 360buyimg.com youku.com iqiyi.com bilibili.com bilivideo.com hdslb.com mgtv.com douyin.com douyinvod.com byteimg.com baidu.com bdstatic.com meituan.com zhihu.com steamcontent.com steamserver.net steamstatic.com steamusercontent.com steamchina.com wmsjsteam.com wmsj.cn clngaa.com ksyna.com bscstorage.net eccdnx.com pinyuncloud.com tnkjmec.com steam.tv epicgames-download1.akamaized.net epicgames-download1-1251447533.file.myqcloud.com alipan.com aliyundrive.com quark.cn 123pan.com 123957.com 123pluss.com weiyun.com jianguoyun.com lanzoux.com lanzoui.com lanzou.com ctfile.com 123pan.cn delivery.mp.microsoft.com dl.delivery.mp.microsoft.com tlu.dl.delivery.mp.microsoft.com assets1.xboxlive.cn assets2.xboxlive.cn battlenet.com.cn blizzard.cn'}
LABELS={'AI':'AI 稳定线路','Media':'海外视频','Dev':'开发工具','Web':'海外网页','Social':'海外社交','DIRECT':'国内直连'}
PRIVATE='local lan localhost home.arpa invalid test internal onion in-addr.arpa ip6.arpa'.split()
def cleanhost(raw):
    h=raw.lower().strip().rstrip('.')
    if len(h)>253 or '.' not in h or not re.fullmatch(r'[a-z]{2,63}|xn--[a-z0-9-]+',h.split('.')[-1]):return ''
    if any(not re.fullmatch(r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?',w) for w in h.split('.')):return ''
    if any(h==x or h.endswith('.'+x) for x in PRIVATE):return ''
    return h
def pins():
    p=D/'pins7.json'
    return json.loads(p.read_text()) if p.exists() else {}
def learned():
    ts=int(time.time())
    return {k:v for k,v in saved('learn7').items() if v['until']>ts}
def dynamic():
    return [('manualcn','DIRECT'),('manualweb','Web'),('learncn','DIRECT'),('learnweb','Web')]
def publish(db,manual,live):
    changed=[]
    try:
        for name,via in dynamic():
            entries=manual if name.startswith('manual') else db
            txt='\n'.join(sorted(h for h,v in entries.items() if v['via']==via))+'\nr7-empty.invalid\n'
            f=T/(name+'.txt')
            old=f.read_text() if f.exists() else ''
            if txt==old:continue
            put(f,txt)
            changed.append((name,f,old))
            if live:api('providers/rules/'+name,None,'PUT')
    except Exception:
        for name,f,old in reversed(changed):
            put(f,old)
            try:api('providers/rules/'+name,None,'PUT')
            except Exception:pass
        raise
def saved_picks():
    return json.loads((D/'picks7').read_text()) if (D/'picks7').exists() else {}
def sub_proxy_group(cfg):
    """Pick subscription MATCH target, else first select group."""
    names={g['name'] for g in (cfg.get('proxy-groups') or [])}
    for r in cfg.get('rules') or []:
        parts=r.split(',')
        if len(parts)>=2 and parts[0].upper()=='MATCH':
            name=parts[1]
            if name!='DIRECT':return name
    for g in cfg.get('proxy-groups') or []:
        if g.get('type')=='select':return g['name']
    if cfg.get('proxy-groups'):return cfg['proxy-groups'][0]['name']
    raise ValueError('订阅缺少可用策略组')
def smartcfg(cfg,s):
    """Subscription rules first-class; adaptive overlay (manual/learn/DIRECT BASE) prepended."""
    import shutil
    proxy=sub_proxy_group(cfg)
    # Only DIRECT geosite helpers — proxy categories stay with subscription rules.
    keep_sets={n:v for n,v in SETS.items() if v=='DIRECT'}
    providers={}
    for name in keep_sets:
        f=T/(name+'.mrs')
        if not f.exists():
            tmp=T/(name+'.seed')
            shutil.copyfile(BUNDLE/f.name,tmp);tmp.replace(f)
        providers[name]={'type':'file','behavior':'domain','format':'mrs','path':'./'+f.name}
    for name,_via in dynamic():
        providers[name]={'type':'file','behavior':'domain','format':'text','path':'./'+name+'.txt'}
    publish(learned(),pins(),False)
    names=[p['name'] for p in cfg['proxies'] if not re.search('剩余流量|到期|重置|官网|过期时间|套餐',p['name'])]
    if not names:raise ValueError('请检查订阅中的可用节点')
    overlay=['DOMAIN-SUFFIX,'+h+',DIRECT' for h in PRIVATE]
    overlay+=['IP-CIDR,'+i+',DIRECT,no-resolve' for i in ['127.0.0.0/8','10.0.0.0/8','192.168.0.0/16','172.16.0.0/12','169.254.0.0/16']]
    for n in cfg['proxies']:
        h=cleanhost(str(n.get('server','')))
        if h:overlay.append('DOMAIN,'+h+',DIRECT')
    overlay+=['RULE-SET,manualcn,DIRECT','RULE-SET,manualweb,'+proxy]
    for h in BASE['DIRECT'].split():overlay.append('DOMAIN-SUFFIX,'+h+',DIRECT')
    for name in keep_sets:overlay.append('RULE-SET,'+name+',DIRECT')
    overlay+=['RULE-SET,learncn,DIRECT','RULE-SET,learnweb,'+proxy]
    sub_rules=list(cfg.get('rules') or [])
    body=[r for r in sub_rules if r.split(',')[0].upper()!='MATCH']
    match=next((r for r in sub_rules if r.split(',')[0].upper()=='MATCH'),'MATCH,'+proxy)
    rules=overlay+body+[match]
    cfg.update({'mode':'rule','rule-providers':providers,'rules':rules})
    dns=cfg['dns']
    local=['https://223.5.5.5/dns-query','https://doh.pub/dns-query']
    remote=['https://1.1.1.1/dns-query#'+proxy,'https://8.8.8.8/dns-query#'+proxy]
    dns.update({'direct-nameserver':local,'proxy-server-nameserver':local,'nameserver':local})
    pol=dns['nameserver-policy']
    pol['rule-set:manualcn,learncn']=local
    pol['rule-set:manualweb,learnweb']=remote
    for h in BASE['DIRECT'].split():pol['+.'+h]=local
    if keep_sets:pol['rule-set:'+','.join(keep_sets)]=local
    return cfg

def lookup(h):
    if not h:raise ValueError('请输入完整域名，不含协议或路径')
    def ans(k,why):return dict(host=h,via=k,why=why)
    if h in pins():return ans(pins()[h]['via'],'手动指定')
    for k,domains in BASE.items():
        if any(h==q or h.endswith('.'+q) for q in domains.split()):return ans(k,'服务分类')
    keys={h.encode()}|{('+.'+'.'.join(h.split('.')[i:])).encode() for i in range(len(h.split('.')))}
    for name,k in SETS.items():
        f=T/(name+'.mrs')
        if not f.exists():continue
        query=T/(name+'.index')
        if not query.exists() or query.stat().st_mtime_ns<f.stat().st_mtime_ns:
            tmp=query.with_name(name+'.index.'+secrets.token_hex(5))
            sp.run([C,'convert-ruleset','domain','mrs',str(f),str(tmp)],capture_output=True,check=True,timeout=4)
            tmp.replace(query)
        content=b'\n'+query.read_bytes()+b'\n'
        if any(b'\n'+key+b'\n' in content for key in keys):return ans(k,'规则库 · '+name)
    v=learned().get(h)
    if v:return ans(v['via'],v['why'])
    return ans('IP','未知域名，先走订阅规则；国内 IP 直连，其余由订阅 MATCH 处理')
def detect(host):
    import socket,ssl
    if cleanhost(host)!=host:return None
    try:
        ip=socket.getaddrinfo(host,443,socket.AF_INET,socket.SOCK_STREAM)[0][4][0]
        addr=ipaddress.ip_address(ip)
        if not addr.is_global or addr.is_multicast or addr.is_reserved or addr.is_loopback or addr.is_link_local:return None
        with socket.create_connection((ip,443),timeout=1.5) as sock:
            with ssl.create_default_context().wrap_socket(sock,server_hostname=host):return True
    except (OSError,ValueError):return False

def decide(h,via):
    if via=='DIRECT':return ('DIRECT','国内 IP，已有双向流量',604800)
    for _ in range(2):
        ok=detect(h)
        if ok is None:return ('WAIT','无法安全验证',600)
        if ok:return ('DIRECT','直连 TLS 证书验证通过',604800)
    return ('Web','直连失败两次，代理已有双向流量',86400)
def rec(via,why,ttl):
    t=int(time.time())
    return dict(via=via,why=why,ts=t,until=t+ttl)
def sample(x):
    m=x.get('metadata',{})
    host=cleanhost(m.get('host') or '')
    if not host or str(m.get('destinationPort'))!='443' or m.get('network')!='tcp':return None
    if x.get('download',0)<2048 or x.get('upload',0)<128:return None
    chains=x.get('chains') or []
    if x.get('rule')=='GeoIP' and 'DIRECT' in chains:return host,'DIRECT'
    if x.get('rule')=='Match' and 'DIRECT' not in chains:return host,'Web'
def observe(alive=None):
    import fcntl
    parent=os.getppid()
    if alive is None: alive=lambda: parent>1 and os.getppid()==parent
    from concurrent.futures import ThreadPoolExecutor
    pool=ThreadPoolExecutor(max_workers=2)
    todo={}
    prev={}
    daily={}
    totals={'DIRECT':0,'Web':0}
    last=0
    while alive():
        try:
            day=time.strftime('%Y-%m-%d')
            if daily.get('day')!=day:
                daily={'day':day,'devices':{}}
                totals={'DIRECT':0,'Web':0}
            data=api('connections').get('connections') or []
            db=learned()
            manual=pins()
            nextprev={}
            for x in data:
                addr=x.get('metadata',{}).get('sourceIP','')
                count=x.get('download',0)+x.get('upload',0)
                value=max(0,count-prev.get(x['id'],0))
                nextprev[x['id']]=count
                k='DIRECT' if 'DIRECT' in x.get('chains',[]) else 'Web'
                totals[k]+=value
                if addr and (addr in daily['devices'] or len(daily['devices'])<256):
                    daily['devices'].setdefault(addr,{'DIRECT':0,'Web':0})[k]+=value
                if len(todo)>=2:continue
                item=sample(x)
                if not item:continue
                h,via=item
                if h not in manual and h not in db and h not in todo:todo[h]=pool.submit(decide,h,via)
            prev=nextprev
            daily['totals']=totals
            put(T/'usage7',json.dumps(daily))
            now=time.time()
            if any(f.done() for f in todo.values()) or now-last>60:
                with (T/'learnlock').open('a') as fd:
                    fcntl.flock(fd,fcntl.LOCK_EX)
                    db=learned()
                    manual=pins()
                    for h,f in list(todo.items()):
                        if not f.done():continue
                        del todo[h]
                        if h not in manual and (not (T/'cleared7').exists() or (T/'cleared7').stat().st_mtime<now-15):db[h]=rec(*f.result())
                    if len(db)>10000:db=dict(list(db.items())[-10000:])
                    publish(db,manual,True)
                    if db!=saved('learn7'):put(T/'learn7',json.dumps(db))
                    last=now
            put(T/'learnstate7',json.dumps({'ts':int(now),'ok':True}))
        except Exception as e:put(T/'learnstate7',json.dumps({'ts':int(time.time()),'ok':False,'error':type(e).__name__}))
        time.sleep(4)
def policy(v):
    import fcntl
    h=cleanhost(v.get('host',''))
    action=v.get('action')
    with (T/'learnlock').open('a') as fd:
        fcntl.flock(fd,fcntl.LOCK_EX)
        db=learned()
        manual=pins()
        if action=='clear':
            db={}
            (T/'cleared7').touch()
        elif h and action in ('DIRECT','Web','forget'):
            db.pop(h,None)
            if action=='forget':manual.pop(h,None)
            else:manual[h]=dict(via=action,why='手动指定',ts=int(time.time()))
        else:raise ValueError('请输入有效的公网域名')
        if len(manual)>500:raise ValueError('请先移除不需要的手动规则')
        publish(db,manual,True)
        put(T/'learn7',json.dumps(db))
        put(D/'pins7.json',json.dumps(manual))
    return {}
def dashboard(v):
    q=str(v.get('q','')).lower()[:100]
    rows=[]
    db=learned()
    for source in (pins(),db):
        for h,val in reversed(list(source.items())):
            if q in h and len(rows)<50:rows.append(dict(host=h,**val))
    live=[]
    for x in api('connections').get('connections') or []:
        m=x['metadata']
        h=cleanhost(m.get('host') or '')
        if h and q in h and len(live)<40:
            live.append(dict(host=h,source=m.get('sourceIP'),rule=x['rule']+' '+x.get('rulePayload',''),via='DIRECT' if 'DIRECT' in x['chains'] else 'Web',node=(x['chains'] or [''])[0]))
    return dict(rows=rows,live=live,count=len(db),manual=len(pins()),monitor=saved('learnstate7'),traffic=saved('usage7'),library=saved('lib7'))
def libraries():
    import hashlib
    if state()['mode']!='smart':return
    updated=0;failed=[]
    for name in (n for n,v in SETS.items() if v=='DIRECT'):
        dest=T/(name+'.mrs')
        tmp=T/(name+'.candidate')
        idx=T/(name+'.newindex')
        try:
            url='https://raw.githubusercontent.com/MetaCubeX/meta-rules-dat/meta/geo/geosite/'+name+'.mrs'
            p=sp.run(['curl','-q','-fsS','--max-time','10','--max-filesize','4194304','--noproxy','','-x','http://127.0.0.1:17890',url,'-o',str(tmp)],capture_output=True,timeout=12)
            if p.returncode:raise ValueError()
            old=dest.read_bytes()
            if tmp.read_bytes()==old:continue
            sp.run([C,'convert-ruleset','domain','mrs',str(tmp),str(idx)],check=True,capture_output=True,timeout=5)
            if idx.stat().st_size<20 or tmp.stat().st_size<len(old)*.6:raise ValueError()
            tmp.replace(dest)
            try:
                api('providers/rules/'+name,None,'PUT')
                updated+=1
            except Exception:
                dest.write_bytes(old)
                api('providers/rules/'+name,None,'PUT')
                raise
        except Exception:
            failed.append(name)
        finally:
            for p in [tmp,idx]:p.unlink(missing_ok=True)
    put(T/'lib7',json.dumps(dict(ts=int(time.time()),updated=updated,failed=failed)))

def config(raw,s):
    import yaml
    if len(raw)>2097152 or any(isinstance(x,yaml.tokens.AliasToken) for x in yaml.scan(raw)): raise ValueError('配置超过 2 MiB 或含 YAML 引用')
    a=yaml.safe_load(raw)
    if not isinstance(a,dict) or not a.get('proxies'): raise ValueError('需要包含 proxies 的完整 Clash YAML')
    if a.get('proxy-providers') or a.get('rule-providers'): raise ValueError('请先将外部 provider 展开为内联配置')
    for node in a['proxies']:
        if node.get('type') not in 'ss ssr vmess vless trojan tuic hysteria hysteria2 socks5 http wireguard anytls snell'.split(): raise ValueError('不支持的协议')
        if any(k in node for k in ('dialer-proxy-provider','interface-name','routing-mark','certificate','private-key-path')): raise ValueError('不支持本地文件或接口参数')
    groups=a.get('proxy-groups') or [{'name':'代理','type':'select','proxies':[i['name'] for i in a['proxies']]}]
    for g in groups:
        if g.get('type') in ('url-test','fallback') and s.get('interval',600):
            g.update(interval=s.get('interval',600),url='https://www.google.com/generate_204',lazy=True,timeout=5000,**{'expected-status':'204'})
            if g['type']=='url-test':g['tolerance']=60
    mode=s['mode']
    if mode not in ['smart','rule','global','direct']: raise ValueError('无效模式')
    active=scope(s)!='local'
    cfg={'proxies':a['proxies'],'proxy-groups':groups,'rules':a.get('rules') or ['MATCH,'+groups[0]['name']],
      'sniffer':{'enable':active,'sniff':{'TLS':{'ports':[443,8443]},'HTTP':{'ports':[80,8080]}},'override-destination':True,'skip-domain':['+.lan','+.local']},
      'mode':mode,'mixed-port':17890,'allow-lan':active,'bind-address':'*' if active else '127.0.0.1',
      'redir-port':17892 if active else 0,'external-controller':'127.0.0.1:19091','secret':(T/'key').read_text(),
      'unified-delay':True,'tcp-concurrent':True,'profile':{'store-selected':True},'ipv6':False,'dns':{'enable':True,'listen':'0.0.0.0:11053' if active else '127.0.0.1:11053',
      'enhanced-mode':'redir-host','nameserver-policy':{'+.lan':['127.0.0.1:53'],'+.in-addr.arpa':['127.0.0.1:53']},'nameserver':['https://223.5.5.5/dns-query'],'proxy-server-nameserver':['https://223.5.5.5/dns-query','https://doh.pub/dns-query']}}
    return smartcfg(cfg,s) if mode=='smart' else cfg
def build(raw,s):
    import hashlib,shutil
    cfg=config(raw,s)
    if any('GEOIP,' in r.upper() for r in cfg['rules']):
        geo=Path('/usr/lib/flw/geoip.metadb')
        target=T/'geoip.metadb'
        expected='24600e5565bc2d5f3cb49c112e42d35c51c5e8db06b58c1335a9ab4dbeeff8ea'
        if not target.exists() or hashlib.sha256(target.read_bytes()).hexdigest()!=expected:
            if not geo.exists() or hashlib.sha256(geo.read_bytes()).hexdigest()!=expected:
                raise ValueError('GeoIP 数据库缺失或损坏，请重新安装 R7')
            tmp=T/'geoip.new'
            shutil.copyfile(geo,tmp)
            tmp.replace(target)
    temp=T/'verify.json'
    put(temp,json.dumps(cfg,ensure_ascii=False))
    test=sp.run([C,'-t','-d',str(T),'-f',str(temp)],capture_output=True,timeout=65)
    if test.returncode: raise ValueError('内核配置检测失败，请检查规则、节点及 Geo 数据')
    temp.replace(R)
def api(path,body=None,method='GET'):
    req=request.Request('http://127.0.0.1:19091/'+path,None if body is None else json.dumps(body).encode(),
        {'Authorization':'Bearer '+(T/'key').read_text(),'Content-Type':'application/json'},method=method)
    with request.build_opener(request.ProxyHandler({})).open(req,timeout=1 if path in ('version','connections') else 6) as f:
        return json.loads(f.read() or b'{}')
def nft(script):
    sp.run(['nft','-f','-'],input=script.encode(),check=True)
def clear():
    sp.run(['nft','delete','table','inet','flw'],capture_output=True)
def leases():
    path=Path('/tmp/dhcp.leases')
    result=[]
    if path.exists():
        for row in path.read_text(errors='replace').splitlines()[:256]:
            parts=row.split()
            if len(parts)<4:continue
            try:ip=str(ipaddress.IPv4Address(parts[2]))
            except ValueError:continue
            result.append(dict(ip=ip,name=parts[3][:50] if parts[3]!='*' else '未命名设备'))
    return result

def scope(s):
    ips=devices(s)
    k=s.get('scope','include' if ips else 'local')
    if k not in ('all','local','include','exclude'):raise ValueError('请选择有效范围')
    if k in ('include','exclude') and not ips:raise ValueError('请至少选择一台设备')
    return k

def rules(s,guardonly=False):
    k=scope(s)
    if k=='local':return ''
    iface=s['iface']
    if iface=='lo' or not iface.startswith(('br-','lan','wlan')):raise ValueError('请选择局域网接口')
    filt=''
    if k in ('include','exclude'):
        filt='ip saddr '+('!= ' if k=='include' else '')+'{ '+devices(s)+' } return'
    guard='''table inet flw {
 chain guard {
 type filter hook input priority -10; policy accept;
 iifname "lo" accept
 iifname "%s" ct status dnat meta l4proto { tcp, udp } th dport { 17892, 11053 } accept
 meta l4proto { tcp, udp } th dport { 17890, 17892, 11053 } drop
 }
'''%iface
    if guardonly:return guard+'}\n'
    return guard+''' chain pre {
 type nat hook prerouting priority -155; policy accept;
 iifname != "%s" return
 meta nfproto != ipv4 return
 %s
 meta l4proto { tcp, udp } th dport 53 counter redirect to :11053
 fib daddr type local return
 ip daddr { 0.0.0.0/8, 10.0.0.0/8, 100.64.0.0/10, 127.0.0.0/8, 169.254.0.0/16, 172.16.0.0/12, 192.168.0.0/16, 224.0.0.0/4, 240.0.0.0/4 } return
 tcp dport 1-65535 counter redirect to :17892
 }
}
'''%(iface,filt)

def service():
    import threading
    clear()
    s=state()
    build(P.read_text(),s)
    active=scope(s)!='local'
    proc=None
    helpers=[]
    signal.signal(signal.SIGTERM,lambda *_:sys.exit(0))
    try:
        if active:
            if not (Path('/sys/class/net')/s['iface']).exists(): raise ValueError('接口不存在')
            nft(rules(s,True))
        proc=sp.Popen([C,'-d',str(T),'-f',str(R)])
        import socket
        for _ in range(70):
            if proc.poll() is not None: raise ValueError('内核提前退出')
            try:
                api('version')
                for port in ([17890,17892,11053] if active else [17890]):
                    with socket.create_connection(('127.0.0.1',port),timeout=.25):pass
                break
            except OSError:time.sleep(.15)
        else:raise ValueError('内核端口未就绪')
        if s['mode']=='smart':
            groups=api('proxies')['proxies']
            for k,val in saved_picks().items():
                if val in groups.get(k,{}).get('all',[]):api('proxies/'+parse.quote(k,safe=''),{'name':val},'PUT')
            # Let the initial fallback checks complete before accepting LAN traffic.
            for _ in range(2):
                try:
                    if probe7('https://chatgpt.com/robots.txt',3)==200:break
                except Exception:pass
                time.sleep(.5)
        if active:nft('delete table inet flw\n'+rules(s))
        put(T/'online6',str(os.getpid()))
        # Run watch/observe in-process to avoid two extra Python interpreters (~100MB).
        alive=lambda: proc.poll() is None
        if s.get('autoheal',True) and s['mode']!='direct':
            t=threading.Thread(target=watch,kwargs={'alive':alive},daemon=True,name='flw-watch')
            t.start(); helpers.append(t)
        if s['mode']=='smart':
            t=threading.Thread(target=observe,kwargs={'alive':alive},daemon=True,name='flw-observe')
            t.start(); helpers.append(t)
        code=proc.wait()
        for t in helpers:
            t.join(timeout=6)
        sys.exit(code)
    finally:
        (T/'online6').unlink(missing_ok=True)
        if proc and proc.poll() is None:
            proc.terminate()
            try:proc.wait(3)
            except sp.TimeoutExpired:proc.kill();proc.wait()
        for t in helpers:
            t.join(timeout=2)
        clear()
def health(text,level='wait',action=False):
    d=saved('health6')
    d.update(text=text,level=level,ts=int(time.time()))
    if action:d.update(action=text,when=d['ts'])
    put(T/'health6',json.dumps(d))

def probe7(url,timeout=6):
    p=sp.run(['curl','-q','-s','--noproxy','','--proxy','http://127.0.0.1:17890','--max-time',str(timeout),'-o','/dev/null','-w','%{http_code}',url],capture_output=True,timeout=timeout+2)
    return int(p.stdout or 0) if p.returncode==0 else 0

def google():
    p=sp.run(['curl','-q','-s','--noproxy','','--proxy','http://127.0.0.1:17890','--max-time','7','-o','/dev/null','-w','%{http_code}','https://www.google.com/generate_204'],capture_output=True,timeout=10)
    return p.returncode==0 and p.stdout==b'204'

def healthy():
    for i in range(2):
        if google():return True
        if not i:time.sleep(2)
    return False

def route(cfg):
    if cfg['mode']=='global':return 'GLOBAL'
    for r in cfg['rules']:
        fields=r.split(',')
        if fields[0]=='MATCH':return fields[1]
        if len(fields)>=3 and ((fields[0]=='DOMAIN' and fields[1]=='www.google.com') or (fields[0]=='DOMAIN-SUFFIX' and ('www.google.com'==fields[1] or 'www.google.com'.endswith('.'+fields[1]))) or (fields[0]=='DOMAIN-KEYWORD' and fields[1] in 'www.google.com')):return fields[2]
    return None

def trial(name):
    try:
        ms=api('proxies/'+parse.quote(name,safe='')+'/delay?timeout=4500&expected=204&url=https%3A%2F%2Fwww.google.com%2Fgenerate_204')['delay']
        return ms,name
    except Exception:return None

def switch():
    from concurrent.futures import ThreadPoolExecutor
    cfg=json.loads(R.read_text())
    key=route(cfg)
    proxies=api('proxies')['proxies']
    group=proxies.get(key,{})
    if group.get('type')!='Selector':return False
    prev=group['now']
    names={n['name'] for n in cfg['proxies']}
    choices=[n for n in group['all'] if n in names and n!=prev and not re.search('剩余流量|到期|重置|官网',n)]
    if not choices:return False
    health('正在检测节点延迟，优先切换低延迟节点')
    # First measure live delay, then switch from lowest latency upward.
    sample=choices[:min(40,len(choices))]
    measured=[]
    with ThreadPoolExecutor(6) as pool:
        for i in range(0,len(sample),6):
            measured.extend(v for v in pool.map(trial,sample[i:i+6]) if v)
    if not measured:return False
    measured.sort(key=lambda x:x[0])
    endpoint='proxies/'+parse.quote(key,safe='')
    trials=0
    for ms,name in measured:
        if google():return True
        if api('proxies')['proxies'][key]['now']!=prev:return False
        keep=False
        try:
            api(endpoint,dict(name=name),'PUT')
            if healthy():
                keep=True
                health('已切换至 %s（%d ms），Google 验证通过'%(name,ms),'ok',True)
                return True
        finally:
            if not keep:api(endpoint,dict(name=prev),'PUT')
        trials+=1
        if trials>=5:break
    return False

def recover(s,lock):
    now=int(time.time())
    hist=saved('cool6')
    if now-hist.get('switch',0)<180:
        health('Google 仍不可达，等待下轮复测','bad')
        return
    hist['switch']=now
    put(T/'cool6',json.dumps(hist))
    health('连续检测失败，正在筛选备用节点')
    if switch():
        if saved('health6').get('level')!='ok':health('Google 已自行恢复','ok')
        return
    if healthy():
        health('Google 已恢复','ok')
        return
    if not s.get('url'):
        health('切换未恢复，请先绑定订阅地址以便自动更新','bad',True)
    elif in_quiet(s):
        health(('检测到游戏中' if gaming_now(s) else '固定免打扰时段')+'，暂缓订阅热更新','wait',True)
    elif not refresh_ready(s,hist):
        left=max(1,(int(hist.get('refresh_next',0))-now+59)//60)
        health('订阅更新冷却中，约 %d 分钟后重试'%left,'bad')
    else:
        hist['refresh']=now
        hist['refresh_next']=now+120
        put(T/'cool6',json.dumps(hist))
        health('备用节点未恢复，正在热更新订阅（保持网络）','wait',True)
        queue('refresh',{'recovery':True,'auto':True},lock)

def queue_auto_refresh(s,lock,reason):
    if not s.get('url') or in_quiet(s) or not refresh_ready(s): return False
    hist=saved('cool6')
    now=int(time.time())
    hist['refresh']=now
    hist['refresh_next']=now+120
    put(T/'cool6',json.dumps(hist))
    health(reason,'wait',True)
    queue('refresh',{'auto':True},lock)
    return True

def watch(alive=None):
    import fcntl
    parent=os.getppid()
    if alive is None: alive=lambda: parent>1 and os.getppid()==parent
    health('启动检测中')
    while alive():
        try:
            s=state()
            if healthy():
                if stall_trigger(s):
                    with (T/'lock').open('a') as lock:
                        try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
                        except BlockingIOError:
                            health('连接异常待更新，等待当前操作结束')
                        else:
                            if not queue_auto_refresh(s,lock,'检测到代理连接长时间无进展，正在自动更新订阅'):
                                health('Google 正常','ok')
                else:
                    if gaming_now(s): health('检测到游戏中，暂停自动关开代理','ok')
                    elif quiet_hours(s): health('固定免打扰时段，暂停自动关开代理','ok')
                    else: health('Google 正常','ok')
            else:
                with (T/'lock').open('a') as lock:
                    try:fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
                    except BlockingIOError:
                        health('检测失败，等待当前操作结束')
                    else:
                        if probe7('https://www.baidu.com/',5)==0:
                            health('国内和 Google 均无响应，暂缓切换并等待下轮检测','bad')
                        else:recover(state(),lock)
        except Exception as e:
            health('检测暂未完成 · '+type(e).__name__,'bad')
        time.sleep(60)

def ctl(action):
    return sp.run([I,action],stdout=sp.DEVNULL,stderr=sp.DEVNULL,timeout=18).returncode==0
J=T/'job4.json'
def report(phase,done=False,ok=False):
    put(J,json.dumps(dict(text=phase,done=done,ok=ok,ts=int(time.time()),pid=os.getpid())))
def progress():
    if not J.exists():return {}
    rec=json.loads(J.read_text())
    rec['elapsed']=max(0,int(time.time())-rec['ts'])
    if not rec['done']:
        import fcntl
        with (T/'lock').open('a') as lk:
            try: fcntl.flock(lk,fcntl.LOCK_EX|fcntl.LOCK_NB)
            except BlockingIOError: return rec
        return dict(text='上次任务已退出，可重试',done=True,ok=False)
    return rec
def explain(e):
    from urllib.error import HTTPError,URLError
    import ssl,socket
    if isinstance(e,HTTPError): return '订阅服务器返回 HTTP '+str(e.code)
    if isinstance(e,URLError): e=e.reason
    if isinstance(e,ssl.SSLError): return 'TLS 校验失败，请检查路由器时间与证书'
    if isinstance(e,socket.gaierror): return '无法解析订阅域名，请检查 DNS'
    if isinstance(e,sp.TimeoutExpired): return '内核校验超时，请检查 Geo 数据下载'
    if isinstance(e,(socket.timeout,TimeoutError)): return '订阅下载超时，请检查路由器到订阅站的连接'
    if isinstance(e,UnicodeError): return '订阅内容不是 UTF-8 文本'
    if type(e)==ValueError and str(e).startswith(('GeoIP','已有','缓存','需要','配置','请','不支持','内核','不安全','接口','启动','停止','设置','关闭')): return str(e)
    if type(e).__module__.startswith('yaml'): return 'YAML 解析失败，请确认使用 Clash 格式'
    return type(e).__name__+'，请检查订阅格式与路由器网络'
titles={'bench':'节点测速','check':'多站点检测','refresh':'导入订阅','save':'应用设置','start':'启动服务','stop':'停止服务','restore':'恢复缓存'}
def queue(op,v,lock):
    if op=='refresh' and not (v.get('url') or state().get('url','')).startswith('https://'):
        raise ValueError('请先填写 HTTPS 订阅地址')
    report(titles[op]+' · 准备中')
    proc=sp.Popen([sys.executable,__file__,'worker'],stdin=sp.PIPE,stdout=sp.DEVNULL,stderr=sp.DEVNULL,
                  pass_fds=(lock.fileno(),),start_new_session=True,close_fds=True)
    proc.stdin.write(json.dumps([op,v]).encode())
    proc.stdin.close()
    return {'queued':True}
def wait_ready():
    report('等待内核就绪')
    for _ in range(85):
        try:
            api('version')
            if (T/'online6').exists():break
            time.sleep(.3)
        except OSError: time.sleep(.3)
    else: raise ValueError('内核未就绪，请检查端口、接口与系统日志')
def reload_live(s=None):
    """Hot-reload mihomo config without stopping the process or clearing nft."""
    s=s or state()
    body=json.dumps({'path':str(R)}).encode()
    req=request.Request('http://127.0.0.1:19091/configs?force=true',body,
        {'Authorization':'Bearer '+(T/'key').read_text(),'Content-Type':'application/json'},method='PUT')
    with request.build_opener(request.ProxyHandler({})).open(req,timeout=35) as f:
        f.read()
    if s.get('mode')=='smart':
        try:
            groups=api('proxies')['proxies']
            for k,val in saved_picks().items():
                if val in groups.get(k,{}).get('all',[]):
                    api('proxies/'+parse.quote(k,safe=''),{'name':val},'PUT')
        except Exception:
            pass
def worker():
    def timeout(*_): raise TimeoutError()
    signal.signal(signal.SIGALRM,timeout)
    signal.alarm(165)
    try:
        op,v=json.load(sys.stdin)
        report(titles[op]+' · 执行中')
        auto=op=='refresh' and (v.get('auto') or v.get('recovery'))
        backups={p:p.read_text() if p.exists() else None for p in [S,P]} if op in ('save','refresh') else {}
        oldboot=ctl('enabled') if backups else False
        was=op in ('save','refresh') and ctl('running')
        live=op=='refresh' and was
        act(op,v)
        if op=='start' or (op=='save' and was):
            wait_ready()
        elif live:
            # refresh already hot-reloaded inside update(); just confirm API
            for _ in range(20):
                try:
                    api('version'); break
                except OSError: time.sleep(.2)
        if op=='refresh' and v.get('recovery') and was:
            if not healthy():raise ValueError('请检查外网，更新后仍不可达，正在恢复原配置')
            health('订阅热更新后 Google 已恢复','ok',True)
        if auto: mark_refresh(True)
        report(titles[op]+'成功',True,True)
    except BaseException as e:
        signal.alarm(0)
        try:
            if locals().get('auto'):
                hist=mark_refresh(False)
                left=max(1,(int(hist.get('refresh_next',0))-int(time.time())+59)//60)
                health('订阅更新失败，约 %d 分钟后按设定重试（未中断网络）'%left,'bad',True)
            if locals().get('backups') and any((p.read_text() if p.exists() else None)!=val for p,val in backups.items()):
                for p,val in backups.items():
                    if val is None:p.unlink(missing_ok=True)
                    else:put(p,val)
                ctl('enable' if oldboot else 'disable')
                # Prefer hot reload restore over full restart to avoid LAN gap.
                if was and op=='refresh':
                    try:
                        if P.exists(): build(P.read_text(),state())
                        reload_live(state())
                    except Exception:
                        ctl('restart')
                elif was:
                    ctl('restart')
        except Exception:
            report('恢复失败，请检查服务日志',True)
            return
        report('操作失败 · '+explain(e),True)
    finally: signal.alarm(0)
def update(s,url,interactive=False,offline=False):
    if not url.startswith('https://') or '\n' in url: raise ValueError('需要 HTTPS 订阅链接')
    import ssl
    # offline stop/restart removed: auto and manual refresh keep nft + process up.
    if interactive: report('正在下载订阅')
    with request.urlopen(request.Request(url,headers={'User-Agent':'clash.meta'}),timeout=50,context=ssl.create_default_context()) as f:
        if f.geturl().split(':')[0]!='https': raise ValueError('不安全重定向')
        raw=f.read(2097153).decode('utf-8-sig')
    if interactive: report('正在解析订阅并校验内核配置…')
    build(raw,s)
    put(P,raw)
    for f in (T/'speed5',T/'diag5'):
        f.unlink(missing_ok=True)
    if not s.get('url') and s['mode']=='smart':s['daily']=True
    s['url']=url
    s['updated']=int(time.time())
    s.setdefault('daily',True)
    s.setdefault('daily_hour',4)
    s.setdefault('daily_minute',17)
    s.setdefault('autoheal',True)
    s.setdefault('retry_interval','recommend')
    s.setdefault('game_watch',True)
    s.setdefault('game_hold',20)
    s.setdefault('quiet',False)
    s.setdefault('quiet_start','19:00')
    s.setdefault('quiet_end','23:00')
    s.setdefault('stall_watch',True)
    s.setdefault('stall_minutes',30)
    put(S,json.dumps(s))
    sync_cron(s)
    if ctl('running'):
        if interactive: report('正在热重载配置，保持网络不中断')
        reload_live(s)
def saved(name):
    f=T/name
    return json.loads(f.read_text()) if f.exists() else {}
def summary():
    a=api('proxies')['proxies']
    cfg=json.loads(R.read_text())
    groups=[dict(name=g['name'],kind=g.get('type'),now=a.get(g['name'],{}).get('now',''),all=a.get(g['name'],{}).get('all',[])) for g in cfg['proxy-groups']]
    if 'GLOBAL' in a:groups.append(dict(name='GLOBAL',kind='select',now=a['GLOBAL']['now'],all=a['GLOBAL']['all']))
    return dict(groups=groups,nodes=[n['name'] for n in cfg['proxies']],rules=len(cfg['rules']),speed=saved('speed5'),diag=saved('diag5'))
def check():
    import shutil
    if not shutil.which('curl'):raise ValueError('请先安装 curl')
    if not api('configs').get('mixed-port'):raise ValueError('请在仅本机模式下检测')
    res={'ts':int(time.time()),'rows':[]}
    for label,url,code in [('Google 204','https://www.google.com/generate_204',204),('Google 首页','https://www.google.com/',200),('百度 · 国内','https://www.baidu.com/',200),('ChatGPT · 公共资源','https://chatgpt.com/robots.txt',200),('GitHub · 开发','https://github.com/',200),('YouTube · 视频','https://www.youtube.com/generate_204',204)]:
        report('检测 '+label)
        p=sp.run(['curl','-q','-s','--noproxy','','--proxy','http://127.0.0.1:17890','--max-time','12','-o','/dev/null','-w','%{http_code} %{time_total}',url],capture_output=True,timeout=15)
        fields=p.stdout.split()
        status=int(fields[0]) if fields else 0
        res['rows'].append(dict(label=label,status=status,ok=not p.returncode and status==code,ms=round(float(fields[1])*1000) if len(fields)>1 else 0))
        put(T/'diag5',json.dumps(res))
    if not all(x['ok'] for x in res['rows']):raise ValueError('请查看未通过的站点，部分服务可能限制自动访问')
    return {}
def bench(v):
    from concurrent.futures import ThreadPoolExecutor,as_completed
    nodes=summary()['nodes']
    if v.get('name'):
        if v['name'] not in nodes: raise ValueError('请选择已配置的节点')
        nodes=[v['name']]
    if len(nodes)>100:raise ValueError('请单独测试节点，批量上限为 100')
    target=v.get('target','google')
    url={'google':'https://www.google.com/generate_204','gstatic':'https://www.gstatic.com/generate_204'}[target]
    def one(name):
        try:
            return api('proxies/'+parse.quote(name,safe='')+'/delay?timeout=4500&expected=204&url='+parse.quote(url,safe=''))['delay']
        except (OSError,ValueError,KeyError):return -1
    prev=saved('speed5')
    results=prev.get('results',{}) if len(nodes)==1 and prev.get('target')==target else {}
    def store():put(T/'speed5',json.dumps(dict(ts=int(time.time()),results=results,target=target)))
    store()
    with ThreadPoolExecutor(4) as pool:
        futures={pool.submit(one,n):n for n in nodes}
        for i,f in enumerate(as_completed(futures),1):
            results[futures[f]]=f.result()
            store()
            report('节点测速 %d / %d'%(i,len(nodes)))
    if not any(results[n]>=0 for n in nodes):raise ValueError('请更换测速地址或检查线路')
    return {}
def act(op,v):
    s=state()
    if op in ('policy','lookup','dashboard'):
        if s['mode']!='smart':raise ValueError('请先开启智能自适应模式')
        if op=='policy':return policy(v)
        if op=='lookup':return lookup(cleanhost(v.get('host','')))
        return dashboard(v)
    if op=='leases':return {'items':leases()}
    if op=='bench':return bench(v)
    if op=='check':return check()
    if op=='summary':return summary()
    if op=='status':
        out={k:b for k,b in s.items() if k!='url'}
        gaming=False
        if (T/'online6').exists():
            try: gaming=gaming_now(s)
            except Exception: gaming=False
        out.update(scope=scope(s),autoheal=s.get('autoheal',True),retry_interval=str(s.get('retry_interval','recommend') or 'recommend'),daily_hour=int(s.get('daily_hour',4)),daily_minute=int(s.get('daily_minute',17)),game_watch=bool(s.get('game_watch',True)),game_hold=int(s.get('game_hold',20)),quiet=bool(s.get('quiet',False)),quiet_start=s.get('quiet_start','19:00'),quiet_end=s.get('quiet_end','23:00'),stall_watch=bool(s.get('stall_watch',True)),stall_minutes=int(s.get('stall_minutes',30)),gaming_now=gaming,quiet_now=bool(gaming or quiet_hours(s)),health=saved('health6'),interval=s.get('interval',600),job=progress(),subscription=bool(s.get('url')),ready=P.exists(),boot=ctl('enabled'),online=False)
        try:
            out['version']=api('version')['version']
            data=api('connections')
            out.update(online=(T/'online6').exists(),up=data['uploadTotal'],down=data['downloadTotal'],count=len(data.get('connections') or []))
        except OSError: pass
        return out
    if op=='groups':
        return {k:{'now':p.get('now'),'all':p['all']} for k,p in api('proxies')['proxies'].items() if p['type']=='Selector'}
    if op=='choose':
        result=api('proxies/'+parse.quote(v['group'],safe=''),{'name':v['name']},'PUT')
        if s['mode']=='smart' and v['group'] in LABELS:
            choices=saved_picks()
            choices[v['group']]=v['name']
            put(D/'picks7',json.dumps(choices))
        return result
    if op=='delay': return api('proxies/'+parse.quote(v['name'],safe='')+'/delay?timeout=3500&url=https%3A%2F%2Fwww.gstatic.com%2Fgenerate_204')
    if op=='stop':
        if ctl('running') and not ctl('stop'): raise ValueError('停止失败')
        clear()
        return {}
    if op=='boot':
        if not ctl('enable' if v['on'] else 'disable'): raise ValueError('设置失败')
        return {}
    if op=='restore':
        if P.exists() or S.exists(): raise ValueError('已有配置，跳过恢复')
        a=json.loads((T/'test.json').read_text())
        if a.get('secret')!=(T/'key').read_text() or a.get('redir-port') or a.get('allow-lan'):
            raise ValueError('缓存来源不符或包含接管设置')
        raw=json.dumps({k:a[k] for k in ('proxies','proxy-groups','rules')},ensure_ascii=False)
        build(raw,s)
        put(P,raw)
        s['updated']=int(time.time())
        put(S,json.dumps(s))
    elif op=='refresh': update(s,v.get('url') or s.get('url',''),True)
    elif op=='save':
        s['interval']=int(v.get('interval',600))
        if s['interval'] not in (0,300,600,1800,3600):raise ValueError('请选择可用间隔')
        s.update({k:v[k] for k in ['mode','iface','devices','daily']})
        s['scope']=v.get('scope','include' if s['devices'] else 'local')
        s['autoheal']=bool(v.get('autoheal',s.get('autoheal',True)))
        retry=str(v.get('retry_interval',s.get('retry_interval','recommend')) or 'recommend')
        if retry not in RETRY_CHOICES: raise ValueError('请选择可用的订阅重试间隔')
        s['retry_interval']=retry
        if v.get('daily_time'):
            dh,dm=require_hm(v.get('daily_time'),'每日更新时间')
        else:
            dh=int(v.get('daily_hour',s.get('daily_hour',4)))
            dm=int(v.get('daily_minute',s.get('daily_minute',17)))
            if not (0<=dh<=23 and 0<=dm<=59): raise ValueError('请填写有效的每日更新时间')
        s['daily_hour'],s['daily_minute']=dh,dm
        s['game_watch']=bool(v.get('game_watch',s.get('game_watch',True)))
        hold=int(v.get('game_hold',s.get('game_hold',20)))
        if hold not in GAME_HOLD_CHOICES: raise ValueError('请选择可用的游戏保护时长')
        s['game_hold']=hold
        s['quiet']=bool(v.get('quiet',s.get('quiet',False)))
        sh,sm=require_hm(v.get('quiet_start',s.get('quiet_start','19:00')),'免打扰开始时间')
        eh,em=require_hm(v.get('quiet_end',s.get('quiet_end','23:00')),'免打扰结束时间')
        s['quiet_start']='%02d:%02d'%(sh,sm); s['quiet_end']='%02d:%02d'%(eh,em)
        s['stall_watch']=bool(v.get('stall_watch',s.get('stall_watch',True)))
        stall=int(v.get('stall_minutes',s.get('stall_minutes',30)))
        if stall not in STALL_CHOICES: raise ValueError('请选择可用的连接异常时长')
        s['stall_minutes']=stall
        if scope(s)!='local':
            if not (Path('/sys/class/net')/s['iface']).exists(): raise ValueError('接口不存在')
            result=sp.run(['nft','-c','-f','-'],input=rules(s).replace('table inet flw {','table inet flw_dryrun {').encode(),capture_output=True)
            if result.returncode:raise ValueError('请检查防火墙模块与接管范围')
        if s['daily'] and not s.get('url'): raise ValueError('请先在订阅页绑定地址')
        if P.exists(): build(P.read_text(),s)
        if 'boot' in v and not ctl('enable' if v['boot'] else 'disable'): raise ValueError('设置开机启动失败')
        put(S,json.dumps(s))
        sync_cron(s)
        if ctl('running') and not ctl('restart'):raise ValueError('启动新配置失败')
    elif op=='start':
        if not P.exists(): raise ValueError('请先导入订阅')
        build(P.read_text(),s)
        if not ctl('restart'): raise ValueError('启动失败')
    else: raise ValueError('不支持的操作')
    return {}
def main():
    if sys.argv[1]=='list':
        print('{"manage":{"op":"","data":""}}')
        return
    for d in (D,T):
        d.mkdir(mode=0o700,exist_ok=True)
        if d.is_symlink() or d.stat().st_uid!=0 or d.stat().st_mode & 0o077: raise PermissionError()
    if not (T/'key').exists(): put(T/'key',secrets.token_hex(32))
    if sys.argv[1]=='run': service()
    if sys.argv[1]=='observe':return observe()
    if sys.argv[1]=='libraries':return libraries()
    if sys.argv[1]=='watch': return watch()
    if sys.argv[1]=='worker': return worker()
    import fcntl
    try:
        if sys.argv[1]=='daily':
            s=state()
            if not s.get('daily') or not s.get('url'): return
            if in_quiet(s): return
            op,v='refresh',{'auto':True}
        else:
            x=json.loads(sys.stdin.readline())
            op,v=x['op'],json.loads(x['data'] or '{}')
        if op in ('status','groups','delay','summary','leases','dashboard','lookup'):
            result=act(op,v)
        else:
            with (T/'lock').open('a') as lock:
                try: fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
                except BlockingIOError:
                    rec=progress()
                    print(json.dumps({'error':'正在处理：'+rec.get('text','其他任务')+'，已用 '+str(rec.get('elapsed',0))+' 秒'}))
                    return
                result=queue(op,v,lock) if op in titles else act(op,v)
        print(json.dumps({'result':result}))
    except Exception as e:
        print(json.dumps({'error':explain(e)}))
if __name__=='__main__': main()
