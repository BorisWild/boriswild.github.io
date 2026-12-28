'use strict';
const byId=id=>document.getElementById(id);
const groups=['addresses','network','location','browser','device','connection','privacy','trace'];
const names=['Внешние IP-адреса','Провайдер и сеть','Геолокация по IP','Браузер и ОС','Устройство и экран','Подключение','Язык, время и приватность','Cloudflare Trace'];
const missing='Недоступно';
const fmt=v=>v===undefined||v===null||v===''?missing:Array.isArray(v)?(v.length?v.join(', '):missing):typeof v==='boolean'?(v?'Да':'Нет'):String(v);
const unit=(v,u)=>v===undefined||v===null?undefined:v+' '+u;
function render(id,items){
 const dl=byId(id);dl.replaceChildren();
 for(const [label,value] of items){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=fmt(value);dl.append(dt,dd);}
}
async function request(url,format='json'){
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),9000);
 try{const response=await fetch(url,{signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});if(!response.ok)throw Error('HTTP '+response.status);return format==='text'?await response.text():await response.json();}
 finally{clearTimeout(timer);}
}
function errorText(e){return e.name==='AbortError'?'Тайм-аут':'Не удалось получить данные'+(/^HTTP /.test(e.message)?' ('+e.message+')':'');}
function local(){
 const n=navigator,s=screen,c=n.connection||n.mozConnection||n.webkitConnection,u=n.userAgentData;
 render('browser',[['User-Agent',n.userAgent],['Бренды браузера (UA-CH)',u?.brands?.map(b=>b.brand+' '+b.version)],['Платформа (UA-CH)',u?.platform],['Мобильный (UA-CH)',u?.mobile],['Платформа (legacy)',n.platform],['Вендор',n.vendor],['Secure context',window.isSecureContext],['Web Crypto API',!!window.crypto?.subtle],['WebAssembly',typeof WebAssembly!=='undefined']]);
 render('device',[['Логические ядра CPU',n.hardwareConcurrency],['Память (приблизительно)',unit(n.deviceMemory,'GiB')],['Разрешение экрана (CSS px)',s.width+' × '+s.height],['Доступная область экрана',s.availWidth+' × '+s.availHeight],['Viewport (CSS px)',innerWidth+' × '+innerHeight],['Device pixel ratio',devicePixelRatio],['Глубина цвета',unit(s.colorDepth,'bit')],['Точки касания',n.maxTouchPoints],['Ориентация',s.orientation?.type]]);
 render('connection',[['Браузер online',n.onLine],['Тип сети (Network Information API)',c?.type],['Effective type',c?.effectiveType],['Downlink (оценка, не speed test)',unit(c?.downlink,'Mbps')],['RTT (оценка)',unit(c?.rtt,'ms')],['Экономия трафика',c?.saveData],['Протокол загрузки страницы',performance.getEntriesByType('navigation')[0]?.nextHopProtocol]]);
 const now=new Date(),tz=Intl.DateTimeFormat().resolvedOptions().timeZone;
 const offset=-now.getTimezoneOffset(),sign=offset<0?'-':'+',abs=Math.abs(offset);
 render('privacy',[['Язык',n.language],['Предпочитаемые языки',n.languages],['Часовой пояс браузера',tz],['UTC offset',sign+String(Math.floor(abs/60)).padStart(2,'0')+':'+String(abs%60).padStart(2,'0')],['Локальное время',now.toLocaleString()],['Cookies разрешены (по браузеру)',n.cookieEnabled],['Do Not Track',n.doNotTrack],['Global Privacy Control',n.globalPrivacyControl],['Тёмная тема',matchMedia('(prefers-color-scheme: dark)').matches]]);
}
function family(ip){
 if(typeof ip!=='string')return 0;
 if(/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)&&ip.split('.').every(x=>Number(x)<=255))return 4;
 if(ip.includes(':')){try{new URL('http://['+ip+']/');return 6;}catch{}}
 return 0;
}
function checked(data){if(!family(data?.ip))throw Error('Invalid IP response');return data;}
function parseTrace(text){
 const data=Object.create(null);
 for(const line of text.split(/\r?\n/)){const i=line.indexOf('=');if(i>0)data[line.slice(0,i)]=line.slice(i+1);}
 return checked(data);
}
function sourceValue(r){return r.status==='fulfilled'?r.value.ip:errorText(r.reason);}
function networkData(g,cf){
 if(g){
 render('network',[['Источник','ifconfig.co'],['IP запроса',g.ip],['Версия IP','IPv'+family(g.ip)],['ASN',g.asn],['Организация',g.asn_org],['Hostname (PTR)',g.hostname]]);
 render('location',[['Источник','ifconfig.co'],['IP запроса',g.ip],['Страна',g.country],['Код страны',g.country_iso],['Регион',g.region_name],['Город',g.city],['Почтовый индекс',g.zip_code],['Координаты по IP',Number.isFinite(g.latitude)&&Number.isFinite(g.longitude)?g.latitude+', '+g.longitude:undefined],['Часовой пояс IP',g.time_zone]]);
 }else{
 render('network',[['Статус','ASN и организация недоступны без ответа ifconfig.co']]);
 render('location',[['Источник',cf?'Cloudflare Trace':undefined],['IP запроса',cf?.ip],['Код страны',cf?.loc],['Статус',cf?'Только код страны':'Данные недоступны']]);
 }
 render('trace',[['IP',cf?.ip],['Страна',cf?.loc],['Cloudflare PoP',cf?.colo],['HTTP',cf?.http],['TLS',cf?.tls],['SNI',cf?.sni],['WARP',cf?.warp],['Gateway',cf?.gateway],['User-Agent (на сервере)',cf?.uag]]);
}
let busy=false;
async function refresh(){
 if(busy)return;busy=true;byId('refresh').disabled=true;byId('copy').disabled=true;byId('copy-fallback').hidden=true;byId('copy-status').textContent='';
 try{
 local();render('addresses',[['IPv4','Проверка…'],['IPv6','Проверка…']]);render('network',[['Статус','Проверка…']]);render('location',[['Статус','Проверка…']]);render('trace',[['Статус','Проверка…']]);byId('status').textContent='Проверяем внешние IP и данные сети…';
 const [geo,trace]=await Promise.allSettled([
 request('https://ifconfig.co/json').then(checked),
 request('https://www.cloudflare.com/cdn-cgi/trace','text').then(parseTrace)
 ]);
 const g=geo.status==='fulfilled'?geo.value:null,cf=trace.status==='fulfilled'?trace.value:null;
 const detected=[g?.ip,cf?.ip].filter(Boolean);
 const ips=f=>[...new Set(detected.filter(ip=>family(ip)===f))];
 render('addresses',[['IPv4',ips(4).join(', ')||'Не обнаружен этими запросами'],['IPv6',ips(6).join(', ')||'Не обнаружен этими запросами'],['ifconfig.co',sourceValue(geo)],['Cloudflare Trace',sourceValue(trace)],['Сравнение',g&&cf?(g.ip===cf.ip?'Адреса совпадают':'Адреса отличаются; возможны разные маршруты или семейства IP'):'Недостаточно данных']]);
 networkData(g,cf);
 byId('status').textContent='Проверка завершена · '+new Date().toLocaleTimeString()+'. Недоступные поля могут быть ограничены браузером или API.';
 }catch(e){byId('status').textContent='Ошибка диагностики: '+errorText(e);}
 finally{busy=false;byId('refresh').disabled=false;byId('copy').disabled=false;}
}
async function copy(){
 const report=['IP & Client Info — '+new Date().toISOString(),...groups.map((id,i)=>names[i]+'\n'+Array.from(byId(id).querySelectorAll('dt')).map(dt=>dt.textContent+': '+dt.nextElementSibling.textContent).join('\n'))].join('\n\n');
 try{await navigator.clipboard.writeText(report);byId('copy-status').textContent='Отчёт скопирован.';}
 catch{const box=byId('copy-fallback');box.value=report;box.hidden=false;box.focus();box.select();byId('copy-status').textContent='Автокопирование недоступно. Скопируйте выделенный текст вручную.';}
}
byId('refresh').addEventListener('click',refresh);byId('copy').addEventListener('click',copy);refresh();