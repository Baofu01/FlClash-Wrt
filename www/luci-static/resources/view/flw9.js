'use strict';
'require view';
'require rpc';
'require poll';
const call=rpc.declare({object:'flw',method:'manage',params:['op','data'],nobatch:true});
async function api(op,data={}){
 const r=await call(op,JSON.stringify(data));
 if(r.error)throw new Error(r.error);
 return r.result;
}
return view.extend({
 handleSaveApply:null,handleSave:null,handleReset:null,
 render:function(){
 const root=E('div',{class:'flw5'});
 root.innerHTML=`<style>
.flw5{--bg:#eff3f9;--fg:#192840;--paper:#fff;--soft:#f1f5fa;--line:#dce4ed;--mut:#54657c;--accent:#304bc2;--ok:#04765d;--bad:#b43716;--sel:#eaf0ff;font:14px/1.55 system-ui,sans-serif;background:var(--bg);color:var(--fg);padding:clamp(12px,2.4vw,30px);border-radius:20px;min-width:0}
.flw5.dark{color-scheme:dark;--bg:#101622;--paper:#1a2333;--fg:#eef3ff;--mut:#afbed4;--soft:#232e42;--line:#344158;--accent:#a7baff;--ok:#6de4bf;--bad:#ffae8e;--sel:#293963}
.flw5 *{box-sizing:border-box;min-width:0}.flw5 [hidden]{display:none!important}
.flw5 .row5,.flw5 .tabs5{display:flex;flex-wrap:wrap;align-items:center;gap:9px}.flw5 .push5{margin-left:auto}
.flw5 .brand5{font-size:21px;letter-spacing:-.6px}.flw5 .logo5{background:#435ada;color:white;border-radius:12px;width:37px;height:37px;display:grid;place-items:center}
.flw5 button,.flw5 select,.flw5 input{font:inherit;background:var(--soft);color:var(--fg);border:1px solid var(--line);border-radius:10px;line-height:1.45;padding:9px 12px;max-width:100%;height:auto;box-shadow:none}
.flw5 button{cursor:pointer;overflow-wrap:anywhere}.flw5 button:hover:not(:disabled),.flw5 button:focus-visible{border-color:var(--accent);color:var(--accent)}
.flw5 button:disabled{opacity:.48;cursor:default}.flw5 .primary5,.flw5 .tabs5 button.chosen5{background:#4055cd;color:#fff;border-color:transparent}.flw5 button.primary5:hover:not(:disabled),.flw5 .tabs5 button.chosen5:hover{background:#3344ad;color:white}
.flw5 small,.flw5 .note5{color:var(--mut);font-size:13px;display:block;overflow-wrap:anywhere}.flw5 .ok5{color:var(--ok)}.flw5 .bad5{color:var(--bad)}
.flw5 .paper5{background:var(--paper);border-radius:17px;padding:clamp(13px,2vw,22px);margin:14px 0;border:1px solid var(--line)}
.flw5 .metrics5{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:15px}.flw5 .metrics5 strong{display:block;font:600 clamp(16px,1.6vw,24px)/1.55 system-ui;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.flw5 .tabs5{margin:18px 0 8px}.flw5 .tabs5 button{border:0;background:transparent;padding:8px 14px}
.flw5 .head5{font-size:17px;font-weight:650}.flw5 label{display:block;margin:15px 0}.flw5 input:not([type=checkbox]){width:100%;margin:6px 0}.flw5 input[type=checkbox]{width:16px;height:16px;vertical-align:middle}
.flw5 .grid5{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(210px,100%),1fr));gap:10px;margin-top:15px}
.flw5 .card5{border:1px solid var(--line);border-radius:12px;display:flex;flex-direction:column;padding:13px;gap:9px}.flw5 .card5.current5{background:var(--sel);border-color:var(--accent)}
.flw5 .node5{padding:0;border:0;background:none;font-weight:600;text-align:left;flex:1}.flw5 .node5:disabled{opacity:1}.flw5 .current5 .node5{color:var(--accent)}.flw5 .tiny5{padding:3px 9px;font-size:12px}
.flw5 .split5{display:grid;grid-template-columns:1fr 1fr;gap:14px}.flw5 .split5 .paper5{margin:0}.flw5 .bar5{border-top:1px solid var(--line);margin-top:14px;padding-top:13px}
.flw5 .tag5{padding:4px 10px;background:var(--soft);border-radius:10px;font-size:13px}.flw5 .status5{margin:9px 0;overflow-wrap:anywhere}
@media(max-width:730px){.flw5 .metrics5{grid-template-columns:1fr 1fr}.flw5 .split5{grid-template-columns:1fr}.flw5 .brand5{font-size:18px}.flw5 .tabs5{gap:2px}.flw5 .tabs5 button{padding:8px}.flw5 .push5{margin-left:0}}
</style>
<div class="row5"><span class="logo5"><svg width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg></span><b class="brand5">FlClash Wrt</b><span class="tag5">R7</span><span class="push5" id="live">连接中</span><button id="theme">深色</button><button class="primary5" disabled id="power">启动</button></div>
<div class="paper5"><div class="metrics5"><div><small>↓ 下载</small><strong id="down">—</strong></div><div><small>↑ 上传</small><strong id="up">—</strong></div><div><small>本次流量</small><strong id="total">—</strong></div><div><small>活动连接</small><strong id="count">—</strong></div></div>
<div class="bar5 row5"><b id="scope">正在获取代理范围</b><span class="tag5" id="modeText"></span><span id="coverage" class="note5"></span></div></div>
<div id="health" class="status5"></div><small id="heallog"></small><div class="status5" id="job" role="status"></div><div class="bad5" id="error" role="alert"></div>
<div class="tabs5"><button class="chosen5">节点</button><button>连接诊断</button><button>订阅</button><button>设置</button><button>智能分流</button></div>
<div class="page5 paper5"><div id="empty">正在读取策略组…</div>
<div id="panel" hidden>
<div class="row5"><select id="group" aria-label="策略组"></select><span id="kind" class="tag5"></span><span id="stats" class="note5 push5"></span></div>
<div id="route" class="bar5"></div>
<div class="row5"><input style="flex:1 1 155px" id="search" aria-label="搜索节点" placeholder="搜索节点或地区"><select id="sort" aria-label="排序"><option value="default">订阅顺序</option><option value="fast">延迟优先</option></select><select id="target" aria-label="测速目标"><option value="google">Google 204</option><option value="gstatic">Gstatic 204</option></select><button class="primary5" id="bench">批量测速</button></div>
<small id="testInfo"></small><div class="grid5" id="nodes"></div></div></div>
<div class="page5" hidden><div class="split5"><div class="paper5"><div class="head5">多站点连通性</div><small>分别检查国内网站、Google、ChatGPT 公共资源、开发和视频服务。结果包含 TLS 握手，不代表登录或播放功能。</small><div id="checks"></div><div class="bar5"><button class="primary5" id="check">开始检测</button></div></div>
<div class="paper5"><div class="head5">当前路径</div><div class="bar5" id="path"></div><small id="guide"></small><div class="bar5">测速与网页加载</div><small>节点测速使用 Mihomo 统一延迟和 HTTPS 204。首页检测使用独立的 HTTPS 请求，耗时通常不同。</small></div></div></div>
<div class="page5 paper5" hidden><div class="head5">Clash 订阅</div><div id="profile" class="bar5"></div><div class="row5 bar5" style="align-items:center"><span>最新更新订阅时间　<strong id="updated">—</strong></span><button class="primary5 push5" id="refresh" type="button">更新订阅</button></div><label>HTTPS 地址<input id="url" type="password" placeholder="已有绑定时可留空；填新地址则重新绑定" autocomplete="off"></label><small>点「更新订阅」立即拉取。已绑定可留空地址；填写新 HTTPS 地址会重新绑定。仅接受可信、包含内联 proxies 的 Clash YAML，最大 2 MiB。未绑定地址时无法自动更新。更新失败保留上次有效配置。</small></div>
<div class="page5 paper5" hidden><div class="head5">运行设置</div><small>智能自适应 = 订阅原规则 + 手动/学习覆盖（下载直连等）。「订阅原规则」只跑订阅、不学习。订阅无 MATCH 时按首个策略组兜底。</small><label>代理模式　<select id="mode"><option value="smart">智能自适应</option><option value="rule">订阅原规则</option><option value="global">全局代理</option><option value="direct">全部直连</option></select></label><label>自动选点检查间隔　<select id="interval"><option value="0">沿用订阅</option><option value="300">5 分钟</option><option value="600">10 分钟</option><option value="1800">30 分钟</option><option value="3600">1 小时</option></select></label><small>沿用订阅的 url-test / fallback 间隔；选具体分钟数则覆盖订阅里的检测间隔。自动恢复仍按订阅 MATCH 策略组测 Google。</small>
<label><input type="checkbox" id="boot"> 开机启动</label>
<label class="row5" style="align-items:center;gap:8px"><input type="checkbox" id="daily"> 每天自动更新已绑定订阅（推荐开启）<input id="daily_time" type="time" value="04:17" aria-label="每日更新时间"></label>
<small>时间可自行修改。若当时正在游戏中（自动检测到），当天定时更新会跳过。</small>
<div class="bar5 head5">接管范围</div><div id="ranges" class="row5" style="margin:12px 0"></div><small id="rangeHelp"></small><div id="pick" hidden><label>设备 IPv4 地址，多个地址用空格分隔<input id="devices" placeholder="点选下方设备，也可手动填写"></label><div class="row5" id="clients"></div><small>来自 DHCP 租约，请为常用设备保留固定地址。</small></div><label id="ifrow">局域网接口<input id="iface"></label><small>仅接管所选接口的公网 IPv4 TCP 和普通 DNS，局域网管理地址直连。其他 UDP 和 IPv6 不接管。</small>
<div class="bar5 head5">自动恢复</div><label><input type="checkbox" id="autoheal"> 启动时检测 Google，每分钟复查（推荐开启）</label>
<label><input type="checkbox" id="game_watch"> 进游戏时自动检测并免打扰（推荐开启）</label>
<label>游戏结束后继续保护　<select id="game_hold"><option value="10">10 分钟</option><option value="20">20 分钟（推荐）</option><option value="30">30 分钟</option><option value="60">60 分钟</option></select></label>
<small>根据连接里的游戏域名、Steam/Xbox/主机常见端口等自动识别。检测到后到游戏流量消失再保护一段时间，期间不自动关/开代理，仍可换节点。</small>
<label class="row5" style="align-items:center;gap:8px"><input type="checkbox" id="quiet"> 额外按固定时段免打扰（可选）<input id="quiet_start" type="time" value="19:00" aria-label="免打扰开始"><span>至</span><input id="quiet_end" type="time" value="23:00" aria-label="免打扰结束"></label>
<label><input type="checkbox" id="stall_watch"> 代理连接过久且无进展时自动更新订阅（推荐开启）</label>
<label>判定时长　<select id="stall_minutes"><option value="15">15 分钟</option><option value="30">30 分钟（推荐）</option><option value="60">60 分钟</option><option value="120">120 分钟</option></select></label>
<label>订阅更新失败后重试间隔　<select id="retry_interval"><option value="recommend">推荐退避（15→30→60→120→360 分钟）</option><option value="15">固定每 15 分钟</option><option value="30">固定每 30 分钟</option><option value="60">固定每 1 小时</option><option value="120">固定每 2 小时</option><option value="360">固定每 6 小时</option></select></label>
<small>卡住时先换低延迟备用节点；仍失败则热更新订阅（不停代理、不拆防火墙，避免断网）。游戏中跳过订阅热更新。需先绑定 HTTPS 订阅地址。</small>
<div class="bar5"><button class="primary5" id="save">保存设置</button></div></div><div class="page5" hidden>
 <div class="paper5">
  <div class="row5"><b class="head5">智能分流</b><span class="tag5" id="learnStatus">等待采样</span><button id="reload7" class="push5">刷新</button></div>
  <div class="bar5 metrics5"><div><small>今日直连 · 估算</small><strong id="cn7">—</strong></div><div><small>今日代理 · 估算</small><strong id="world7">—</strong></div><div><small>学习记录</small><strong id="learnCount">—</strong></div><div><small>手动规则</small><strong id="pinCount">—</strong></div></div>
  <div class="bar5" id="lib7"></div>
  <small>优先级为内网保护、手动指定、下载直连分类、学习结果，然后才是订阅原规则。未知 HTTPS 先按订阅分流，后台只检测证书做学习，不发送网页内容。学习记录在路由器内存，手动规则保存到本机。</small>
 </div>
 <div class="paper5"><b class="head5">查分流 · 改线路</b>
  <div class="row5"><input id="host7" type="text" autocomplete="off" style="flex:1 1 220px" placeholder="输入完整域名，如 chatgpt.com" aria-label="完整域名"><button id="query7" class="primary5">查询规则</button></div>
  <div id="answer7" role="status"></div>
  <div class="row5 bar5"><button id="forceD">固定直连</button><button id="forceP">固定代理</button><button id="forget7">恢复自动</button></div>
  <small>只改该域名的新连接，不含子域名。查询结果按本地规则预测，实际出口以连接列表为准。</small>
 </div>
 <div class="paper5"><div class="row5"><b class="head5">当前连接与记录</b><button class="push5" id="clear7">清空学习记录</button></div>
  <div class="row5 bar5" id="switch7"><button class="primary5">学习与手动规则</button><button>实时连接</button><button>设备用量</button></div>
  <input id="filter7" placeholder="按域名筛选，最多显示 50 条记录" aria-label="筛选域名">
  <div id="rows7"></div><small class="bar5">每 4 秒采样活动连接，短连接可能遗漏。用量在午夜或服务重启后清零，不用于计费。自动记录最多 10000 条。</small>
 </div>
</div>
`;
 const $=k=>root.querySelector('#'+k),all=s=>Array.from(root.querySelectorAll(s)),txt=(k,x)=>$(k).textContent=x;
 const scopes={all:'全部设备',include:'仅指定设备',exclude:'排除指定设备',local:'仅路由器本机'};
 let range='all',leases=[];
 function renderClients(){
  const selected=new Set($('devices').value.trim().split(/[ ,]+/).filter(Boolean));
  $('clients').replaceChildren(...leases.map(item=>{
   const b=E('button');b.textContent=item.name+' · '+item.ip;
   b.classList.toggle('primary5',selected.has(item.ip));b.setAttribute('aria-pressed',String(selected.has(item.ip)));
   b.onclick=()=>{if(selected.has(item.ip))selected.delete(item.ip);else selected.add(item.ip);$('devices').value=[...selected].join(' ');renderClients()};
   return b;
  }))
 }
 function selectRange(k){
  range=k;
  $('pick').hidden=!['include','exclude'].includes(k);$('ifrow').hidden=k==='local';
  txt('rangeHelp',{all:'包括新接入的设备，无需逐个添加。',local:'不接管电脑、手机和其他局域网设备。',include:'只有选中的设备走代理。',exclude:'选中的设备直连，其他设备走代理。'}[k]);
  all('#ranges button').forEach(b=>{b.classList.toggle('primary5',b.value===k);b.setAttribute('aria-pressed',String(b.value===k))});
  if(!$('pick').hidden)api('leases').then(r=>{leases=r.items;renderClients()}).catch(e=>txt('error',e.message))
 }
 for(const [k,name] of Object.entries(scopes)){const b=E('button');b.value=k;b.textContent=name;b.onclick=()=>selectRange(k);$('ranges').append(b)}
 $('devices').oninput=renderClients;
 const labels7={Web:'海外网页',AI:'AI 稳定线路',Media:'海外视频',Social:'海外社交',Dev:'开发工具',Auto:'自动优选',Stable:'优先稳定',DIRECT:'直连',IP:'按目标 IP 判断'};
 let page7=false,list7=0,req7=0;
 function via7(k){return labels7[k]||k}
 async function render7(){
  if(!page7)return;
  const request7=++req7, box=$('rows7');
  if(s?.mode!=='smart'||!s?.online){txt('learnStatus','请启动智能自适应模式');box.replaceChildren();return}
  try{
   const r=await api('dashboard',{q:$('filter7').value.trim()});
   if(request7!==req7)return;
   const t=r.traffic?.totals||{};
   txt('cn7',bytes(t.DIRECT||0));txt('world7',bytes(t.Web||0));txt('learnCount',String(r.count));txt('pinCount',String(r.manual));
   txt('learnStatus',r.monitor.ok&&Date.now()/1000-r.monitor.ts<35?'学习中':'等待采样');
   txt('lib7','订阅规则 + 直连分类库 · 每日 03:41 检查更新'+(r.library.ts?' · '+when(r.library.ts)+' · 失败 '+r.library.failed.length+' 项':''));
   const entries=list7===0?r.rows:list7===1?r.live:Object.entries(r.traffic?.devices||{}).map(([ip,v])=>({ip,...v})).sort((a,b)=>(b.Web+b.DIRECT)-(a.Web+a.DIRECT));
   box.replaceChildren();$('filter7').hidden=list7===2;
   if(!entries.length)box.textContent=['暂无匹配的学习或手动记录。已知域名直接按分类处理。','暂无匹配的活动连接','尚无用量记录'][list7];
   for(const x of entries){
    const row=E('div',{class:'row5 bar5'}),col=E('div'),main=E('b'),sub=E('small');
    col.style.flex='1 1 180px';col.style.overflowWrap='anywhere';
    main.textContent=x.host||x.ip;
    sub.textContent=list7===0?x.why+' · '+(x.until?'到期 '+when(x.until):'长期保留'):list7===1?x.source+' · '+x.rule+' · '+x.node:'直连 '+bytes(x.DIRECT)+' · 代理 '+bytes(x.Web);
    col.append(main,sub);row.append(col);
    if(x.host){
     const tag=E('span',{class:x.via==='DIRECT'?'ok5':'tag5'});tag.textContent=x.via==='WAIT'?'待复查':x.via==='DIRECT'?'直连':'代理';
     const b=E('button',{class:'tiny5'});b.textContent='调整';b.onclick=()=>{$('host7').value=x.host;$('host7').focus();lookup7()};row.append(tag,b);
    }
    box.append(row)
   }
  }catch(e){txt('learnStatus',e.message)}
 }
 async function lookup7(){
  try{
   const r=await api('lookup',{host:$('host7').value.trim()});
   txt('answer7',r.host+'　→　'+via7(r.via)+' · '+r.why)
  }catch(e){txt('answer7',e.message)}
 }
 async function policy7(action){
  const host=$('host7').value.trim();
  if(action==='clear'&&!confirm('清空自动学习记录？手动规则会保留。'))return;
  if(action!=='clear'&&!host){txt('answer7','请先输入完整域名');return}
  try{
   await api('policy',{host,action});await render7();
   if(host)await lookup7();else txt('answer7','学习记录已清空')
  }catch(e){txt('answer7',e.message)}
 }
 $('query7').onclick=lookup7;
 $('host7').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();lookup7()}};
 for(const [k,v] of Object.entries({forceD:'DIRECT',forceP:'Web',forget7:'forget',clear7:'clear'}))$(k).onclick=()=>policy7(v);
 $('reload7').onclick=render7;
 let debounce7;
 $('filter7').oninput=()=>{clearTimeout(debounce7);debounce7=setTimeout(render7,350)};
 all('#switch7 button').forEach((b,i)=>b.onclick=()=>{list7=i;all('#switch7 button').forEach(x=>x.classList.toggle('primary5',x===b));render7()});

 const modeNames={smart:'智能自适应',rule:'规则模式',global:'全局模式',direct:'直连模式'},kindNames={select:'手动选择','url-test':'自动选择',fallback:'故障转移'};
 let s=null,data=null,lastAt=0,waiting=false,loading=false,busy=false,first=true,seq='',lastData=0;
 function theme(v){root.classList.toggle('dark',v);txt('theme',v?'浅色':'深色');localStorage.flw5Theme=v?'dark':'light'}
 theme(localStorage.flw5Theme==='dark'||(!localStorage.flw5Theme&&matchMedia('(prefers-color-scheme:dark)').matches));
 $('theme').onclick=()=>theme(!root.classList.contains('dark'));
 all('.tabs5 button').forEach((b,i)=>b.onclick=()=>{page7=i===4;if(page7)render7();all('.page5').forEach((p,n)=>p.hidden=i!==n);all('.tabs5 button').forEach(x=>x.classList.toggle('chosen5',x===b))});
 function bytes(v){let i=0;while(v>=1024&&i<3){i++;v/=1024}return v.toFixed(1)+' '+['B','KiB','MiB','GiB'][i]}
 function when(ts){return ts?new Date(ts*1000).toLocaleString():'—'}
 function controls(){
  for(const k of ['power','save','refresh','bench','check'])$(k).disabled=waiting||busy||!s;
  if(!s)return;
  $('check').disabled||=!s.online;
  $('bench').disabled||=!s.online;
  $('power').disabled||=!s.ready;
 }
 function path(g){
  const list=[],seen=new Set();
  while(g&&!seen.has(g.name)){seen.add(g.name);list.push(via7(g.name));if(!g.now)break;
   const next=data.groups.find(x=>x.name===g.now);if(!next){list.push(g.now);break}g=next}
  return list.join(' → ');
 }
 function show(){
  if(!data)return;
  const g=data.groups.find(x=>x.name===$('group').value);if(!g)return;
  const manual=g.kind==='select',speed=data.speed||{},results=new Map(Object.entries(speed.results||{})),nodes=new Set(data.nodes);
  txt('kind',kindNames[g.kind]||g.kind);txt('route','当前选择　'+path(g));
  txt('stats',data.nodes.length+' 个节点 · '+data.rules+(s.mode==='smart'?' 条规则（订阅+自适应）':' 条规则'));
  txt('testInfo',speed.ts?('最近测速　'+(speed.target==='google'?'Google':'Gstatic')+' · '+when(speed.ts)):'尚未测速。批量测试只测真实节点，不切换当前策略。');
  const names=g.all.filter(n=>n.toLowerCase().includes($('search').value.trim().toLowerCase()));
  function rank(n){return results.get(n)>=0?results.get(n):Infinity}
  if($('sort').value==='fast')names.sort((a,b)=>rank(a)-rank(b));
  const box=$('nodes');box.replaceChildren();
  if(!names.length)box.textContent='没有匹配的节点';
  for(const name of names){
   const cur=g.now===name,d=results.get(name),real=nodes.has(name),card=E('div',{class:'card5'+(cur?' current5':'')});
   const b=E('button',{class:'node5'});b.textContent=(cur?'✓ ':'')+(real?name:via7(name));b.disabled=!manual||cur||busy;
   b.onclick=()=>run('choose',{group:g.name,name});
   const row=E('div',{class:'row5'}),tag=E('small',{class:d>=0?'ok5':d<0?'bad5':''});
   tag.textContent=real?(d>=0?d+' ms':d<0?'超时或失败':'未测速'):(data.groups.some(x=>x.name===name)?'策略组':'内置策略');
   row.append(tag);if(real){const test=E('button',{class:'tiny5 push5'});test.textContent='测速';test.disabled=busy;test.onclick=()=>run('bench',{name,target:$('target').value});row.append(test)}
   card.append(b,row);box.append(card)
  }
 }
 function viewData(){
  let sel=$('group'),prev=sel.value;
  const choices=data.groups;
  sel.replaceChildren(...choices.map(g=>new Option(via7(g.name),g.name)));
  if(choices.some(g=>g.name===prev))sel.value=prev;else if(s.mode==='global')sel.value='GLOBAL';
  txt('path',s.mode==='direct'?'全部直连':(s.mode==='rule'?'当前策略组示例 · ':'')+path(choices.find(x=>x.name===sel.value)));
  const d=data.diag||{},box=$('checks');box.replaceChildren();
  if(!d.rows)box.textContent='尚未检测';
  for(const r of d.rows||[]){let p=E('div',{class:'bar5 '+(r.ok?'ok5':'bad5')});p.textContent=r.label+'　'+(r.status?'HTTP '+r.status:'请求失败')+' · '+r.ms+' ms';box.append(p)}
  if(d.ts){let p=E('small');p.textContent='最近检测 '+when(d.ts);box.append(p)}
  show()
 }
 async function sync(force=false){
  if(loading)return;loading=true;
  try{
   const next=await api('status'),now=Date.now(),job=next.job||{},id=[next.online,next.updated,next.mode,job.ts,job.done,job.text].join('|');
   busy=!!job.text&&!job.done;
   txt('live',next.online?'运行中 · '+next.version:'服务已停止');$('live').className=next.online?'ok5':'';
   txt('power',next.online?'停止':'启动');
   txt('job',(job.text||'')+(busy?'　'+job.elapsed+' 秒':''));$('job').className='status5 '+(job.done?(job.ok?'ok5':'bad5'):'');
   for(const k of ['up','down'])txt(k,next.online&&s?.online&&now>lastAt?bytes(Math.max(0,next[k]-s[k])*1000/(now-lastAt))+'/s':'—');
   txt('total',next.online?bytes(next.up+next.down):'—');txt('count',next.count??'—');
   s=next;lastAt=now;
   txt('modeText',modeNames[s.mode]);txt('scope',scopes[s.scope]+(s.scope==='local'?'':' · '+s.iface));
   txt('coverage',s.scope!=='local'?'IPv4 TCP + DNS':'127.0.0.1:17890 · 不接管电脑');
   txt('guide',s.scope!=='local'?'接管范围：'+scopes[s.scope]+'。本机诊断独立于客户端流量。':'未设置局域网设备。电脑和手机不会自动通过此服务联网。');
   txt('profile',s.subscription?'订阅已绑定':s.ready?'已恢复本地配置，自动更新需绑定地址':'尚未导入配置');
   txt('updated',s.updated?when(s.updated):'尚未更新');
   const h=s.health||{},enabled=s.online&&s.autoheal&&s.mode!=='direct';
   txt('health',enabled?'自动恢复'+(s.gaming_now?' · 游戏中':(s.quiet_now?' · 免打扰中':''))+' · '+(h.text||'启动检测中')+(h.ts?' · '+when(h.ts):''):'');
   $('health').className='status5 '+(h.level==='ok'?'ok5':h.level==='bad'?'bad5':'');
   txt('heallog',enabled&&h.action?'最近处理 · '+h.action+' · '+when(h.when):'');
   if(first||job.done&&job.text==='导入订阅成功'&&seq!==id){
    for(const k of ['mode','interval','iface','devices','retry_interval','stall_minutes','game_hold','quiet_start','quiet_end'])$(k).value=s[k]??($(k).value);
    $('daily_time').value=`${String(s.daily_hour??4).padStart(2,'0')}:${String(s.daily_minute??17).padStart(2,'0')}`;
    for(const k of ['boot','daily','autoheal','game_watch','quiet','stall_watch'])$(k).checked=!!s[k];
    if(!$('retry_interval').value)$('retry_interval').value='recommend';
    if(!$('stall_minutes').value)$('stall_minutes').value='30';
    if(!$('game_hold').value)$('game_hold').value='20';
    selectRange(s.scope);first=false
   }
   if(!s.online){data=null;txt('empty',s.ready?'启动服务后查看节点':'请在订阅页导入配置');txt('path','未运行');txt('checks','服务已停止')}
   else if(force||!data||id!==seq||now-lastData>30000){
    data=await api('summary');viewData();lastData=now;
   }
   $('panel').hidden=!data;$('empty').hidden=!!data;seq=id;if(page7)await render7()
  }catch(e){txt('error','读取失败 · '+e.message)}finally{loading=false;controls()}
 }
 async function run(op,v={}){
  if(waiting||busy)return;
  waiting=true;controls();txt('error','');txt('job','正在提交…');
  try{
   const r=await api(op,v);
   if(op==='refresh'){$('url').value='';first=true}
   if(op==='choose')txt('job','已切换节点');
   busy=!!r.queued;seq='';await sync(true)
  }catch(e){txt('error',e.message);txt('job','')}finally{waiting=false;controls()}
 }
 $('group').onchange=()=>{$('search').value='';show()};
 $('search').oninput=$('sort').onchange=show;
 $('power').onclick=()=>run(s.online?'stop':'start');
 $('bench').onclick=()=>run('bench',{target:$('target').value});
 $('check').onclick=()=>run('check');
 $('refresh').onclick=()=>run('refresh',{url:$('url').value.trim()});
 $('save').onclick=()=>{
  const devices=['include','exclude'].includes(range)?$('devices').value.trim():'';
  if(['include','exclude'].includes(range)&&!devices){txt('error','请至少选择一台设备');return}
  if((range!==s.scope||devices!==s.devices||$('iface').value.trim()!==s.iface)&&!confirm('确认修改接管范围？ '+scopes[range]+' '+devices))return;
  run('save',{scope:range,autoheal:$('autoheal').checked,mode:$('mode').value,interval:Number($('interval').value),iface:$('iface').value.trim(),devices,daily:$('daily').checked,daily_time:$('daily_time').value||'04:17',boot:$('boot').checked,retry_interval:$('retry_interval').value||'recommend',game_watch:$('game_watch').checked,game_hold:Number($('game_hold').value||20),quiet:$('quiet').checked,quiet_start:$('quiet_start').value||'19:00',quiet_end:$('quiet_end').value||'23:00',stall_watch:$('stall_watch').checked,stall_minutes:Number($('stall_minutes').value||30)})
 };
 controls();poll.add(()=>sync(),3);
 return root
 }
});
