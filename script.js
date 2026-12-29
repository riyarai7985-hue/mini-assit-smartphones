const $=s=>document.querySelector(s);
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let user,data,history=[],session=0,timers=[],sample=null,busy=false;
const ready=(async()=>{try{sample=await window.claude.use('sample')}catch(e){}})();

function say(text,me){const d=document.createElement('div');d.className='m'+(me?' me':'');d.textContent=text;$('#log').append(d);$('#log').scrollTop=1e9;return d}
const save=()=>{store.set('mini:'+user,data);window.paint&&paint()};

$('#login').onsubmit=e=>{e.preventDefault();
 const n=$('#name').value.trim(),p=$('#pin').value;if(!n)return;
 const k=n.toLowerCase(),old=store.get('mini:'+k);
 if(old&&old.pin!==p){$('#err').textContent='PIN galat hai. Dobara try karo.';return}
 user=k;data=old||{pin:p,tasks:[],notes:[]};save();
 $('#err').textContent='';$('#pin').value='';$('#login').hidden=true;$('main').hidden=false;
 $('#hi').textContent='Namaste, '+n;$('#log').textContent='';history=[];
 say('Kya karna hai? Likho ya bolo. "help" se saare commands dikhenge.')};
$('#out').onclick=()=>{session++;busy=false;timers.forEach(clearTimeout);timers=[];$('main').hidden=true;$('#login').hidden=false;$('#log').textContent=''};

const list=a=>a.length?a.map((x,i)=>(i+1)+'. '+x).join('\n'):'Abhi kuch nahi hai.';
const drop=(k,n,msg)=>{const i=n-1;if(!data[k][i])return 'Is number par kuch nahi mila.';const [x]=data[k].splice(i,1);save();return msg+x};
function link(url,label){const d=say('');const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.textContent=label;d.append(a);return 'Upar wale link par tap karo.'}
const rand=n=>crypto.getRandomValues(new Uint32Array(1))[0]%n;
const act={
 add_task:({text})=>{data.tasks.push(String(text));save();return '✅ Task add ho gaya: '+text},
 show_tasks:()=>list(data.tasks),
 done_task:({number})=>{if(data.tasks[number-1])data.done=(data.done||0)+1;return drop('tasks',number,'🎉 Complete: ')},
 add_note:({text})=>{data.notes.push(String(text));save();return '📝 Note save ho gaya.'},
 show_notes:()=>list(data.notes),
 delete_note:({number})=>drop('notes',number,'Note hata diya: '),
 set_timer:({seconds,label})=>{if(!(seconds>0&&seconds<=86400))return 'Timer 1 second se 24 ghante tak ka ho sakta hai.';
  const d=say(''),end=Date.now()+seconds*1000;
  const tick=()=>{const s=Math.max(0,Math.ceil((end-Date.now())/1000));d.textContent=s?'⏳ '+(label||'Timer')+': '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'⏰ Time ho gaya! '+(label||'');
   if(s)timers.push(setTimeout(tick,500));else try{const c=new AudioContext(),o=c.createOscillator();o.connect(c.destination);o.start();o.stop(c.currentTime+1)}catch(e){}};
  tick();return 'Timer chalu. Page khula rakhna.'},
 search_web:({query})=>link('https://www.google.com/search?q='+encodeURIComponent(query),'🔎 Google: '+query),
 youtube:({query})=>link('https://www.youtube.com/results?search_query='+encodeURIComponent(query),'▶️ YouTube: '+query)
};

// Card: title, example. Tap karne par example chat box mein aata hai.
const CARDS=[['🧮 Result','calculate 1250*18/100'],['🌐 Next translate (AI)','translate next: mera naam Rahul hai'],['📰 News','search latest news'],['✉️ Email (AI)','write an email: boss ko 2 din ki leave ke liye'],['✅ Task jodo','task doodh lana'],['📋 Tasks','tasks dikhao'],['🎉 Task poora','task 1 done'],['📝 Note','note meeting 5 baje'],['🗒️ Notes','notes dikhao'],['🗑️ Note hatao','note 1 delete'],['⏳ Timer','5 minute ka timer'],['🔎 Google','search aaj ka mausam'],['▶️ YouTube','youtube lofi songs'],['🧮 Hisaab','25*4+10'],['％ Percent','500 ka 18%'],['🕒 Time','time'],['📅 Date','date'],['🪙 Toss','coin toss'],['🎲 Dice','dice'],['🔐 Password','password banao'],['😄 Joke (AI)','ek joke sunao'],['🌐 Translate (AI)','"aap kaise ho" ko English me likho']];
const help='Saare commands upar "☁️ Commands" page par hain.';

// Fixed commands bina AI ke turant chalte hain
function local(t){let m;t=t.trim().replace(/[.?!।]+$/,'');const s=t.toLowerCase();
 if(m=t.match(/^(?:latest )?news\s*(.*)$/i)||t.match(/^search (?:the )?latest news\s*(.*)$/i))return link('https://news.google.com/search?q='+encodeURIComponent(m[1]||'latest news'),'📰 Latest news '+m[1]);
 if(m=s.match(/^(?:calculate|show calculated results?( of)?)\s+(.+)/))return local(m[2])||'Calculation aise likho: calculate 25*4';
 if(s==='help'){location.hash='commands';return help}
 if(/^((show|mere|my) )?tasks?( list)?( dikhao| batao)?$/.test(s))return act.show_tasks();
 if(/^((show|mere|my) )?notes?( dikhao| batao)?$/.test(s))return act.show_notes();
 if(m=s.match(/^task (\d+) (done|complete|delete|hatao|ho gaya)$/))return /delete|hatao/.test(m[2])?drop('tasks',+m[1],'Hata diya: '):act.done_task({number:+m[1]});
 if(m=s.match(/^note (\d+) (delete|hatao)$/))return act.delete_note({number:+m[1]});
 if(m=t.match(/^(?:add task|task add(?: karo)?|task)\s*:?\s+(.+)/i)||t.match(/^(.+?)\s+(?:ko )?task (?:me |mein )?(?:add|jodo|likho)(?: karo| do)?$/i))return act.add_task({text:m[1]});
 if(m=t.match(/^note(?: karo| likho)?\s*:?\s+(.+)/i))return act.add_note({text:m[1]});
 if(s.includes('timer')&&(m=s.match(/(\d+)\s*(ghant|hour|hr|min|sec)/)))return act.set_timer({seconds:m[1]*(/^(g|h)/.test(m[2])?3600:m[2]==='min'?60:1)});
 if(m=t.match(/^youtube\s+(.+)/i)||t.match(/^(.+?)\s+youtube (?:par|pe) (?:chalao|dikhao|search karo)$/i))return act.youtube({query:m[1]});
 if(m=t.match(/^(?:search|google)\s+(.+)/i)||t.match(/^(.+?)\s+(?:search|google) karo$/i))return act.search_web({query:m[1]});
 if(/^(time|time batao|time kya hai|kitne baje( hain| hai)?)$/.test(s))return new Date().toLocaleTimeString('en-IN');
 if(/^(date|aaj ki date|aaj kya (date|tareekh) hai)$/.test(s))return new Date().toLocaleDateString('en-IN',{dateStyle:'full'});
 if(/^(coin )?toss( karo)?$|^coin toss$/.test(s))return rand(2)?'🪙 Heads':'🪙 Tails';
 if(/^(dice|dice roll|pasa)( karo| fenko)?$/.test(s))return '🎲 '+(rand(6)+1);
 if(/^password( banao)?$/.test(s)){const c='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%';return '🔐 '+Array.from({length:14},()=>c[rand(c.length)]).join('')}
 if(m=s.match(/^([\d.]+) ka ([\d.]+)\s*%$/))return '= '+(m[1]*m[2]/100);
 const e=s.replace(/[x×]/g,'*').replace(/÷/g,'/');
 if(/^[\d\s+\-*/().]+$/.test(e)&&/\d\s*[+\-*/]/.test(e)&&!e.includes('**')){try{return '= '+Function('return('+e+')')()}catch(x){return 'Ye calculation samajh nahi aayi.'}}
 return null}

const S={type:'string'},N={type:'number'};
const spec={add_task:['Add a to-do',{text:S}],show_tasks:['List to-dos',{}],done_task:['Complete to-do by list number',{number:N}],add_note:['Save a note',{text:S}],show_notes:['List notes',{}],set_timer:['Start a countdown',{seconds:N,label:S}],search_web:['Show a Google search link',{query:S}],youtube:['Show a YouTube search link',{query:S}],delete_note:['Delete note by list number',{number:N}]};

async function run(t){t=t.trim();if(!t||busy)return;$('#cmd').value='';location.hash='chat';say(t,true);
 const r=local(t);if(r!==null){say(r);return}
 busy=true;const mine=session,out=say('Soch raha hoon…');
 try{await ready;if(mine!==session)return;
  if(!sample){out.textContent='AI abhi available nahi hai. "help" likh kar fixed commands use karo.';return}
  const tools=Object.entries(spec).map(([name,[description,p]])=>({name,description,inputSchema:{type:'object',properties:p},execute:i=>{if(mine!==session)throw new Error('logged out');return act[name](i||{})}}));
  const msgs=[...history.slice(-8),{role:'user',content:t}];
  msgs[0]={role:'user',content:'[You are a mini assistant. Reply briefly in the user\'s language (Hinglish by default), plain text. Use tools to do tasks; never claim an action you did not do. Now: '+new Date().toString()+']\n'+msgs[0].content};
  const res=await sample(msgs,{tools,cache:false});if(mine!==session)return;
  out.textContent=res.text;$('#log').append(out);history.push({role:'user',content:t},{role:'assistant',content:res.text||'Ho gaya.'})
 }catch(e){out.textContent=e.code==='rate_limited'?'Limit ho gayi, thodi der baad try karo.':'AI se jawab nahi mila. "help" wale commands chalte rahenge.'}
 finally{if(mine===session){busy=false;$('#log').scrollTop=1e9}}}

$('#bar').onsubmit=e=>{e.preventDefault();run($('#cmd').value)};
CARDS.forEach(([title,ex])=>{const c=document.createElement('button');c.className='cloud';const x=document.createElement('b'),y=document.createElement('span');x.textContent=title;y.textContent=ex;c.append(x,y);c.onclick=()=>{location.hash='chat';$('#cmd').value=ex;$('#cmd').focus()};$('#cmds').append(c)});
const root=document.documentElement;
const isDark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
const icon=()=>$('#theme').textContent=isDark()?'☀️':'🌙';
const th=store.get('mini-theme')||'dark';if(th)root.dataset.theme=th;icon();
$('#theme').onclick=()=>{root.dataset.theme=isDark()?'light':'dark';store.set('mini-theme',root.dataset.theme);icon()};

const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
// Voice assistant: lagataar sunta hai aur bolkar jawab deta hai
const tts=window.speechSynthesis,spoken=new WeakMap();
let hands=false,rec=null,voiceOn=store.get('mini-voice')!==false;
function speak(text){if(!tts||!voiceOn)return;const u=new SpeechSynthesisUtterance(text.replace(/[\p{Extended_Pictographic}•*#]/gu,'').slice(0,300));u.lang='en-IN';tts.speak(u)}
new MutationObserver(()=>{const d=$('#log').lastElementChild;if(!d||d.classList.contains('me'))return;const t=d.textContent;if(!t||/^(⏳|Soch raha)/.test(t)||spoken.get(d)===t)return;spoken.set(d,t);speak(t)}).observe($('#log'),{childList:true,subtree:true,characterData:true});
const sound=document.createElement('button');sound.type='button';sound.className='ghost';
const label=()=>sound.textContent=voiceOn?'🔊 Awaaz on':'🔇 Awaaz off';label();$('header nav').prepend(sound);
sound.onclick=()=>{voiceOn=!voiceOn;store.set('mini-voice',voiceOn);if(!voiceOn&&tts)tts.cancel();label()};
function stopVoice(){hands=false;if(rec)rec.abort();$('#mic').classList.remove('on');$('#mic').textContent='🎤 Bolo'}
const noVoice=()=>{stopVoice();say('Yahan mic nahi chal raha. Mic permission check karo, ya keyboard wale 🎤 button se bolkar type karo.')};
function listen(){if(!hands||rec||busy||(tts&&(tts.speaking||tts.pending)))return;try{rec=new SR();rec.lang='en-IN';rec.onresult=e=>{const t=e.results[0][0].transcript;if(/^(stop|band karo|ruko)$/i.test(t.trim()))stopVoice();else run(t)};rec.onerror=e=>{if(e.error!=='no-speech'&&e.error!=='aborted')noVoice()};rec.onend=()=>rec=null;rec.start()}catch(e){rec=null;noVoice()}}
setInterval(listen,700);
$('#mic').onclick=()=>{if(hands){stopVoice();if(tts)tts.cancel();return}if(!SR)return noVoice();hands=true;location.hash='chat';$('#mic').classList.add('on');$('#mic').textContent='⏹ Roko';listen()};
$('#out').addEventListener('click',()=>{stopVoice();if(tts)tts.cancel()});

// Dashboard layout
const el=(tag,id,html)=>{const x=document.createElement(tag);if(id)x.id=id;if(html)x.innerHTML=html;return x};
const esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const PAGES=[['chat','💬 Chat'],['dashboard','📊 Dashboard'],['tasks','✅ Tasks'],['calendar','📅 Calendar'],['notes','📝 Notes'],['integrations','🔗 Integrations'],['options','⚙️ Settings'],['commands','☁️ Commands']];
const side=el('nav','side','<b>🤖 AI Assistant</b>'+PAGES.map(([k,v])=>'<a href="#'+k+'">'+v+'</a>').join('')+'<span class="sp"></span>'),mid=el('div','mid'),right=el('aside','right'),page=el('div','page');
const hero=el('div','hero','<h2></h2><p>How can I help you today?</p><svg viewBox="0 0 100 100" aria-hidden="true"><rect x="18" y="8" width="64" height="50" rx="24" fill="#dbe6ff"/><rect x="26" y="17" width="48" height="31" rx="14" fill="#081230"/><circle cx="39" cy="31" r="5" fill="#38bdf8"/><circle cx="61" cy="31" r="5" fill="#38bdf8"/><path d="M42 40q8 6 16 0" stroke="#38bdf8" stroke-width="2.5" fill="none"/><path d="M28 98q0-36 22-36t22 36z" fill="#dbe6ff"/><circle cx="50" cy="80" r="7" fill="#2563eb"/></svg><div></div>');
['write an email: team ko meeting ka invite','search latest news','translate next: good morning, Hindi me','calculate 45*12'].forEach(x=>{const c=el('button');c.className='ghost';c.textContent=x;c.onclick=()=>run(x);hero.lastChild.append(c)});
mid.append(hero,$('#log'),$('#cmds'),page);$('main').append(side,mid,$('#bar'),right);
side.append(sound,$('#theme'),$('#out'));
const APPS=[['Slack','https://slack.com'],['WhatsApp','https://web.whatsapp.com'],['Gmail','https://mail.google.com'],['Notion','https://notion.so'],['X','https://x.com'],['Instagram','https://instagram.com'],['LinkedIn','https://linkedin.com']];
const box=(title,body)=>'<div class="box"><b>'+title+'</b>\n'+body+'</div>';
const apps=()=>box('Quick links',APPS.map(([n,u])=>'<a class="ghost" target="_blank" rel="noopener" href="'+u+'"><button class="ghost" tabindex="-1">'+n+'</button></a>').join(''));
const items=k=>data.tasks&&esc(list(data[k]));
function stats(){const d=data.done||0,all=d+data.tasks.length,pc=all?Math.round(d*100/all):0;return box('Productivity','<div id="ring" style="background:conic-gradient(var(--brand) '+pc+'%,#8883 0)"><i>'+pc+'%</i></div>Tasks completed: '+d+'\nPending: '+data.tasks.length+'\nNotes: '+data.notes.length)}
function month(){const n=new Date(),first=new Date(n.getFullYear(),n.getMonth(),1).getDay(),days=new Date(n.getFullYear(),n.getMonth()+1,0).getDate();let c=Array(first).fill('');for(let i=1;i<=days;i++)c.push(i);return box(n.toLocaleDateString('en-IN',{month:'long',year:'numeric'}),'<div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;gap:.4rem;white-space:normal">'+['S','M','T','W','T','F','S',...c].map(x=>'<span'+(x===n.getDate()?' style="background:var(--brand);color:var(--on);border-radius:.5rem"':'')+'>'+x+'</span>').join('')+'</div>')}
function paint(){if(!data)return;const k=location.hash.slice(1)||'chat',chat=!PAGES.some(x=>x[0]===k)||k==='chat';
 side.querySelectorAll('a').forEach(a=>a.classList.toggle('on',a.hash==='#'+(chat?'chat':k)));
 $('#log').hidden=!chat;hero.hidden=!chat||$('#log').childElementCount>1;$('#cmds').hidden=k!=='commands';page.hidden=chat||k==='commands';
 hero.firstChild.textContent=$('#hi').textContent.replace('Namaste,','Hello,')+'! 👋';
 right.innerHTML=apps()+box('Today’s Tasks',items('tasks'))+stats();
 page.innerHTML={dashboard:()=>stats()+box('Tasks',items('tasks'))+apps(),tasks:()=>box('Tasks',items('tasks')+'\n\nJodne ke liye: task doodh lana\nPoora karne ke liye: task 1 done'),calendar:month,notes:()=>box('Notes',items('notes')+'\n\nJodne ke liye: note meeting 5 baje'),integrations:()=>apps()+box('Note','Ye sirf links hain, app aapke accounts se connected nahi hai.'),options:()=>box('Settings','Awaaz aur light/dark ke buttons menu ke aakhir mein hain.')}[k]?.()||''}
addEventListener('hashchange',paint);
$('#login').addEventListener('submit',()=>{if(!$('main').hidden){location.hash='chat';paint()}});
new MutationObserver(()=>{if((location.hash||'#chat')==='#chat')hero.hidden=$('#log').childElementCount>1}).observe($('#log'),{childList:true});
