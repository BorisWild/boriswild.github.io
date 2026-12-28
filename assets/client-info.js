'use strict';
const byId=id=>document.getElementById(id);
const groups=['browser','device','connection','privacy'];
const names=['Браузер и ОС','Устройство и экран','Подключение','Язык, время и приватность'];
const missing='Недоступно';
const fmt=v=>v===undefined||v===null||v===''?missing:Array.isArray(v)?(v.length?v.join(', '):missing):typeof v==='boolean'?(v?'Да':'Нет'):String(v);
const unit=(v,u)=>v===undefined||v===null?undefined:v+' '+u;
function render(id,items){
 const dl=byId(id);dl.replaceChildren();
 for(const [label,value] of items){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=fmt(value);dl.append(dt,dd);}
}
function local(){
 const n=navigator,s=screen,c=n.connection||n.mozConnection||n.webkitConnection,u=n.userAgentData;
 render('browser',[['User-Agent',n.userAgent],['Бренды браузера (UA-CH)',u?.brands?.map(b=>b.brand+' '+b.version)],['Платформа (UA-CH)',u?.platform],['Мобильный (UA-CH)',u?.mobile],['Платформа (legacy)',n.platform],['Вендор',n.vendor],['Secure context',window.isSecureContext],['Web Crypto API',!!window.crypto?.subtle],['WebAssembly',typeof WebAssembly!=='undefined']]);
 render('device',[['Логические ядра CPU',n.hardwareConcurrency],['Память (приблизительно)',unit(n.deviceMemory,'GiB')],['Разрешение экрана (CSS px)',s.width+' × '+s.height],['Доступная область экрана',s.availWidth+' × '+s.availHeight],['Viewport (CSS px)',innerWidth+' × '+innerHeight],['Device pixel ratio',devicePixelRatio],['Глубина цвета',unit(s.colorDepth,'bit')],['Точки касания',n.maxTouchPoints],['Ориентация',s.orientation?.type]]);
 render('connection',[['Браузер online',n.onLine],['Тип сети (Network Information API)',c?.type],['Effective type',c?.effectiveType],['Downlink (оценка, не speed test)',unit(c?.downlink,'Mbps')],['RTT (оценка)',unit(c?.rtt,'ms')],['Экономия трафика',c?.saveData],['Протокол загрузки страницы',performance.getEntriesByType('navigation')[0]?.nextHopProtocol]]);
 const now=new Date(),tz=Intl.DateTimeFormat().resolvedOptions().timeZone;
 const offset=-now.getTimezoneOffset(),sign=offset<0?'-':'+',abs=Math.abs(offset);
 render('privacy',[['Язык',n.language],['Предпочитаемые языки',n.languages],['Часовой пояс браузера',tz],['UTC offset',sign+String(Math.floor(abs/60)).padStart(2,'0')+':'+String(abs%60).padStart(2,'0')],['Локальное время',now.toLocaleString()],['Cookies разрешены (по браузеру)',n.cookieEnabled],['Do Not Track',n.doNotTrack],['Global Privacy Control',n.globalPrivacyControl],['Тёмная тема',matchMedia('(prefers-color-scheme: dark)').matches]]);
}
function refresh(reloadFrames=false){
 byId('copy-fallback').hidden=true;byId('copy-status').textContent='';
 local();
 if(reloadFrames){for(const frame of document.querySelectorAll('iframe[data-source]'))frame.src=frame.dataset.source;}
 byId('status').textContent='Локальные данные обновлены · '+new Date().toLocaleTimeString()+'. Ответы внешних сервисов отображаются отдельно.';
}
async function copy(){
 const report=['IP & Client Info (локальные данные; ответы iframe не включены) — '+new Date().toISOString(),...groups.map((id,i)=>names[i]+'\n'+Array.from(byId(id).querySelectorAll('dt')).map(dt=>dt.textContent+': '+dt.nextElementSibling.textContent).join('\n'))].join('\n\n');
 try{await navigator.clipboard.writeText(report);byId('copy-status').textContent='Отчёт скопирован.';}
 catch{const box=byId('copy-fallback');box.value=report;box.hidden=false;box.focus();box.select();byId('copy-status').textContent='Автокопирование недоступно. Скопируйте выделенный текст вручную.';}
}
byId('refresh').addEventListener('click',()=>refresh(true));byId('copy').addEventListener('click',copy);refresh();