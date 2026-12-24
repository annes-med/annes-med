const {chromium}=require('playwright'),fs=require('fs');
const P=(d)=>`<path d="${d}"/>`,C=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" ${f?'class="f"':''}/>`,R=(x,y,w,h,r)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
const T='terra',S='sand',N='night',G='palm';
const phone='M7 3.5h2.6l1.5 4-2 1.6a12 12 0 0 0 5.8 5.8l1.6-2 4 1.5V17a3 3 0 0 1-3.2 3A16.5 16.5 0 0 1 4 6.7 3 3 0 0 1 7 3.5z';
const I={
phone:[G,P(phone)],contacts:[S,C(12,8.5,4)+P('M4.5 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6')],
messages:[T,P('M4 5.500h16v11h-9l-4.500 3.500v-3.500H4z')],camera:[N,P('M3.500 7.500h4l1.500-2.500h6l1.500 2.500h4v11.500h-17z')+C(12,13,3.6)],
gallery:[S,R(3.5,4.5,17,15,2.5)+C(8.5,9.3,1.5,1)+P('M4 17l5-4.500 3.500 3 3.500-4 4.500 4.500')],
settings:[N,P('M4 7h9M17.500 7H20M4 17h2.500M11 17h9')+C(15.2,7,2.3)+C(8.8,17,2.3)],
clock:[S,C(12,12,8.5)+P('M12 7v5l3.500 2.200')],calendar:[T,R(4,5,16,15,2.5)+P('M4 10h16M8.500 3v4M15.500 3v4')+C(12,15,1.4,1)],
calculator:[N,R(5,3.5,14,17,2.5)+P('M8.500 8h7')+[8.8,12,15.2].map(x=>C(x,12.5,1,1)+C(x,16.5,1,1)).join('')],
files:[S,P('M3.500 18.500v-13h6l2 2.500h9v10.500z')],notes:[T,P('M5.500 3.500h9l4 4v13h-13zM9 11h6M9 15h4')],
email:[N,R(3.5,5.5,17,13,2.5)+P('M4 7.500l8 6 8-6')],music:[T,P('M9 17.500V6l10-2v11.500')+C(6.7,17.5,2.4)+C(16.7,15.5,2.4)],
video:[N,R(3.5,5,17,14,3)+P('M10 9l5 3-5 3z')],weather:[S,P('M8 18.500a4 4 0 0 1 .3-8 5.200 5.200 0 0 1 10 1.500 3.300 3.300 0 0 1-.8 6.500zM5.500 8.500A4 4 0 0 1 11 4.800')],
browser:[N,C(12,12,8.5)+P('M3.500 12h17M12 3.500c5 5 5 12 0 17M12 3.500c-5 5-5 12 0 17')],
store:[T,P('M5 8.500h14l1 12H4zM8.500 11V7a3.500 3.500 0 0 1 7 0v4')],recorder:[N,R(9,3.5,6,10.5,3)+P('M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3')],
themes:[S,P('M12 3.500a8.500 8.500 0 1 0 0 17c2 0 2-1.500 1.400-2.500-.7-1.300.1-2.500 1.600-2.500h2.500a3 3 0 0 0 3-3c0-5-3.800-9-8.500-9z')+C(8,11,1.1,1)+C(12,7.8,1.1,1)+C(16,10.3,1.1,1)],
security:[G,P('M12 3.500l7.500 2.700v5.300c0 4.500-3 7.500-7.500 9-4.500-1.500-7.500-4.500-7.500-9V6.200zM8.500 12l2.500 2.500 4.500-4.800')],
health:[T,P('M12 20C6 16 3.500 12.500 3.500 9a4.400 4.400 0 0 1 8.500-1.500A4.400 4.400 0 0 1 20.500 9c0 3.500-2.500 7-8.500 11z')],
whatsapp:[G,P('M4 20l1.300-4.200a8.300 8.300 0 1 1 3 2.900z')+'<g transform="translate(7 6.800) scale(.42)" stroke-width="3.500">'+P(phone)+'</g>'],
facebook:[N,P('M13 21v-10c0-2.700 1-4 4-4M9 13h7')+C(12,12,0)],messenger:[N,P('M12 3.500c5 0 8.500 3.400 8.500 7.800s-3.500 7.700-8.500 7.700c-1 0-2-.1-2.800-.4L6 20.500v-3.200a7.500 7.500 0 0 1-2.500-6C3.500 6.900 7 3.500 12 3.500zM7.500 13l3.300-3 2.500 2 3.200-2.500')],
instagram:[T,R(4,4,16,16,4.5)+C(12,12,3.8)+C(16.4,7.6,1,1)],youtube:[T,R(3,6,18,12,4)+P('M10.500 9.500l4 2.500-4 2.500z')],
tiktok:[N,P('M13 4v11.500a3.700 3.700 0 1 1-3.700-3.700M13 4c.3 2.800 2.200 4.700 5 5')],
telegram:[S,P('M3.500 11.500L20.500 4.500l-3 15-5.500-4-2.800 3-.7-5.200zM8.500 13.300l8-5.800')],
chrome:[S,C(12,12,8.5)+C(12,12,3.4)+P('M12 8.600h7.700M9 13.700L5.200 7M15 13.700l-3.800 6.700')],
gmail:[T,P('M4 19V6l8 6.500L20 6v13')],maps:[G,P('M12 21c-4.500-5-6.500-8-6.500-11a6.500 6.500 0 0 1 13 0c0 3-2 6-6.500 11z')+C(12,10,2.3)],
play:[G,P('M6 4l13.500 8L6 20zM6 4l9.500 10.300M6 20l9.500-10.300')]};
const K={terra:['#cf6d3c','#a94a2c','#ffe9c9'],sand:['#f0cf98','#dfae6c','#4a2430'],night:['#86608a','#5a3f68','#fde6c0'],palm:['#5f7a55','#3f5a43','#fbe8c4']};
const svg=(k,s)=>{const[t,g]=I[k],c=K[t];return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 48 48"><defs><linearGradient id="g${k}" x2="0" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><rect x="1" y="1" width="46" height="46" rx="13" fill="url(#g${k})"/><g transform="translate(10.800 10.800) scale(1.1)" fill="none" stroke="${c[2]}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><style>.f{fill:${c[2]};stroke:none}</style>${g.replaceAll('class="f"',`fill="${c[2]}" stroke="none"`)}</g></svg>`.replace(/<style>.*?<\/style>/,'')};
const b=f=>'data:image/png;base64,'+fs.readFileSync(f).toString('base64');
const L={phone:'الهاتف',messages:'الرسائل',camera:'الكاميرا',browser:'المتصفح',contacts:'جهات الاتصال',gallery:'المعرض',settings:'الإعدادات',clock:'الساعة',calendar:'التقويم',calculator:'الحاسبة',files:'الملفات',notes:'الملاحظات',email:'البريد',music:'الموسيقى',video:'الفيديو',weather:'الطقس',store:'المتجر',recorder:'المسجل',themes:'السمات',security:'مدير النظام',health:'الصحة',whatsapp:'WhatsApp',facebook:'Facebook',messenger:'Messenger',instagram:'Instagram',youtube:'YouTube',tiktok:'TikTok',telegram:'Telegram',chrome:'Chrome',gmail:'Gmail',maps:'Maps',play:'Play'};
(async()=>{const br=await chromium.launch(),p=await br.newPage({viewport:{width:192,height:192}});
for(const k in I){await p.setContent(`<body style="margin:0">${svg(k,192)}`);await p.screenshot({path:`out/icons/${k}.png`,omitBackground:true})}
const cell=k=>`<div class=c>${svg(k,168)}<b>${L[k]}</b></div>`;
const css=`<style>*{box-sizing:border-box}body{margin:0;width:1220px;height:2652px;position:relative;font-family:"Noto Sans Arabic","Noto Kufi Arabic",Inter,sans-serif;color:#fff;background-size:cover}.g{position:absolute;left:50px;right:50px;display:grid;grid-template-columns:repeat(4,1fr);row-gap:64px;direction:rtl}.c{text-align:center}.c b{display:block;font-weight:400;font-size:34px;margin-top:12px;text-shadow:0 2px 8px #0009}.t{position:absolute;width:100%;text-align:center;font-family:Inter}</style>`;
await p.setViewportSize({width:1220,height:2652});
const pg=async(n,h)=>{await p.setContent(h);await p.screenshot({path:`out/${n}.png`})};
const a=Object.keys(L);
await pg('pv_lock',css+`<body style="background-image:url(${b('out/lock.png')})"><div class=t style="top:330px;font-size:250px;font-weight:200;letter-spacing:-8px">20:45</div>`);
await pg('pv_home',css+`<body style="background-image:url(${b('out/home.png')})"><div class=t style="top:330px;font-size:190px;font-weight:200;text-align:left;padding-left:80px">20:45</div><div class=g style="top:1020px">${a.slice(4,8).concat(a.slice(21,29)).map(cell).join('')}</div><div class=g style="bottom:120px">${a.slice(0,4).map(cell).join('')}</div>`);
await pg('pv_icons',css+`<body style="background:#0b1730"><div class=g style="top:300px;row-gap:46px">${a.map(cell).join('')}</div>`);
await p.setViewportSize({width:1560,height:1120});
await pg('preview',`<body style="margin:0;background:#e9d3ad;display:flex;gap:45px;padding:60px 45px">${['pv_lock','pv_home','pv_icons'].map(n=>`<img src="${b(`out/${n}.png`)}" style="box-sizing:border-box;width:460px;height:1000px;flex:none;border-radius:44px;border:8px solid #14100f">`).join('')}`);
await br.close()})();
