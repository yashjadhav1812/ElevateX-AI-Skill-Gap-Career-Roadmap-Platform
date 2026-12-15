const $=id=>document.getElementById(id);
let themePreference='auto';
function applyTheme(){
 let pref='auto';try{pref=localStorage.getItem('ex_theme')||'auto';}catch(e){}
 themePreference=['light','dark','auto'].includes(pref)?pref:'auto';
 const resolved=themePreference==='auto'?(window.matchMedia&&window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):themePreference;
 document.documentElement.setAttribute('data-theme',resolved);
}
function setThemePreference(value){
 if(!['light','dark','auto'].includes(value))return;
 themePreference=value;try{localStorage.setItem('ex_theme',value);}catch(e){}
 applyTheme();if(page==='Settings')render();
}
applyTheme();
if(window.matchMedia){const themeMedia=window.matchMedia('(prefers-color-scheme: light)');const themeChanged=()=>{if(themePreference==='auto')applyTheme();};if(themeMedia.addEventListener)themeMedia.addEventListener('change',themeChanged);else if(themeMedia.addListener)themeMedia.addListener(themeChanged);}

const ico={
 Overview:'<path d="M3 12l9-8 9 8M5 10v10h14V10"/>',
 'Career Explorer':'<circle cx="12" cy="12" r="9"/><path d="M15 9l-2 5-5 1 2-5z"/>',
 'Skill Assessment':'<path d="M9 11l3 3 8-8M4 12v7h14"/>',
 'Skill Gap Analyzer':'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
 'My Roadmaps':'<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 000-6h-4a3 3 0 010-6h6"/>',
 'Projects & Portfolio':'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/>',
 'Certifications':'<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 22l5-3 5 3-1.5-8"/>',
 'Job Decoder':'<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>',
 'Skill Graph':'<circle cx="6" cy="6" r="2"/><circle cx="18" cy="8" r="2"/><circle cx="12" cy="18" r="2"/><path d="M8 6l8 2M7 8l4 8M17 10l-4 6"/>',
 'Weekly Planner':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 'My Profile':'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>','Settings':'<path d="M12 8a4 4 0 100 8 4 4 0 000-8z"/><path d="M19 12h2M3 12h2M12 3v2M12 19v2M18.4 5.6l-1.4 1.4M7 17l-1.4 1.4M18.4 18.4L17 17M7 7L5.6 5.6"/>'};
const svg=n=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ico[n]}</svg>`;
let mode='login',page='Overview',user=null,target=null,cmp=[],cat='All',rq='',mail='',delArm=false,skills={},gtab='gap',gsel=null,jdRes='',jdText='',gnodes=[],hpw=6,assessments=[],rmDone={},projects=[],certs=[],activity=[0,0,0,0,0,0,0],sortMatch=false,quiz=null,token=null,profileAvatar='',profileCover='',profileDescription='',gquery='';
/* Reference dataset (hand-written starter data, NOT live market data). Replace with career_roles / career_required_skills tables. */
const ROLES=[
['Software Engineering','Software Engineer','Designs, builds and maintains software systems and services.',['Data Structures','Algorithms','Git','Testing','System Design','APIs'],['Python','Java','JavaScript']],
['Cybersecurity','Security Analyst','Monitors systems, investigates incidents and reduces security risk.',['Networking','Linux','Threat Analysis','Incident Response','Logging & SIEM','Cryptography Basics'],['Python','Bash']],
['AI and Machine Learning','Machine Learning Engineer','Trains, evaluates and deploys machine learning models.',['Python','Statistics','Machine Learning','Data Preprocessing','Model Evaluation','Git'],['Python']],
['Data Science and Analytics','Data Analyst','Turns data into answers using queries, statistics and visualisation.',['SQL','Statistics','Data Visualisation','Data Cleaning','Spreadsheets'],['Python','SQL','R']],
['Cloud Computing','Cloud Engineer','Builds and operates infrastructure on cloud platforms.',['Networking','Linux','Cloud Services','Security Basics','Scripting','Git'],['Python','Bash']],
['DevOps and Infrastructure','DevOps Engineer','Automates build, deployment and monitoring of software.',['Linux','Git','CI/CD','Containers','Monitoring','Scripting'],['Bash','Python']],
['Web Development','Web Developer','Builds interfaces and server logic for websites and web apps.',['HTML & CSS','JavaScript','APIs','Git','Databases','Testing'],['JavaScript','TypeScript']],
['Mobile Application Development','Mobile App Developer','Builds apps for Android and iOS devices.',['Mobile UI','APIs','Git','Testing','Data Structures'],['Kotlin','Swift','Dart']],
['Networking','Network Engineer','Designs and troubleshoots computer networks.',['Networking','Routing & Switching','Linux','Network Security','Troubleshooting'],['Python','Bash']],
['Product and Business Technology','Technical Business Analyst','Connects business needs to technical solutions.',['Requirements Analysis','Communication','SQL','Data Visualisation','Process Modelling'],['SQL']]];
const CATS=['All',...ROLES.map(r=>r[0])];

function tab(m){mode=m;const s=m==='signup';
 $('tLogin').setAttribute('aria-selected',!s);$('tSignup').setAttribute('aria-selected',s);
 $('nameRow').classList.toggle('hide',!s);$('pw2Row').classList.toggle('hide',!s);$('forgot').classList.toggle('hide',s);
 $('aTitle').textContent=s?'Create your account':'Welcome back';
 $('aHint').textContent=s?'Start with your free ElevateX profile.':'Log in to open your dashboard.';
 $('go').textContent=s?'Create account':'Login';$('pw').autocomplete=s?'new-password':'current-password';$('err').textContent='';}
function jump(id){const el=$(id);el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'});document.querySelectorAll('.bar nav button').forEach(b=>b.classList.toggle('on',b.getAttribute('onclick').includes("'"+id+"'")));}
function showLogin(){ $('land').classList.add('login-mode'); $('loginPage').classList.remove('hide'); $('loginPage').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'}); }
function closeLogin(){ $('land').classList.remove('login-mode'); $('loginPage').classList.add('hide'); history.replaceState(null,'',location.pathname+location.search); }
function focusAuth(m){tab(m);if(location.hash!=='#login')history.pushState(null,'','#login');showLogin();setTimeout(()=>$('email').focus(),120);}
window.addEventListener('popstate',()=>{if(location.hash==='#login'){showLogin();}else if($('loginPage')){$('land').classList.remove('login-mode');$('loginPage').classList.add('hide');}});
async function submitAuth(){msg('');
 const e=$('email').value.trim(),p=$('pw').value,n=$('name').value.trim();
 if(mode==='signup'&&!n)return $('err').textContent='Enter your full name.';
 if(!/^\S+@\S+\.\S+$/.test(e))return $('err').textContent='Enter a valid email address.';
 if(p.length<8)return $('err').textContent='Password must be at least 8 characters.';
 if(window.ELEVATEX_API)return remoteAuth(e,p,n);
 const U=users();if(U===null)return msg('Browser storage is unavailable, so accounts cannot be saved or checked.');
 const key=e.toLowerCase();
 if(mode==='signup'){
  if(p!==$('pw2').value)return msg('Passwords do not match.');
  if(U[key])return msg('An account with this email already exists. Use Login.');
  const salt=crypto.getRandomValues(new Uint8Array(16));
  U[key]={name:n,salt:b64(salt),hash:await hashPw(p,salt)};
  try{localStorage.setItem('ex_users',JSON.stringify(U));}catch(x){return msg('Could not save the account in this browser.');}
  tab('login');$('email').value=e;$('pw').value='';$('pw2').value='';msg('Account created. Log in to continue.',true);return;}
 const a=U[key];
 if(!a)return msg('No account found for this email. Create an account first.');
 const salt=Uint8Array.from(atob(a.salt),c=>c.charCodeAt(0));
 if(await hashPw(p,salt)!==a.hash)return msg('Incorrect email or password.');
 enter(a.name,key);}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=new TextEncoder();
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
async function hashPw(p,salt){const k=await crypto.subtle.importKey('raw',enc.encode(p),'PBKDF2',false,['deriveBits']);return b64(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},k,256));}
function users(){try{return JSON.parse(localStorage.getItem('ex_users')||'{}');}catch(e){return null;}}
function msg(t,ok){const x=$('err');x.textContent=t;x.style.color=ok?'var(--ok)':'';}
function googleSignIn(){
 const api=window.ELEVATEX_API||'http://localhost:8000';
 const url=api+'/api/auth/google/login?frontend_redirect='+encodeURIComponent(location.href.split('#')[0]);
 const w=520,h=640,left=Math.max(0,(screen.width-w)/2),top=Math.max(0,(screen.height-h)/2);
 const pop=window.open(url,'elevatex_google_auth',`width=${w},height=${h},left=${left},top=${top}`);
 if(!pop){location.href=url;}
}
window.addEventListener('message',e=>{
 const d=e.data;
 if(d&&d.type==='elevatex_google_auth'&&d.access_token){token=d.access_token;msg('');enter(d.name,d.email);}
});
function checkGoogleHash(){
 if(!location.hash.includes('google_token='))return;
 const p=new URLSearchParams(location.hash.slice(1));
 const t=p.get('google_token'),n=p.get('name'),em=p.get('email');
 if(t){history.replaceState(null,'',location.pathname+location.search);token=t;enter(n||'User',em||'');}
}
async function forgot(){
 const e=$('email').value.trim();
 if(!/^\S+@\S+\.\S+$/.test(e))return msg('Enter a valid email address first.');
 const btn=$('forgot');btn.disabled=true;btn.textContent='Sending reset link…';
 try{
  const r=await fetch(window.ELEVATEX_API+'/api/auth/password/forgot',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:e})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(typeof d.detail==='string'?d.detail:'Could not send the reset email.');
  msg(d.message||'If an account exists for that email, a reset link has been sent.',true);
 }catch(x){msg(x.message||'Could not reach the password reset service. Please try again.');}
 finally{btn.disabled=false;btn.textContent='Forgot password?';}
}
let passwordResetToken=null;
function showResetPanel(t){
 passwordResetToken=t;
 ['aTitle','aHint','nameRow','email','pw','pw2Row','err','go','forgot'].forEach(id=>{const el=$(id);if(el)el.classList.add('hide');});
 $('email').previousElementSibling?.classList.add('hide');
 $('pw').previousElementSibling?.classList.add('hide');
 $('pw').parentElement?.classList.add('hide');
 document.querySelector('.tabs')?.classList.add('hide');
 document.querySelector('.or')?.classList.add('hide');
 document.querySelector('.g')?.classList.add('hide');
 $('resetPanel').classList.remove('hide');
 $('resetPw').focus();
}
function checkResetHash(){
 const m=location.hash.match(/^#reset=([^&]+)/);
 if(!m)return false;
 showLogin();
 showResetPanel(decodeURIComponent(m[1]));
 history.replaceState(null,'',location.pathname+location.search);
 return true;
}
function backToLogin(){
 passwordResetToken=null;
 $('resetPanel').classList.add('hide');
 document.querySelector('.tabs')?.classList.remove('hide');
 document.querySelector('.or')?.classList.remove('hide');
 document.querySelector('.g')?.classList.remove('hide');
 ['tLogin','tSignup','aTitle','aHint','email','pw','err','go','forgot'].forEach(id=>$(id)?.classList.remove('hide'));
 $('nameRow').classList.add('hide');$('pw2Row').classList.add('hide');
 tab('login');
}
async function submitPasswordReset(){
 const p=$('resetPw').value,p2=$('resetPw2').value,btn=$('resetSubmit');
 $('resetErr').textContent='';
 if(!passwordResetToken)return $('resetErr').textContent='Reset link is missing. Request a new one.';
 if(p.length<8)return $('resetErr').textContent='Password must be at least 8 characters.';
 if(p!==p2)return $('resetErr').textContent='Passwords do not match.';
 btn.disabled=true;btn.textContent='Saving…';
 try{
  const r=await fetch(window.ELEVATEX_API+'/api/auth/password/reset',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:passwordResetToken,password:p})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(typeof d.detail==='string'?d.detail:'Could not reset password.');
  passwordResetToken=null;
  $('resetErr').style.color='var(--ok)';$('resetErr').textContent=d.message||'Password updated. You can now log in.';
  $('resetPw').value='';$('resetPw2').value='';
  setTimeout(()=>{backToLogin();msg('Password updated. Log in with your new password.',true);},900);
 }catch(x){$('resetErr').style.color='';$('resetErr').textContent=x.message||'Reset failed. Request a new link.';}
 finally{btn.disabled=false;btn.textContent='Save new password';}
}
function savedAccounts(){try{return JSON.parse(localStorage.getItem('ex_accounts')||'[]');}catch(e){return [];}}
function saveSession(){try{if(!user)return;const current={user,mail,token,page};let list=savedAccounts();const key=(mail||'').toLowerCase();list=list.filter(a=>(a.mail||'').toLowerCase()!==key);list.push(current);localStorage.setItem('ex_accounts',JSON.stringify(list.slice(-10)));localStorage.setItem('ex_session',JSON.stringify(current));}catch(e){}}
function restoreSession(){
 if(user)return;
 try{if(sessionStorage.getItem('ex_adding_account')==='1'){showLogin();return;}}catch(e){}
 if(location.hash==='#login')showLogin();
 try{
  const raw=localStorage.getItem('ex_session');
  if(!raw)return;
  const s=JSON.parse(raw);
  if(s&&s.user){token=s.token||null;enter(s.user,s.mail||'',s.page||'Overview');}
 }catch(e){}
}
function avatarMarkup(){return profileAvatar?`<img class="profile-avatar-img" src="${profileAvatar}" alt="Profile photo">`:`<span>${esc((user||'U').trim().charAt(0).toUpperCase())}</span>`;}
function enter(name,em,startPage){try{sessionStorage.removeItem('ex_adding_account');}catch(e){}user=name;mail=em||'';profileAvatar='';profileCover='';profileDescription='';try{const k=(mail||'').toLowerCase();profileAvatar=localStorage.getItem('ex_avatar:'+k)||'';profileCover=localStorage.getItem('ex_cover:'+k)||'';profileDescription=localStorage.getItem('ex_description:'+k)||'';}catch(e){}if(startPage&&ico[startPage])page=startPage;loadState();saveSession();chatSeen=false;schedPop();$('land').classList.add('hide');$('land').classList.remove('login-mode');$('loginPage').classList.add('hide');$('app').classList.remove('hide');$('assist').classList.remove('hide');
 $('uname').textContent=name;$('avatar').innerHTML=avatarMarkup();nav();render();initAI();pullRemoteState();pullProfile();}
function logout(){removeCurrentSavedAccount();stopPop();user=null;token=null;profileAvatar='';page='Overview';try{localStorage.removeItem('ex_session');}catch(e){}$('app').classList.add('hide');$('assist').classList.add('hide');$('land').classList.remove('hide');$('pw').value='';}
function nav(){$('navs').innerHTML=Object.keys(ico).map(n=>`<button class="nav" ${n===page?'aria-current="page"':''} onclick="go('${n}')">${svg(n)}${n}</button>`).join('');updateNotifDot();}
function go(n){page=n;if(n==='Skill Gap Analyzer')gtab='gap';saveSession();closeNotifs();nav();render();side.classList.remove('open');}

const kp=[['Skills assessed','M9 11l3 3 8-8'],['Skills mastered','M12 2l3 7h7l-5.5 4.5L18 21l-6-4-6 4 1.5-7.5L2 9h7z'],['Active goals','M12 12m-9 0a9 9 0 1018 0 9 9 0 10-18 0M12 12h.01'],['Projects completed','M3 7h18v13H3zM9 7V4h6v3'],['Certifications earned','M12 9m-6 0a6 6 0 1012 0 6 6 0 10-12 0M8.5 14L7 22l5-3 5 3-1.5-8']];
function render(){
 const v=$('view');
 if(page==='Career Explorer')return explorer(v);
 if(page==='My Profile')return profile(v);
 if(page==='Settings')return settingsView(v);
 if(page==='Skill Assessment')return assessView(v);
 if(page==='My Roadmaps')return roadmapView(v);
 if(page==='Projects & Portfolio')return projectsView(v);
 if(page==='Certifications')return certsView(v);
 if(GT[page]){gtab=GT[page];return gap(v);}
 if(page==='Skill Gap Analyzer')return gap(v);
 const ro=target&&roleByName(target),rd=ro?readiness(ro):null,top=Object.keys(skills).sort((a,b)=>skScore(b)-skScore(a))[0],crit=ro?learnOrder(ro)[0]:null;
 const assessedCount=new Set(assessments.map(a=>a.skill)).size;
 const masteredCount=Object.keys(skills).filter(s=>skills[s]?.verified&&skScore(s)>=0.75).length;
 const projDoneCount=projects.filter(p=>p.status==='Completed').length;
 const certCount=certs.length;
 const kvals=[assessedCount,masteredCount,target?1:0,projDoneCount,certCount];
 const rm=ro?roadmapStats(ro):null;
 const actMax=Math.max(1,...activity),actTotal=activity.reduce((a,b)=>a+b,0);
 const acts=[];
 if(!target)acts.push({t:'Pick a target career in Career Explorer',d:'Needed before gap analysis and roadmaps can personalize to your goal.',fn:"go('Career Explorer')"});
 if(!Object.keys(skills).length)acts.push({t:'Add your current skills',d:'Enter your existing technical skills to compute role match and gaps.',fn:"go('Skill Gap Analyzer')"});
 if(!assessedCount)acts.push({t:'Take your first skill assessment',d:'Pass a quick quiz to verify a skill and double its readiness weight.',fn:"go('Skill Assessment')"});
 if(ro&&(!rm||rm.pct<100))acts.push({t:`Follow your ${ro[1]} roadmap`,d:rm?`${rm.done}/${rm.total} tasks completed so far.`:'Start Phase 1 foundations.',fn:"go('My Roadmaps')"});
 if(!projDoneCount)acts.push({t:'Build a gap-matched project',d:'Turn missing skills into portfolio evidence.',fn:"go('Projects & Portfolio')"});
 const kdest=['Skill Assessment','Skill Gap Analyzer','Career Explorer','Projects & Portfolio','Certifications'];
 const todayIdx=(new Date().getDay()+6)%7;
 const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
 v.innerHTML=`<div class="dash-hero card">
  <div><span class="tag ${target?'sh':''}">${target?'Goal: '+esc(target):'No target role yet'}</span><h1 class="pt" style="margin-top:8px">Welcome back, ${esc(user)}</h1><p class="note" style="margin:4px 0 0">Every metric updates live from your saved skills, assessments, roadmap, and projects.</p></div>
  <div class="dash-acts"><button class="pill" onclick="go('${target?'My Roadmaps':'Career Explorer'}')">${target?'Open Roadmap':'Pick Target Role'}</button><button class="sec" style="border-radius:999px;padding:10px 18px;font-size:13px" onclick="go('Skill Assessment')">Take Assessment</button></div>
 </div>
 <div class="grid kpis">${kp.map((k,idx)=>`<div class="card kpi" style="cursor:pointer" onclick="go('${kdest[idx]}')"><div class="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="${k[1]}"/></svg></div><div class="n">${kvals[idx]}</div><div class="l">${k[0]}</div></div>`).join('')}</div>
 <div class="grid two">
  <div class="card"><h3>Career readiness</h3><div class="ring">
   <svg viewBox="0 0 120 120"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#7c3aed"/><stop offset="100%" stop-color="#e879f9"/></linearGradient></defs><circle cx="60" cy="60" r="50" fill="none" stroke="#ffffff18" stroke-width="14"/><circle class="ring-prog" cx="60" cy="60" r="50" fill="none" stroke="url(#rg)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${rd?rd.score*3.14:0} 314" transform="rotate(-90 60 60)"/><text x="60" y="66" text-anchor="middle" font-size="20" font-weight="600" fill="#fff">${rd?rd.score+'%':'N/A'}</text></svg>
   <div class="rows"><div><span>Target role</span><b>${target?esc(target):'Not set'}</b></div><div><span>Strongest skill</span><b>${top?esc(top)+' ('+esc(skills[top].level)+(skills[top].verified?' · ✓':'')+')':'None yet'}</b></div><div><span>Critical gap</span><b>${crit?esc(crit):'None'}</b></div></div></div>
   <p class="note" style="margin-top:12px">${rd?'Your skills against '+esc(target)+' requirements. Self-reported skills count at 0.5× until verified by assessment.':'Set a target role in Career Explorer and add your skills in Skill Gap Analyzer to calculate readiness.'}</p></div>
  <div class="card"><h3>Recommended next steps</h3>
   ${acts.slice(0,3).map(a=>`<div class="act act-go" onclick="${a.fn}"><i></i><div style="flex:1">${esc(a.t)}<small>${esc(a.d)}</small></div><span class="act-arr" aria-hidden="true">→</span></div>`).join('')||'<div class="empty">You are on track! Try decoding a real job description in Job Decoder.</div>'}</div>
 </div>
 <div class="grid three">
  <div class="card"><h3>Weekly learning activity</h3><div class="bars">${activity.map((n,i)=>`<div class="${n?'on':''} ${i===todayIdx?'today':''}" style="height:${n?Math.max(16,Math.round(n/actMax*100)):6}%" title="${days[i]}: ${n} action(s)"></div>`).join('')}</div><div class="days">${days.map((d,i)=>`<span class="${i===todayIdx?'today':''}">${d}</span>`).join('')}</div><p class="note">${actTotal?`${actTotal} learning action(s) logged this week.`:'No activity logged yet this week.'}</p></div>
  <div class="card"><h3>Roadmap progress</h3>${rm?`<div class="rows"><div><span>Target</span><b>${esc(ro[1])}</b></div><div><span>Completed</span><b>${rm.done} / ${rm.total} tasks (${rm.pct}%)</b></div></div><div class="bar2" style="margin-top:12px"><i style="width:${rm.pct}%"></i></div><button class="pill" style="margin-top:14px" onclick="go('My Roadmaps')">Open roadmap</button>`:`<div class="empty">No roadmap yet.<br><button onclick="go('My Roadmaps')">Create a roadmap</button></div>`}</div>
  <div class="card"><h3>Recent assessments</h3>${assessments.length?`<div class="rows">${assessments.slice(0,4).map(a=>`<div><span>${esc(a.skill)}</span><span class="tag ${a.passed?'badge-ok':'badge-warn'}">${a.score}/${a.total} · ${a.passed?esc(a.level):'Retry'}</span></div>`).join('')}</div><button class="sec" style="margin-top:14px;border-radius:999px;padding:7px 14px;font-size:12px" onclick="go('Skill Assessment')">Take another</button>`:`<div class="empty">No assessments taken.<br><button onclick="go('Skill Assessment')">Start assessment</button></div>`}</div>
 </div>`;}

function explorer(v){
 const hasSkills=Object.keys(skills).length>0;
 let list=ROLES.map((r,i)=>[r,i,readiness(r).score]).filter(([r])=>(cat==='All'||r[0]===cat)&&(!rq||[r[0],r[1],r[2],...r[3],...r[4]].join(' ').toLowerCase().includes(rq.toLowerCase())));
 if(sortMatch)list.sort((a,b)=>b[2]-a[2]);
 const topRec=hasSkills?[...ROLES].map(r=>({name:r[1],cat:r[0],score:readiness(r).score})).sort((a,b)=>b.score-a.score).slice(0,3):[];
 const sel=cmp.map(i=>ROLES[i]);
 const common=sel.length>1?sel[0][3].filter(s=>sel.every(r=>r[3].includes(s))):[];
 v.innerHTML=`<h1 class="pt">Career Explorer</h1><p>Browse roles, view skill-based career recommendations, set a target career, and compare up to three.</p>
 ${topRec.length?`<div class="card" style="margin-bottom:16px"><h3>Recommended careers for your current skills</h3><div class="tags">${topRec.map(r=>`<button class="tag ${target===r.name?'sh':''}" style="cursor:pointer;border:1px solid #a66bfa55" onclick="target='${r.name}';saveState();render()">${esc(r.name)} · ${r.score}% match</button>`).join('')}</div><p class="note" style="margin-top:8px">Click a recommendation to set it as your target role.</p></div>`:''}
 ${rq?`<p class="note" style="margin:0 0 12px">${list.length} role(s) match “${esc(rq)}”. <button class="link" onclick="rq='';render()">Clear search</button></p>`:''}
 <div class="cats">${CATS.map(c=>`<button aria-pressed="${c===cat}" onclick="cat=this.dataset.c;render()" data-c="${c}">${c}</button>`).join('')}<button aria-pressed="${sortMatch}" onclick="sortMatch=!sortMatch;render()">${sortMatch?'Sorted: Best Match':'Sort by Best Match'}</button></div>
 <div class="grid rg">${list.map(([r,i,sc])=>`<div class="card rc"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><span class="tag">${r[0]}</span>${hasSkills?`<span class="tag ${sc>=40?'sh':''}">${sc}% match</span>`:''}</div><h3 style="margin-top:10px">${r[1]}</h3><p>${r[2]}</p>
 <div class="tags">${r[3].map(s=>`<span class="tag ${skScore(s)>=0.4?'sh':''}">${s}</span>`).join('')}</div><p>Common languages: ${r[4].join(', ')}</p>
 <div class="row"><button class="pill" onclick="setT(${i})">${target===r[1]?'Target role':'Set as target'}</button><button class="sec" aria-pressed="${cmp.includes(i)}" onclick="cmpT(${i})">${cmp.includes(i)?'Remove from compare':'Compare'}</button></div></div>`).join('')}</div>
 ${sel.length?`<div class="card" style="margin-top:16px"><h3>Compare roles (${sel.length}/3)</h3><div class="tw"><table><tr><th></th>${sel.map(r=>`<th>${r[1]}</th>`).join('')}</tr>
 <tr><td>Required skills</td>${sel.map(r=>`<td><div class="tags">${r[3].map(s=>`<span class="tag ${common.includes(s)?'sh':''}">${s}</span>`).join('')}</div></td>`).join('')}</tr>
 <tr><td>Languages</td>${sel.map(r=>`<td>${r[4].join(', ')}</td>`).join('')}</tr>
 <tr><td>Your skill match</td>${sel.map(r=>`<td>${hasSkills?readiness(r).score+'%':'Add skills to score'}</td>`).join('')}</tr></table></div>
 <p class="note">${sel.length>1?(common.length?'Shared skills (filled): '+common.join(', ')+'. Learning these helps every selected path.':'These roles share no listed skills.'):'Select a second role to see shared skills.'}</p></div>`:''}`;}
function setT(i){target=ROLES[i][1];bumpActivity();saveState();render();}
function cmpT(i){const k=cmp.indexOf(i);if(k>=0)cmp.splice(k,1);else if(cmp.length<3)cmp.push(i);render();}
let sugs=[];
function searchSug(q){q=q.trim().toLowerCase();if(!q)return[];const out=[];
 Object.keys(ico).forEach(s=>{if(s.toLowerCase().includes(q))out.push(['Section',s]);});
 ROLES.forEach(r=>{if(r[1].toLowerCase().includes(q)||r[0].toLowerCase().includes(q))out.push(['Role',r[1]]);});
 const sk=new Set();ROLES.forEach(r=>r[3].forEach(s=>{if(s.toLowerCase().includes(q))sk.add(s);}));sk.forEach(s=>out.push(['Skill',s]));
 return out.slice(0,8);}
function onSearch(){const q=$('q').value;sugs=searchSug(q);const b=$('sres');
 if(!q.trim()){b.classList.add('hide');return;}
 b.innerHTML=sugs.map((s,i)=>`<button onclick="pick(${i})"><span>${esc(s[1])}</span><small>${s[0]}</small></button>`).join('')+`<button onclick="runSearch()"><span>Search roles for “${esc(q.trim())}”</span><small>Enter</small></button>`;
 b.classList.remove('hide');}
function toRoles(t){closeSearch();rq=t;cat='All';page='Career Explorer';nav();render();side.classList.remove('open');}
function pick(i){const s=sugs[i];if(s[0]==='Section'){closeSearch();go(s[1]);}else toRoles(s[1]);}
function runSearch(){const q=$('q').value.trim();if(q)toRoles(q);}
function closeSearch(){$('sres').classList.add('hide');}
$('q').addEventListener('keydown',e=>{if(e.key==='Enter')runSearch();if(e.key==='Escape')closeSearch();});
document.addEventListener('click',e=>{if(!e.target.closest('.search'))closeSearch();if(!e.target.closest('.nwrap'))closeNotifs();});
// Notifications stay empty until backed by genuine server-side events.
function getNotifs(){return [];}
function updateNotifDot(){
 const d=$('ndot');if(d)d.classList.add('hide');
}
function renderNotifs(){
 const p=$('npanel');if(!p)return;
 p.innerHTML='<div class="nhead"><b>Notifications</b></div><p class="note" style="margin:6px 4px">No notifications yet.</p>';
}
function toggleNotifs(e){
 if(e)e.stopPropagation();
 const p=$('npanel'),b=$('notifBtn');if(!p||!b)return;
 const open=p.classList.contains('hide');
 if(open){renderNotifs();p.classList.remove('hide');b.setAttribute('aria-expanded','true');}
 else closeNotifs();
}
function closeNotifs(){
 const p=$('npanel'),b=$('notifBtn');if(!p||!b)return;
 p.classList.add('hide');b.setAttribute('aria-expanded','false');
}
function profile(v){const local=!(window.ELEVATEX_API);v.innerHTML=`<div class="page-head"><div><h1 class="pt">My Profile</h1><p>Your personal ElevateX identity and career workspace.</p></div><button class="sec" onclick="go('Settings')">Edit profile</button></div><div class="profile-layout"><section class="card profile-card"><div class="profile-cover ${profileCover?'has-cover':''}" ${profileCover?`style="background-image:url('${profileCover}')"`:''} role="button" tabindex="0" aria-label="Edit cover image" title="Click to edit cover image" onclick="openImageEditor('cover')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openImageEditor('cover')}"></div><div class="profile-main"><div class="profile-photo-wrap"><button class="profile-large-avatar profile-photo-trigger" type="button" onclick="openImageEditor('avatar')" title="Edit profile photo" aria-label="Edit profile photo">${avatarMarkup()}</button></div><div class="profile-name"><h2>${esc(user)}</h2><p>${esc(mail||'Email not available')}</p><span class="tag">${local?'Browser account':'Cloud account'}</span></div><button class="sec switch-account" onclick="switchAccount()">⇄ Switch account</button></div><div class="profile-description"><div class="profile-section-head"><div><h3>About</h3></div><button class="about-edit-button" type="button" onclick="toggleDescriptionEditor()" title="Edit description" aria-label="Edit description"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L8 18l-4 1 1-4Z"/></svg></button></div><div id="profileDescriptionView" class="profile-description-view">${profileDescription?esc(profileDescription):'<span class="note">Add a short introduction about yourself, your skills and career goals.</span>'}</div><div id="profileDescriptionEditor" class="profile-description-editor hide"><textarea id="profileDescription" rows="4" maxlength="600" placeholder="Write a short description about yourself, your skills, interests and career goals…">${esc(profileDescription)}</textarea><div class="profile-description-actions"><span class="note">Up to 600 characters</span><div><button class="sec" type="button" onclick="toggleDescriptionEditor(false)">Cancel</button> <button class="pill" onclick="saveProfileDescription()">Save</button></div></div></div></div><div class="profile-links"><button class="profile-link" onclick="go('Projects & Portfolio')"><b>Projects & portfolio</b><span>Manage your work and links →</span></button><button class="profile-link" onclick="go('Certifications')"><b>Certificates</b><span>Track credentials and proof →</span></button><button class="profile-link" onclick="go('Settings')"><b>Account settings</b><span>Update your account details →</span></button></div></section><section class="card profile-side"><h3>Career snapshot</h3><div class="rows"><div><span>Target role</span><b>${esc(target||'Not selected')}</b></div><div><span>Skills added</span><b>${Object.keys(skills).length}</b></div><div><span>Projects</span><b>${projects.length}</b></div><div><span>Certificates</span><b>${certs.length}</b></div></div><button class="signout-action profile-signout" onclick="logout()">Sign Out</button></section></div><div id="imageEditor" class="image-editor-modal hide" role="dialog" aria-modal="true" aria-labelledby="imageEditorTitle"><div class="image-editor-panel"><div class="image-editor-head"><div><h2 id="imageEditorTitle">Edit image</h2><p id="imageEditorHint">Choose and crop your image.</p></div><button class="image-editor-close" type="button" onclick="closeImageEditor()" aria-label="Close">×</button></div><input id="imageEditorFile" type="file" accept="image/png,image/jpeg,image/webp" class="visually-hidden" onchange="loadImageForCrop(event)"><div id="cropStage" class="crop-stage crop-avatar"><img id="cropImage" alt="Image crop preview" draggable="false"><div class="crop-empty-state" id="cropEmptyState"><b>Choose an image to begin</b><span>PNG, JPG or WebP · up to 8 MB</span><button type="button" class="pill" onclick="openCropFilePicker()">Choose image</button></div></div><div class="crop-controls"><label for="cropZoom">Zoom</label><input id="cropZoom" type="range" min="1" max="3" step=".01" value="1" oninput="updateCropZoom(this.value)"><button type="button" class="sec" onclick="resetCrop()">Reset crop</button></div><div class="image-editor-actions"><button type="button" class="sec" onclick="closeImageEditor()">Cancel</button><button type="button" class="pill" id="saveCropButton" onclick="saveCroppedImage()" disabled>Use this image</button></div></div></div>`; }
let cropType='avatar',cropImageObject=null,cropImageUrl=null,cropScale=1,cropLeft=0,cropTop=0,cropDragging=false,cropPointer=null,cropRenderFrame=0,cropEditorPlaceholder=null;
function openImageEditor(type){
 const modal=$('imageEditor');if(!modal)return;
 cropType=type==='cover'?'cover':'avatar';
 const stage=$('cropStage');
 if(modal.parentNode!==document.body){
  if(modal.parentNode){cropEditorPlaceholder=document.createComment('image-editor-placeholder');modal.parentNode.insertBefore(cropEditorPlaceholder,modal);}
  document.body.appendChild(modal);
 }
 modal.classList.remove('hide');
 modal.classList.remove('hide');
 stage.classList.toggle('crop-cover',cropType==='cover');
 stage.classList.toggle('crop-avatar',cropType==='avatar');
 $('imageEditorTitle').textContent=cropType==='cover'?'Edit cover image':'Edit profile photo';
 $('imageEditorHint').textContent=cropType==='cover'?'Choose an image, drag to position it and adjust the crop.':'Choose a photo, drag to position it and adjust the crop.';
 $('imageEditorFile').value='';
 $('cropImage').removeAttribute('src');
 $('cropImage').style.cssText='';
 $('cropEmptyState').classList.remove('hide');
 stage.classList.remove('has-image');
 $('cropZoom').value='1';
 $('cropZoom').disabled=true;
 $('saveCropButton').disabled=true;
 cropImageObject=null;cropScale=1;cropLeft=0;cropTop=0;cropDragging=false;cropPointer=null;
 stage.onpointerdown=startCropDrag;
 stage.onpointermove=moveCropDrag;
 stage.onpointerup=endCropDrag;
 stage.onpointercancel=endCropDrag;
}
function openCropFilePicker(){if($('imageEditorFile'))$('imageEditorFile').click();}
function closeImageEditor(){
 const modal=$('imageEditor');
 if(modal){
  modal.classList.add('hide');
  if(cropEditorPlaceholder&&cropEditorPlaceholder.parentNode){cropEditorPlaceholder.parentNode.insertBefore(modal,cropEditorPlaceholder);cropEditorPlaceholder.remove();}
 }
 cropEditorPlaceholder=null;
 cropDragging=false;cropPointer=null;
 if(cropRenderFrame){cancelAnimationFrame(cropRenderFrame);cropRenderFrame=0;}
 if(cropImageUrl){URL.revokeObjectURL(cropImageUrl);cropImageUrl=null;}
 cropImageObject=null;
}
function loadImageForCrop(ev){
 const file=ev.target.files&&ev.target.files[0];if(!file)return;
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>8*1024*1024){alert('Choose a PNG, JPG or WebP image smaller than 8 MB.');ev.target.value='';return;}
 if(cropImageUrl)URL.revokeObjectURL(cropImageUrl);
 cropImageUrl=URL.createObjectURL(file);
 const img=$('cropImage');
 img.onload=()=>{
  cropImageObject=img;
  $('cropEmptyState').classList.add('hide');
  $('cropStage').classList.add('has-image');
  $('cropZoom').disabled=false;
  $('saveCropButton').disabled=false;
  requestAnimationFrame(()=>resetCrop());
 };
 img.onerror=()=>{alert('This image could not be opened. Please choose another image.');$('saveCropButton').disabled=true;};
 img.src=cropImageUrl;
}
function cropGeometry(){
 const stage=$('cropStage');if(!stage||!cropImageObject)return null;
 const w=stage.clientWidth,h=stage.clientHeight;
 if(!w||!h||!cropImageObject.naturalWidth||!cropImageObject.naturalHeight)return null;
 const base=Math.max(w/cropImageObject.naturalWidth,h/cropImageObject.naturalHeight);
 return {w,h,base,scale:base*cropScale};
}
function clampCropPosition(){
 const g=cropGeometry();if(!g)return;
 const iw=cropImageObject.naturalWidth*g.scale,ih=cropImageObject.naturalHeight*g.scale;
 cropLeft=Math.min(0,Math.max(g.w-iw,cropLeft));
 cropTop=Math.min(0,Math.max(g.h-ih,cropTop));
}
function resetCrop(){
 if(!cropImageObject)return;
 cropScale=1;
 const g=cropGeometry();if(!g)return;
 cropLeft=(g.w-cropImageObject.naturalWidth*g.scale)/2;
 cropTop=(g.h-cropImageObject.naturalHeight*g.scale)/2;
 $('cropZoom').value='1';
 positionCropImage();
}
function positionCropImage(){
 const g=cropGeometry();if(!g)return;
 clampCropPosition();
 const img=$('cropImage');
 img.style.width=(cropImageObject.naturalWidth*g.scale)+'px';
 img.style.height=(cropImageObject.naturalHeight*g.scale)+'px';
 img.style.left='0';img.style.top='0';
 img.style.transform='translate3d('+cropLeft+'px,'+cropTop+'px,0)';
}
function scheduleCropRender(){
 if(cropRenderFrame)return;
 cropRenderFrame=requestAnimationFrame(()=>{
  cropRenderFrame=0;
  if(cropImageObject&&document.body.contains($('imageEditor')))positionCropImage();
 });
}
function updateCropZoom(value){
 if(!cropImageObject)return;
 const before=cropGeometry();if(!before)return;
 const cx=before.w/2,cy=before.h/2,oldScale=before.scale;
 cropScale=Math.max(1,Math.min(4,Number(value)||1));
 const after=cropGeometry();if(!after)return;
 cropLeft=cx-(cx-cropLeft)*after.scale/oldScale;
 cropTop=cy-(cy-cropTop)*after.scale/oldScale;
 positionCropImage();
}
function startCropDrag(e){
 if(!cropImageObject||e.button!==0)return;
 cropDragging=true;
 cropPointer={x:e.clientX,y:e.clientY,left:cropLeft,top:cropTop};
 try{$('cropStage').setPointerCapture(e.pointerId);}catch(_){}
}
function moveCropDrag(e){
 if(!cropDragging||!cropPointer)return;
 cropLeft=cropPointer.left+e.clientX-cropPointer.x;
 cropTop=cropPointer.top+e.clientY-cropPointer.y;
 scheduleCropRender();
}
function endCropDrag(){cropDragging=false;cropPointer=null;if(cropRenderFrame){cancelAnimationFrame(cropRenderFrame);cropRenderFrame=0;positionCropImage();}}
window.addEventListener('resize',()=>{
 if(!cropImageObject||!document.body.contains($('imageEditor')))return;
 const old=$('cropStage'),ratio=cropScale;
 if(!old.clientWidth||!old.clientHeight)return;
 cropScale=1;resetCrop();cropScale=ratio;
 const g=cropGeometry();if(!g)return;
 const iw=cropImageObject.naturalWidth*g.scale,ih=cropImageObject.naturalHeight*g.scale;
 cropLeft=(g.w-iw)/2;cropTop=(g.h-ih)/2;
 positionCropImage();
});
function saveCroppedImage(){
 if(!cropImageObject)return;
 const g=cropGeometry();if(!g)return;
 clampCropPosition();
 const canvas=document.createElement('canvas'),outW=cropType==='cover'?1500:900,outH=cropType==='cover'?500:900;
 canvas.width=outW;canvas.height=outH;
 const sx=-cropLeft/g.scale,sy=-cropTop/g.scale,sw=g.w/g.scale,sh=g.h/g.scale;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.drawImage(cropImageObject,sx,sy,sw,sh,0,0,outW,outH);
 const result=canvas.toDataURL('image/jpeg',.9),key=(mail||'').toLowerCase();
 try{
  if(cropType==='cover'){profileCover=result;localStorage.setItem('ex_cover:'+key,result);}
  else{profileAvatar=result;localStorage.setItem('ex_avatar:'+key,result);}
  $('avatar').innerHTML=avatarMarkup();
  closeImageEditor();render();
 }catch(e){alert('Could not save this image in browser storage. Try a smaller image.');}
}
function toggleDescriptionEditor(show){const editor=$('profileDescriptionEditor'),view=$('profileDescriptionView');if(!editor||!view)return;const open=show===undefined?editor.classList.contains('hide'):show;editor.classList.toggle('hide',!open);view.classList.toggle('hide',open);if(open){const el=$('profileDescription');el.value=profileDescription;el.focus();}}
function saveProfileDescription(){const el=$('profileDescription');if(!el)return;profileDescription=el.value.trim();try{localStorage.setItem('ex_description:'+(mail||'').toLowerCase(),profileDescription);const view=$('profileDescriptionView');view.innerHTML=profileDescription?esc(profileDescription):'<span class="note">Add a short introduction about yourself, your skills and career goals.</span>';toggleDescriptionEditor(false);}catch(e){alert('Could not save your description in this browser.');}}
function switchAccount(){saveSession();const list=savedAccounts(),key=(mail||'').toLowerCase();const previous=[...list].reverse().find(a=>(a.mail||'').toLowerCase()!==key);if(!previous){alert('No other saved account on this device yet. Use Settings → Add account to sign in to another account.');return;}activateSavedAccount(previous);}
function activateSavedAccount(account){if(!account||!account.user)return;stopPop();token=account.token||null;user=account.user;mail=account.mail||'';page=account.page||'Overview';enter(user,mail,page);}
function activateAccountByIndex(index){const account=savedAccounts()[index];if(account)activateSavedAccount(account);}
function addAccount(){saveSession();try{sessionStorage.setItem('ex_adding_account','1');}catch(e){}stopPop();$('app').classList.add('hide');$('assist').classList.add('hide');$('land').classList.remove('hide');tab('login');$('email').value='';$('pw').value='';showLogin();history.replaceState(null,'',location.pathname+location.search+'#login');}
function removeCurrentSavedAccount(){try{const key=(mail||'').toLowerCase();const list=savedAccounts().filter(a=>(a.mail||'').toLowerCase()!==key);localStorage.setItem('ex_accounts',JSON.stringify(list));}catch(e){}}
function settingsView(v){
 const themeOptions=[['light','Light','Bright and focused'],['dark','Dark','Easy on the eyes'],['auto','Auto','Match your device']];
 const accounts=savedAccounts();
 v.innerHTML=`<div class="pref-hero"><div><span class="pref-kicker">MAKE IT YOURS</span><h1 class="pt">Settings</h1><p>Fine-tune your ElevateX workspace, manage your accounts and control your security preferences.</p></div><div class="pref-hero-icon">⚙</div></div>
 <div class="pref-layout">
  <section class="card pref-appearance"><div class="pref-section-head"><span class="pref-icon">◐</span><div><span class="pref-kicker">WORKSPACE</span><h2>Appearance</h2><p>Choose the visual mode that feels right for you.</p></div></div><div class="pref-theme-options">${themeOptions.map(([value,label,desc])=>`<button type="button" class="pref-theme ${themePreference===value?'selected':''}" aria-pressed="${themePreference===value}" onclick="setThemePreference('${value}')"><span class="pref-theme-preview theme-${value}"><i></i><i></i><i></i></span><span><b>${label}</b><small>${desc}</small></span><i class="pref-theme-check">${themePreference===value?'✓':''}</i></button>`).join('')}</div></section>
  <section class="card pref-accounts"><div class="pref-section-head"><span class="pref-icon">◎</span><div><span class="pref-kicker">IDENTITY</span><h2>Accounts</h2><p>Switch between accounts or add another account on this device.</p></div></div><div class="pref-account-list">${accounts.map((a,i)=>{const active=(a.mail||'').toLowerCase()===(mail||'').toLowerCase();return `<div class="pref-account"><span class="pref-avatar">${esc((a.user||a.mail||'A').slice(0,1).toUpperCase())}</span><div><b>${esc(a.user||'Account')}</b><small>${esc(a.mail||'Local account')}</small></div>${active?'<span class="pref-active">CURRENT</span>':`<button class="sec" onclick="activateAccountByIndex(${i})">Switch</button>`}</div>`;}).join('')||'<p class="note">No saved accounts found.</p>'}</div><div class="pref-add-account"><div><b>Add another account</b><small>Keep this session saved while you sign in to another account.</small></div><button class="pill" onclick="addAccount()">+ Add account</button></div></section>
  <section class="card pref-security"><div class="pref-section-head"><span class="pref-icon">◇</span><div><span class="pref-kicker">PROTECTION</span><h2>Account & security</h2><p>Review your active session and account controls.</p></div></div><div class="pref-security-row"><div><b>Signed-in account</b><small>${esc(mail||'Local account')}</small></div><span class="pref-active">ACTIVE</span></div><div class="pref-security-row"><div><b>Data storage</b><small>${window.ELEVATEX_API?'Your career progress syncs with your account.':'Your progress is saved in this browser.'}</small></div><span class="pref-storage-dot"></span></div><div class="pref-security-actions"><div><b>Sign out</b><small>End the current session on this device.</small></div><button class="signout-action" onclick="logout()"><span class="signout-label">Sign out</span></button></div><div class="pref-danger"><div><b>Delete account</b><small>Permanently delete your account and associated server data. This cannot be undone.</small></div><button class="danger-btn" onclick="deleteAccount()">Delete account</button></div></section>
 </div>`;
}
function previewAvatar(ev){const f=ev.target.files&&ev.target.files[0];if(!f)return;if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>1.5*1024*1024){$('profileMsg').textContent='Choose a PNG, JPG or WebP image smaller than 1.5 MB.';ev.target.value='';return;}const r=new FileReader();r.onload=()=>{profileAvatar=String(r.result);render();};r.readAsDataURL(f);}
function removeAvatar(){profileAvatar='';try{localStorage.removeItem('ex_avatar:'+(mail||'').toLowerCase());}catch(e){}render();}
async function pullProfile(){if(!token)return;try{const r=await fetch(aiBase()+'/api/me',{headers:{Authorization:'Bearer '+token}});if(!r.ok)return;const d=await r.json();user=d.name||user;mail=d.email||mail;profileAvatar=d.avatar_data||profileAvatar;$('uname').textContent=user;$('avatar').innerHTML=avatarMarkup();saveSession();if(page==='Settings'||page==='My Profile')render();}catch(e){}}
async function saveProfile(){const n=$('profileName').value.trim(),e=$('profileEmail').value.trim().toLowerCase(),m=$('profileMsg');if(!n){m.textContent='Enter your full name.';return;}if(!/^\S+@\S+\.\S+$/.test(e)){m.textContent='Enter a valid email address.';return;}if(profileAvatar&&profileAvatar.length>2100000){m.textContent='The selected photo is too large. Choose a smaller image.';return;}const oldMail=mail;try{if(token){const r=await fetch(aiBase()+'/api/me',{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({name:n,email:e,avatar_data:profileAvatar})});const d=await r.json().catch(()=>({}));if(!r.ok){m.textContent=d.detail||'Could not save profile changes.';return;}user=d.name;mail=d.email;profileAvatar=d.avatar_data||'';}else{const U=users();if(!U)return m.textContent='Browser storage is unavailable.';const oldKey=(oldMail||'').toLowerCase(),newKey=e;if(newKey!==oldKey&&U[newKey])return m.textContent='An account with this email already exists.';const account=U[oldKey];if(account){delete U[oldKey];account.name=n;U[newKey]=account;localStorage.setItem('ex_users',JSON.stringify(U));}for(const prefix of ['ex_state:','ex_skills:','ex_avatar:']){const val=localStorage.getItem(prefix+oldKey);if(val!==null){localStorage.setItem(prefix+newKey,val);if(oldKey!==newKey)localStorage.removeItem(prefix+oldKey);}}user=n;mail=e;if(profileAvatar)localStorage.setItem('ex_avatar:'+e,profileAvatar);else localStorage.removeItem('ex_avatar:'+e);}saveSession();$('uname').textContent=user;$('avatar').innerHTML=avatarMarkup();m.textContent='Profile updated successfully.';m.style.color='var(--ok)';render();}catch(err){m.textContent='Could not save profile. Check your connection and try again.';}}
async function deleteAccount(){
 const key=(mail||'').trim().toLowerCase();
 if(!key){alert('Could not identify the signed-in account. Please sign in again and retry.');return;}
 const confirmation=prompt('This permanently deletes your ElevateX account and its associated data. Type DELETE to confirm:');
 if(confirmation!=='DELETE')return;
 const button=document.querySelector('.pref-danger .danger-btn');
 if(button){button.disabled=true;button.textContent='Deleting…';}
 try{
  // Server-backed accounts must be deleted by the API; browser-only accounts are
  // removed from this device's local account store.
  if(token){
   const response=await fetch((window.ELEVATEX_API||'')+'/api/me',{method:'DELETE',headers:{Authorization:'Bearer '+token}});
   const data=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(typeof data.detail==='string'?data.detail:'The server could not delete this account.');
  }else{
   const U=users();
   if(!U||!Object.prototype.hasOwnProperty.call(U,key)){
    throw new Error('This browser-only account could not be found on this device. Sign in again and retry.');
   }
   delete U[key];
   localStorage.setItem('ex_users',JSON.stringify(U));
  }
  // Clear account-specific browser data only after the server/local deletion succeeds.
  ['ex_state:','ex_skills:','ex_avatar:','ex_cover:','ex_description:'].forEach(prefix=>localStorage.removeItem(prefix+key));
  removeCurrentSavedAccount();
  localStorage.removeItem('ex_session');
  logout();
  alert(token?'Your ElevateX account and associated server data have been permanently deleted.':'Your browser-only ElevateX account and its data have been deleted from this device.');
 }catch(err){
  alert(err&&err.message?err.message:'Could not delete your account. Please try again.');
  if(button){button.disabled=false;button.textContent='Delete account';}
 }
}
/* ---- Skill model: reference data, hand-written, NOT live market data ---- */
const LV={Beginner:.25,Developing:.5,Proficient:.85};
const PRE={'Programming Basics':[],'Python':['Programming Basics'],'JavaScript':['Programming Basics'],'Data Structures':['Programming Basics'],'Algorithms':['Data Structures'],'APIs':['Programming Basics'],'Testing':['Programming Basics'],'Scripting':['Programming Basics'],'System Design':['Algorithms','APIs','Databases'],'Databases':['SQL'],'SQL':[],'Statistics':[],'Machine Learning':['Statistics','Python'],'Data Preprocessing':['Python','Statistics'],'Model Evaluation':['Machine Learning'],'Spreadsheets':[],'Data Cleaning':['Spreadsheets'],'Data Visualisation':['Data Cleaning'],'Networking':[],'Linux':[],'Git':[],'Cloud Services':['Networking','Linux'],'Containers':['Linux'],'CI/CD':['Git','Scripting'],'Monitoring':['Linux'],'Logging & SIEM':['Linux','Networking'],'Threat Analysis':['Networking'],'Incident Response':['Networking','Logging & SIEM'],'Security Basics':['Networking'],'Network Security':['Networking'],'Routing & Switching':['Networking'],'Troubleshooting':['Networking'],'Cryptography Basics':[],'HTML & CSS':[],'Mobile UI':['Programming Basics'],'Requirements Analysis':[],'Communication':[],'Process Modelling':[]};
const ALIAS={'Python':['python'],'JavaScript':['javascript','node.js','nodejs'],'SQL':['sql','postgres'],'Git':['git','github'],'Linux':['linux','unix'],'Networking':['networking','tcp/ip'],'Containers':['docker','kubernetes','container'],'CI/CD':['ci/cd','jenkins','github actions','continuous integration'],'Cloud Services':['aws','azure','gcp','google cloud','cloud'],'Machine Learning':['machine learning','deep learning','tensorflow','pytorch','scikit'],'Statistics':['statistic'],'Data Visualisation':['tableau','power bi','visualis','visualiz'],'Testing':['unit test','testing','pytest','jest'],'APIs':['api','restful'],'Databases':['database'],'Data Structures':['data structures'],'Algorithms':['algorithm'],'System Design':['system design','distributed systems'],'Scripting':['bash','shell script','scripting'],'Monitoring':['monitoring','prometheus','grafana'],'Logging & SIEM':['siem','splunk'],'Incident Response':['incident response'],'Threat Analysis':['threat'],'Cryptography Basics':['cryptograph','encryption'],'HTML & CSS':['html','css'],'Spreadsheets':['excel','spreadsheet'],'Requirements Analysis':['requirements'],'Communication':['communication','stakeholder'],'Process Modelling':['bpmn','process model'],'Data Cleaning':['data cleaning','data wrangling'],'Data Preprocessing':['preprocessing','feature engineering'],'Model Evaluation':['model evaluation','cross-validation'],'Security Basics':['security'],'Network Security':['firewall','network security'],'Routing & Switching':['routing','switching','bgp','ospf'],'Troubleshooting':['troubleshoot'],'Mobile UI':['android','ios','swift','kotlin','flutter']};
const stKey=()=>'ex_state:'+(mail||'').toLowerCase();
const skKey=()=>'ex_skills:'+(mail||'').toLowerCase();
function bumpActivity(){const idx=(new Date().getDay()+6)%7;activity[idx]=(activity[idx]||0)+1;}
function loadState(){
 target=null;hpw=6;skills={};assessments=[];rmDone={};projects=[];certs=[];activity=[0,0,0,0,0,0,0];
 try{
  const raw=localStorage.getItem(stKey());
  if(raw){
   const d=JSON.parse(raw);
   target=d.target||null;hpw=d.hpw||6;skills=d.skills||{};assessments=d.assessments||[];
   rmDone=d.rmDone||{};projects=d.projects||[];certs=d.certs||[];
   if(Array.isArray(d.activity)&&d.activity.length===7)activity=d.activity;
   return;
  }
  const leg=localStorage.getItem(skKey());
  if(leg)skills=JSON.parse(leg);
 }catch(e){}
}
function saveState(skipRemote){
 try{
  localStorage.setItem(stKey(),JSON.stringify({target,hpw,skills,assessments,rmDone,projects,certs,activity}));
 }catch(e){}
 if(!skipRemote&&token)pushRemoteState();
}
async function pullRemoteState(){
 if(!token)return;
 try{
  const r=await fetch(aiBase()+'/api/profile/state',{headers:{Authorization:'Bearer '+token}});
  if(!r.ok)return;
  const d=await r.json();
  if(d.target_role||Object.keys(d.skills||{}).length||(d.assessments||[]).length||(d.projects||[]).length||(d.certs||[]).length){
   target=d.target_role||target;hpw=d.hours_per_week||hpw;
   skills=Object.keys(d.skills||{}).length?d.skills:skills;
   assessments=(d.assessments||[]).length?d.assessments:assessments;
   rmDone=Object.keys(d.roadmap_done||{}).length?d.roadmap_done:rmDone;
   projects=(d.projects||[]).length?d.projects:projects;
   certs=(d.certs||[]).length?d.certs:certs;
   if(Array.isArray(d.activity)&&d.activity.some(x=>x>0))activity=d.activity;
   saveState(true);
   render();
  }else if(target||Object.keys(skills).length){
   pushRemoteState();
  }
 }catch(e){}
}
async function pushRemoteState(){
 if(!token)return;
 try{
  await fetch(aiBase()+'/api/profile/state',{
   method:'PUT',
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},
   body:JSON.stringify({target_role:target,hours_per_week:hpw,skills,assessments,roadmap_done:rmDone,projects,certs,activity})
  });
 }catch(e){}
}
function roleByName(n){return ROLES.find(r=>r[1]===n);}
function skScore(s){const k=skills[s];return k?LV[k.level]*(k.verified?1:.5):0;}
function status(s){const k=skills[s];return !k?'Missing':(k.verified?'Verified ':'')+k.level+(k.verified?'':' (self-reported)');}
function readiness(role){const rows=role[3].map(s=>({s,sc:skScore(s)}));return{score:Math.round(100*rows.reduce((a,r)=>a+r.sc,0)/rows.length),rows};}
function depth(s,m){if(m[s]!==undefined)return m[s];const p=PRE[s]||[];return m[s]=p.length?1+Math.max(...p.map(x=>depth(x,m))):0;}
function chain(role){const set=new Set();const add=s=>{if(set.has(s))return;set.add(s);(PRE[s]||[]).forEach(add);};role[3].forEach(add);return[...set];}
function learnOrder(role){const m={};return chain(role).filter(s=>skScore(s)<.4).sort((a,b)=>depth(a,m)-depth(b,m));}
function setTn(n){target=n||null;gsel=null;saveState();render();}
function addSk(){const s=$('ask').value,l=$('alv').value;const prev=skills[s];skills[s]={level:l,verified:prev&&prev.level===l?!!prev.verified:false};bumpActivity();saveState();render();}
function rmSk(i){delete skills[Object.keys(skills)[i]];saveState();render();}
function selN(i){const s=gnodes[i];gsel=gsel===s?null:s;render();}
const GT={'Job Decoder':'jd','Skill Graph':'graph','Weekly Planner':'plan'};
function gap(v){
 const role=target&&roleByName(target);
 const T=[['gap','Gap analysis'],['graph','Dependency graph'],['jd','Job description decoder'],['plan','Weekly plan']];
 let b='';
 if(gtab==='jd')b=jdView();
 else if(!role)b=`<div class="card"><div class="empty">Choose a target role above to see your gaps.</div></div>`;
 else if(gtab==='gap')b=gapView(role);
 else if(gtab==='graph')b=graphView(role);
 else b=planView(role);
 v.innerHTML=`<div class="page-intro gap-intro"><div><span class="eyebrow">CAREER READINESS</span><h1 class="pt">${GT[page]?page:'Skill Gap Analyzer'}</h1><p>Compare your skills with a target role. Levels you enter are self-reported until an assessment verifies them.</p></div></div>
 <div style="max-width:420px;margin-bottom:14px;${gtab==='jd'?'display:none':''}"><label for="rsel" style="margin-top:0">Target role</label><select id="rsel" onchange="setTn(this.value)"><option value="">Choose a role</option>${ROLES.map(r=>`<option ${r[1]===target?'selected':''}>${r[1]}</option>`).join('')}</select></div>
 ${GT[page]?'':`<div class="cats">${T.map(t=>`<button aria-pressed="${gtab===t[0]}" onclick="gtab='${t[0]}';render()">${t[1]}</button>`).join('')}</div>`}${b}`;}
function gapView(role){
 const rd=readiness(role),ks=Object.keys(skills),lo=learnOrder(role),missing=rd.rows.filter(r=>!skills[r.s]||!skills[r.s].verified).length;
 return `<div class="ga-score-banner"><div class="ga-score-copy"><span class="ga-kicker">YOUR CAREER SNAPSHOT</span><h2>${esc(role[1])}</h2><p>Role readiness is a guide to your current skill evidence — not a hiring prediction.</p><div class="ga-score-legend"><span><i></i> Skills tracked: ${ks.length}</span><span><i></i> Skills to strengthen: ${missing}</span></div></div><div class="ga-score-ring" style="--score:${rd.score}%"><div><b>${rd.score}<small>%</small></b><span>READINESS</span></div></div></div>
 <div class="ga-dashboard-grid">
  <section class="card ga-breakdown"><div class="ga-card-heading"><div><span class="ga-kicker">ROLE REQUIREMENTS</span><h2>Skill breakdown</h2><p>See where your current level stands against the role requirements.</p></div><span class="ga-pill">${rd.rows.length} skills</span></div>
   <div class="ga-skill-rows">${rd.rows.map(r=>{const item=skills[r.s],pct=Math.round(r.sc*100);return `<div class="ga-skill-row"><div class="ga-skill-top"><div><b>${esc(r.s)}</b><small>${item&&item.verified?'Assessment verified':item?'Self-reported':'Not added yet'}</small></div><span>${pct}%</span></div><div class="ga-track"><i style="width:${pct}%"></i></div></div>`;}).join('')}</div>
  </section>
  <section class="card ga-inventory"><div class="ga-card-heading"><div><span class="ga-kicker">MANAGE YOUR SKILLS</span><h2>My skill inventory</h2><p>Add skills and keep your self-reported levels up to date.</p></div></div>
   <div class="ga-add-skill"><label for="ask">Skill</label><select id="ask">${Object.keys(PRE).sort().map(name=>`<option>${esc(name)}</option>`).join('')}</select><label for="alv">Current level</label><select id="alv">${Object.keys(LV).map(level=>`<option>${esc(level)}</option>`).join('')}</select><button class="pill" onclick="addSk()">Add to inventory <span>+</span></button></div>
   <div class="ga-inventory-list">${ks.length?ks.map((name,i)=>`<div><span><b>${esc(name)}</b><small>${esc(skills[name].level)} · ${skills[name].verified?'Verified':'Self-reported'}</small></span><button class="link" aria-label="Remove ${esc(name)}" onclick="rmSk(${i})">Remove</button></div>`).join(''):'<p class="note">Your added skills will appear here.</p>'}</div>
   <button class="sec ga-assess-link" onclick="go('Skill Assessment')">Verify skills with an assessment <span>→</span></button>
  </section>
 </div>
 <section class="card ga-next-steps"><div class="ga-card-heading"><div><span class="ga-kicker">A CLEARER WAY FORWARD</span><h2>Recommended learning order</h2><p>Work through these skills in sequence, starting with the foundations.</p></div><button class="sec" onclick="go('My Roadmaps')">Open my roadmap →</button></div>
 <div class="ga-learning-list">${lo.length?lo.map((name,i)=>`<div class="ga-learning-step"><span>${String(i+1).padStart(2,'0')}</span><div><b>${esc(name)}</b><small>${skills[name]&&skills[name].verified?'Already verified — keep practising':'Build this skill next'}</small></div><i>${skills[name]&&skills[name].verified?'✓':'↗'}</i></div>`).join(''):'<div class="ga-empty">You have no outstanding skill gaps for this role. Keep your skills current with projects and assessments.</div>'}</div></section>`;
}
function graphView(role){const nodes=chain(role),m={};nodes.forEach(s=>depth(s,m));gnodes=nodes;
 const cols={};nodes.forEach(s=>(cols[m[s]]=cols[m[s]]||[]).push(s));
 const W=170,H=44,gx=70,gy=16,pos={};
 Object.keys(cols).forEach(d=>cols[d].forEach((s,i)=>{pos[s]={x:20+d*(W+gx),y:20+i*(H+gy)};}));
 const md=Math.max(...Object.keys(cols)),rm=Math.max(...Object.values(cols).map(c=>c.length));
 const w=40+(md+1)*(W+gx)-gx,h=40+rm*(H+gy)-gy;
 const up=new Set();const a=x=>{if(up.has(x))return;up.add(x);(PRE[x]||[]).forEach(a);};if(gsel)a(gsel);
 const dim=s=>(gsel&&!up.has(s))||(gquery&&!s.toLowerCase().includes(gquery));
 let e='';nodes.forEach(s=>(PRE[s]||[]).forEach(p=>{const on=gsel&&up.has(s)&&up.has(p);e+=`<line x1="${pos[p].x+W}" y1="${pos[p].y+H/2}" x2="${pos[s].x}" y2="${pos[s].y+H/2}" stroke="${on?'#7929E8':'#cfc4e0'}" stroke-width="${on?2.5:1.5}" opacity="${gsel&&!on?.35:1}"/>`;}));
 const n=nodes.map((s,i)=>{const k=skills[s],f=k?(k.verified?'#7929E8':'#F1E7FF'):'#fff',t=k&&k.verified?'#fff':'#5100A8';
 return `<g class="gn" tabindex="0" role="button" aria-label="${s}" opacity="${dim(s)?.35:1}" onclick="selN(${i})" onkeydown="if(event.key==='Enter')selN(${i})"><rect x="${pos[s].x}" y="${pos[s].y}" width="${W}" height="${H}" rx="12" fill="${f}" stroke="${s===gsel?'#5100A8':'#cfc4e0'}" stroke-width="${s===gsel?2.5:1.2}"/><text x="${pos[s].x+14}" y="${pos[s].y+H/2+4}" fill="${t}">${s}</text>${role[3].includes(s)?`<circle cx="${pos[s].x+W-14}" cy="${pos[s].y+H/2}" r="4" fill="#7929E8"/>`:''}</g>`;}).join('');
 let info='';if(gsel){const dep=nodes.filter(x=>(PRE[x]||[]).includes(gsel));
 info=`<p class="act" style="margin-top:14px"><i></i><span><b>${gsel}</b> ${role[3].includes(gsel)?'is required by this role.':'is not listed for this role but is a prerequisite.'} It builds on: ${(PRE[gsel]||[]).join(', ')||'nothing else in this map'}. It unlocks: ${dep.join(', ')||'nothing further for this role'}. Your level: ${status(gsel)}.</span></p>`;}
 const verifiedCount=nodes.filter(s=>skills[s]?.verified).length,trackedCount=nodes.filter(s=>skills[s]).length;return `<div class="card"><div class="page-head"><div><h3>Prerequisite graph for ${role[1]}</h3><p class="note">Explore dependencies, locate a skill, and inspect what it unlocks.</p></div><button class="sec" onclick="gsel=null;gquery='';render()">Reset graph</button></div><div class="grid three graph-stats"><div><b>${nodes.length}</b><span>Mapped skills</span></div><div><b>${trackedCount}</b><span>Skills tracked</span></div><div><b>${verifiedCount}</b><span>Verified skills</span></div></div><div class="graph-search"><input id="graphSearch" value="${esc(gquery)}" placeholder="Find a skill in this graph" onchange="gquery=this.value.toLowerCase();render()"><span class="note">Search dims unrelated nodes; it does not remove dependencies.</span></div><p class="note" style="margin:0 0 10px">Arrows run from prerequisite to dependent skill. A dot marks a role-required skill. Purple nodes are assessment-verified, pale nodes are self-reported, and white nodes are not yet added. Select a node to highlight its prerequisite chain and downstream skills.</p><div class="tw"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="max-width:none">${e}${n}</svg></div>${info}</div>`;}
function has(l,t){let i=-1;while((i=l.indexOf(t,i+1))>=0){if(i===0||!/[a-z0-9]/.test(l[i-1]))return true;}return false;}
function decode(t){t=t.slice(0,20000);const pre=/prefer|nice to have|bonus|a plus|desirable|good to have/i,req=new Set(),pf=new Set();
 t.split(/[.;!?\n]+/).forEach(x=>{const l=x.toLowerCase();Object.entries(ALIAS).forEach(([s,al])=>{if(al.some(a=>has(l,a)))(pre.test(l)?pf:req).add(s);});});
 pf.forEach(s=>{if(req.has(s))pf.delete(s);});
 const ex=t.match(/(\d+)\s*(\+|-\s*\d+|to\s*\d+)?\s*years?/i),ce=[...new Set(t.match(/(CISSP|CEH|CCNA|CCNP|PMP|CKAD|CKA|Security\+|AWS Certified [A-Za-z]+(?: [A-Za-z]+)?)/g)||[])];
 return{req:[...req],pf:[...pf],ex:ex?ex[0]:null,ce};}
function runJd(){jdText=$('jd').value;
 if(!jdText.trim()){jdRes='<div class="card" style="margin-top:16px"><div class="empty">Paste a job description first.</div></div>';render();return;}
 const d=decode(jdText),chip=s=>`<span class="tag ${skScore(s)>=.4?'sh':''}">${s} · ${status(s)}</span>`;
 const mt=d.req.length?Math.round(100*d.req.reduce((a,s)=>a+skScore(s),0)/d.req.length)+'%':'N/A';
 jdRes=`<div class="card" style="margin-top:16px"><h3>Match with your skills: ${mt}</h3><p class="note" style="margin:0 0 10px">Same formula as the gap analysis, over the required skills found. Filled chips are skills you have at a usable level.</p>
 <p class="note"><b>Required (${d.req.length})</b></p><div class="tags">${d.req.map(chip).join('')||'<span class="note">No known skills found.</span>'}</div>
 <p class="note"><b>Preferred (${d.pf.length})</b></p><div class="tags">${d.pf.map(chip).join('')||'<span class="note">None found.</span>'}</div>
 <p class="note"><b>Experience mentioned:</b> ${d.ex?esc(d.ex):'none found'}<br><b>Certifications mentioned:</b> ${d.ce.length?d.ce.map(esc).join(', '):'none found'}</p></div>`;render();}
function exportJd(){const d=decode(jdText),score=d.req.length?Math.round(100*d.req.reduce((a,s)=>a+skScore(s),0)/d.req.length):0;const report=['ElevateX Job Decoder Report','Required skills: '+d.req.join(', '),'Preferred skills: '+d.pf.join(', '),'Current match: '+(d.req.length?score+'%':'Not available'),'Experience: '+(d.ex||'Not detected'),'Certifications: '+d.ce.join(', ')].join('\n');const blob=new Blob([report],{type:'text/plain'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='elevatex-job-analysis.txt';a.click();URL.revokeObjectURL(url);}
function jdView(){return `<div class="card"><div class="page-head"><div><h3>Job description decoder</h3><p class="note">Extracts recognized skills, experience signals and certifications from a job post, then compares requirements with your saved skill evidence.</p></div><span class="tag">Rule-based analysis</span></div><textarea id="jd" rows="10" aria-label="Job description" placeholder="Paste the full job description here">${esc(jdText)}</textarea><div class="row" style="margin-top:10px"><button class="pill" onclick="runJd()">Analyze job</button><button class="sec" onclick="jdText='';jdRes='';render()">Clear</button></div></div>${jdRes}`;}
function planView(role){const ord=learnOrder(role).slice(0,5),days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];if(!ord.length)return `<div class="card"><div class="empty">No skill gaps detected. Add a stretch goal or decode a job description to plan advanced learning.</div><button class="pill" onclick="go('Job Decoder')">Open Job Decoder</button></div>`;const checklist=[...ord,...['Saturday: Practice and build','Sunday: Review and plan'].slice(0,7-ord.length)],per=Math.round(hpw/ord.length*2)/2,done=checklist.filter(s=>rmDone['plan:'+role[1]+':'+s]).length;return `<div class="card planner-summary"><div><h3>This week's learning plan</h3><p class="note">A practical schedule based on your top skill gaps and available study time.</p></div><div class="planner-progress"><b>${done}/${ord.length}</b><span>focus tasks complete</span></div></div><div class="grid two planner-grid"><div class="card"><h3>Weekly capacity</h3><div class="planner-hours"><label for="hpw">Study hours per week</label><input id="hpw" type="number" min="1" max="60" value="${hpw}" onchange="hpw=Math.min(60,Math.max(1,+this.value||1));saveState();render()"></div><div class="rows">${ord.map((s,i)=>`<div><span>Priority ${i+1}</span><b>${esc(s)}</b><span>${per} h</span></div>`).join('')}</div><p class="note">Hours are allocated evenly across your highest-priority gaps. Adjust weekly capacity to fit your routine.</p></div><div class="card planner-checklist"><div class="planner-checklist-head"><div><h3>Weekly checklist</h3><p class="note">Small, focused steps to move your skills forward.</p></div><span class="planner-count">${done} of ${ord.length} done</span></div><div class="planner-check-progress"><i style="width:${Math.round(done/ord.length*100)}%"></i></div><div class="planner-task-list">${checklist.map((s,i)=>{const complete=!!rmDone['plan:'+role[1]+':'+s];return `<label class="planner-task ${complete?'done':''}"><span class="planner-day">${days[i%days.length]}</span><span class="planner-task-copy"><b>${esc(s)}</b><small>${i===0?'Start with the highest-priority prerequisite.':i===ord.length-1?'Review and apply this skill in a small exercise.':'Practice with a focused lesson and hands-on exercise.'}</small></span><em>${per}h</em><input type="checkbox" ${complete?'checked':''} aria-label="Mark ${esc(s)} complete" onchange="togglePlanTask('${esc(s)}')"></label>`}).join('')}</div></div></div><div class="card"><h3>Make this week count</h3><div class="grid three planner-tips"><div><b>Learn</b><p>Use one focused resource per skill.</p></div><div><b>Practice</b><p>Build a small working example, not just notes.</p></div><div><b>Prove</b><p>Take an assessment or add project evidence.</p></div></div><button class="pill" onclick="go('Skill Assessment')">Verify a skill</button> <button class="sec" onclick="go('Projects & Portfolio')">Build portfolio evidence</button></div>`;}


/* ---- Skill Assessment, Personalized Roadmaps, Projects & Certifications ---- */
const QUIZ_BANK={
 Python:[
  ['Which data structure preserves insertion order and provides O(1) average key lookup?','Dictionary (dict)',['List','Tuple','Dictionary (dict)','Set'],2],
  ['What does `with open(...) as f:` guarantee in Python?','Closes the file automatically on block exit',['Runs async I/O','Locks the CPU thread','Caches file bytes in RAM','Closes the file automatically on block exit'],3],
  ['Why prefer virtual environments (`venv`) per project?','Isolates package versions across projects',['Compiles Python to C','Bypasses pip security checks','Isolates package versions across projects','Increases recursion limits'],2]
 ],
 JavaScript:[
  ['What does `Array.prototype.map()` return?','A new array of the same length',['The mutated original array','A single reduced value','A new array of the same length','A Promise'],2],
  ['How do `async`/`await` errors get caught cleanly?','Inside a try / catch block',['Using CSS media queries','Inside a try / catch block','With Array.sort()','Only via window.alert'],1],
  ['What is the purpose of `encodeURIComponent()`?','Safely escapes query parameter values in URLs',['Encrypts passwords with SHA-256','Safely escapes query parameter values in URLs','Minifies JavaScript','Parses JSON strings'],1]
 ],
 SQL:[
  ['Which clause filters grouped aggregate results (e.g. `COUNT(*) > 3`)?','HAVING',['WHERE','HAVING','ORDER BY','LIMIT'],1],
  ['What does a `LEFT JOIN` return?','All left rows plus matching right rows',['Only matching rows from both tables','All left rows plus matching right rows','Cartesian product always','Only NULL rows'],1],
  ['Why add an index on a frequently queried `email` column?','Speeds up lookups without scanning every row',['Compresses images','Speeds up lookups without scanning every row','Enforces HTTPS','Prevents SQL syntax'],1]
 ],
 'Data Structures':[
  ['Which structure uses FIFO (First-In, First-Out) ordering?','Queue',['Stack','Queue','Binary Heap','Hash Table'],1],
  ['What is the worst-case access time by index in an array?','O(1)',['O(1)','O(log n)','O(n)','O(n log n)'],0],
  ['Which structure is ideal for BFS graph traversal?','Queue',['Stack','Queue','Trie','Bloom Filter'],1]
 ],
 Algorithms:[
  ['Binary search requires the input array to be:','Sorted',['Unsorted','Sorted','Prime-length','Circular'],1],
  ['What is the average time complexity of Merge Sort?','O(n log n)',['O(n)','O(n log n)','O(n^2)','O(1)'],1],
  ['Dynamic programming avoids redundant work by:','Storing overlapping subproblem results',['Randomizing inputs','Storing overlapping subproblem results','Deleting base cases','Using bubble sort'],1]
 ],
 APIs:[
  ['Which HTTP status code indicates a newly created resource?','201 Created',['200 OK','201 Created','401 Unauthorized','502 Bad Gateway'],1],
  ['Which HTTP method is designed to be idempotent for full replacement?','PUT',['POST','PUT','CONNECT','TRACE'],1],
  ['Where are JWT Bearer tokens normally sent in API requests?','Authorization header',['URL fragment only','Authorization header','HTML <title>','DNS TXT record'],1]
 ],
 Testing:[
  ['Unit tests focus on verifying:','Isolated functions/components quickly',['Production DNS propagation','Isolated functions/components quickly','Manual mouse clicks only','Database backups'],1],
  ['Why mock external HTTP calls in unit tests?','Keep tests fast, deterministic, and offline-safe',['Skip assertions','Keep tests fast, deterministic, and offline-safe','Expose secret API keys','Avoid writing test cases'],1],
  ['What does a regression test protect against?','Reintroducing previously fixed bugs',['Increasing CSS font size','Reintroducing previously fixed bugs','Compressing SQLite files','Deleting git branches'],1]
 ],
 'Machine Learning':[
  ['Why split data into train, validation, and test sets?','Measure generalization and tune without test leakage',['Increase training loss','Measure generalization and tune without test leakage','Remove all features','Skip evaluation'],1],
  ['Overfitting means a model:','Memorizes training noise and performs poorly on unseen data',['Under-utilizes parameters','Memorizes training noise and performs poorly on unseen data','Has zero variance','Runs too fast'],1],
  ['Which metric is safer than raw accuracy on imbalanced fraud data?','F1-score / Precision-Recall',['Raw accuracy alone','F1-score / Precision-Recall','Training time','Number of epochs'],1]
 ],
 Statistics:[
  ['Which measure is least distorted by extreme salary outliers?','Median',['Mean','Median','Range','Sum'],1],
  ['What does standard deviation measure?','Spread of values around the mean',['Central mode','Spread of values around the mean','Total sample count','Correlation direction'],1],
  ['Correlation between two variables implies:','Linear association, not necessarily causation',['Direct causation always','Linear association, not necessarily causation','Zero variance','Data leakage'],1]
 ],
 Git:[
  ['What does `git status` show?','Modified, staged, and untracked files in your working tree',['Remote server CPU load','Modified, staged, and untracked files in your working tree','Deleted GitHub accounts','Docker image layers'],1],
  ['Why use `.gitignore` for `.env` and `*.db`?','Prevent committing secrets and local databases',['Speed up CSS animations','Prevent committing secrets and local databases','Merge two repos','Encrypt commit messages'],1],
  ['What does `git diff` display?','Line-by-line unstaged changes',['Only branch names','Line-by-line unstaged changes','Compiled binaries','OAuth tokens'],1]
 ],
 Linux:[
  ['Which command changes file permissions on Linux/macOS?','chmod',['grep','chmod','curl','tar'],1],
  ['What does `ps` or `top` inspect?','Running processes and resource usage',['DNS records','Running processes and resource usage','Git commit history','SQL schemas'],1],
  ['Which operator pipes stdout of one command into stdin of the next?','|',['>','|','&&',';'],1]
 ],
 Networking:[
  ['Which protocol translates domain names like `example.com` into IP addresses?','DNS',['ARP','DNS','SSH','ICMP'],1],
  ['HTTPS secures HTTP traffic using:','TLS encryption',['Plaintext Base64','TLS encryption','UDP broadcast','ARP spoofing'],1],
  ['Which port is standard for HTTPS?','443',['22','80','443','5432'],2]
 ],
 'Cloud Services':[
  ['What is the main advantage of managed cloud databases over local files?','Automated backups, scaling, and network availability',['Zero network latency','Automated backups, scaling, and network availability','No authentication needed','Local-only access'],1],
  ['Why store secrets in cloud environment variables instead of code?','Keep credentials out of source control and easy to rotate',['Make URLs shorter','Keep credentials out of source control and easy to rotate','Bypass CORS','Compile HTML'],1],
  ['Least-privilege IAM means granting:','Only the permissions a service actually requires',['Admin access to all users','Only the permissions a service actually requires','Public write access','No HTTPS'],1]
 ],
 Containers:[
  ['What is a `Dockerfile`?','Reproducible recipe to build a container image',['A database migration file','Reproducible recipe to build a container image','A CSS stylesheet','An OAuth token'],1],
  ['Why use multi-stage builds or slim base images?','Reduce image size and attack surface',['Increase container RAM usage','Reduce image size and attack surface','Disable networking','Skip requirements'],1],
  ['What does `docker compose` orchestrate?','Multiple cooperating containers (e.g. API + Postgres)',['Only static CSS files','Multiple cooperating containers (e.g. API + Postgres)','Browser localStorage','DNS registrars'],1]
 ],
 'HTML & CSS':[
  ['Which HTML element improves accessibility for primary navigation?','<nav>',['<div>','<nav>','<span>','<b>'],1],
  ['What does CSS Grid / Flexbox primarily control?','Responsive layout and alignment of elements',['SQLite transactions','Responsive layout and alignment of elements','JWT signing','Python imports'],1],
  ['Why add `alt` text to `<img>` tags?','Screen-reader accessibility and broken-image fallback',['Faster server boot','Screen-reader accessibility and broken-image fallback','Encrypt image bytes','Set cookies'],1]
 ],
 'System Design':[
  ['Why place a cache (like Redis) in front of a read-heavy database?','Serve hot reads in memory and reduce DB load',['Replace TLS','Serve hot reads in memory and reduce DB load','Eliminate APIs','Increase disk writes'],1],
  ['What does horizontal scaling mean?','Adding more server instances behind a load balancer',['Adding larger fonts','Adding more server instances behind a load balancer','Using one bigger CPU only','Removing indexes'],1],
  ['Why use rate limiting on public auth endpoints?','Protect against brute-force and abuse spikes',['Slow down static CSS','Protect against brute-force and abuse spikes','Delete user rows','Disable CORS'],1]
 ]
};
function questionsFor(skill){
 if(QUIZ_BANK[skill])return QUIZ_BANK[skill].map(q=>({q:q[0],opts:q[2],ans:q[3]}));
 const deps=(PRE[skill]||[]).join(', ')||'core foundational concepts';
 return[
  {q:`In ${skill}, why is understanding prerequisites (${deps}) recommended before advanced topics?`,opts:['It prevents conceptual gaps when solving real problems','It makes code skip error handling','It removes the need for testing','It disables version control'],ans:0},
  {q:`Which practice best demonstrates verified competence in ${skill} to employers?`,opts:['Reading headlines without practice','Building a tested project artifact and passing evaluation','Copying code without understanding','Keeping credentials in public repos'],ans:1},
  {q:`When applying ${skill} in production systems, what matters most?`,opts:['Ignoring edge cases and validation','Clear logic, input validation, and reproducible verification','Hardcoding local file paths','Skipping documentation'],ans:1}
 ];
}
function startQuiz(skill){
 if(!skill)return;
 quiz={skill,qs:questionsFor(skill),picks:{},result:null};
 render();
}
function pickAns(qi,oi){if(!quiz||quiz.result)return;quiz.picks[qi]=oi;render();}
function submitQuiz(){
 if(!quiz)return;
 const tot=quiz.qs.length;
 let score=0;
 quiz.qs.forEach((q,i)=>{if(quiz.picks[i]===q.ans)score++;});
 const passed=score>=2;
 const level=score===tot?'Proficient':score>=2?'Developing':'Beginner';
 if(passed){skills[quiz.skill]={level,verified:true};}
 else if(!skills[quiz.skill]){skills[quiz.skill]={level:'Beginner',verified:false};}
 assessments.unshift({skill:quiz.skill,score,total:tot,passed,level,at:new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})});
 assessments=assessments.slice(0,25);
 quiz.result={score,tot,passed,level};
 bumpActivity();saveState();render();
}
function resetAssessment(){if(!confirm('Reset all assessment history and remove assessment verification from your skills? Your self-reported skill levels will be kept.'))return;quiz=null;assessments=[];Object.keys(skills).forEach(name=>{if(skills[name])skills[name].verified=false;});saveState();render();}
function assessView(v){
 const ro=target&&roleByName(target),suggested=ro?ro[3]:Object.keys(PRE).slice(0,8),allSkills=Object.keys(PRE).sort();
 const verified=Object.values(skills).filter(x=>x&&x.verified).length,attempted=new Set(assessments.map(x=>x.skill)).size;
 let body='';
 if(quiz){
  const answered=Object.keys(quiz.picks).length===quiz.qs.length;
  body=`<section class="card sa-quiz-shell">
   <div class="sa-quiz-top"><div><span class="sa-kicker">SKILL VERIFICATION · ${esc(quiz.skill)}</span><h2>Show what you know.</h2><p>Choose the best answer for each question. Your result updates your verified skill evidence.</p></div><button class="sec" onclick="quiz=null;render()">← All skills</button></div>
   <div class="sa-progress"><div><b>Assessment progress</b><span>${Object.keys(quiz.picks).length} / ${quiz.qs.length} answered</span></div><div class="sa-progress-track"><i style="width:${Object.keys(quiz.picks).length/quiz.qs.length*100}%"></i></div></div>
   ${quiz.qs.map((q,qi)=>`<article class="sa-question"><div class="sa-question-meta"><span>QUESTION ${String(qi+1).padStart(2,'0')}</span><span>${quiz.picks[qi]!==undefined?'Answered':'Not answered'}</span></div><h3>${esc(q.q)}</h3><div class="sa-options">${q.opts.map((o,oi)=>`<button type="button" class="sa-option" aria-pressed="${quiz.picks[qi]===oi}" onclick="pickAns(${qi},${oi})"><span>${String.fromCharCode(65+oi)}</span><b>${esc(o)}</b>${quiz.picks[qi]===oi?'<i>✓</i>':''}</button>`).join('')}</div></article>`).join('')}
   ${quiz.result?`<div class="sa-result ${quiz.result.passed?'success':'retry'}"><div><span class="sa-kicker">ASSESSMENT RESULT</span><h3>${quiz.result.passed?'Skill verified':'A little more practice'}</h3><p>${quiz.result.score} of ${quiz.result.tot} correct · ${quiz.result.passed?'Verified at '+esc(quiz.result.level):'You need at least 2 correct answers to pass.'}</p></div><div class="sa-result-actions"><button class="pill" onclick="go('Skill Gap Analyzer')">View readiness</button><button class="sec" onclick="startQuiz('${esc(quiz.skill)}')">Try again</button></div></div>`:`<div class="sa-submit"><p>${answered?'You’re all set. Submit when ready.':'Answer every question to submit your assessment.'}</p><button class="pill" ${answered?'':'disabled'} onclick="submitQuiz()">Submit answers <span>→</span></button></div>`}
  </section>`;
 }else{
  body=`<div class="sa-metrics">
   <div class="sa-metric"><span>Verified skills</span><b>${verified}</b><small>Evidence-backed skills</small><i class="sa-metric-mark">✓</i></div>
   <div class="sa-metric"><span>Skills assessed</span><b>${attempted}</b><small>Unique skills attempted</small><i class="sa-metric-mark">◎</i></div>
   <div class="sa-metric"><span>Total attempts</span><b>${assessments.length}</b><small>Assessment records</small><i class="sa-metric-mark">↗</i></div>
  </div>
  <div class="sa-main-grid">
   <section class="card sa-recommended"><div class="sa-section-head"><div><span class="sa-kicker">YOUR NEXT CHECKPOINT</span><h2>${ro?'Priority skills for '+esc(ro[1]):'Recommended skills'}</h2><p>Verify the skills that matter most for your chosen career direction.</p></div><span class="sa-count">${suggested.length} skills</span></div>
    <div class="sa-skill-list">${suggested.map(name=>{const k=skills[name];return `<div class="sa-skill"><span class="sa-skill-icon ${k&&k.verified?'is-verified':''}">${k&&k.verified?'✓':'↗'}</span><div class="sa-skill-info"><b>${esc(name)}</b><small>${esc(status(name))}</small></div><button class="${k&&k.verified?'sec':'pill'}" onclick="startQuiz('${esc(name)}')">${k&&k.verified?'Retake':'Take test'} <span>→</span></button></div>`;}).join('')}</div>
   </section>
   <aside class="card sa-custom"><span class="sa-kicker">EXPLORE THE LIBRARY</span><h2>Test another skill</h2><p>Pick any topic from the skill library and start a focused three-question assessment.</p><label for="qsk">Choose a skill</label><select id="qsk">${allSkills.map(name=>`<option>${esc(name)}</option>`).join('')}</select><button class="pill sa-start" onclick="startQuiz($('qsk').value)">Start assessment <span>→</span></button><div class="sa-how"><b>How verification works</b><p>Score at least 2 out of 3 to verify a skill. Verified skills receive full evidence weight in your readiness score.</p></div></aside>
  </div>
  <section class="card sa-history"><div class="sa-section-head"><div><span class="sa-kicker">YOUR ACTIVITY</span><h2>Recent assessments</h2><p>Your latest results and verification progress.</p></div><button class="sec sa-reset" onclick="resetAssessment()" ${assessments.length?'':'disabled'}>↺ Reset history</button></div>
   ${assessments.length?`<div class="sa-history-list">${assessments.slice(0,8).map(a=>`<div class="sa-history-row"><span class="sa-history-icon ${a.passed?'is-verified':''}">${a.passed?'✓':'↻'}</span><div><b>${esc(a.skill)}</b><small>${esc(a.at||'Recently completed')} · ${a.score}/${a.total} correct</small></div><span class="sa-status ${a.passed?'is-verified':''}">${a.passed?'Verified · '+esc(a.level):'Retry recommended'}</span></div>`).join('')}</div>`:'<div class="sa-empty"><span>◎</span><b>Your assessment history starts here</b><p>Complete a skill check to see your results and verified skills.</p></div>'}
  </section>`;
 }
 v.innerHTML=`<div class="sa-hero"><div><span class="sa-kicker">GROW WITH PROOF</span><h1 class="pt">Skill Assessment</h1><p>Turn your knowledge into evidence. Take focused skill checks and build a stronger picture of your career readiness.</p></div>${!quiz?`<button class="sec sa-reset-hero" onclick="resetAssessment()" ${assessments.length?'':'disabled'}>↺ Reset assessments</button>`:''}<div class="sa-hero-orb"><span>✓</span><small>LEARN · VERIFY · GROW</small></div></div>${body}`;
}
function buildRoadmapPhases(role){
 const ord=learnOrder(role);
 const unverified=role[3].filter(s=>!skills[s]||!skills[s].verified);
 const projs=recommendedProjects(role).slice(0,2);
 const prereqs=ord.filter(s=>!role[3].includes(s));
 const coreGaps=ord.filter(s=>role[3].includes(s));
 return[
  {name:'Phase 1 · Foundations',desc:'Close prerequisite gaps before tackling advanced role skills.',tasks:(prereqs.length?prereqs:role[3].slice(0,2)).map(s=>({id:`p1:${role[1]}:${s}`,label:`Study ${s} fundamentals (${Math.max(2,Math.round(hpw/2))}h)`}))},
  {name:'Phase 2 · Core Practice & Verification',desc:'Build fluency in required skills and verify them via Skill Assessment.',tasks:(coreGaps.length?coreGaps:unverified.length?unverified:role[3]).slice(0,4).map(s=>({id:`p2:${role[1]}:${s}`,label:`Practice & pass ${s} Skill Assessment`,action:`startQuiz('${s}');go('Skill Assessment')`}))},
  {name:'Phase 3 · Applied Portfolio Projects',desc:'Turn gap skills into concrete portfolio proof.',tasks:projs.map((p,idx)=>({id:`p3:${role[1]}:${idx}`,label:`Build project: ${p.title} (${p.skills.join(', ')})`,action:`go('Projects & Portfolio')`}))},
  {name:'Phase 4 · Placement & Job Readiness',desc:'Validate readiness against real role descriptions.',tasks:[{id:`p4:${role[1]}:jd`,label:`Test a real ${role[1]} job post in Job Decoder`,action:`go('Job Decoder')`},{id:`p4:${role[1]}:rev`,label:`Reach ≥ 70% verified readiness for ${role[1]}`,action:`go('Skill Gap Analyzer')`}]}
 ];
}
function roadmapStats(role){
 const ph=buildRoadmapPhases(role);
 const all=ph.flatMap(p=>p.tasks);
 const done=all.filter(t=>rmDone[t.id]).length;
 return{phases:ph,done,total:all.length,pct:all.length?Math.round(100*done/all.length):0};
}
function toggleRmTask(id){rmDone[id]=!rmDone[id];if(rmDone[id])bumpActivity();saveState();render();}
function roadmapView(v){
 const ro=target&&roleByName(target);
 if(!ro){
  v.innerHTML=`<h1 class="pt">My Roadmaps</h1><p>Personalized, phased career roadmaps generated from your skill gaps and weekly hours.</p><div class="card"><div class="empty">Pick a target role in Career Explorer first to generate your personalized roadmap.<br><button onclick="go('Career Explorer')">Open Career Explorer</button></div></div>`;
  return;
 }
 const st=roadmapStats(ro),rd=readiness(ro);
 v.innerHTML=`<h1 class="pt">My Roadmaps</h1><p>Personalized 4-phase plan for <b>${esc(ro[1])}</b> at <b>${hpw} hrs/week</b> (current readiness: ${rd.score}%).</p>
 <div class="card" style="margin-bottom:16px"><div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div><h3 style="margin-bottom:4px">Overall Progress: ${st.pct}% (${st.done}/${st.total} tasks)</h3><p class="note" style="margin:0">Check off tasks as you finish them; your Overview dashboard updates automatically.</p></div><div style="min-width:140px"><label for="rhpw" style="margin:0 0 4px">Hours / week</label><input id="rhpw" type="number" min="1" max="60" value="${hpw}" onchange="hpw=Math.min(60,Math.max(1,+this.value||1));saveState();render()"></div></div><div class="bar2" style="margin-top:12px"><i style="width:${st.pct}%"></i></div></div>
 <div class="grid two">${st.phases.map(p=>{const pdone=p.tasks.filter(t=>rmDone[t.id]).length;return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px"><h3 style="margin:0">${esc(p.name)}</h3><span class="tag ${pdone===p.tasks.length?'badge-ok':''}">${pdone}/${p.tasks.length}</span></div><p class="note" style="margin:0 0 12px">${esc(p.desc)}</p>${p.tasks.map(t=>`<div class="task-item ${rmDone[t.id]?'done':''}" onclick="if(event.target.tagName!=='BUTTON'&&event.target.tagName!=='INPUT'){toggleRmTask('${esc(t.id)}')}"><input type="checkbox" ${rmDone[t.id]?'checked':''} onchange="toggleRmTask('${esc(t.id)}')" aria-label="${esc(t.label)}"><span style="flex:1">${esc(t.label)}</span>${t.action?`<button type="button" class="link" style="margin:0;white-space:nowrap" onclick="${t.action}">Open →</button>`:''}</div>`).join('')}</div>`;}).join('')}</div>`;
}

const PROJ_CATALOG={
 'Software Engineer':[
  {title:'RESTful Task & Auth Microservice',skills:['APIs','Databases','Testing'],desc:'Build a JWT-authenticated API with SQLite/Postgres persistence and automated pytest tests.'},
  {title:'Algorithm & Rate-Limiter CLI',skills:['Data Structures','Algorithms','System Design'],desc:'Implement an LRU cache and token-bucket rate limiter with benchmark tests.'}
 ],
 'Machine Learning Engineer':[
  {title:'End-to-End Churn Prediction Pipeline',skills:['Python','Data Preprocessing','Machine Learning','Model Evaluation'],desc:'Clean tabular data, train baseline vs gradient-boosted models, and log F1/ROC metrics.'},
  {title:'Statistical A/B Experiment Analyzer',skills:['Statistics','Python'],desc:'Compute confidence intervals and p-values from product experiment datasets.'}
 ],
 'Web Developer':[
  {title:'Full-Stack Career Tracker App',skills:['HTML & CSS','JavaScript','APIs','Databases'],desc:'Responsive web dashboard consuming REST endpoints with persistent user records.'},
  {title:'Automated E2E & Unit Test Suite',skills:['Testing','Git','JavaScript'],desc:'Add unit tests and CI workflow checks for core client and API flows.'}
 ],
 'Data Analyst':[
  {title:'SQL Cohort & Retention Dashboard',skills:['SQL','Data Cleaning','Data Visualisation'],desc:'Clean messy CSVs, write window-function SQL queries, and visualize retention cohorts.'},
  {title:'KPI Anomaly Statistical Report',skills:['Statistics','Spreadsheets'],desc:'Detect seasonal vs outlier dips with reproducible spreadsheet/Python formulas.'}
 ],
 'Cloud Engineer':[
  {title:'Containerized Web Stack with Health Checks',skills:['Linux','Cloud Services','Scripting'],desc:'Deploy a multi-service app with environment-based secrets and health monitoring.'},
  {title:'Zero-Trust Network & Firewall Lab',skills:['Networking','Security Basics','Git'],desc:'Configure least-privilege ingress rules and document architecture in Git.'}
 ],
 'DevOps Engineer':[
  {title:'CI/CD Pipeline with Docker & Automated Tests',skills:['Git','CI/CD','Containers'],desc:'Run lint + pytest automatically on push and build a slim Docker image.'},
  {title:'Service Health & Log Monitor',skills:['Linux','Monitoring','Scripting'],desc:'Collect HTTP latency and error-rate alerts from running backend services.'}
 ],
 'Security Analyst':[
  {title:'SIEM Log Parser & Brute-Force Detector',skills:['Logging & SIEM','Threat Analysis','Linux'],desc:'Parse auth logs to detect anomalous login bursts and generate incident summaries.'},
  {title:'TLS & Auth Hardening Audit Tool',skills:['Networking','Cryptography Basics','Incident Response'],desc:'Audit headers, password hashing, and token expiry rules on a web API.'}
 ]
};
function recommendedProjects(role){
 const catList=PROJ_CATALOG[role[1]]||[
  {title:`${role[1]} Capstone Prototype`,skills:role[3].slice(0,3),desc:`Build a functional portfolio artifact proving ${role[3].slice(0,3).join(', ')}.`},
  {title:`${role[1]} Automation Utility`,skills:role[3].slice(2,5),desc:`Solve a practical workflow bottleneck using ${role[3].slice(2,5).join(', ')}.`}
 ];
 const missing=new Set(learnOrder(role));
 return [...catList].sort((a,b)=>b.skills.filter(s=>missing.has(s)).length-a.skills.filter(s=>missing.has(s)).length);
}
function addRecProject(title,skillsStr){
 if(projects.some(p=>p.title===title))return;
 projects.unshift({title,skills:skillsStr.split(',').filter(Boolean),status:'In Progress',url:''});
 bumpActivity();saveState();render();
}
function addCustomProject(){const t=$('ptitle').value.trim(),skill=$('pskill').value,url=$('purl').value.trim(),desc=$('pdesc').value.trim(),statusVal=$('pstatus').value;if(!t){$('ptitle').focus();return;}if(url&&!/^https?:\/\//i.test(url)){alert('Use a full http:// or https:// project URL.');return;}projects.unshift({title:t,skills:[skill],status:statusVal,url,description:desc,created_at:new Date().toISOString()});bumpActivity();saveState();render();}
function cycleProjStatus(i){
 const order=['Planned','In Progress','Completed'];
 const cur=order.indexOf(projects[i].status);
 projects[i].status=order[(cur+1)%order.length];
 if(projects[i].status==='Completed')bumpActivity();
 saveState();render();
}
function rmProj(i){projects.splice(i,1);saveState();render();}
function projectsView(v){
 const ro=target&&roleByName(target),recs=ro?recommendedProjects(ro):ROLES.slice(0,3).flatMap(r=>recommendedProjects(r).slice(0,1));
 v.innerHTML=`<div class="work-hero"><div><span class="work-kicker">BUILD SOMETHING THAT MATTERS</span><h1 class="pt">Projects & Portfolio</h1><p>Turn your skills into practical proof. Plan meaningful projects, track progress, and collect work worth showcasing.</p></div><div class="work-hero-stat"><b>${projects.length}</b><span>PORTFOLIO PROJECTS</span></div></div>
 <div class="work-grid">
  <section class="card work-recommendations"><div class="work-section-title"><div><span class="work-kicker">CURATED FOR YOUR GOAL</span><h2>${ro?'Projects for '+esc(ro[1]):'Project ideas to get started'}</h2><p>Choose a practical build that helps close a skill gap.</p></div></div>
  ${recs.map((p,i)=>{const added=projects.some(x=>x.title===p.title);return `<article class="work-rec-card"><div class="work-rec-number">${String(i+1).padStart(2,'0')}</div><div class="work-rec-content"><h3>${esc(p.title)}</h3><p>${esc(p.desc)}</p><div class="tags">${p.skills.map(name=>`<span class="tag ${skScore(name)<0.4?'sh':''}">${esc(name)}</span>`).join('')}</div><button class="${added?'sec':'pill'}" ${added?'disabled':''} onclick="addRecProject('${esc(p.title)}','${esc(p.skills.join(','))}')">${added?'Added to portfolio':'Add project to workspace'} <span>→</span></button></div></article>`;}).join('')}
  </section>
  <section class="card work-portfolio"><div class="work-section-title"><div><span class="work-kicker">YOUR BUILDS</span><h2>Portfolio workspace</h2><p>Keep your project details, links and progress in one place.</p></div><span class="work-count">${projects.length} saved</span></div>
   <div class="work-form"><label for="ptitle">Project name</label><input id="ptitle" placeholder="e.g. Secure Network Monitor"><label for="pdesc">Project overview</label><textarea id="pdesc" rows="3" placeholder="What are you building? What problem does it solve?"></textarea><div class="work-form-row"><div><label for="pskill">Primary skill</label><select id="pskill">${Object.keys(PRE).sort().map(name=>`<option>${esc(name)}</option>`).join('')}</select></div><div><label for="pstatus">Status</label><select id="pstatus"><option>Planned</option><option selected>In Progress</option><option>Completed</option></select></div></div><label for="purl">Project URL <span>(optional)</span></label><input id="purl" type="url" placeholder="https://github.com/…"><button class="pill work-save" onclick="addCustomProject()">Save project <span>→</span></button></div>
   <div class="work-saved-heading"><b>Saved projects</b><span>${projects.length}</span></div>
   ${projects.length?projects.map((p,i)=>{const safeUrl=/^https?:\/\//i.test(p.url||'')?p.url:'';return `<article class="work-project"><div class="work-project-top"><div><span class="work-kicker">PROJECT ${String(i+1).padStart(2,'0')}</span><h3>${esc(p.title)}</h3></div><span class="work-status ${p.status==='Completed'?'done':''}">${esc(p.status)}</span></div><p>${esc(p.description||'No overview added yet.')}</p><div class="tags">${(p.skills||[]).map(name=>`<span class="tag">${esc(name)}</span>`).join('')}</div>${safeUrl?`<a class="work-project-link" href="${esc(safeUrl)}" target="_blank" rel="noopener">Open project ↗</a>`:''}<div class="work-project-actions"><button class="sec" onclick="cycleProjStatus(${i})">Update status</button><button class="link" onclick="rmProj(${i})">Remove</button></div></article>`;}).join(''):'<div class="work-empty"><span>⌘</span><b>Your portfolio is ready for its first project</b><p>Add a recommendation or create your own project above.</p></div>'}
  </section>
 </div>`;
}
function addCert(){const name=$('cname').value.trim(),issuer=$('ciss').value.trim()||'Self-added',url=$('curl').value.trim(),id=$('cid').value.trim(),date=$('cdate').value||new Date().toISOString().slice(0,10);if(!name){$('cname').focus();return;}if(url&&!/^https?:\/\//i.test(url)){alert('Enter a valid credential verification URL.');return;}certs.unshift({name,issuer,date,url,credential_id:id});bumpActivity();saveState();render();}
function rmCert(i){certs.splice(i,1);saveState();render();}
function certsView(v){
 const ro=target&&roleByName(target),recs=(ro&&CERT_RECS[ro[1]])||['Verify your skills through projects and assessments first. Add credentials when they provide meaningful value for your career direction.'];
 v.innerHTML=`<div class="cred-hero"><div><span class="cred-kicker">YOUR PROFESSIONAL MILESTONES</span><h1 class="pt">Certifications</h1><p>Keep your credentials organized and make your learning achievements easy to verify.</p></div><div class="cred-hero-count"><b>${certs.length}</b><span>CREDENTIALS EARNED</span></div></div>
 <div class="cred-layout">
  <section class="card cred-guidance"><div class="cred-heading"><span class="cred-kicker">CURATED LEARNING</span><h2>Credentials worth exploring</h2><p>${ro?'Suggestions aligned with your '+esc(ro[1])+' career direction.':'Select a target role to see more relevant credential suggestions.'}</p></div>
   ${recs.map((name,i)=>`<div class="cred-recommendation"><span class="cred-number">${String(i+1).padStart(2,'0')}</span><div><b>${esc(name)}</b><small>Suggested credential</small></div><span class="cred-arrow">↗</span></div>`).join('')}
   <div class="cred-note"><b>Make credentials count</b><p>Prioritize hands-on learning and recognized credentials that match the work you want to do.</p></div>
  </section>
  <section class="card cred-manager"><div class="cred-heading"><span class="cred-kicker">YOUR ACHIEVEMENTS</span><h2>Credential library</h2><p>Add earned certifications and include verification details when available.</p></div>
   <div class="cred-form"><div class="cred-form-grid"><div><label for="cname">Certification name</label><input id="cname" placeholder="e.g. AWS Certified Cloud Practitioner"></div><div><label for="ciss">Issuing organization</label><input id="ciss" placeholder="e.g. Amazon Web Services"></div><div><label for="cid">Credential ID <span>(optional)</span></label><input id="cid" placeholder="Credential ID"></div><div><label for="cdate">Date earned</label><input id="cdate" type="date" aria-label="Issue date"></div><div class="cred-full"><label for="curl">Verification URL <span>(optional)</span></label><input id="curl" type="url" placeholder="https://…"></div></div><button class="pill" onclick="addCert()">Add credential <span>→</span></button></div>
   <div class="cred-list-head"><b>Earned credentials</b><span>${certs.length} total</span></div>
   ${certs.length?certs.map((c,i)=>`<article class="cred-earned"><span class="cred-earned-icon">✓</span><div><b>${esc(c.name)}</b><small>${esc(c.issuer)} · ${esc(c.date||'Date not set')}${c.credential_id?' · ID: '+esc(c.credential_id):''}</small>${c.url&&/^https?:\/\//i.test(c.url)?`<a href="${esc(c.url)}" target="_blank" rel="noopener">Verify credential ↗</a>`:''}</div><button class="link" onclick="rmCert(${i})">Remove</button></article>`).join(''):'<div class="work-empty"><span>✧</span><b>No credentials added yet</b><p>Your earned certifications will appear here.</p></div>'}
  </section>
 </div>`;
}
function palItems(q){q=q.trim();if(!q)return Object.keys(ico).map(s=>['Section',s]);const r=searchSug(q);r.push(['Search','Search roles for “'+q+'”']);return r;}
function palRender(){pitems=palItems($('pin').value);if(pidx>=pitems.length)pidx=0;
 $('plist').innerHTML=pitems.map((s,i)=>`<button class="${i===pidx?'on':''}" onclick="palGo(${i})"><span>${esc(s[1])}</span><small>${s[0]==='Search'?'Enter':s[0]}</small></button>`).join('');}
function palGo(i){const s=pitems[i];if(!s)return;const q=$('pin').value.trim();closePal();
 if(s[0]==='Section')go(s[1]);else if(s[0]==='Search')toRoles(q);else toRoles(s[1]);}
function openPal(){if($('app').classList.contains('hide'))return;$('pal').classList.remove('hide');$('pin').value='';pidx=0;palRender();$('pin').focus();}
function closePal(){$('pal').classList.add('hide');}
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('pal').classList.contains('hide')?openPal():closePal();return;}
 if($('pal').classList.contains('hide'))return;
 if(e.key==='Escape')closePal();
 else if(e.key==='ArrowDown'){e.preventDefault();pidx=(pidx+1)%pitems.length;palRender();}
 else if(e.key==='ArrowUp'){e.preventDefault();pidx=(pidx-1+pitems.length)%pitems.length;palRender();}
 else if(e.key==='Enter'){e.preventDefault();palGo(pidx);}});
$('pin').addEventListener('input',()=>{pidx=0;palRender();});
function toggleChat(){$('chat').classList.toggle('closed');if(!$('chat').classList.contains('closed')){chatSeen=true;stopPop();}}
let popT=null,popHide=null,chatSeen=false,popI=0;
const POPS=[n=>`Hi ${n}! Ask me anything about your career plan`,()=>'Need help reading your skill gaps?',()=>'Not sure which target role to pick? Ask me.'];
function schedPop(){clearTimeout(popT);if(chatSeen)return;popT=setTimeout(showPop,30000+Math.random()*30000);}
function showPop(){if(!chatSeen&&user&&$('chat').classList.contains('closed')){const b=$('pop');b.textContent=POPS[popI++%POPS.length](user.split(' ')[0]);b.classList.add('show');clearTimeout(popHide);popHide=setTimeout(hidePop,8000);}schedPop();}
function hidePop(){$('pop').classList.remove('show');}
function stopPop(){clearTimeout(popT);clearTimeout(popHide);hidePop();}
let chatHist=[],aiBusy=false;
const aiBase=()=>window.ELEVATEX_API||'http://localhost:8000';
const TOOL_LABELS={get_user_career_profile:'Read profile',analyze_skill_gaps:'Analyzed skill gaps',build_weekly_roadmap:'Built roadmap',set_target_role:'Updated target role',upsert_user_skill:'Updated skill',navigate_to_section:'Opened section'};
function fmtMd(t){
 let s=esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>');
 const lines=s.split('\n');let out='',inUl=false;
 for(const l of lines){
  const m=l.match(/^\s*[-*]\s+(.*)$/);
  if(m){if(!inUl){out+='<ul>';inUl=true;}out+='<li>'+m[1]+'</li>';}
  else{if(inUl){out+='</ul>';inUl=false;}out+=(out&&!out.endsWith('</ul>')?'<br>':'')+l;}
 }
 if(inUl)out+='</ul>';
 return out;
}
function addMsg(t,c,tools){
 const d=document.createElement('div');d.className='m '+c;
 if(c==='b'){
  let html='';
  if(tools&&tools.length){html+='<div class="tools">'+tools.map(x=>`<span class="tbadge">⚙ ${esc(TOOL_LABELS[x]||x)}</span>`).join('')+'</div>';}
  html+=fmtMd(t);d.innerHTML=html;
 }else{d.textContent=t;}
 $('msgs').append(d);$('msgs').scrollTop=1e9;return d;
}
async function initAI(){
 const st=$('aiStatus');
 try{
  const r=await fetch(aiBase()+'/api/ai/status');
  const d=await r.json();
  st.textContent=d.configured?`● ${d.provider} (${d.model}) · Agent ready`:'● Career Agent ready (add LLM_API_KEY in .env for LLM)';
  st.style.color=d.configured?'#9df5dc':'#e2d4ff';
 }catch(e){st.textContent='● Local Career Agent ready';st.style.color='#e2d4ff';return;}
 if(token){
  try{
   const hr=await fetch(aiBase()+'/api/ai/history',{headers:{Authorization:'Bearer '+token}});
   if(hr.ok){const rows=await hr.json();if(rows.length){$('msgs').innerHTML='';chatHist=[];rows.forEach(m=>{addMsg(m.content,m.role==='user'?'u':'b',m.tools_used);chatHist.push({role:m.role,content:m.content});});}}
  }catch(e){}
 }
}
function localAgentReply(q){
 const ql=q.toLowerCase(),ro=target&&roleByName(target),tools=[],actions=[];
 const matchedRole=ROLES.find(r=>ql.includes(r[1].toLowerCase()));
 if(matchedRole&&(ql.includes('set')||ql.includes('switch')||ql.includes('choose')||ql.includes('target'))){
  tools.push('set_target_role');actions.push({type:'set_target_role',role:matchedRole[1]});
  const rd=readiness(matchedRole),lo=learnOrder(matchedRole);
  return {reply:`Updated your target role to **${matchedRole[1]}**.\n- Current readiness: **${rd.score}%**\n- First skills to focus on: ${lo.slice(0,3).map(s=>'`'+s+'`').join(', ')||'None — you meet all thresholds!'}`,tools,actions};
 }
 if(ql.includes('gap')||ql.includes('readiness')||ql.includes('missing')){
  tools.push('get_user_career_profile','analyze_skill_gaps');
  if(!ro)return {reply:'You have not picked a target role yet. Open **Career Explorer** (or tell me e.g. `"Set my target role to Software Engineer"`) and I will calculate your exact skill gaps.',tools,actions};
  const rd=readiness(ro),lo=learnOrder(ro),miss=rd.rows.filter(x=>x.sc<0.4).map(x=>x.s);
  return {reply:`**${ro[1]}** Readiness: **${rd.score}%**\n- Missing/weak required skills: ${miss.length?miss.map(s=>'`'+s+'`').join(', '):'None!'}\n- Recommended order (prerequisites first): ${lo.slice(0,5).map((s,i)=>`${i+1}. \`${s}\``).join(', ')||'All caught up'}`,tools,actions};
 }
 if(ql.includes('roadmap')||ql.includes('plan')||ql.includes('week')){
  tools.push('get_user_career_profile','build_weekly_roadmap');
  if(!ro)return {reply:'Select a target role first (or ask me `"Set target role to Data Analyst"`), and I will generate your week-by-week roadmap around your **'+hpw+' hrs/week** schedule.',tools,actions};
  const lo=learnOrder(ro),perWk=Math.max(1,Math.floor(hpw/4)),wks=[];
  for(let i=0,w=1;i<lo.length&&w<=6;i+=perWk,w++)wks.push(`- **Week ${w}** (${hpw}h): ${lo.slice(i,i+perWk).map(s=>'`'+s+'`').join(', ')}`);
  return {reply:wks.length?`**${ro[1]} Weekly Roadmap** (${hpw} hrs/week):\n${wks.join('\n')}`:`You already meet the threshold for all required skills in **${ro[1]}**!`,tools,actions};
 }
 if(ql.includes('next')||ql.includes('learn')||ql.includes('recommend')){
  tools.push('get_user_career_profile');
  if(!ro)return {reply:'Pick a target role in **Career Explorer** or say `"Set target role to Machine Learning Engineer"`, and I will tell you the exact next skill to study.',tools,actions};
  const next=learnOrder(ro)[0];
  return {reply:next?`Your highest-priority next skill for **${ro[1]}** is \`${next}\` (ordered before skills that depend on it).`:`You have met the 0.4 threshold on all skills for **${ro[1]}**! Try decoding a real job description in **Job Decoder**.`,tools,actions};
 }
 tools.push('get_user_career_profile');
 return {reply:`Hi ${user||'there'}! Your current target role is **${target||'Not set'}** with **${Object.keys(skills).length}** recorded skill(s).\n- Ask **"Explain my skill gaps"**\n- Ask **"Build my roadmap"**\n- Or say **"Set target role to Cloud Engineer"**`,tools,actions};
}
function applyAgentActions(actions){
 if(!actions||!actions.length)return;
 let changed=false;
 for(const a of actions){
  if(a.type==='set_target_role'&&a.role){target=a.role;gsel=null;changed=true;}
  else if(a.type==='upsert_skill'&&a.skill&&a.level){skills[a.skill]={level:a.level,verified:false};bumpActivity();changed=true;}
  else if(a.type==='navigate'&&a.section){page=a.section;nav();changed=true;}
 }
 if(changed){saveState();render();}
}
async function clearChat(){
 chatHist=[];
 $('msgs').innerHTML='<div class="m b">Conversation cleared. Ask me about your skill gaps, roadmap, or target role!</div>';
 if(token){try{await fetch(aiBase()+'/api/ai/history',{method:'DELETE',headers:{Authorization:'Bearer '+token}});}catch(e){}}
}
async function send(t){
 const i=$('cin'),x=(t||i.value).trim();if(!x||aiBusy)return;
 addMsg(x,'u');i.value='';aiBusy=true;$('csend').disabled=true;
 const typing=addMsg('Thinking & checking your ElevateX profile…','b typing');
 const hdr={'Content-Type':'application/json'};if(token)hdr.Authorization='Bearer '+token;
 try{
  const r=await fetch(aiBase()+'/api/ai/chat',{
   method:'POST',headers:hdr,
   body:JSON.stringify({message:x,history:chatHist.slice(-10),profile_context:{name:user,targetRole:target,skills,hoursPerWeek:hpw,currentPage:page}})
  });
  const d=await r.json().catch(()=>({}));
  typing.remove();
  if(!r.ok){
   addMsg(d.detail?`AI error: ${d.detail}`:'AI request failed. Check your backend logs and LLM_API_KEY in .env.','b');
   return;
  }
  if(d.configured===false){
   const loc=localAgentReply(x);
   addMsg(loc.reply,'b',loc.tools);
   chatHist.push({role:'user',content:x},{role:'assistant',content:loc.reply});
   applyAgentActions(loc.actions);
   return;
  }
  addMsg(d.reply,'b',d.tools_used||[]);
  chatHist.push({role:'user',content:x},{role:'assistant',content:d.reply});
  applyAgentActions(d.actions);
 }catch(e){
  typing.remove();
  const loc=localAgentReply(x);
  addMsg(loc.reply,'b',loc.tools);
  chatHist.push({role:'user',content:x},{role:'assistant',content:loc.reply});
  applyAgentActions(loc.actions);
 }finally{aiBusy=false;$('csend').disabled=false;}
}
document.querySelectorAll('.sg button').forEach(b=>b.onclick=()=>send(b.textContent));
$('cin').addEventListener('keydown',e=>{if(e.key==='Enter')send();});
function togglePw(id,btn){
 const inp=$(id),show=inp.type==='password';
 inp.type=show?'text':'password';
 btn.setAttribute('aria-pressed',show);
 btn.setAttribute('aria-label',show?'Hide password':'Show password');
 btn.innerHTML=show
  ?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0112 19c-7 0-11-7-11-7a21.77 21.77 0 015.06-5.94M9.9 4.24A10.94 10.94 0 0112 5c7 0 11 7 11 7a21.8 21.8 0 01-2.16 3.19M1 1l22 22"/><path d="M14.12 14.12a3 3 0 01-4.24-4.24"/></svg>'
  :'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
}
['email','pw','name'].forEach(i=>$(i).addEventListener('keydown',e=>{if(e.key==='Enter')submitAuth();}));

/* ---- optional backend auth: set ELEVATEX_API in config.js ---- */
async function remoteAuth(e,p,n){
 if(mode==='signup'&&p!==$('pw2').value)return msg('Passwords do not match.');
 try{
  const r=await fetch(window.ELEVATEX_API+'/api/auth/'+(mode==='signup'?'register':'login'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(mode==='signup'?{name:n,email:e,password:p}:{email:e,password:p})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)return msg(typeof d.detail==='string'?d.detail:'Check your details and try again.');
  if(mode==='signup'){tab('login');$('email').value=e;$('pw').value='';$('pw2').value='';msg('Account created. Log in to continue.',true);return;}
  token=d.access_token;enter(d.name,e);
 }catch(x){msg('Cannot reach the server at '+window.ELEVATEX_API+'. Is the backend running?');}
}
checkGoogleHash();
if(!checkResetHash())restoreSession();
(function initLandingAnimations(){
 const rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
 const b=document.querySelector('.hero h1 b');
 if(b&&!rm){
  const txt=b.textContent;
  b.setAttribute('aria-label',txt);
  b.innerHTML=[...txt].map((ch,i)=>ch===' '?' ':`<span class="cwave" aria-hidden="true" style="animation-delay:${(-5.0+i*0.06).toFixed(2)}s">${esc(ch)}</span>`).join('');
 }
 if(!rm){
  document.querySelectorAll('.ft-card').forEach(c=>{
   c.addEventListener('mousemove',e=>{
    const r=c.getBoundingClientRect();
    c.style.setProperty('--mx',(e.clientX-r.left)+'px');
    c.style.setProperty('--my',(e.clientY-r.top)+'px');
   });
  });
 }
 if('IntersectionObserver' in window&&!rm){
  document.documentElement.classList.add('js-anim');
  const els=document.querySelectorAll('.lsec h2,.lsec>p,.ft-card,.st>div,.ph>div');
  els.forEach(el=>el.classList.add('reveal'));
  const io=new IntersectionObserver(entries=>{
   entries.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target);}});
  },{threshold:0.12});
  els.forEach(el=>io.observe(el));
 }
})();
