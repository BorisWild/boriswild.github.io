'use strict';
const byId=id=>document.getElementById(id);
const groups=['addresses','network','location','browser','device','connection','privacy'];
const names=['Внешние IP-адреса','Провайдер и сеть','Геолокация по IP','Браузер и ОС','Устройство и экран','Подключение','Язык, время и приватность'];
const missing='Недоступно';
const fmt=v=>v===undefined||v===null||v===''?missing:Array.isArray(v)?(v.length?v.join(', '):missing):typeof v==='boolean'?(v?'Да':'Нет'):String(v);
const unit=(v,u)=>v===undefined||v===null?undefined:v+' '+u;
function render(id,items){
 const dl=byId(id);dl.replaceChildren();
 for(const [label,value] of items){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=fmt(value);dl.append(dt,dd);}
}
async function request(url){
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),9000);
 try{const response=await fetch(url,{signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});if(!response.ok)throw Error('HTTP '+response.status);return await response.json();}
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
function ipValue(result,family){if(result.status==='rejected')return errorText(result.reason);const ip=result.value?.ip;if(typeof ip!=='string'||!ip||(family===4?!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip):!ip.includes(':')))return 'Некорректный ответ API';return ip;}
function networkData(g){
 const c=g.connection||{},t=g.timezone||{};
 render('network',[['Источник',g.source||'IPWhois'],['IP запроса',g.ip],['Версия IP',g.type],['ASN',c.asn?'AS'+c.asn:undefined],['ISP',c.isp],['Организация',c.org],['Домен сети (не PTR)',c.domain],['Тип сети (по базе IP)',c.type],['Регистратор RIR',c.rir]]);
 render('location',[['Страна',g.country],['Код страны',g.country_code],['Регион',g.region],['Город',g.city],['Континент',g.continent],['Почтовый индекс',g.postal],['Координаты по IP',Number.isFinite(g.latitude)&&Number.isFinite(g.longitude)?g.latitude+', '+g.longitude:undefined],['Часовой пояс IP',t.id],['UTC offset IP',t.utc]]);
}
let busy=false;
async function refresh(){
 if(busy)return;busy=true;byId('refresh').disabled=true;byId('copy').disabled=true;byId('copy-fallback').hidden=true;byId('copy-status').textContent='';
 try{
 local();render('addresses',[['IPv4','Проверка…'],['IPv6','Проверка…']]);render('network',[['Статус','Проверка…']]);render('location',[['Статус','Проверка…']]);byId('status').textContent='Проверяем внешние IP и данные сети…';
 const [v4,v6,geo]=await Promise.allSettled([request('https://api.ipify.org?format=json'),request('https://api6.ipify.org?format=json'),request('https://ipwho.is/').then(g=>{if(g.success!==true)throw Error('IPWhois unavailable');return g;}).catch(async()=>{const p=await request('https://ipapi.co/json/');if(p.error||!p.ip)throw Error('IP API unavailable');return {success:true,ip:p.ip,type:p.version,country:p.country_name,country_code:p.country_code,region:p.region,city:p.city,continent:p.continent_code,postal:p.postal,latitude:p.latitude,longitude:p.longitude,connection:{asn:p.asn?.replace(/^AS/i,''),org:p.org},timezone:{id:p.timezone,utc:p.utc_offset},source:'ipapi.co'};})]);
 render('addresses',[['IPv4 (ipify)',ipValue(v4,4)],['IPv6 (ipify)',ipValue(v6,6)]]);
 const ok=geo.status==='fulfilled'&&geo.value?.success===true&&typeof geo.value.ip==='string';
 if(ok)networkData(geo.value);else{const reason=geo.status==='rejected'?errorText(geo.reason):'IP API не вернул данные';render('network',[['Статус',reason]]);render('location',[['Статус',reason]]);}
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