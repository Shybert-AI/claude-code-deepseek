/**
 * Claude Code Config UI
 * 启动 Web 配置界面
 * 
 * 使用方法:
 *   bun run external_tools/config_server.cjs
 *   访问 http://localhost:3456
 */

const HTML = `<!DOCTYPE html>
<html lang="zh">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Claude Code Settings</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
:root{--bg:#f2f2f7;--white:#fff;--card:#fff;--sep:rgba(0,0,0,.06);--t1:#1d1d1f;--t2:#6e6e73;--t3:#aeaeb2;--blue:#0071e3;--green:#34c759;--red:#ff3b30;--purple:#af52de;--indigo:#5856d6;--r:16px;--shadow:0 1px 3px rgba(0,0,0,.04),0 4px 12px rgba(0,0,0,.04)}
body{font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif;background:var(--bg);color:var(--t1);font-size:14px;line-height:1.5}
.topbar{position:sticky;top:0;z-index:50;height:52px;background:rgba(242,242,247,.9);backdrop-filter:blur(20px);border-bottom:1px solid var(--sep);padding:0 24px;display:flex;align-items:center;gap:20px}
.topbar-brand{display:flex;align-items:center;gap:10px}
.topbar-icon{width:30px;height:30px;border-radius:8px;background:linear-gradient(135deg,var(--indigo),var(--blue));display:flex;align-items:center;justify-content:center}
.topbar-icon svg{width:16px;height:16px;fill:#fff}
.topbar-title{font-size:15px;font-weight:700;letter-spacing:-.02em}
.tabs{display:flex;gap:8px;flex:1;overflow-x:auto}
.tab{padding:6px 12px;border-radius:7px;font-size:13px;font-weight:500;color:var(--t2);cursor:pointer;white-space:nowrap}
.tab:hover{color:var(--t1);background:rgba(0,0,0,.04)}
.tab.on{color:var(--blue);background:rgba(0,113,227,.06);font-weight:600}
.container{max-width:800px;margin:0 auto;padding:28px 20px 80px}
.panel{display:none;animation:fadeUp .22s ease}
.panel.on{display:block}
@keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.pg-h{margin-bottom:24px}
.pg-h h1{font-size:28px;font-weight:800;letter-spacing:-.04em}
.pg-h p{color:var(--t3);font-size:13px;margin-top:2px}
.grid{display:grid;gap:14px}
.g2{grid-template-columns:repeat(2,1fr)}
.card{background:var(--card);border-radius:var(--r);padding:22px;box-shadow:var(--shadow);border:1px solid var(--sep)}
.card-t{font-size:13px;font-weight:600;color:var(--t2);margin-bottom:8px}
.stat-card{text-align:center;padding:28px 16px}
.stat-n{font-size:42px;font-weight:800;letter-spacing:-.04em}
.stat-n.blue{color:var(--blue)}
.stat-n.green{color:var(--green)}
.stat-l{font-size:11px;font-weight:600;color:var(--t3);text-transform:uppercase;letter-spacing:.06em;margin-top:4px}
.inp{width:100%;padding:10px 14px;background:var(--bg);border:1px solid var(--sep);border-radius:8px;color:var(--t1);font-size:13px;outline:none}
.inp:focus{border-color:var(--blue);box-shadow:0 0 0 3px rgba(0,113,227,.1)}
.inp-mono{font-family:ui-monospace,monospace}
textarea.inp{min-height:140px;resize:vertical;line-height:1.6}
.field{margin-bottom:14px}
.field-l{font-size:12px;font-weight:600;color:var(--t2);margin-bottom:5px}
.btn{display:inline-flex;padding:10px 22px;border-radius:8px;border:none;font-size:14px;font-weight:600;cursor:pointer}
.btn-p{background:var(--blue);color:#fff}
.btn-p:hover{filter:brightness(1.05)}
.btn-s{background:var(--white);color:var(--t1);border:1px solid var(--sep)}
.acts{display:flex;gap:8px;margin-top:20px}
select.inp{appearance:none;cursor:pointer;padding-right:36px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23aeaeb2' stroke-width='1.5'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center}
.toast{position:fixed;bottom:28px;left:50%;transform:translateX(-50%)translateY(16px)scale(.95);padding:11px 22px;background:var(--t1);color:#fff;border-radius:100px;font-size:13px;opacity:0;transition:all .35s;pointer-events:none;z-index:100}
.toast.show{opacity:1;transform:translateX(-50%)translateY(0)scale(1)}
.items{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
.it{background:var(--white);border-radius:12px;padding:18px;box-shadow:var(--shadow);border:1px solid var(--sep)}
.it-head{display:flex;align-items:center;gap:8px;margin-bottom:4px}
.it-dot{width:8px;height:8px;border-radius:50%;background:var(--green)}
.it-name{font-size:15px;font-weight:600}
.it-path{font-size:11px;color:var(--t3);font-family:ui-monospace,monospace;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.it-acts{display:flex;gap:6px;margin-top:12px}
.it-btn{padding:5px 12px;border-radius:6px;border:1px solid var(--sep);background:var(--white);color:var(--t2);font-size:12px;font-weight:500;cursor:pointer}
.it-btn:hover{background:var(--bg)}
.it-btn.del{color:var(--red);border-color:rgba(255,59,48,.2)}
.it-btn.del:hover{background:rgba(255,59,48,.06)}
.empty{grid-column:1/-1;text-align:center;padding:48px 20px;color:var(--t3);background:var(--white);border-radius:var(--r);border:1px dashed var(--sep)}
.lang-btn{padding:5px 10px;border-radius:6px;border:1px solid var(--sep);background:var(--white);color:var(--t2);font-size:12px;font-weight:600;cursor:pointer}
.lang-btn:hover{border-color:var(--blue);color:var(--blue)}
.topbar-right{display:flex;gap:8px;flex-shrink:0}
@media (max-width:768px){.g2,.items{grid-template-columns:1fr}}
</style>
</head>
<body>
<div class="topbar">
  <div class="topbar-brand">
    <div class="topbar-icon"><svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg></div>
    <span class="topbar-title">Claude Code</span>
  </div>
  <div class="tabs" id="tabs"></div>
  <div class="topbar-right">
    <button class="lang-btn" onclick="toggleLang()" id="lang-btn">EN</button>
  </div>
</div>
<div class="container" id="app"></div>
<div class="toast" id="toast"></div>
<script>
let lang = 'zh'
const T = {
  en:{overview:'Overview',model:'Model',agents:'Agents',skills:'Skills',mcp:'MCP',claudemd:'CLAUDE.md',dash:'Dashboard',curModel:'Current',auth:'Auth',save:'Save',saved:'Saved',provider:'Provider',model:'Model',apiKey:'API Key',add:'Add',server:'Server'},
  zh:{overview:'概览',model:'模型',agents:'智能体',skills:'技能',mcp:'MCP',claudemd:'CLAUDE.md',dash:'控制面板',curModel:'当前',auth:'认证',save:'保存',saved:'已保存',provider:'提供商',model:'模型',apiKey:'API密钥',add:'添加',server:'服务器'}
}
const t = k => T[lang][k] || k
function toast(m){const el=$('toast');el.textContent=m;el.classList.add('show');setTimeout(()=>el.classList.remove('show'),2200)}
function $(id){return document.getElementById(id)}
async function api(p,m,b){const o={method:m||'GET'};if(b){o.headers={'Content-Type':'application/json'};o.body=JSON.stringify(b)};return(await fetch('/api/'+p,o)).json()}
function toggleLang(){lang=lang==='en'?'zh':'en';$('lang-btn').textContent=lang.toUpperCase();render()}
function renderTabs(){$('tabs').innerHTML=['home','model','mcp','agents','skills','claudemd'].map(id=>'<div class="tab'+(id==='home'?' on':'')+'" data-p="'+id+'">'+t(id)+'</div>').join('');document.querySelectorAll('.tab').forEach(el=>el.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.remove('on'));document.querySelectorAll('.panel').forEach(x=>x.classList.remove('on'));el.classList.add('on');$('p-'+el.dataset.p).classList.add('on')})}
function render(){$('lang-btn').textContent=lang.toUpperCase();renderTabs();$('app').innerHTML='<div class="panel on" id="p-home"><div class="pg-h"><h1>'+t('dash')+'</h1></div><div class="grid g2" style="margin-bottom:14px"><div class="card stat-card"><div class="stat-n blue" id="h-mod">Auto</div><div class="stat-l">'+t('model')+'</div></div><div class="card stat-card"><div class="stat-n green" id="h-auth">OAuth</div><div class="stat-l">'+t('auth')+'</div></div></div><div class="grid g2"><div class="card"><div class="card-t">'+t('provider')+'</div><select class="inp" id="f-prov"><option value="deepseek">DeepSeek</option><option value="anthropic">Anthropic</option></select></div><div class="card"><div class="card-t">'+t('apiKey')+'</div><input class="inp inp-mono" id="f-key" placeholder="sk-..."></div></div><div class="acts"><button class="btn btn-p" onclick="saveM()">'+t('save')+'</button></div></div><div class="panel" id="p-model"><div class="pg-h"><h1>'+t('model')+'</h1></div><div class="card"><div class="card-t">API Key</div><input class="inp inp-mono" id="f-key2" placeholder="sk-..." style="margin-top:12px"><div class="acts"><button class="btn btn-p" onclick="saveM()">'+t('save')+'</button></div></div></div><div class="panel" id="p-mcp"><div class="pg-h"><h1>'+t('mcp')+'</h1></div><div class="items" id="m-list"></div><div class="card"><div class="card-t">'+t('add')+t('server')+'</div><div style="margin-top:14px"><div class="field"><div class="field-l">Name</div><input class="inp" id="f-mn" placeholder="my-server"></div><button class="btn btn-p" onclick="mkMcp()">'+t('add')+'</button></div></div></div><div class="panel" id="p-agents"><div class="pg-h"><h1>'+t('agents')+'</h1></div><div class="items" id="a-list"></div></div><div class="panel" id="p-skills"><div class="pg-h"><h1>'+t('skills')+'</h1></div><div class="items" id="s-list"></div></div><div class="panel" id="p-claudemd"><div class="pg-h"><h1>'+t('claudemd')+'</h1></div><div class="card"><textarea class="inp" id="f-cm" style="min-height:300px" placeholder="# Project Instructions"></textarea><div class="acts"><button class="btn btn-p" onclick="saveCm()">'+t('save')+'</button></div></div></div>'}
async function loadAll(){const S=await api('settings');const e=S.user.env||{};$('f-key').value=e.DEEPSEEK_API_KEY||e.ANTHROPIC_API_KEY||'';$('f-key2').value=e.DEEPSEEK_API_KEY||e.ANTHROPIC_API_KEY||'';$('h-mod').textContent=e.DEEPSEEK_API_KEY?'DeepSeek':e.ANTHROPIC_API_KEY?'Anthropic':'Auto';$('h-auth').textContent=e.DEEPSEEK_API_KEY||e.ANTHROPIC_API_KEY?'API':'OAuth';loadMc();loadA();loadSk();loadCm()}
async function saveM(){const s={...S.user};if(!s.env)s.env={};s.env.DEEPSEEK_API_KEY=$('f-key').value;if($('f-prov').value==='anthropic'){s.env.ANTHROPIC_API_KEY=$('f-key').value}else{delete s.env.ANTHROPIC_API_KEY}await api('settings','POST',{scope:'user',settings:s});toast(t('saved'));loadAll()}
async function loadMc(){const MC=await api('mcp');const sv=Object.entries(MC.mcpServers||{});const el=$('m-list');if(!sv.length){el.innerHTML='<div class="empty"><p>No MCP servers</p></div>';return}el.innerHTML=sv.map(([n,c])=>'<div class="it"><div class="it-head"><div class="it-dot"></div><div class="it-name">'+n+'</div></div><div class="it-path">'+(c.command||c.url||'')+'</div></div>').join('')}
async function mkMcp(){const n=$('f-mn')?.value.trim();if(!n)return;const c=await api('mcp');if(!c.mcpServers)c.mcpServers={};c.mcpServers[n]={type:'stdio',command:'npx',args:['-y','open-websearch@latest']};await api('mcp','POST',c);toast('Added');$('f-mn').value='';loadMc()}
async function loadA(){const a=await api('agents');$('a-list').innerHTML=a.length?a.map(x=>'<div class="it"><div class="it-head"><div class="it-dot"></div><div class="it-name">'+x.name.replace('.md','')+'</div></div><div class="it-path">'+x.path+'</div></div>').join(''):'<div class="empty"><p>No agents</p></div>'}
async function loadSk(){const s=await api('skills');$('s-list').innerHTML=s.length?s.map(x=>'<div class="it"><div class="it-head"><div class="it-dot"></div><div class="it-name">'+x.name+'</div></div><div class="it-path">'+x.path+'</div></div>').join(''):'<div class="empty"><p>No skills</p></div>'}
async function loadCm(){const d=await api('claudemd');$('f-cm').value=d.claudeMd||''}
async function saveCm(){await api('claudemd','POST',{content:$('f-cm').value});toast(t('saved'))}
var S={user:{}}
render();loadAll()
</script>
</body>
</html>`

const server = Bun.serve({
  port: 3456,
  async fetch(req) {
    const url = new URL(req.url)
    if (url.pathname === '/api/settings' && req.method === 'GET') {
      const fs = require('fs')
      const path = require('path')
      const home = require('os').homedir()
      const settingsPath = path.join(home, '.claude', 'settings.json')
      let settings = {}
      try { settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8')) } catch {}
      return Response.json(settings)
    }
    if (url.pathname === '/api/settings' && req.method === 'POST') {
      const fs = require('fs')
      const path = require('path')
      const home = require('os').homedir()
      const settingsPath = path.join(home, '.claude', 'settings.json')
      const body = await req.json()
      const dir = path.dirname(settingsPath)
      if (!require('fs').existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
      fs.writeFileSync(settingsPath, JSON.stringify(body.settings || body, null, 2))
      return Response.json({ ok: true })
    }
    if (url.pathname === '/api/mcp' && req.method === 'GET') {
      const fs = require('fs')
      const path = require('path')
      const mcpPath = path.join(process.cwd(), '.mcp.json')
      let mcp = {}
      try { mcp = JSON.parse(fs.readFileSync(mcpPath, 'utf-8')) } catch {}
      return Response.json(mcp)
    }
    if (url.pathname === '/api/mcp' && req.method === 'POST') {
      const fs = require('fs')
      const path = require('path')
      const mcpPath = path.join(process.cwd(), '.mcp.json')
      const body = await req.json()
      fs.writeFileSync(mcpPath, JSON.stringify(body, null, 2))
      return Response.json({ ok: true })
    }
    if (url.pathname === '/api/agents' && req.method === 'GET') {
      return Response.json([])
    }
    if (url.pathname === '/api/skills' && req.method === 'GET') {
      return Response.json([])
    }
    if (url.pathname === '/api/claudemd' && req.method === 'GET') {
      const fs = require('fs')
      const path = require('path')
      const cwd = process.cwd()
      const mdPath = path.join(cwd, '.claude', 'CLAUDE.md')
      let content = ''
      try { content = fs.readFileSync(mdPath, 'utf-8') } catch {}
      return Response.json({ claudeMd: content })
    }
    if (url.pathname === '/api/claudemd' && req.method === 'POST') {
      const fs = require('fs')
      const path = require('path')
      const cwd = process.cwd()
      const dir = path.join(cwd, '.claude')
      const mdPath = path.join(dir, 'CLAUDE.md')
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
      const body = await req.json()
      fs.writeFileSync(mdPath, body.content || '')
      return Response.json({ ok: true })
    }
    return new Response(HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
  },
})

console.log(`Claude Code Config UI
http://localhost:${server.port}`)
