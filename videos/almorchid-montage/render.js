const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs');
const [,,mode,...a]=process.argv;const D=process.env.ED;
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+D+'/page.html');const NF=fs.readdirSync(D+'/src').length;await p.evaluate(n=>{window.NF=n;return Promise.all(['700 20px C','900 20px C'].map(f=>document.fonts.load(f,'سa')))},NF);
if(mode=='still'){for(const t of a){await p.evaluate(t=>draw(t),+t);await p.screenshot({path:`${D}/st/${t}.jpg`,type:'jpeg',quality:85})}}
else{const s=+a[0],e=+a[1],o=a[2];const f=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-threads','1',o],{stdio:['pipe','inherit','inherit']});
for(let i=s;i<e;i++){await p.evaluate(t=>draw(t),i/30);const j=await p.screenshot({type:'jpeg',quality:92});if(!f.stdin.write(j))await new Promise(r=>f.stdin.once('drain',r))}
f.stdin.end();await new Promise(r=>f.on('close',r))}
await b.close()})()
