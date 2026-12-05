const BASE = 'https://www.cherkasyoblenergo.com';
const MONTHS = [['sichnia','sichnya'],['liutoho'],['bereznia','bereznya'],['kvitnia','kvitnya'],['travnia','travnya'],['chervnia','chervnya'],['lypnia','lypnya'],['serpnia','serpnya'],['veresnia','veresnya'],['zhovtnya','zhovtnia'],['lystopada'],['hrudnia','hrudnya']];

function kyivToday() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Kyiv', day: 'numeric', month: 'numeric' }).formatToParts(new Date());
  return { d: +parts.find(p => p.type === 'day').value, m: +parts.find(p => p.type === 'month').value };
}

async function get(url, tried) {
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'uk' }, cf: { cacheTtl: 600, cacheEverything: true } });
    tried.push(url + ' ' + r.status);
    return r.ok ? await r.text() : null;
  } catch (e) { tried.push(url + ' ERR'); return null; }
}

function parse(html) {
  const text = html.replace(/<(br|\/p|\/li|\/div|\/h\d|\/tr)[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ');
  const out = {};
  const re = /(?<![\d.:])(\d)\.(\d)\s+((?:\d{1,2}\s*:\s*\d{2}\s*[-–—]\s*\d{1,2}\s*:\s*\d{2}[,;\s]*)+)/g;
  for (const m of text.matchAll(re)) {
    const q = m[1] + '.' + m[2];
    if (out[q]) continue;
    out[q] = [...m[3].matchAll(/(\d{1,2})\s*:\s*\d{2}\s*[-–—]\s*(\d{1,2})\s*:\s*\d{2}/g)].map(x => [+x[1], +x[2]]);
  }
  return out;
}

async function schedule() {
  const { d, m } = kyivToday();
  const tried = [];
  const cand = new Set();
  let reachable = false;
  for (const p of ['/off', '/media', '/']) {
    const page = await get(BASE + p, tried);
    if (!page) continue;
    reachable = true;
    for (const x of page.matchAll(/href="([^"]*hpv-na-[^"]*)"/g)) {
      const href = x[1].split('?')[0];
      if (MONTHS[m - 1].some(n => href.includes('hpv-na-' + d + '-' + n))) cand.add(href.startsWith('http') ? href : BASE + href);
    }
  }
  for (const n of MONTHS[m - 1]) {
    cand.add(BASE + '/media/onovleno-hrafik-pohodynnykh-vidklyuchen-hpv-na-' + d + '-' + n);
    cand.add(BASE + '/media/hrafik-pohodynnykh-vidklyuchen-hpv-na-' + d + '-' + n);
  }
  const list = [...cand].sort((a, b) => (b.includes('onovleno') ? 1 : 0) - (a.includes('onovleno') ? 1 : 0));
  for (const u of list) {
    const page = await get(u, tried);
    if (!page) continue;
    const q = parse(page);
    if (Object.keys(q).length) return { found: true, reachable: true, source: u, q, tried };
  }
  return { found: false, reachable, q: {}, tried };
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/api/schedule') {
      const data = await schedule();
      if (!url.searchParams.get('debug')) delete data.tried;
      return new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=300' } });
    }
    return new Response(HTML, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
  }
};

const HTML = String.raw`<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Світло</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;700;800&display=swap">
<style>
:root{box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px);
--bg:#f3f5f2;--card:#fff;--line:#dfe4de;--text:#15191a;--mute:#6b7773;--on:#2fc98b;--off:#d9534a;--onbg:#e1f6ec;--offbg:#fae4e2;--chip:#e8ece7}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#121212;--card:#1c1c1c;--line:#2c2c2c;--text:#f2f4f3;--mute:#8f9a96;--on:#57e8ab;--off:#c9594f;--onbg:#143225;--offbg:#34201e;--chip:#242424}}
:root[data-theme="dark"]{--bg:#121212;--card:#1c1c1c;--line:#2c2c2c;--text:#f2f4f3;--mute:#8f9a96;--on:#57e8ab;--off:#c9594f;--onbg:#143225;--offbg:#34201e;--chip:#242424}
*,*::before,*::after{box-sizing:inherit}
html{scroll-padding-top:env(safe-area-inset-top,0px)}
body{margin:0;background:var(--bg);color:var(--text);font-family:'Manrope',system-ui,sans-serif;min-height:100vh;display:flex;justify-content:center}
.app{width:100%;max-width:480px;padding:16px 16px 96px}
button,select,input{font:inherit;color:inherit}
button{cursor:pointer;border:0;background:none}
:focus-visible{outline:2px solid var(--on);outline-offset:2px}
.tabs{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}
.tabs button{flex:none;padding:10px 18px;border-radius:999px;background:var(--chip);font-weight:700;color:var(--mute)}
.tabs button.on{background:var(--text);color:var(--bg)}
.hero{margin-top:16px;border-radius:28px;padding:28px 24px;transition:background .4s}
.hero.on{background:var(--onbg)}.hero.off{background:var(--offbg)}
.hero .l{font-weight:700;font-size:18px;color:var(--mute)}
.hero .t{font-weight:800;font-size:clamp(76px,26vw,116px);line-height:1;letter-spacing:-.04em;margin:6px 0}
.hero.on .t{color:var(--on)}.hero.off .t{color:var(--off)}
.hero .s{font-weight:500;color:var(--mute)}
.sub{margin:12px 4px 0;color:var(--mute);font-size:14px}
.card{margin-top:16px;background:var(--card);border:1px solid var(--line);border-radius:28px;padding:20px}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px 8px}
.grid div{display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px}
.grid i{flex:1;height:26px;border-radius:9px}
.grid .cur span{text-decoration:underline}
svg{display:block;width:100%;height:auto}
.nav{position:fixed;left:0;right:0;bottom:0;display:flex;justify-content:center;background:var(--card);border-top:1px solid var(--line);padding-bottom:env(safe-area-inset-bottom,0px)}
.nav div{display:flex;width:100%;max-width:480px}
.nav button{flex:1;padding:14px 0;font-weight:700;color:var(--mute)}
.nav button.on{color:var(--on)}
h2{font-size:22px;margin:8px 4px 0}
h3{font-size:15px;color:var(--mute);margin:0 0 12px}
.seg{display:flex;background:var(--chip);border-radius:16px;padding:4px;gap:4px}
.seg button{flex:1;padding:10px 4px;border-radius:12px;font-weight:700;color:var(--mute);font-size:14px}
.seg button.on{background:var(--card);color:var(--text)}
.loc{border:1px solid var(--line);border-radius:20px;padding:14px;margin-bottom:12px}
.loc label{display:block;font-size:13px;color:var(--mute);margin:10px 0 4px}
.loc label:first-child{margin-top:0}
.loc input,.loc select{width:100%;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--bg)}
.row{display:flex;gap:10px}.row>div{flex:1}
.del{margin-top:12px;color:var(--off);font-weight:700}
.add{width:100%;padding:14px;border-radius:16px;background:var(--text);color:var(--bg);font-weight:800}
.note{font-size:12px;color:var(--mute);text-align:center;margin-top:16px}
</style>
<script src="https://telegram.org/js/telegram-web-app.js"></script>
</head>
<body>
<div class="app" id="app"></div>
<div class="nav"><div id="nav"></div></div>
<script>
var OBL=['Черкаська'];
var Q=['1.1','1.2','2.1','2.2','3.1','3.2','4.1','4.2','5.1','5.2','6.1','6.2'];
var S={locs:[{id:1,name:'Дім',oblast:'Черкаська',queue:'3.1'},{id:2,name:'Робота',oblast:'Черкаська',queue:'1.2'}],active:1,theme:'auto',view:'both',tab:'home'};
try{var raw=localStorage.getItem('svitlo');if(raw){var p=JSON.parse(raw);if(p&&p.locs&&p.locs.length)S=Object.assign(S,p,{tab:'home'})}}catch(e){}
S.locs.forEach(function(x){if(OBL.indexOf(x.oblast)<0)x.oblast='Черкаська'});
function save(){try{localStorage.setItem('svitlo',JSON.stringify(S))}catch(e){}}
var API=null;function loadApi(){function bad(){API={found:false,reachable:false,q:{}};render()}try{fetch('/api/schedule').then(function(r){return r.json()}).then(function(j){API=j;render()}).catch(bad)}catch(e){bad()}}
function theme(){var r=document.documentElement;if(S.theme==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',S.theme)}
function okApi(){return API&&(API.found||API.reachable)}
function sched(l){var a=[];for(var n=0;n<24;n++)a.push(true);if(API&&API.found&&API.q[l.queue])API.q[l.queue].forEach(function(r){if(r[1]<=r[0]){for(var j=r[0];j<24;j++)a[j]=false;for(var k=0;k<r[1];k++)a[k]=false}else for(var j2=r[0];j2<r[1]&&j2<24;j2++)a[j2]=false});return a}
function pad(n){return(n<10?'0':'')+n}
function cur(){return S.locs.filter(function(l){return l.id===S.active})[0]||S.locs[0]}
function arc(cx,cy,r1,r2,a1,a2){function P(r,a){var t=a*Math.PI/180;return[(cx+r*Math.sin(t)).toFixed(1),(cy-r*Math.cos(t)).toFixed(1)]}
var p1=P(r2,a1),p2=P(r2,a2),p3=P(r1,a2),p4=P(r1,a1);return'M'+p1+'A'+r2+' '+r2+' 0 0 1 '+p2+'L'+p3+'A'+r1+' '+r1+' 0 0 0 '+p4+'Z'}
function radial(sc,h,now){var o='<svg viewBox="0 0 340 340" role="img" aria-label="Радіальний графік на добу">';
for(var i=0;i<24;i++){var a=i*15-7.5,b=i*15+7.5,m=i*15*Math.PI/180;
o+='<path d="'+arc(170,170,66,160,a,b)+'" fill="'+(sc[i]?'var(--on)':'var(--off)')+'" stroke="var(--card)" stroke-width="2.5"'+(i===h?' opacity="1"':' opacity=".92"')+'/>';
o+='<text x="'+(170+116*Math.sin(m)).toFixed(1)+'" y="'+(170-116*Math.cos(m)+5).toFixed(1)+'" text-anchor="middle" font-size="14" font-weight="800" fill="#101414">'+pad(i)+'</text>'}
var m2=h*15*Math.PI/180;
o+='<path d="'+arc(170,170,66,160,h*15-7.5,h*15+7.5)+'" fill="none" stroke="var(--text)" stroke-width="4"/>';
o+='<text x="170" y="180" text-anchor="middle" font-size="30" font-weight="800" fill="var(--text)">'+pad(h)+':'+pad(now.getMinutes())+'</text></svg>';return o}
function render(){theme();var l=cur(),sc=sched(l),now=new Date(),h=now.getHours(),st=sc[h],e=h;while(e<24&&sc[e]===st)e++;
var left=e*60-(h*60+now.getMinutes()),lt=Math.floor(left/60)+' год '+left%60+' хв';
var A=document.getElementById('app'),o='';
if(S.tab==='home'){
o+='<div class="tabs" role="tablist">'+S.locs.map(function(x){return'<button role="tab" class="'+(x.id===S.active?'on':'')+'" data-loc="'+x.id+'">'+esc(x.name||'Без назви')+'</button>'}).join('')+'</div>';
if(!okApi()){o+='<div class="card"><h3>'+(API?'Немає звʼязку з сайтом обленерго. Спробую ще раз за 10 хвилин.':'Завантажую графік…')+'</h3></div>'}else{
if(S.view!=='radial')o+='<div class="hero '+(st?'on':'off')+'"><div class="l">'+(st?'Є світло до':'Немає світла до')+'</div><div class="t">'+pad(e%24)+':00</div><div class="s">ще '+lt+'</div></div>';
else o+='<div class="sub" style="font-size:18px;color:var(--text);font-weight:800">'+(st?'Є світло до ':'Немає світла до ')+pad(e%24)+':00</div>';
o+='<div class="sub">'+esc(l.oblast)+', черга '+l.queue+'</div>';
if(S.view!=='digits')o+='<div class="card">'+radial(sc,h,now)+'</div>';
o+='<div class="card"><h3>Сьогодні по годинах</h3><div class="grid">'+sc.map(function(v,i){return'<div class="'+(i===h?'cur':'')+'"><span>'+pad(i)+'</span><i style="background:var(--'+(v?'on':'off')+')"></i></div>'}).join('')+'</div></div>';
o+='<div class="note">'+(API.found?'Дані: Черкасиобленерго, оновлюється кожні 10 хвилин':'На сьогодні графіка відключень немає')+'</div>'}}
else{
o+='<h2>Налаштування</h2><div class="card"><h3>Тема</h3><div class="seg">'+[['auto','Авто'],['light','Світла'],['dark','Темна']].map(function(x){return'<button class="'+(S.theme===x[0]?'on':'')+'" data-theme-set="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div>';
o+='<h3 style="margin-top:20px">Як показувати час</h3><div class="seg">'+[['digits','Цифри'],['radial','Кружок'],['both','Обидва']].map(function(x){return'<button class="'+(S.view===x[0]?'on':'')+'" data-view="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div></div>';
o+='<div class="card"><h3>Локації</h3>'+S.locs.map(function(x){return'<div class="loc"><label>Назва</label><input data-f="name" data-id="'+x.id+'" value="'+esc(x.name)+'" maxlength="20"><div class="row"><div><label>Область</label><select data-f="oblast" data-id="'+x.id+'">'+OBL.map(function(z){return'<option'+(z===x.oblast?' selected':'')+'>'+z+'</option>'}).join('')+'</select></div><div><label>Черга</label><select data-f="queue" data-id="'+x.id+'">'+Q.map(function(z){return'<option'+(z===x.queue?' selected':'')+'>'+z+'</option>'}).join('')+'</select></div></div>'+(S.locs.length>1?'<button class="del" data-del="'+x.id+'">Видалити локацію</button>':'')+'</div>'}).join('')+'<button class="add" id="add">Додати локацію</button></div>'}
A.innerHTML=o;
document.getElementById('nav').innerHTML='<button class="'+(S.tab==='home'?'on':'')+'" data-tab="home">Головна</button><button class="'+(S.tab==='set'?'on':'')+'" data-tab="set">Налаштування</button>'}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
document.addEventListener('click',function(ev){var t=ev.target.closest('button');if(!t)return;var d=t.dataset;
if(d.tab)S.tab=d.tab;else if(d.loc)S.active=+d.loc;else if(d.themeSet)S.theme=d.themeSet;else if(d.view)S.view=d.view;
else if(d.del){S.locs=S.locs.filter(function(x){return x.id!==+d.del});if(S.active===+d.del)S.active=S.locs[0].id}
else if(t.id==='add'){var id=Date.now();S.locs.push({id:id,name:'Нова локація',oblast:'Черкаська',queue:'1.1'});S.active=id}else return;
save();render()});
document.addEventListener('change',function(ev){var t=ev.target,d=t.dataset;if(!d.f)return;S.locs.forEach(function(x){if(x.id===+d.id)x[d.f]=t.value});save();if(d.f!=='name')render()});
render();loadApi();setInterval(loadApi,600000);setInterval(function(){if(S.tab==='home'&&!document.activeElement.closest('.loc'))render()},60000);
try{Telegram.WebApp.ready();Telegram.WebApp.expand()}catch(e){}
</script>
</body>
</html>
`;
      
