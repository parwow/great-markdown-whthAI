/*! ParMD v0.4 · 어느 사이트에서나 쓰는 ParMD 렌더러 · 사용법은 parmd_embed_demo.html 참고 */
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else root.ParMD=factory();
})(typeof self!=='undefined'?self:this,function(){
'use strict';
const T={
 ko:{warn:'; 누락',blocked:'차단된 버튼: HTTPS 링크 또는 alert:만 허용',badColor:'잘못된 배지 색상',badSyntax:'잘못된 사용자 지정 배지 문법',noEnd:'닫는 구문 누락',codeOnly:'표시 전용'},
 en:{warn:"';' missing",blocked:'Blocked button: only HTTPS links or alert: allowed',badColor:'Invalid badge color',badSyntax:'Invalid custom badge syntax',noEnd:'Closing tag missing',codeOnly:'DISPLAY ONLY'}
};
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const aliases={
 '성공':'success','success':'success','실패':'failure','failure':'failure',
 '진행중':'progress','working':'progress','progress':'progress',
 '주의':'caution','warning':'caution','caution':'caution',
 '위험':'danger','danger':'danger','개발중':'dev','dev':'dev'
};
const badgeNames={
 ko:{success:'성공',failure:'실패',progress:'진행중',caution:'주의',danger:'위험',dev:'개발중'},
 en:{success:'Success',failure:'Failure',progress:'Progress',caution:'Caution',danger:'Danger',dev:'Dev'}
};
const STATUS=/^::(성공|success|실패|failure|진행중|working|progress|주의|warning|caution|위험|danger|개발중|dev)(?=[\s;]|$)/;
let lang='ko';
const tx=k=>T[lang][k];
const warnHTML=m=>`<span class="pm-muted">[${escapeHTML(m||tx('warn'))}]</span>`;
function validColor(v){v=v.trim();return /^(#[0-9a-f]{3,8}|rgba?\(\s*[\d.%\s,]+\)|hsla?\(\s*[\d.%\s,deg]+\))$/i.test(v);}
// ';' 로 끝나는 내용을 읽는다. '\;' 는 내용 안의 리터럴 ';' 이다.
function readTerm(s,i){
 let t='';
 for(let k=i;k<s.length;k++){
  if(s[k]==='\\'&&s[k+1]===';'){t+=';';k++;continue;}
  if(s[k]===';')return{text:t,end:k+1};
  t+=s[k];
 }
 return null;
}
function inline(s){
 const stash=[];
 const keep=h=>'\u0000'+(stash.push(h)-1)+'\u0000';
 let out='',i=0;
 while(i<s.length){
  const r=s.slice(i);
  let m=r.match(/^`([^`]+)`/);
  if(m){out+=keep(`<code class="pm-inlinecode">${escapeHTML(m[1])}</code>`);i+=m[0].length;continue;}
  m=r.match(/^\[([^\]]+)\]\((https:\/\/[^\s)"'<>]+)\)/);
  if(m){out+=keep(`<a href="${escapeHTML(m[2])}" target="_blank" rel="noopener noreferrer">${escapeHTML(m[1])}</a>`);i+=m[0].length;continue;}
  m=r.match(/^::(?:키|key)>/);
  if(m){
   const t=readTerm(s,i+m[0].length);
   if(t){out+=keep(`<kbd class="pm-key">${escapeHTML(t.text.trim())}</kbd>`);i=t.end;}
   else{out+=keep(warnHTML());i+=m[0].length;}
   continue;
  }
  m=r.match(/^::(?:코드|code)\s+/);
  if(m){
   const t=readTerm(s,i+m[0].length);
   if(t){out+=keep(`<code class="pm-inlinecode">${escapeHTML(t.text)}</code>`);i=t.end;}
   else{out+=keep(warnHTML());i+=m[0].length;}
   continue;
  }
  m=r.match(STATUS);
  if(m){
   const type=aliases[m[1]];
   let k=i+m[0].length,msg='',miss=false;
   if(s[k]===';')k++;
   else{
    const t=readTerm(s,k);
    if(t){msg=t.text.trim();k=t.end;}
    else{miss=true;msg=s.slice(k).trim();k=s.length;}
   }
   out+=keep(`<span class="pm-badge pm-${type}">${badgeNames[lang][type]}</span>`)+(msg?' '+keep(inline(msg)):'')+(miss?' '+keep(warnHTML()):'');
   i=k;continue;
  }
  m=r.match(/^::(?:색|bg)>/);
  if(m){
   const t=readTerm(s,i+m[0].length);
   const p=t&&t.text.match(/^([^|]+)\|(?:글자색|color)>([^|]+)\|(?:텍스트|text)>([\s\S]*)$/);
   if(p){
    const bg=p[1].trim(),fg=p[2].trim();
    out+=keep(validColor(bg)&&validColor(fg)?`<span class="pm-custombadge" style="background-color:${escapeHTML(bg)};color:${escapeHTML(fg)};border:1px solid color-mix(in srgb,${escapeHTML(fg)} 35%,transparent)">${inline(p[3])}</span>`:warnHTML(tx('badColor')));
    i=t.end;continue;
   }
   out+=keep(warnHTML(t?tx('badSyntax'):tx('warn')));
   i+=m[0].length;continue;
  }
  out+=escapeHTML(s[i]);i++;
 }
 out=out.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>').replace(/~~(.+?)~~/g,'<del>$1</del>');
 return out.replace(/\u0000(\d+)\u0000/g,(_,n)=>stash[n]);
}
function render(md,opts){lang=opts&&opts.lang==='en'?'en':'ko';
 const lines=String(md==null?'':md).replace(/\u0000/g,'').replace(/\r\n?/g,'\n').split('\n');
 let html='',i=0,list=null;
 const close=()=>{if(list){html+=`</${list}>`;list=null;}};
 const open=t=>{if(list!==t){close();html+=`<${t}>`;list=t;}};
 while(i<lines.length){
  const line=lines[i];
  const cm=line.match(/^::(?:무한코드|codeblock)(?:\[([^\]]+)\])?\s*$/);
  const cs=!cm&&/^::css\[\s*$/.test(line.trim());
  if(cm||cs){
   close();
   const lang2=cs?'css':(cm[1]||'code'),endRe=cs?/^\];?$/:/^::(?:끝|end);?$/,body=[];
   let ok=false,semi=true;
   i++;
   while(i<lines.length){
    const t=lines[i].trim();
    if(endRe.test(t)){ok=true;semi=t.endsWith(';');i++;break;}
    body.push(lines[i++]);
   }
   html+=`<div class="pm-codebox${cs?' pm-cssbox':''}"><div class="pm-codebar"><span>${escapeHTML(lang2.toUpperCase())} · CODE</span><span>${tx('codeOnly')}</span></div><pre>${escapeHTML(body.join('\n'))}</pre></div>`;
   if(!ok)html+=warnHTML(tx('noEnd'));
   else if(!semi)html+=warnHTML();
   continue;
  }
  if(!line.trim()){close();i++;continue;}
  const bm=line.trim().match(/^""(.+?)\|(.+?)""(;?)$/);
  if(bm){
   close();
   const label=escapeHTML(bm[1].trim()),dest=bm[2].trim();
   if(/^https:\/\/[^\s"'<>]+$/i.test(dest))html+=`<a class="pm-parbutton" href="${escapeHTML(dest)}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`;
   else if(dest.toLowerCase().startsWith('alert:'))html+=`<button class="pm-parbutton" type="button" data-alert="${escapeHTML(dest.slice(6))}">${label} ✦</button>`;
   else html+=warnHTML(tx('blocked'));
   if(!bm[3])html+=warnHTML();
   i++;continue;
  }
  if(line.startsWith('>')){
   close();
   const q=[];
   while(i<lines.length&&lines[i].startsWith('>'))q.push(inline(lines[i++].replace(/^>\s?/,'')));
   html+=`<blockquote>${q.join('<br>')}</blockquote>`;
   continue;
  }
  if(/^---+$/.test(line.trim())){close();html+='<hr>';i++;continue;}
  const h=line.match(/^(#{1,3})\s+(.*)$/);
  if(h){close();html+=`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`;i++;continue;}
  const ul=line.match(/^-\s+(.*)$/),ol=line.match(/^\d+\.\s+(.*)$/);
  if(ul||ol){open(ul?'ul':'ol');html+=`<li>${inline((ul||ol)[1])}</li>`;i++;continue;}
  close();html+=`<p>${inline(line)}</p>`;i++;
 }
 close();
 return html;
}

const css=".parmd{--pm-line:#293955;--pm-muted:#9aabc7;line-height:1.65;overflow-wrap:anywhere;}.parmd *{box-sizing:border-box;}.parmd h1,.parmd h2,.parmd h3{letter-spacing:-.035em;line-height:1.2;}.parmd h1{font-size:29px;margin:4px 0 14px;}.parmd h2{font-size:22px;margin:24px 0 10px;}.parmd h3{font-size:17px;margin:18px 0 8px;}.parmd p{margin:9px 0;color:inherit;}.parmd a{color:#7b8cff;}.parmd blockquote{margin:13px 0;padding:10px 15px;border-left:3px solid #8b9cff;background:#8297ff12;border-radius:0 11px 11px 0;color:inherit;}.parmd ul,.parmd ol{padding-left:22px;}.parmd li{margin:4px 0;}.parmd hr{border:0;border-top:1px solid var(--pm-line);margin:21px 0;}.pm-badge{display:inline-flex;align-items:center;gap:7px;padding:6px 10px;border-radius:9px;font-size:12px;font-weight:780;margin:5px 3px 5px 0;border:1px solid transparent;vertical-align:middle;animation:pm-pop .25s ease both;}.pm-badge:before{content:\"\";width:7px;height:7px;border-radius:50%;background:currentColor;box-shadow:0 0 10px currentColor;}.pm-success{color:#78e6b2;background:#14372e;border-color:#28634e;}.pm-failure{color:#ff9b9b;background:#3b2029;border-color:#70404a;}.pm-progress{color:#9eb8ff;background:#1d2d51;border-color:#354f85;}.pm-caution{color:#ffd17c;background:#3b3020;border-color:#66502d;}.pm-danger{color:#ff858f;background:#421d2a;border-color:#783548;}.pm-dev{color:#d0a6ff;background:#302344;border-color:#5c427d;}.pm-key{display:inline-flex;align-items:center;justify-content:center;min-width:25px;padding:2px 7px;margin:0 2px;border:1px solid #53627d;border-bottom-width:3px;border-radius:6px;background:linear-gradient(#293751,#18243a);color:#eaf0ff;font:700 12px ui-monospace,monospace;box-shadow:0 2px 0 #080d17;vertical-align:baseline;}.pm-inlinecode{background:#26334d;border:1px solid #344663;color:#a9e8d9;padding:2px 6px;border-radius:6px;font:.9em ui-monospace,monospace;}.pm-codebox{position:relative;margin:14px 0;border:1px solid #31435f;border-radius:11px;overflow:hidden;background:#080f1c;}.pm-codebar{display:flex;justify-content:space-between;align-items:center;padding:7px 11px;background:#17243a;color:#9eafca;font-size:10px;letter-spacing:.06em;}.pm-codebox pre{margin:0;padding:14px;overflow:auto;color:#c8d7f5;font:12px/1.7 ui-monospace,monospace;white-space:pre;}.pm-cssbox{border-color:#6a5794;}.pm-parbutton{display:inline-flex;align-items:center;gap:8px;margin:7px 5px 7px 0;padding:9px 14px;border-radius:10px;border:1px solid #8797ff;background:linear-gradient(135deg,#8998ff,#5bd7c2);color:#081323!important;text-decoration:none;font-weight:800;font-size:13px;cursor:pointer;box-shadow:0 7px 20px #748dff30;transition:.2s;}.pm-parbutton:hover{transform:translateY(-3px);box-shadow:0 11px 26px #748dff55;}.pm-custombadge{display:inline-block;padding:5px 10px;margin:4px 2px;border-radius:8px;font-size:12px;font-weight:750;vertical-align:middle;animation:pm-pop .25s ease both;}.pm-muted{color:var(--pm-muted);}.pm-toast{position:fixed;bottom:18px;left:50%;transform:translate(-50%,20px);opacity:0;pointer-events:none;background:#e4fff7;color:#092019;padding:9px 14px;border-radius:10px;font:750 14px system-ui,sans-serif;transition:.25s;box-shadow:0 12px 35px #0006;z-index:99999;}.pm-toast.show{opacity:1;transform:translate(-50%,0);}";
function inject(){
 if(typeof document==='undefined'||document.getElementById('parmd-style'))return;
 const s=document.createElement('style');
 s.id='parmd-style';s.textContent=css;document.head.appendChild(s);
}
function dedent(t){
 const ls=String(t).replace(/\r\n?/g,'\n').replace(/^\n+|\s+$/g,'').split('\n');
 const ind=Math.min(...ls.filter(l=>l.trim()).map(l=>l.match(/^[ \t]*/)[0].length));
 return ls.map(l=>l.slice(ind)).join('\n');
}
function mount(el,md,opts){
 inject();
 const o=Object.assign({lang:el.getAttribute('data-lang')||'ko'},opts||{});
 el.classList.add('parmd');
 el.innerHTML=render(md===undefined?dedent(el.textContent):md,o);
 return el;
}
function renderAll(scope){
 const r=scope||document;
 r.querySelectorAll('[data-parmd]').forEach(el=>{
  if(el.hasAttribute('data-parmd-done'))return;
  el.setAttribute('data-parmd-done','');mount(el);
 });
 r.querySelectorAll('[data-parmd-src]').forEach(el=>{
  if(el.hasAttribute('data-parmd-done'))return;
  el.setAttribute('data-parmd-done','');
  fetch(el.getAttribute('data-parmd-src')).then(x=>x.text()).then(t=>mount(el,t)).catch(()=>{});
 });
 r.querySelectorAll('script[type="text/parmd"]').forEach(sc=>{
  if(sc.hasAttribute('data-parmd-done'))return;
  sc.setAttribute('data-parmd-done','');
  const d=document.createElement('div');
  sc.parentNode.insertBefore(d,sc.nextSibling);
  mount(d,dedent(sc.textContent),{lang:sc.getAttribute('data-lang')||'ko'});
 });
}
let toastEl=null,toastTimer=null;
function toast(t,ms){
 inject();
 if(!toastEl){toastEl=document.createElement('div');toastEl.className='pm-toast';toastEl.setAttribute('role','status');document.body.appendChild(toastEl);}
 toastEl.textContent=t;toastEl.classList.add('show');
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>toastEl.classList.remove('show'),ms||3200);
}
if(typeof document!=='undefined'){
 const cs=document.currentScript;
 document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('.parmd [data-alert]');
  if(b)toast(b.getAttribute('data-alert'));
 });
 if(!(cs&&cs.hasAttribute('data-manual'))){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>renderAll());
  else renderAll();
 }
}
return{version:'0.4.0',render,mount,renderAll,inject,toast,css};
});
