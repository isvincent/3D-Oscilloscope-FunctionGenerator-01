const {THREE:T,OrbitControls,RoundedBoxGeometry,RoomEnvironment,gsap}=VENDOR;
const $=q=>document.querySelector(q), FONT='"Microsoft JhengHei","PingFang TC","Noto Sans TC","Noto Sans CJK TC",sans-serif';
const CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
// 與 style.css 的「上下排版」斷點一致：窄且不是手機橫放
const STACK=matchMedia('(max-width:820px) and (min-height:501px)');
const C1='#ffd52e',C2='#2fd9f7',CM='#ff6a7a';
// ===== 狀態與訊號模型 =====
const VD=[.05,.1,.2,.5,1,2,5], SD=[1e-5,2e-5,5e-5,1e-4,2e-4,5e-4,1e-3,2e-3,5e-3,.01,.02,.05,.1];
const WN=['正弦波','方波','三角波','鋸齒波'], TEMP=25, VS=331.5+.6*TEMP, TAU=1e-4;
const S={trigd:false};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), rd=(v,n=6)=>+v.toFixed(n);
const fmtT=s=>s>=1?rd(s,2)+' s':s>=.9999e-3?rd(s*1e3,2)+' ms':rd(s*1e6,1)+' µs';
const fmtF=f=>f>=1000?rd(f/1000,3)+' kHz':rd(f,1)+' Hz';
const fmtV=v=>Math.abs(v)<.9995&&v!==0?Math.round(v*1000)+' mV':rd(v,2)+' V';
function cfg(c={}){ // 每一步都從乾淨的預設狀態開始
  S.fg={on:true,sel:0,step:100,...c.fg,ch:[{w:0,f:1000,a:4,o:0,p:0,out:true,...c.f1},{w:0,f:1000,a:4,o:0,p:90,out:false,...c.f2}]};
  S.sc={on:true,sd:4,hp:0,lvl:0,src:0,slope:1,run:true,xy:false,math:false,cur:0,cA:-2,cB:2,...c.sc,ch:[{on:true,vd:4,pos:0,ac:false,...c.c1},{on:false,vd:4,pos:0,ac:false,...c.c2}]};
  S.wires={S1:'F1',S2:null,RCI:null,SPA:null,SPB:null,...c.w}; S.mic=c.mic??.2; S.hide=[false,false]; S.hideM=false; S.fork=-99; S.pend=null;
}
const shape=(w,x)=>{const u=x-Math.floor(x);return w===0?Math.sin(2*Math.PI*u):w===1?(u<.5?1:-1):w===2?1-4*Math.abs((u+.25)%1-.5):2*((u+.5)%1)-1};
function srcV(s,t){
  if(s==='F1'||s==='F2'){const c=S.fg.ch[s==='F1'?0:1];return S.fg.on&&c.out?c.a/2*shape(c.w,c.f*t+c.p/360)+c.o:0}
  if(s==='CAL')return S.sc.on&&shape(1,1000*t)>0?3:0;
  if(s==='MIC'){let v=0;for(const i of['SPA','SPB']){const w=S.wires[i];if(w)v+=.4*(srcV(w,t-S.mic/VS)-dcOf(w))}const a=now()-S.fork;if(a>=0&&a<4)v+=.6*Math.exp(-a)*Math.sin(2*Math.PI*440*t);return v}
  return 0}
const dcOf=s=>s==='F1'||s==='F2'?(c=>S.fg.on&&c.out?c.o:0)(S.fg.ch[s==='F1'?0:1]):s==='CAL'?1.5:s==='RCO'?dcOf(S.wires.RCI):0;
const freqOf=s=>s==='F1'||s==='F2'?(c=>S.fg.on&&c.out?c.f:0)(S.fg.ch[s==='F1'?0:1]):s==='CAL'?1000:s==='RCO'?freqOf(S.wires.RCI):s==='MIC'?(freqOf(S.wires.SPA)||freqOf(S.wires.SPB)||(now()-S.fork<4?440:0)):0;
function buf(s,t0,dt,N){const o=new Float32Array(N);if(!s)return o;
  if(s==='RCO'){const i=S.wires.RCI;if(!i)return o;const f=freqOf(i)||1000,h0=Math.min(TAU/15,1/f/60);let v=dcOf(i),t=t0-9*TAU;
    const go=e=>{const n=Math.max(1,Math.min(400,Math.ceil((e-t)/h0))),h=(e-t)/n,k=Math.exp(-h/TAU);for(let j=0;j<n;j++){const u=srcV(i,t+h/2);v=u+(v-u)*k;t+=h}};
    while(t<t0-1e-12)go(Math.min(t0,t+h0*300));
    for(let j=0;j<N;j++){if(j)go(t0+j*dt);o[j]=v}return o}
  for(let j=0;j<N;j++)o[j]=srcV(s,t0+j*dt);return o}
function chBuf(i,t0,dt,N){const s=S.wires['S'+(i+1)],b=buf(s,t0,dt,N);if(S.sc.ch[i].ac){const d=dcOf(s);for(let j=0;j<N;j++)b[j]-=d}return b}
const now=()=>performance.now()/1000;
let drift=0,shot=null;
function capture(dt){const sc=S.sc,sd=SD[sc.sd];if(!sc.run&&shot)return;const n=now(),s=S.wires['S'+(sc.src+1)],f=freqOf(s);
  if(sc.xy){const a=freqOf(S.wires.S1),b=freqOf(S.wires.S2),lo=Math.min(a||b||100,b||a||100),W=Math.min(8/lo,4),N=Math.round(clamp(W*Math.max(a,b,lo)*60,800,4000));shot={xy:true,a:chBuf(0,n,W/N,N),b:chBuf(1,n,W/N,N)};S.trigd=false;return}
  let tt=null;if(f){const N=700,d=2.2/f/N,b=chBuf(sc.src,n,d,N),L=sc.lvl,k=sc.slope;for(let j=1;j<N;j++){if((b[j-1]-L)*k<0&&(b[j]-L)*k>=0){tt=n+(j-1+(L-b[j-1])/(b[j]-b[j-1]))*d;break}}}
  S.trigd=tt!==null&&sc.on;if(tt===null){drift+=dt*sd*3;tt=drift}
  const cyc=Math.max(freqOf(S.wires.S1),freqOf(S.wires.S2))*sd*10,N=Math.round(clamp(cyc*24,1000,5000)),t0=tt+(-5-sc.hp)*sd,d=10*sd/(N-1);
  shot={sd,a:chBuf(0,t0,d,N),b:chBuf(1,t0,d,N),fa:freqOf(S.wires.S1),fb:freqOf(S.wires.S2)}}
// ===== 各顯示器繪圖 =====
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const tx=(g,s,x,y,px,col,al='left',wt='')=>{g.font=`${wt} ${px}px ${FONT}`;g.fillStyle=col;g.textAlign=al;g.fillText(s,x,y)};
const cvS=mk(800,600),cvF=mk(600,360),cvP=mk(768,432),cvB=mk(1536,864),cvM=mk(256,128);
function drawScope(){const g=cvS.getContext('2d'),sc=S.sc;g.fillStyle='#05090b';g.fillRect(0,0,800,600);if(!sc.on)return;
  const X=10,Y=40,d=64,W=640,H=512,cx=X+W/2,cy=Y+H/2;g.lineWidth=1;
  for(let i=0;i<=10;i++){g.strokeStyle=i===5?'#6b7f83':'#243236';g.beginPath();g.moveTo(X+i*d,Y);g.lineTo(X+i*d,Y+H);g.stroke()}
  for(let i=0;i<=8;i++){g.strokeStyle=i===4?'#6b7f83':'#243236';g.beginPath();g.moveTo(X,Y+i*d);g.lineTo(X+W,Y+i*d);g.stroke()}
  g.strokeStyle='#6b7f83';g.beginPath();for(let i=0;i<=50;i++){g.moveTo(X+i*d/5,cy-5);g.lineTo(X+i*d/5,cy+5)}for(let i=0;i<=40;i++){g.moveTo(cx-5,Y+i*d/5);g.lineTo(cx+5,Y+i*d/5)}g.stroke();
  const py=(i,v)=>cy-(v/VD[sc.ch[i].vd]+sc.ch[i].pos)*d;
  g.save();g.beginPath();g.rect(X,Y,W,H);g.clip();g.lineJoin='round';
  const line=(col,fn,N)=>{g.strokeStyle=col;g.globalAlpha=.25;g.lineWidth=9;g.beginPath();for(let j=0;j<N;j++){const[x,y]=fn(j);j?g.lineTo(x,y):g.moveTo(x,y)}if(N<2500)g.stroke();g.globalAlpha=1;g.lineWidth=3.4;g.stroke()};
  if(shot?.xy&&sc.xy)line('#9dff7a',j=>[cx+(shot.a[j]/VD[sc.ch[0].vd]+sc.ch[0].pos)*d,py(1,shot.b[j])],shot.a.length);
  else if(shot&&!shot.xy){const N=shot.a.length,fx=j=>X+j*W/(N-1);
    if(sc.ch[1].on)line(C2,j=>[fx(j),py(1,shot.b[j])],N);if(sc.ch[0].on)line(C1,j=>[fx(j),py(0,shot.a[j])],N);
    if(sc.math)line(CM,j=>[fx(j),cy-(shot.a[j]+shot.b[j])/VD[sc.ch[0].vd]*d],N);
    if(sc.cur){for(const[k,x]of[['cA',sc.cA],['cB',sc.cB]]){g.strokeStyle='#fff';g.setLineDash([8,6]);g.lineWidth=2;g.beginPath();g.moveTo(cx+x*d,Y);g.lineTo(cx+x*d,Y+H);g.stroke();g.setLineDash([]);tx(g,k[1],cx+x*d+6,Y+24,22,(sc.cur===1)===(k==='cA')?'#fff':'#8aa')}}}
  g.restore();
  if(!sc.xy){const ty=clamp(py(sc.src,sc.lvl),Y,Y+H);g.fillStyle=sc.src?C2:C1;g.beginPath();g.moveTo(X+W-18,ty);g.lineTo(X+W,ty-10);g.lineTo(X+W,ty+10);g.fill();
    const hx=cx+sc.hp*d;g.beginPath();g.moveTo(hx,Y+12);g.lineTo(hx-9,Y);g.lineTo(hx+9,Y);g.fill()}
  tx(g,sc.run?'RUN':'STOP',14,29,24,sc.run?'#6f6':'#f66','left','bold');
  tx(g,sc.xy?'X-Y 模式':S.trigd?'Trig’d 已觸發':'Auto 未觸發',110,29,23,sc.xy||S.trigd?'#8f8':'#fa5');if(!sc.xy)tx(g,`準位 ${fmtV(rd(sc.lvl,2))} ${sc.slope>0?'↑':'↓'} CH${sc.src+1}`,650,29,21,'#ddd','right');
  [0,1].forEach(i=>{const c=sc.ch[i],col=i?C2:C1,y=62+i*190;g.globalAlpha=c.on||sc.xy?1:.35;g.fillStyle=col;g.fillRect(658,y-22,134,30);tx(g,`CH${i+1}`,664,y+1,22,'#000','left','bold');tx(g,c.ac?'AC':'DC',786,y+1,20,'#000','right');
    tx(g,fmtV(VD[c.vd])+'/格',660,y+36,23,col);
    if(shot&&!shot.xy&&c.on&&!S.hideM){const b=i?shot.b:shot.a;let lo=1e9,hi=-1e9;for(const v of b){lo=Math.min(lo,v);hi=Math.max(hi,v)}const f=i?shot.fb:shot.fa,ok=f&&hi-lo>.01&&10*shot.sd*f>=1;tx(g,'Vpp '+fmtV(rd(hi-lo,2)),660,y+70,20,'#dde');tx(g,'T '+(ok?fmtT(1/f):'---'),660,y+100,20,'#dde');tx(g,'f '+(ok?fmtF(f):'---'),660,y+130,20,'#dde')}g.globalAlpha=1});
  if(sc.math){g.fillStyle=CM;g.fillRect(658,424,134,30);tx(g,'CH1+CH2',664,447,21,'#000')}
  if(sc.cur&&!sc.xy){const D=Math.abs(sc.cA-sc.cB)*SD[sc.sd];tx(g,'ΔT '+fmtT(D),660,490,21,'#fff');tx(g,'1/ΔT',660,518,19,'#fff');tx(g,D?fmtF(1/D):'---',660,544,20,'#fff')}
  tx(g,sc.xy?'X：CH1　Y：CH2':`時間 ${fmtT(SD[sc.sd])}/格`,14,588,25,'#fff');if(S.hideM)tx(g,'自動量測關閉：請數格子',650,588,23,'#fa5','right')}
function drawFG(){const g=cvF.getContext('2d'),f=S.fg;g.fillStyle=f.on?'#0b2530':'#0a0d0e';g.fillRect(0,0,600,360);if(!f.on)return;
  const c=f.ch[f.sel],col=f.sel?C2:C1,h=S.hide[f.sel];[0,1].forEach(i=>{const k=i?C2:C1;g.fillStyle=f.sel===i?k:'#17404f';g.fillRect(10+i*295,10,285,52);tx(g,`CH${i+1}　${f.ch[i].out?'輸出中':'未輸出'}`,24+i*295,46,27,f.sel===i?'#000':k,'left','bold')});
  tx(g,h?'???':rd(c.f,1).toLocaleString('en'),390,160,82,'#fff','right','bold');tx(g,'Hz',402,160,38,'#fff');tx(g,'步進 '+(f.step>=1000?'1k':f.step),585,160,26,'#9cc','right');
  g.strokeStyle=col;g.lineWidth=5;g.beginPath();for(let i=0;i<=100;i++){const x=24+i*1.7,y=255-shape(c.w,i/50)*45;i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke();tx(g,WN[c.w],109,340,28,col,'center');
  tx(g,'振幅',250,235,28,'#9cc');tx(g,h?'???':rd(c.a,2).toFixed(1)+' Vpp',580,235,36,'#fff','right','bold');tx(g,'偏移',250,287,28,'#9cc');tx(g,rd(c.o,2).toFixed(1)+' V',580,287,36,'#fff','right','bold');tx(g,'相位',250,339,28,'#9cc');tx(g,c.p+'°',580,339,36,'#fff','right','bold')}
function drawPC(){const g=cvP.getContext('2d'),s=S.wires.S1,f=freqOf(s);g.fillStyle='#f5f8f7';g.fillRect(0,0,768,432);tx(g,'CH1 頻率成分分析',24,48,32,'#15262b','left','bold');
  if(!f||S.hideM){tx(g,S.hideM?'神祕訊號：暫停分析':'等待訊號…',384,230,34,'#51646a','center');return}
  tx(g,'基頻 '+fmtF(f),744,48,30,'#00788f','right','bold');const N=256,b=buf(s,now(),1/f/N,N),amp=[];for(let k=1;k<=9;k++){let x=0,y=0;for(let j=0;j<N;j++){x+=b[j]*Math.cos(2*Math.PI*k*j/N);y+=b[j]*Math.sin(2*Math.PI*k*j/N)}amp.push(Math.hypot(x,y)*2/N)}const m=Math.max(...amp,.01);
  amp.forEach((a,i)=>{const h=a/m*260;g.fillStyle=i?'#00788f':'#e0a800';g.fillRect(50+i*78,370-h,48,h);tx(g,(i+1)+'f',74+i*78,405,25,'#15262b','center')});g.fillStyle='#15262b';g.fillRect(36,370,700,3)}
function drawDMM(){const g=cvM.getContext('2d'),s=S.wires.S1,f=freqOf(s)||1e3,b=buf(s,now(),1/f/200,200);let q=0;for(const v of b)q+=v*v;g.fillStyle='#b9c8ad';g.fillRect(0,0,256,128);tx(g,S.hideM?'---':Math.sqrt(q/200).toFixed(2),190,90,78,'#182018','right','bold');tx(g,'V',200,90,40,'#182018');tx(g,'RMS  CH1',14,122,22,'#182018')}
let bdStep=null;
function drawBoard(){const g=cvB.getContext('2d'),s=bdStep;g.fillStyle='#17453c';g.fillRect(0,0,1536,864);if(!s)return;tx(g,s.t,60,105,70,'#fff','left','bold');g.fillStyle=C1;g.fillRect(60,132,700,6);
  let y=235;g.font=`44px ${FONT}`;for(const l of s.b||[]){let ln='';for(const ch of l){g.font=`44px ${FONT}`;if(g.measureText(ln+ch).width>775){tx(g,ln,60,y,44,'#f2f5e8');y+=64;ln=ch}else ln+=ch}tx(g,ln,60,y,44,'#f2f5e8');y+=98}
  if(s.fig==='sine'){const x0=890,w=540,cy=480,A=180;g.strokeStyle='#cde';g.lineWidth=3;g.beginPath();g.moveTo(x0-30,cy);g.lineTo(x0+w+50,cy);g.moveTo(x0,cy-260);g.lineTo(x0,cy+260);g.stroke();g.strokeStyle=C1;g.lineWidth=8;g.beginPath();for(let i=0;i<=200;i++){const X=x0+w*i/200,Y=cy-A*Math.sin(i/200*4*Math.PI);i?g.lineTo(X,Y):g.moveTo(X,Y)}g.stroke();
    g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();const p=x0+w/8,q=x0+w*5/8;g.moveTo(p,cy-A-30);g.lineTo(q,cy-A-30);for(const z of[p,q]){g.moveTo(z,cy-A-46);g.lineTo(z,cy-A-14)}const r=x0+w+40;g.moveTo(r,cy-A);g.lineTo(r,cy+A);g.moveTo(r-14,cy-A);g.lineTo(r+14,cy-A);g.moveTo(r-14,cy+A);g.lineTo(r+14,cy+A);g.stroke();tx(g,'週期 T',(p+q)/2,cy-A-50,46,'#fff','center');tx(g,'Vpp',r+14,cy+A+60,46,'#fff','right');tx(g,'時間 t',x0+w-110,cy+A+60,38,'#cde','right');tx(g,'電壓 V',x0+14,cy-290,38,'#cde')}
  else g.drawImage(cvS,850,170,640,480),tx(g,'示波器即時畫面',1170,710,40,'#cfe3da','center')}
// ===== 3D 基礎 =====
let renderer;try{renderer=new T.WebGLRenderer({canvas:$('#gl'),antialias:true})}catch(e){$('#load').textContent='這個瀏覽器無法顯示 3D（WebGL）。請改用最新版 Chrome、Edge 或 Safari。';throw e}
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
const scene=new T.Scene();scene.background=new T.Color('#dfe6e4');const cam=new T.PerspectiveCamera(42,1,.05,60);
const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;
const orb=new OrbitControls(cam,renderer.domElement);orb.enableDamping=true;orb.dampingFactor=.1;orb.minDistance=.35;orb.maxDistance=11;orb.maxPolarAngle=1.62;orb.zoomSpeed=.8;
const hemi=new T.HemisphereLight('#ffffff','#b9b2a0',.55);scene.add(hemi);const sun=new T.DirectionalLight('#fff3da',1.9);sun.position.set(-5,6.5,4.5);sun.target.position.set(0,.8,-.3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:1,far:18});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;scene.add(sun,sun.target);
const mat=(c,r=.6,m=0,x={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,envMapIntensity:.45,...x});
const M={wood:mat('#c99a63',.5),dark:mat('#2b3438',.5),metal:mat('#d4d9db',.3,.75,{envMapIntensity:1.3}),white:mat('#f1f2ee',.6),black:mat('#16191b',.5),body:mat('#dfe2dd',.55),blue:mat('#3c5a66',.6),gold:mat('#d8b25a',.3,.9),glass:new T.MeshStandardMaterial({color:'#d8f2f5',transparent:true,opacity:.28,roughness:.05,envMapIntensity:1})};
const add=(p,geo,m,x=0,y=0,z=0,sh=true)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=sh;o.receiveShadow=true;p.add(o);return o};
const box=(p,w,h,d,m,x,y,z,r=0,sh)=>add(p,r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d),m,x,y,z,sh);
const cyl=(p,a,b,h,m,x,y,z,n=24)=>add(p,new T.CylinderGeometry(a,b,h,n),m,x,y,z);
const ctex=(c)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const texS=ctex(cvS),texF=ctex(cvF),texP=ctex(cvP),texB=ctex(cvB),texM=ctex(cvM);
const screen=(p,w,h,t,x,y,z)=>add(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,toneMapped:false}),x,y,z,false);
const grp=(x=0,y=0,z=0,p=scene)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
const picks=[],ticks=[],pick=(o,data)=>{o.traverse(m=>{if(m.isMesh){m.userData.pick=data;picks.push(m)}})};
const label=(w,h,fn)=>{const c=mk(w,h);fn(c.getContext('2d'),w,h);return ctex(c)};
// ===== 房間 =====
{const ft=label(512,512,(g)=>{g.fillStyle='#b9beb8';g.fillRect(0,0,512,512);for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?'#c3c8c1':'#bdc2bb';g.fillRect(i*128+1,j*128+1,126,126)}});ft.wrapS=ft.wrapT=T.RepeatWrapping;ft.repeat.set(5,4.5);
 const W=11,D=10,H=3.4,z0=-3.6;const plane=(w,h,m,x,y,z,ry,rx=0)=>{const o=add(scene,new T.PlaneGeometry(w,h),m,x,y,z,false);o.rotation.set(rx,ry,0);return o};
 plane(W,D,mat('#fff',.45,0,{map:ft}),0,0,z0+D/2,0,-Math.PI/2);plane(W,H,mat('#e9ebe4',.9),0,H/2,z0,0);plane(D,H,mat('#e4e8e2',.9),-W/2,H/2,z0+D/2,Math.PI/2);plane(D,H,mat('#e4e8e2',.9),W/2,H/2,z0+D/2,-Math.PI/2);plane(W,D,mat('#f5f5f1',.9,0,{emissive:'#8f908b'}),0,H,z0+D/2,0,Math.PI/2);
 const wains=mat('#5f8f8b',.7);box(scene,W,.9,.03,wains,0,.45,z0+.01);box(scene,.03,.9,D,wains,-W/2,.45,z0+D/2);box(scene,.03,.9,D,wains,W/2,.45,z0+D/2);
 // 窗戶
 const sky=label(512,384,(g,w,h)=>{const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'#8ec9ee');a.addColorStop(.7,'#e4f4f6');g.fillStyle=a;g.fillRect(0,0,w,h);g.fillStyle='#fff';for(const[x,y,r]of[[110,80,30],[145,70,40],[185,85,30],[360,120,26],[392,112,34]]){g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.fillStyle='#9cc3a6';g.beginPath();g.moveTo(0,270);g.quadraticCurveTo(130,190,260,260);g.quadraticCurveTo(400,200,512,262);g.lineTo(512,384);g.lineTo(0,384);g.fill();g.fillStyle='#4f8f57';for(let i=0;i<14;i++){g.beginPath();g.arc(i*42,345+(i%3)*8,38,0,7);g.fill()}});
 for(const z of[-1.7,1,3.7]){const g=grp(-W/2+.02,1.85,z);g.rotation.y=Math.PI/2;add(g,new T.PlaneGeometry(2,1.5),new T.MeshBasicMaterial({map:sky}),0,0,.01,false);for(const x of[-1,0,1])box(g,.06,1.56,.08,M.white,x,0,.03);for(const y of[-.76,0,.76])box(g,2.06,.06,.08,M.white,0,y,.03);box(g,2.2,.05,.25,M.white,0,-.82,.12)}
 // 天花板燈
 for(const x of[-3,0,3])for(const z of[-1.6,1.6]){box(scene,1.3,.06,.34,M.white,x,H-.05,z,0,false);const e=add(scene,new T.BoxGeometry(1.2,.02,.26),new T.MeshBasicMaterial({color:'#fff'}),x,H-.09,z,false);(S.lamps??=[]).push(e)}
 // 智慧黑板
 box(scene,3.5,1.99,.08,M.dark,0,2.05,z0+.06,.02);screen(scene,3.36,1.89,texB,0,2.05,z0+.105);box(scene,3.3,.04,.14,M.metal,0,1.03,z0+.12);
 // 海報與儀表
 const poster=(x,w,h,fn)=>add(scene,new T.PlaneGeometry(w,h),mat('#fff',.8,0,{map:label(512,Math.round(512*h/w),fn)}),x,1.95,z0+.03,false);
 poster(-3.1,1,1.35,(g,w,h)=>{g.fillStyle='#fdfcf4';g.fillRect(0,0,w,h);tx(g,'李賽氏圖形',w/2,70,56,'#15262b','center','bold');[[1,1,90],[1,2,0],[2,3,0],[3,4,0],[1,3,60],[3,5,20]].forEach(([a,b,p],i)=>{const X=135+(i%2)*240,Y=190+Math.floor(i/2)*190;g.strokeStyle=['#00788f','#c94f2f','#7a5a00'][i%3];g.lineWidth=5;g.beginPath();for(let t=0;t<=400;t++){const u=t/400*2*Math.PI;g.lineTo(X+80*Math.sin(a*u),Y-62*Math.sin(b*u+p*Math.PI/180))}g.stroke();tx(g,a+' : '+b,X,Y+100,30,'#15262b','center')})});
 poster(3.05,1,1.35,(g,w,h)=>{g.fillStyle='#ffd52e';g.fillRect(0,0,w,h);tx(g,'實驗室安全',w/2,90,62,'#15262b','center','bold');['先看電源再接線','雙手保持乾燥','輸出端不可短路','飲食請留在門外','結束後關機收線'].forEach((s,i)=>tx(g,s,w/2,200+i*95,46,'#15262b','center'))});
 const env=mk(320,200);{const g=env.getContext('2d');g.fillStyle='#10211f';g.fillRect(0,0,320,200);tx(g,'室溫',20,60,34,'#9dd');tx(g,TEMP+'.0 °C',300,66,52,'#8f8','right','bold');tx(g,'聲速',20,150,34,'#9dd');tx(g,VS.toFixed(1)+' m/s',300,154,44,'#ffd52e','right','bold')}
 box(scene,.56,.36,.05,M.white,4.2,2.2,z0+.03,.02);screen(scene,.5,.31,ctex(env),4.2,2.2,z0+.06);
 // 時鐘（真實時間）
 const ck=grp(4.2,2.85,z0+.04);const cf=cyl(ck,.22,.22,.04,M.white,0,0,0,40);cf.rotation.x=Math.PI/2;const rim=add(ck,new T.TorusGeometry(.22,.018,12,40),M.dark);for(let i=0;i<12;i++){const a=i*Math.PI/6;const b=box(ck,.012,.035,.005,M.black,Math.sin(a)*.18,Math.cos(a)*.18,.025);b.rotation.z=-a}
 const hand=(l,w,m)=>{const g=grp(0,0,.03,ck);box(g,w,l,.005,m,0,l/2,0);return g};const hh=hand(.11,.016,M.black),hm=hand(.16,.01,M.black),hs=hand(.17,.005,mat('#d33'));ticks.push(()=>{const d=new Date(),s=d.getSeconds(),m=d.getMinutes()+s/60,h=d.getHours()+m/60;hs.rotation.z=-s*Math.PI/30;hm.rotation.z=-m*Math.PI/30;hh.rotation.z=-h*Math.PI/6});
 // 電燈開關
 const sw=grp(-2.2,1.3,z0+.03);box(sw,.14,.2,.03,M.white,0,0,0,.01);const k=box(sw,.06,.1,.03,M.dark,0,0,.015,.005);let lit=true;pick(sw,{name:'電燈開關',click(){lit=!lit;k.rotation.x=lit?0:.3;S.lamps.forEach(l=>l.material.color.set(lit?'#fff':'#556'));gsap.to(hemi,{intensity:lit?.55:.12,duration:.4});gsap.to(sun,{intensity:lit?1.9:.7,duration:.4});gsap.to(renderer,{toneMappingExposure:lit?1:.6,duration:.4});beep(lit?700:400)}});
 // 玻璃櫃
 const cab=grp(5.2,0,-1.6);box(cab,.5,2.1,2.4,M.white,0,1.05,0);box(cab,.02,1.1,2.2,M.dark,-.251,1.4,0);for(const y of[.95,1.35,1.75])box(cab,.05,.02,2.2,M.metal,-.27,y,0);const cols=['#4fb3d9','#e8a33a','#d9534f','#6bbf6b','#9b7fd1'];for(let i=0;i<14;i++){const y=[.96,1.36][i%2],z=-.95+Math.floor(i/2)*.31,h=.12+(i%3)*.04;cyl(cab,.05,.06,h,M.glass,-.31,y+h/2,z);cyl(cab,.045,.055,h*.6,mat(cols[i%5],.2,0,{transparent:true,opacity:.8}),-.31,y+h*.3,z)}for(const z of[-.6,.6]){box(cab,.02,.6,1.1,mat('#d9ddd6'),-.26,.45,z);box(cab,.03,.14,.02,M.metal,-.275,.5,z*.15)}
 // 門
 const dr=grp(5.47,0,2.9);box(dr,.06,2.2,1.1,mat('#a97b4d',.6),0,1.1,0);add(dr,new T.PlaneGeometry(.4,.6),M.glass,-.04,1.6,0).rotation.y=-Math.PI/2;cyl(dr,.03,.03,.06,M.gold,-.05,1.05,.42).rotation.z=Math.PI/2;
 // 植物
 const pl=grp(-4.9,0,-3);cyl(pl,.24,.18,.4,mat('#b4552f'),0,.2,0);for(let i=0;i<16;i++){const l=add(pl,new T.SphereGeometry(.14,10,8),mat(i%2?'#3f8a4a':'#58a35c'),Math.cos(i*2.4)*.25,.65+i*.045,Math.sin(i*2.4)*.25);l.scale.set(.6,1.5,.35);l.rotation.set(.4,i,.5)}
 // 電風扇
 const fan=grp(4.5,0,.4);cyl(fan,.22,.24,.05,M.dark,0,.025,0);cyl(fan,.025,.025,1.2,M.metal,0,.6,0);const hd=grp(0,1.25,0,fan);const bl=grp(0,0,.1,hd);for(let i=0;i<4;i++){const g=grp(0,0,0,bl);g.rotation.z=i*Math.PI/2;const b=add(g,new T.SphereGeometry(.12,12,8),mat('#4fa3b5',.3),0,.15,0);b.scale.set(.75,1.1,.12);b.rotation.y=.4}cyl(hd,.07,.07,.2,M.dark,0,0,-.02).rotation.x=Math.PI/2;for(const r of[.1,.19,.28])add(hd,new T.TorusGeometry(r,.005,6,40),M.metal,0,0,.17);add(hd,new T.TorusGeometry(.28,.012,8,40),M.metal,0,0,.1);let on=true,sp=14;pick(fan,{name:'電風扇',click(){on=!on;beep(500)}});fan.rotation.y=-1.2;ticks.push((dt,t)=>{sp+=((on?14:0)-sp)*dt*1.5;if(!CALM){bl.rotation.z+=sp*dt;hd.rotation.y=Math.sin(t*.5)*.6*Math.min(1,sp/6)}})}
// ===== 實驗桌 =====
function bench(x,z,w,d,ry=0){const g=grp(x,0,z);g.rotation.y=ry;box(g,w,.06,d,mat('#39464a',.35),0,.87,0,.015);box(g,w-.1,.1,d-.1,M.wood,0,.79,0);for(const s of[-1,1]){box(g,.5,.74,d-.14,M.wood,s*(w/2-.32),.37,0,.01);for(const y of[.2,.45,.68]){box(g,.44,.2,.02,mat('#d9ad78',.5),s*(w/2-.32),y,(d-.14)/2+.005);box(g,.12,.015,.03,M.metal,s*(w/2-.32),y+.04,(d-.14)/2+.025)}}return g}
bench(0,0,4.2,1.05);const TOP=.9;
const bl=bench(-3.9,1.5,2,.75,Math.PI/2),br=bench(3.9,2,2,.75,-Math.PI/2);
for(const b of[bl,br]){const g=grp(-.35,1.09,0,b);box(g,.5,.34,.3,M.body,0,0,-.15,.02);screen(g,.26,.195,texS,-.09,.03,.003);for(let i=0;i<6;i++)cyl(g,.018,.018,.03,M.dark,.11+(i%2)*.08,.1-Math.floor(i/2)*.09,.01).rotation.x=Math.PI/2}
// 牛頓擺
{const g=grp(.45,.9,0,bl);box(g,.4,.03,.24,M.wood,0,.015,0);for(const x of[-.18,.18])for(const z of[-.1,.1])cyl(g,.008,.008,.34,M.metal,x,.18,z);for(const z of[-.1,.1])box(g,.37,.012,.012,M.metal,0,.35,z);const bs=[];for(let i=0;i<5;i++){const p=grp(-.1+i*.05,.35,0,g);add(p,new T.SphereGeometry(.025,20,16),M.metal,0,-.24,0);for(const s of[-1,1]){const l=cyl(p,.0015,.0015,.26,M.metal,0,-.12,s*.05,6);l.rotation.x=-s*.4}bs.push(p)}let a=.6;pick(g,{name:'牛頓擺：點一下推動',click(){a=.7}});ticks.push((dt,t)=>{a*=Math.exp(-dt*.04);const s=Math.sin(t*5)*(CALM?0:a);bs[0].rotation.z=Math.min(0,-s)*1;bs[4].rotation.z=Math.max(0,-s);})}
// 凳子（可拖動）
for(const[x,z]of[[-1.3,1.15],[-.1,1.35],[1.2,1.15],[-3,2],[3,2.6]]){const g=grp(x,0,z);cyl(g,.19,.19,.05,mat('#2f7f86',.5),0,.56,0,32);for(let i=0;i<4;i++){const a=i*Math.PI/2+.78,l=cyl(g,.014,.014,.56,M.metal,Math.cos(a)*.15,.28,Math.sin(a)*.15,8);l.rotation.set(Math.sin(a)*.1,0,-Math.cos(a)*-.1)}const r=add(g,new T.TorusGeometry(.17,.01,8,30),M.metal,0,.2,0);r.rotation.x=Math.PI/2;pick(g,{name:'凳子：可拖動',floor:g})}
// ===== 儀器與控制項 =====
const ctl={},dev={};const PX=3000;
function device(id,w,h,d,x,y,z,s,col){const g=grp(x,y,z);g.scale.setScalar(s);box(g,w,h,d,col,0,0,-d/2-.002,.014);for(const a of[-1,1])box(g,.06,.02,.04,M.dark,a*(w/2-.06),-h/2-.008,-.03);const c=mk(Math.round(w*PX),Math.round(h*PX));dev[id]={g,w,h,c,s};return dev[id]}
const faceText=(D,s,x,y,px=30,col='#15262b',wt='bold')=>{const g=D.c.getContext('2d');tx(g,s,(x+D.w/2)*PX,(D.h/2-y)*PX+px*.35,px,col,'center',wt)};
function control(o){ctl[o.id]=o;const D=dev[o.dev];o.g=grp(o.x,o.y,0,D.g);const r=o.r||.016;
 if(o.type==='knob'){const k=grp(0,0,.013,o.g);const b=add(k,new T.CylinderGeometry(r*.88,r,.024,32),o.col?mat(o.col,.45):M.dark);b.rotation.x=Math.PI/2;for(let i=0;i<18;i++){const a=i/18*6.283,n=box(k,r*.08,r*.16,.018,M.black,Math.cos(a)*r*.95,Math.sin(a)*r*.95,-.002,0,false);n.rotation.z=a+Math.PI/2}box(k,r*.12,r*.6,.003,M.white,0,r*.5,.0125);o.k=k}
 else if(o.type==='btn'){o.m=mat(o.col||'#f6f7f4',.5,0,{emissive:'#000'});o.k=box(o.g,o.w||.036,o.h||.019,.014,o.m,0,0,.006,.004)}
 else if(o.type==='jack'){const c=(a,b,h,m,z)=>{cyl(o.g,a,b,h,m,0,0,z).rotation.x=Math.PI/2};c(.015,.017,.008,M.metal,.004);c(.011,.011,.024,M.metal,.012);c(.007,.007,.026,M.black,.0125);c(.002,.002,.028,M.gold,.0135);box(o.g,.028,.004,.004,M.metal,0,0,.018)}
 if(o.type!=='part'){const hit=add(o.g,new T.SphereGeometry(Math.max(r,(o.w||0)/2,.015)*1.15,8,6),M.black,0,0,.01);hit.visible=false;pick(o.g,{ctl:o,name:o.name})}
 if(o.lab&&D.c)faceText(D,o.lab,o.x+(o.lx||0),o.ly??o.y-(o.type==='btn'?.019:r+.011),o.px||28,o.lc)}
const FG=device('fg',.5,.22,.3,-.72,TOP+.16,.1,1.3,M.body),SC=device('sc',.64,.34,.26,.2,TOP+.238,.06,1.25,M.body);
{const g=FG.c.getContext('2d');g.fillStyle='#e9ebe6';g.fillRect(0,0,2000,1000);g.fillStyle='#cfd8d4';g.fillRect(730,0,770,660);faceText(FG,'函數波產生器  FUNCTION GENERATOR',-.125,.097,30);
 const s=SC.c.getContext('2d');s.fillStyle='#e9ebe6';s.fillRect(0,0,2000,1100);faceText(SC,'數位示波器  OSCILLOSCOPE',-.155,.155,32);
 const sec=(x0,x1,n,c)=>{const X=(x0+.32)*PX,Y=(.17-.11)*PX;s.fillStyle=c;s.beginPath();s.roundRect(X,Y,(x1-x0)*PX,.2*PX,18);s.fill();faceText(SC,n,(x0+x1)/2,.097,30)};sec(.003,.167,'垂直 VERTICAL','#f7e9ae');sec(.173,.253,'水平 HORIZ','#d3e6d6');sec(.257,.316,'觸發','#f3d3c8')}
box(FG.g,.212,.132,.008,M.black,-.125,.02,0,.003);screen(FG.g,.2,.12,texF,-.125,.02,.0055);
box(SC.g,.305,.2325,.008,M.black,-.16,.028,0,.003);screen(SC.g,.293,.21975,texS,-.16,.028,.0055);
const fc=()=>S.fg.ch[S.fg.sel],fsel=()=>'CH'+(S.fg.sel+1)+' ';
const K=(dv,id,x,y,r,lab,name,desc,turn,get,x2={})=>control({type:'knob',dev:dv,id,x,y,r,lab,name,desc,turn,get,...x2});
const B=(dv,id,x,y,lab,name,desc,press,lit,x2={})=>control({type:'btn',dev:dv,id,x,y,lab,name,desc,press,lit,...x2});
const J=(dv,id,x,y,lab,name,desc,out,x2={})=>control({type:'jack',dev:dv,id,x,y,lab,name,desc,out,...x2});
B('fg','fgpow',-.215,-.078,'電源','產生器電源','按一下開機或關機。',()=>S.fg.on=!S.fg.on,()=>S.fg.on,{col:'#d8452f',w:.03,h:.024,ly:-.1});
B('fg','step',-.09,-.07,'步進 STEP','步進鍵','決定頻率旋鈕每轉一格改變多少。',()=>S.fg.step={1:10,10:100,100:1000,1000:1}[S.fg.step],null,{w:.05,get:()=>S.fg.step+' Hz/格'});
['正弦','方波','三角','鋸齒'].forEach((n,i)=>B('fg','w'+i,.006+i*.05,.08,n,WN[i]+'按鈕','輸出'+WN[i]+'。',()=>fc().w=i,()=>S.fg.on&&fc().w===i,{w:.042}));
B('fg','chsel',.216,.08,'CH1/CH2','通道切換鍵','選擇旋鈕正在控制 CH1 或 CH2。',()=>S.fg.sel^=1,null,{w:.042,col:'#b9dfe6',get:()=>'CH'+(S.fg.sel+1)});
K('fg','freq',.03,.012,.027,'頻率 FREQ','頻率旋鈕','右轉頻率變高，左轉變低。',n=>fc().f=clamp(rd(fc().f+n*S.fg.step,1),1,20000),()=>fsel()+(S.hide[S.fg.sel]?'???':rd(fc().f,1)+' Hz'),{num:1});
K('fg','ampl',.1,.012,.019,'振幅 AMPL','振幅旋鈕','改變波的高度（峰對峰值 Vpp）。',n=>fc().a=clamp(rd(fc().a+n*.2,2),.2,10),()=>fsel()+(S.hide[S.fg.sel]?'???':fc().a.toFixed(1)+' Vpp'),{ly:-.026});
K('fg','offs',.16,.012,.019,'偏移 OFFSET','偏移旋鈕','加上直流電壓，波形整個上下平移。',n=>fc().o=clamp(rd(fc().o+n*.1,2),-5,5),()=>fsel()+fc().o.toFixed(1)+' V',{ly:-.026});
K('fg','phase',.218,.012,.019,'相位 PHASE','相位旋鈕','讓波提前或落後，每格 5 度。',n=>fc().p=((fc().p+n*5)%360+360)%360,()=>fsel()+fc().p+'°',{ly:-.026});
[0,1].forEach(i=>{const x=.012+i*.125;B('fg','out'+i,x,-.066,'輸出','CH'+(i+1)+' 輸出鍵','燈亮才有訊號送出。',()=>S.fg.ch[i].out=!S.fg.ch[i].out,()=>S.fg.on&&S.fg.ch[i].out,{w:.04,get:()=>S.fg.ch[i].out?'輸出中':'未輸出'});J('fg','F'+(i+1),x+.06,-.066,'CH'+(i+1),'產生器 CH'+(i+1)+' 輸出端','訊號由此送出。',true,{ly:-.095})});
// 示波器
B('sc','scpow',-.29,-.13,'電源','示波器電源','按一下開機或關機。',()=>S.sc.on=!S.sc.on,()=>S.sc.on,{col:'#d8452f',w:.034,h:.026,ly:-.153});
[['auto','AUTO','自動設定鍵','自動挑選合適的 V/DIV、SEC/DIV 與觸發準位。',autoset,null],['run','RUN/STOP','執行／停止鍵','凍結或恢復畫面。',()=>{S.sc.run=!S.sc.run;if(S.sc.run)shot=null},()=>S.sc.run],['cur','CURSOR','游標鍵','依序切換：移動 A、移動 B、關閉。',()=>S.sc.cur=(S.sc.cur+1)%3,()=>S.sc.cur>0],['xy','X-Y','X-Y 模式鍵','以 CH1 為橫軸、CH2 為縱軸，畫李賽氏圖形。',()=>{S.sc.xy=!S.sc.xy;shot=null},()=>S.sc.xy]].forEach((a,i)=>B('sc',a[0],.04+i*.079,.133,a[1],a[2],a[3],a[4],a[5]&&(()=>S.sc.on&&a[5]()),{w:.06,h:.022,ly:.153}));
[0,1].forEach(i=>{const x=.045+i*.08,c=()=>S.sc.ch[i],n='CH'+(i+1),col=i?'#1d8fa8':'#c79a00';
 K('sc','vp'+i,x,.07,.013,'位置',n+' 垂直位置','上下移動波形。',k=>c().pos=clamp(rd(c().pos+k*.2,1),-4,4),()=>c().pos.toFixed(1)+' 格');
 K('sc','vd'+i,x,.008,.025,'V/DIV',n+' V/DIV 旋鈕','一格代表幾伏特。右轉：數值變小、波形變高。',k=>c().vd=clamp(c().vd-k,0,6),()=>fmtV(VD[c().vd])+'/格',{col,ly:-.03});
 B('sc','ch'+i,x-.018,-.052,n,n+' 顯示鍵','開關這個通道的波形。',()=>c().on=!c().on,()=>S.sc.on&&c().on,{w:.03,ly:-.071});
 B('sc','ac'+i,x+.018,-.052,'DC/AC',n+' 耦合鍵','DC 顯示全部；AC 濾掉直流偏移。',()=>c().ac=!c().ac,()=>c().ac,{w:.03,ly:-.071,px:24,get:()=>c().ac?'AC 耦合':'DC 耦合'});
 J('sc','S'+(i+1),x,-.115,n+' 輸入',n+' 輸入端','把要觀察的訊號接到這裡。',false,{ly:-.148})});
K('sc','hp',.213,.07,.013,'位置','水平位置','左右移動波形。',k=>S.sc.hp=clamp(rd(S.sc.hp+k*.2,1),-5,5),()=>S.sc.hp.toFixed(1)+' 格');
K('sc','sd',.213,.008,.025,'SEC/DIV','SEC/DIV 旋鈕','一格代表多少時間。右轉：時間變短、波形拉寬。',k=>S.sc.sd=clamp(S.sc.sd-k,0,SD.length-1),()=>fmtT(SD_())+'/格',{ly:-.03,col:'#2f7a55'});
const SD_=()=>SD[S.sc.sd];
B('sc','math',.213,-.052,'MATH','MATH 相加鍵','顯示 CH1 + CH2 的合成波。',()=>S.sc.math=!S.sc.math,()=>S.sc.on&&S.sc.math,{w:.044,ly:-.071});
K('sc','multi',.213,-.115,.016,'多功能','多功能旋鈕','移動目前選到的游標。',k=>{const a=S.sc.cur===2?'cB':'cA';if(S.sc.cur)S.sc[a]=clamp(rd(S.sc[a]+k*.1,1),-5,5)},()=>S.sc.cur?'游標 '+(S.sc.cur===1?'A':'B'):'游標未開啟',{ly:-.148});
K('sc','lvl',.287,.07,.015,'LEVEL','觸發準位旋鈕','準位落在波形高低之間，畫面才會穩定。',k=>{const v=VD[S.sc.ch[S.sc.src].vd];S.sc.lvl=clamp(rd(S.sc.lvl+k*v*.1,3),-4*v,4*v)},()=>fmtV(rd(S.sc.lvl,2))+(S.trigd?' 已穩定':' 未穩定'),{col:'#a8452b'});
B('sc','tsrc',.287,.016,'來源','觸發來源鍵','以 CH1 或 CH2 作為觸發依據。',()=>S.sc.src^=1,null,{w:.04,get:()=>'CH'+(S.sc.src+1)});
B('sc','slope',.287,-.028,'斜率','觸發斜率鍵','在電壓上升或下降時觸發。',()=>S.sc.slope*=-1,null,{w:.04,get:()=>S.sc.slope>0?'上升 ↑':'下降 ↓'});
J('sc','CAL',.287,-.115,'CAL','CAL 校正輸出端','輸出 1 kHz、3 Vpp 標準方波。',true,{ly:-.148});
function autoset(){if(!S.sc.on)return;const sc=S.sc;sc.run=true;sc.xy=false;sc.hp=0;shot=null;const live=[0,1].filter(i=>freqOf(S.wires['S'+(i+1)]));if(!live.length)return;live.forEach(i=>{const c=sc.ch[i];c.on=true;c.ac=false;const s=S.wires['S'+(i+1)],f=freqOf(s),b=buf(s,now(),1/f/200,200),lo=Math.min(...b),hi=Math.max(...b);c.vd=VD.findIndex(v=>(hi-lo)/v<=(live.length>1?3.5:6));if(c.vd<0)c.vd=6;const mid=(live.length>1?(i?-2:2):0);c.pos=clamp(rd(mid-(hi+lo)/2/VD[c.vd],1),-4,4);if(i===live[0]){sc.src=i;sc.lvl=rd((hi+lo)/2,3);const k=SD.findIndex(v=>v*10>=2.2/f);sc.sd=k<0?SD.length-1:k}})}
// RC 電路板
{const g=grp(-.15,TOP+.012,.4);g.rotation.x=-Math.PI/2;dev.rc={g,w:.3,h:.16,c:mk(900,480),s:1};const x=dev.rc.c.getContext('2d');x.fillStyle='#1f6b4c';x.fillRect(0,0,900,480);x.strokeStyle='#e9d58a';x.lineWidth=8;x.beginPath();x.moveTo(150,240);x.lineTo(750,240);x.moveTo(560,240);x.lineTo(560,420);x.stroke();tx(x,'RC 電路',450,70,48,'#fff','center','bold');tx(x,'R = 1 kΩ',270,150,40,'#fff','center');tx(x,'C = 0.1 µF',650,150,40,'#fff','center');box(g,.3,.16,.02,mat('#1f6b4c'),0,0,-.011);const r=cyl(g,.011,.011,.055,mat('#d9b98a'),-.03,0,.013);r.rotation.z=Math.PI/2;[['#7a4a1d',-.018],['#111',-.006],['#d33',.006],['#c9a227',.02]].forEach(([c,o])=>{cyl(g,.0117,.0117,.005,mat(c),-.03+o,0,.013).rotation.z=Math.PI/2});const c=cyl(g,.018,.018,.008,mat('#e08a2c'),.037,-.03,.02);c.rotation.z=Math.PI/2;
 J('rc','RCI',-.11,0,'輸入','RC 電路輸入端','把產生器訊號接到這裡。',false,{lc:'#fff',px:36,ly:-.045});J('rc','RCO',.11,0,'輸出','RC 電路輸出端','電容兩端的電壓，由此接到示波器。',true,{lc:'#fff',px:36,ly:-.045})}
// 聲速軌道：喇叭、麥克風
const X0=1.0;let cone,micG;
{const z=-.02;box(scene,.95,.03,.1,M.metal,X0+.4,TOP+.015,z);const ru=label(1600,90,(g,w,h)=>{g.fillStyle='#fff8d8';g.fillRect(0,0,w,h);for(let i=0;i<=80;i++){g.fillStyle='#15262b';g.fillRect(i*20-1,0,i%5?2:4,i%10?(i%5?18:28):40);if(i%10===0)tx(g,i,clamp(i*20,24,1570),82,42,'#15262b','center','bold')}});const r=add(scene,new T.PlaneGeometry(.8,.05),mat('#fff',.7,0,{map:ru}),X0+.4,TOP+.0155,z+.0515,false);
 const s=grp(X0-.09,TOP+.15,z);box(s,.16,.28,.2,mat('#2a2320',.6),0,0,0,.01);cone=add(s,new T.ConeGeometry(.075,.05,32,1,true),mat('#444b4d',.8,0,{side:T.DoubleSide}),.07,.02,0);cone.rotation.z=Math.PI/2;add(s,new T.TorusGeometry(.078,.008,10,36),M.metal,.083,.02,0).rotation.y=Math.PI/2;add(cone,new T.SphereGeometry(.025,16,12),M.dark,0,.01,0);
 const g=grp(0,-.06,.1,s);dev.spk={g,w:.16,h:.14,s:1};J('spk','SPA',-.035,0,'','喇叭輸入 A','接產生器就會發出聲音。',false);J('spk','SPB',.035,0,'','喇叭輸入 B','第二個聲音，可聽拍音。',false);
 micG=grp(X0+.2,TOP+.03,z);box(micG,.07,.05,.12,M.blue,0,.025,0,.008);cyl(micG,.008,.008,.12,M.metal,0,.1,0);const c=cyl(micG,.022,.018,.1,M.dark,.05,.17,0);c.rotation.z=Math.PI/2;add(micG,new T.SphereGeometry(.026,20,16),M.metal,0,.17,0);box(micG,.004,.1,.004,mat('#e33'),0,-.03,.062);
 const mg=grp(0,.028,.06,micG);dev.mic={g,w:.07,h:.05,s:1};dev.mic.g=mg;J('mic','MIC',0,0,'','麥克風輸出端','收到的聲音訊號由此送到示波器。',true);
 ctl.mic={id:'mic',type:'slider',name:'麥克風（左右拖動）',desc:'改變與喇叭的距離，觀察相位變化。',g:grp(0,.14,.05,micG),r:.05,turn:n=>{S.mic=clamp(rd(S.mic+n*.005,4),.05,.75)},get:()=>(S.mic*100).toFixed(1)+' cm'};dev.mic.s=1;ctl.mic.dev='mic';
 add(ctl.mic.g,new T.SphereGeometry(.075,10,8),M.black,0,0,0,false).visible=false;pick(ctl.mic.g,{ctl:ctl.mic,name:ctl.mic.name});
 micG.children.slice(0,5).forEach(m=>pick(m,{ctl:ctl.mic,name:ctl.mic.name}))}
// 音叉
{const g=grp(1.75,TOP,.33);box(g,.12,.1,.2,M.wood,0,.05,0,.006);cyl(g,.007,.007,.07,M.metal,0,.13,0);box(g,.07,.012,.014,M.metal,0,.165,0);const p=[-1,1].map(s=>box(g,.012,.17,.014,M.metal,s*.03,.25,0));pick(g,{name:'音叉 440 Hz：點一下敲擊',click(){S.fork=now();tone(440,2.5,.15);msg('音叉 440 Hz','敲擊後發出近似正弦波的純音。把麥克風輸出端接到示波器的輸入端，就能看到它慢慢衰減。')}});ticks.push(()=>{const a=now()-S.fork,v=a<4&&!CALM?Math.sin(a*60)*.004*Math.exp(-a):0;p[0].position.x=-.03-v;p[1].position.x=.03+v})}
// 電腦螢幕與三用電表
{const g=grp(-1.6,TOP,-.12);g.rotation.y=.35;box(g,.62,.38,.03,M.black,0,.32,0,.01);screen(g,.59,.332,texP,0,.325,.0165);box(g,.05,.16,.03,M.dark,0,.1,-.02);box(g,.24,.015,.16,M.dark,0,.008,0);box(g,.42,.015,.14,M.white,0,.01,.28,.005);for(let i=0;i<39;i++)box(g,.025,.008,.022,mat('#cdd4d2'),-.185+(i%13)*.031,.021,.25+Math.floor(i/13)*.032,0,false);
 const d=grp(-1.15,TOP+.02,.36);d.rotation.x=-.9;d.position.y=TOP+.075;box(d,.11,.18,.04,mat('#e5b21d'),0,0,0,.012);box(d,.095,.165,.04,M.dark,0,0,.004,.01);screen(d,.08,.04,texM,0,.05,.0255);cyl(d,.026,.026,.02,M.black,0,-.025,.03).rotation.x=Math.PI/2;pick(d,{name:'三用電表：顯示 CH1 有效值',click(){msg('三用電表','三用電表只能告訴你一個數字（有效值）。示波器能讓你看到電壓「每一刻」的變化，這就是為什麼我們需要示波器。')}})}
// 面板貼圖
for(const id of['fg','sc','rc']){const D=dev[id];const p=add(D.g,new T.PlaneGeometry(D.w-.012,D.h-.012),mat('#fff',.6,0,{map:ctex(D.c)}),0,0,id==='rc'?.0005:.0005,false);const t=p.material.map;t.repeat.set((D.w-.012)/D.w,(D.h-.012)/D.h);t.offset.set(.006/D.w,.006/D.h)}
// ===== 接線 =====
const wg=grp();
function rewire(){wg.children.forEach(c=>c.geometry.dispose());wg.clear();let n=0;scene.updateMatrixWorld(true);
 for(const[i,s]of Object.entries(S.wires)){if(!s)continue;const e=id=>{const o=ctl[id].g,p=o.localToWorld(new T.Vector3(0,0,.02)),q=o.localToWorld(new T.Vector3(0,0,1)).sub(p).normalize();return[p,q]};const[a,na]=e(s),[b,nb]=e(i),dx=.02*n++;const A=a.clone().addScaledVector(na,.08),Z=b.clone().addScaledVector(nb,.08),lo=p=>{const q=p.clone();q.y=Math.max(TOP+.012,Math.min(q.y-.05,TOP+.06));q.z+=.1+dx;return q};
  const cv=new T.CatmullRomCurve3([a,A,lo(A).lerp(lo(Z),.12),lo(A).lerp(lo(Z),.5).setY(TOP+.012),lo(A).lerp(lo(Z),.88),Z,b],false,'centripetal');const col={S1:'#e0b000',S2:'#19a9c9',RCI:'#333',SPA:'#b33',SPB:'#7a4fb0'}[i];add(wg,new T.TubeGeometry(cv,60,.006,8),mat(col,.5));
  for(const[p,q]of[[a,na],[b,nb]]){const c=cyl(wg,.0145,.0145,.05,M.metal,0,0,0);c.position.copy(p).addScaledVector(q,.02);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q)}}}
const OKIN={S1:['F1','F2','CAL','RCO','MIC'],S2:['F1','F2','CAL','RCO','MIC'],RCI:['F1','F2'],SPA:['F1','F2'],SPB:['F1','F2']};
const API={wire(a,b){S.wires[b]=a;rewire()}};
function jackClick(o){
 if(o.out){S.pend=S.pend===o.id?null:o.id;beep(600);dockCtl(o);setHL();return}
 if(S.pend){if(OKIN[o.id].includes(S.pend)){API.wire(S.pend,o.id);S.pend=null;beep(900);dockCtl(o)}else{msg('這樣不能接','這個輸入端只能接函數波產生器的輸出。');S.pend=null}setHL()}
 else if(S.wires[o.id]){S.wires[o.id]=null;rewire();beep(400);dockCtl(o)}else dockCtl(o)}
// ===== 人物 =====
const people={};
function person(name,x,z,ry,o){const g=grp(x,0,z);g.rotation.y=ry;g.scale.setScalar(o.s||1);const skin=mat('#e9bf9c',.65),hair=mat(o.hair||'#1f1a19',.75),sh=mat(o.shirt,.8),pa=mat(o.pants||'#2c3850',.8),coat=mat('#f6f7f5',.8);
 const leg=s=>{const l=grp(s*.09,.82,0,g);add(l,new T.CapsuleGeometry(.07,.62,6,14),pa,0,-.38,0);const f=add(l,new T.SphereGeometry(.07,14,10),M.black,0,-.77,.05);f.scale.set(.85,.6,1.7);return l};const L=[leg(-1),leg(1)];
 const tor=grp(0,.8,0,g);const bd=add(tor,new T.LatheGeometry([[.0,-.02],[.17,-.02],[.16,.12],[.15,.25],[.18,.42],[.175,.5],[.12,.565],[.055,.59],[0,.6]].map(p=>new T.Vector2(...p)),28),sh);bd.scale.z=.68;
 if(o.coat){const c=add(tor,new T.LatheGeometry([[.235,-.36],[.195,0],[.172,.25],[.196,.42],[.19,.5],[.13,.57]].map(p=>new T.Vector2(...p)),30,.28,5.72),Object.assign(coat,{side:T.DoubleSide}));c.scale.z=.74;for(const s of[-1,1]){const lp=box(tor,.05,.2,.012,coat,s*.055,.44,.135);lp.rotation.z=s*.3}box(tor,.08,.09,.012,coat,-.12,.06,.145).rotation.y=-.5;box(tor,.012,.07,.012,mat('#1d6fa8'),-.1,.36,.137)}
 else{for(const s of[-1,1]){const cl=box(tor,.07,.035,.02,M.white,s*.035,.56,.07);cl.rotation.z=s*.5}box(tor,.06,.05,.008,mat('#c9a227'),.08,.4,.122)}
 cyl(tor,.045,.05,.1,skin,0,.62,0);const hd=grp(0,.76,0,tor);const h=add(hd,new T.SphereGeometry(.115,32,24),skin);h.scale.set(.95,1.15,1);
 const hc=add(hd,new T.SphereGeometry(.123,32,20,0,6.3,0,1.45),hair,0,.016,-.012);hc.scale.set(.99,1.14,1.02);hc.rotation.x=-.32;const bk=add(hd,new T.SphereGeometry(.118,24,18),hair,0,.005,-.03);bk.scale.set(1,1.08,.9);
 if(o.long){add(hd,new T.CapsuleGeometry(.045,.2,6,12),hair,0,-.12,-.12);for(const s of[-1,1])add(hd,new T.CapsuleGeometry(.025,.12,6,10),hair,s*.108,-.04,.01)}
 for(const s of[-1,1]){add(hd,new T.SphereGeometry(.025,12,10),skin,s*.112,-.005,0).scale.set(.5,1,.8)}
 const eyes=[-1,1].map(s=>{const e=grp(s*.04,.012,.1,hd);add(e,new T.SphereGeometry(.019,16,12),M.white,0,0,0,false).scale.z=.55;add(e,new T.SphereGeometry(.0115,14,10),M.black,0,0,.007,false).scale.z=.5;add(e,new T.SphereGeometry(.0035,8,6),new T.MeshBasicMaterial({color:'#fff'}),.004,.005,.013,false);const b=box(hd,.034,.007,.006,hair,s*.04,.047,.106,0,false);b.rotation.z=-s*.02;return e});
 add(hd,new T.SphereGeometry(.015,12,10),skin,0,-.02,.113,false);const mo=add(hd,new T.SphereGeometry(.022,16,10),mat('#a5433f',.6),0,-.062,.1,false);mo.scale.set(1,.22,.35);
 if(o.glass){for(const s of[-1,1])add(hd,new T.TorusGeometry(.03,.004,8,28),M.black,s*.04,.01,.12,false);box(hd,.022,.004,.004,M.black,0,.012,.122,0,false)}
 const arm=s=>{const sm=o.coat?coat:sh,a=grp(s*.2,.5,0,tor);a.rotation.z=s*.12;add(a,new T.SphereGeometry(.063,16,12),sm);add(a,new T.CapsuleGeometry(.05,.2,6,12),sm,0,-.14,0);const f=grp(0,-.29,0,a);add(f,new T.CapsuleGeometry(.042,.17,6,12),o.coat?sm:skin,0,-.1,0);const hn=add(f,new T.SphereGeometry(.046,14,10),skin,0,-.26,0);hn.scale.set(.8,1.2,.6);return{a,f}};const A=[arm(-1),arm(1)];
 const P=people[name]={name,g,hd,talk:0,wave:0,joy:0,walk:0,ry};const ph=x*3;
 ticks.push((dt,t)=>{if(CALM){mo.scale.y=P.talk?.7:.22;return}const b=Math.sin(t*1.6+ph);tor.position.y=.8+b*.006;P.talk=Math.max(0,P.talk-dt);P.wave=Math.max(0,P.wave-dt);P.joy=Math.max(0,P.joy-dt);
  mo.scale.y=P.talk?.25+Math.abs(Math.sin(t*9)+Math.sin(t*14.3))*.4:.22;const bl=(t+ph)%3.7<.12?.1:1;eyes.forEach(e=>e.scale.y=bl);hd.rotation.y=Math.sin(t*.5+ph)*.25;hd.rotation.x=Math.sin(t*.8+ph)*.05;
  const tg=[[-.15+b*.04,-.35],[-.15-b*.04,-.35]];if(P.talk){tg[0]=[-.7+Math.sin(t*2.3)*.3,-1+Math.sin(t*3)*.3]}if(P.wave)tg[0]=[-2.7,-.5+Math.sin(t*10)*.4];if(P.joy){tg[0]=tg[1]=[-2.8,-.2];g.position.y=Math.abs(Math.sin(t*8))*.1}else g.position.y=0;
  if(P.walk){const w=Math.sin(t*8)*.5;L[0].rotation.x=w;L[1].rotation.x=-w;tg[0]=[-w,-.3];tg[1]=[w,-.3]}else L.forEach(l=>l.rotation.x*=.8);
  A.forEach((q,i)=>{q.a.rotation.x+=(tg[i][0]-q.a.rotation.x)*Math.min(1,dt*7);q.f.rotation.x+=(tg[i][1]-q.f.rotation.x)*Math.min(1,dt*7)})});
 pick(g,{name:name+'：點我說話',person:P});const bt=document.createElement('button');bt.className='tag';bt.textContent=name;bt.onclick=()=>talkTo(P);$('#tags').append(bt);P.tag=bt;return P}
const teacher=person('林老師',-2.6,-.35,.5,{coat:1,glass:1,shirt:'#4d7fa8',pants:'#3a3a40',s:1.06});
person('小安',2.65,-.2,-.55,{shirt:'#e8edf2',coat:1,long:1});person('小傑',1.55,-1.05,-.1,{shirt:'#dfe8ef',hair:'#2b211c'});person('小雨',-1.75,-1.35,.2,{shirt:'#f2dfe2',long:1,pants:'#2c3850'});
function walkTo(P,x,z,ry){const p=P.g.position,d=Math.hypot(x-p.x,z-p.z);if(d<.05)return;if(CALM){p.x=x;p.z=z;P.g.rotation.y=ry;return}gsap.killTweensOf(p);gsap.killTweensOf(P.g.rotation);P.walk=1;P.g.rotation.y=Math.atan2(x-p.x,z-p.z);gsap.to(p,{x,z,duration:d/1.4,ease:'none',onComplete(){P.walk=0;gsap.to(P.g.rotation,{y:ry,duration:.4})}})}
// ===== 鏡頭 =====
const V={all:['回到全景',[0,1.2,-.4],[.16,.25,1],7.3,3.3],bench:['工作台',[-.2,1.14,.1],[0,.3,1],1.75,.8],fg:['函數波產生器',[-.72,1.05,.1],[.02,.1,1],.76,.36],scope:['示波器',[.2,1.13,.06],[0,.06,1],.88,.5],sound:['聲速軌道',[1.3,1.05,0],[.1,.35,1],1.25,.5],board:['黑板',[0,2,-3.55],[0,.02,1],3.6,2.1],pc:['頻譜螢幕',[-1.6,1.22,-.12],[.35,.1,1],.75,.45]};
let view='all';
function go(k,fast){view=k;const[,t,d,w,h]=V[k],dir=new T.Vector3(...d).normalize(),tn=Math.tan(cam.fov*Math.PI/360),port=cam.aspect<1.1,pad=k==='all'?1:1.12;let dist=Math.max(h*pad/2/tn,w*pad/2/tn/cam.aspect);if(k==='all'&&port)dist=Math.min(dist,9);const tt=new T.Vector3(...t);if(k!=='all'&&k!=='board'&&STACK.matches)tt.y+=dist*tn*2*.02;const pos=tt.clone().addScaledVector(dir,dist);
 document.querySelectorAll('#views button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));stopCam();if(fast||CALM){cam.position.copy(pos);orb.target.copy(tt);return}gsap.to(cam.position,{x:pos.x,y:pos.y,z:pos.z,duration:1.3,ease:'power2.inOut'});gsap.to(orb.target,{x:tt.x,y:tt.y,z:tt.z,duration:1.3,ease:'power2.inOut'})}
function stopCam(){gsap.killTweensOf(cam.position);gsap.killTweensOf(orb.target)}
orb.addEventListener('start',stopCam);orb.addEventListener('change',()=>{orb.target.x=clamp(orb.target.x,-4,4);orb.target.y=clamp(orb.target.y,.5,2.6);orb.target.z=clamp(orb.target.z,-3.6,3)});
$('#views').innerHTML=Object.entries(V).map(([k,v])=>`<button data-k="${k}">${v[0]}</button>`).join('')+'<button id="pipb" aria-pressed="true">小螢幕</button>';
let pipOn=true;$('#views').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='pipb'){pipOn=!pipOn;b.setAttribute('aria-pressed',pipOn)}else go(b.dataset.k)};
function resize(){const s=$('#stage'),w=s.clientWidth,h=s.clientHeight;renderer.setPixelRatio(Math.min(devicePixelRatio,w<820?1.6:2));renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();go(view,true)}
// ===== 提示光圈 =====
const rings=[];let hl=[];
function setHL(ids){if(ids)hl=ids;rings.splice(0).forEach(r=>r.parent.remove(r));let L=hl;if(S.pend)L=Object.keys(OKIN).filter(k=>OKIN[k].includes(S.pend));for(const id of L){const o=ctl[id];if(!o)continue;const r=Math.max(o.r||.016,(o.w||0)/2)*1.35,m=new T.Mesh(new T.RingGeometry(r,r*1.22,40),new T.MeshBasicMaterial({color:'#ff3d00',transparent:true,depthTest:false,toneMapped:false}));m.position.z=.03;m.renderOrder=9;m.raycast=()=>{};o.g.add(m);rings.push(m)}}
// ===== 音訊 =====
let ac,osc={},sndOn=true,speaking=false;
function audio(){if(ac){if(ac.state==='suspended')ac.resume();return}try{ac=new (window.AudioContext||window.webkitAudioContext)()}catch(e){return}for(const k of['SPA','SPB']){const o=ac.createOscillator(),g=ac.createGain();g.gain.value=0;o.connect(g).connect(ac.destination);o.start();osc[k]={o,g}}}
addEventListener('pointerdown',audio,true);addEventListener('keydown',audio,true);
function tone(f,d=.1,v=.06){if(!ac||!sndOn)return;const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+d);o.connect(g).connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
const beep=f=>tone(f,.07,.04),win=()=>[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.25,.07),i*110));
function sound(){if(!ac)return;for(const k of['SPA','SPB']){const s=S.wires[k],c=s&&S.fg.ch[s==='F1'?0:1],on=c&&S.fg.on&&c.out&&sndOn&&!document.hidden,v=on?Math.min(c.a,10)/10*.22*(c.w===1||c.w===3?.4:1)*(speaking?.15:1):0;osc[k].g.gain.setTargetAtTime(v,ac.currentTime,.03);if(c){const ty=['sine','square','triangle','sawtooth'][c.w];if(osc[k].o.type!==ty)osc[k].o.type=ty;osc[k].o.frequency.setTargetAtTime(c.f,ac.currentTime,.01)}}}
// ===== 語音 =====
let rate=1,tok=0,autoP=false;const syn=window.speechSynthesis;
const zh=()=>{const v=syn?syn.getVoices():[],t=v.filter(x=>/zh[-_]TW/i.test(x.lang)||/Taiwan|臺灣|台灣/.test(x.name));return t.find(x=>/Natural|Online|Google/.test(x.name))||t[0]||v.find(x=>/^zh|^cmn/i.test(x.lang))};if(syn)syn.onvoiceschanged=()=>{};
const spoken=s=>s.replace(/V\/DIV/g,'V 每格').replace(/SEC\/DIV/g,'秒每格').replace(/RUN\/STOP/g,'Run Stop').replace(/DC\/AC/g,'DC AC').replace(/X-Y/g,'X Y').replace(/(\d)%/g,'百分之$1').replace('6百分之3','百分之六十三').replace(/Vpp/g,'V P P').replace(/1 除以 T/g,'一除以 T').replace(/調弦/g,'條弦').replace(/CH1/g,'C H 一').replace(/CH2/g,'C H 二').replace(/BNC/g,'B N C').replace(/「|」/g,'');
const split=s=>s.match(/[^。！？]+[。！？]?/g)||[s];
function hush(){tok++;syn?.cancel();speaking=false;teacher.talk=0;document.querySelectorAll('#say .on').forEach(e=>e.classList.remove('on'));$('#talk').textContent='播放語音'}
function speak(parts,done,who=teacher){hush();const me=++tok;speaking=true;$('#talk').textContent='停止語音';const spans=who===teacher?document.querySelectorAll('#say span'):[];let i=0;const v=zh();
 const nx=()=>{if(me!==tok)return;spans.forEach(e=>e.classList.remove('on'));if(i>=parts.length){hush();done?.();return}const s=parts[i];if(spans[i]){spans[i].classList.add('on')}const n=i++;let fin=false;const end=()=>{if(fin||me!==tok)return;fin=true;clearTimeout(wd);nx()};const wd=setTimeout(end,v?s.length*480/rate+3500:s.length*210/rate+500);
  if(v){const u=new SpeechSynthesisUtterance(spoken(s));u.voice=v;u.lang=v.lang;u.rate=rate;u.onend=end;u.onerror=e=>{if(e.error!=='canceled'&&e.error!=='interrupted')setTimeout(end,s.length*180)};S._u=u;syn.speak(u)}};
 setTimeout(nx,60);const beat=setInterval(()=>{if(me!==tok)return clearInterval(beat);who.talk=.4},200)}
// ===== 控制面板（dock） =====
const dock=$('#dock');let cur=null;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
function closeDock(){dock.hidden=true;cur=null;S.dockOpen=false}
function msg(t,s,btn){cur=null;dock.hidden=false;dock.innerHTML=`<button class="x" aria-label="關閉">×</button><b>${t}</b><p>${s}</p><div class="row">${btn||''}</div>`;dock.querySelector('.x').onclick=closeDock}
function dockCtl(o){cur=o;dock.hidden=false;let r='';
 if(o.type==='knob'||o.type==='slider')r=`<button data-n="-5" aria-label="大幅左轉">◀◀</button><button data-n="-1">◀ 左${o.type==='knob'?'轉':'移'}</button><span class="val"></span><button data-n="1">右${o.type==='knob'?'轉':'移'} ▶</button><button data-n="5" aria-label="大幅右轉">▶▶</button>`;
 else if(o.type==='btn')r=`<button class="pri" data-p="1">按一下</button><span class="val"></span>`;
 else r=`<span>${o.out?(S.pend===o.id?'已拿起接線，請點一個發光的輸入端。':'點這個端子可以拿起接線。'):(S.wires[o.id]?'已接到「'+ctl[S.wires[o.id]].name+'」，再點一次可拔除。':'尚未接線，請先點一個輸出端，再點這裡。')}</span>`;
 dock.innerHTML=`<button class="x" aria-label="關閉">×</button><b>${o.name}</b><p class="d">${o.desc}</p><div class="row">${r}</div>`;dock.querySelector('.x').onclick=closeDock;
 dock.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>turn(o,+b.dataset.n));dock.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>press(o));showVal()}
function showVal(){const v=dock.querySelector('.val');if(v&&cur){const t=cur.get?cur.get():cur.lit?(cur.lit()?'開':'關'):'';if(v.textContent!==t)v.textContent=t}}
function turn(o,n){o.turn(n);if(o.k&&!CALM)gsap.to(o.k.rotation,{z:o.k.rotation.z-n*.22,duration:.12,overwrite:false});else if(o.k)o.k.rotation.z-=n*.22;tone(1400,.02,.015);showVal()}
function press(o){o.press();beep(760);if(!CALM)gsap.fromTo(o.k.position,{z:.001},{z:.006,duration:.2});showVal()}
function moveMic(){const x=X0+S.mic;if(Math.abs(micG.position.x-x)>1e-5){micG.position.x=x;rewire();const r=$('#micr');if(r){r.value=S.mic*100;$('#micv').textContent=(S.mic*100).toFixed(1)+' cm'}}}
const npcN={};
function talkTo(P){P.wave=2;hush();if(P===teacher){msg('林老師','我可以再講解一次這一步，或帶你去看重點。',`<button class="pri" id="d1">再講一次</button><button id="d2">帶我去看</button>`);$('#d1').onclick=()=>{closeDock();say()};$('#d2').onclick=()=>{closeDock();go(step().v||'bench')};return}
 const L=NPCQ[P.name],i=(npcN[P.name]??-1)+1;npcN[P.name]=i%L.length;const[q,op,a,ok]=L[i%L.length];msg(P.name+'問你',q,op.map((t,j)=>`<button data-a="${j}">${t}</button>`).join(''));speak([q],null,P);
 dock.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{if(+b.dataset.a===a){P.joy=1.6;win();msg(P.name,ok,'<button id="d3">再問我一題</button>');$('#d3').onclick=()=>talkTo(P);speak([ok],null,P)}else{beep(220);b.disabled=true;b.textContent+='（再想想）'}})}
// ===== 滑鼠與觸控 =====
const ray=new T.Raycaster(),nd=new T.Vector2();let drag=null;const el=renderer.domElement;
function hitAt(e){const r=el.getBoundingClientRect();nd.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(nd,cam);const h=ray.intersectObjects(scene.children,true).find(x=>x.object.userData.pick||(x.object.visible&&x.object.parent!==wg));return h?.object.userData.pick}
const floorAt=(y)=>{const p=new T.Vector3();return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),-y),p)};
el.addEventListener('pointerdown',e=>{if(!e.isPrimary){drag=null;orb.enabled=true;return}const p=hitAt(e);drag={p,x:e.clientX,y:e.clientY,acc:0,mv:0,id:e.pointerId};if(p&&(p.floor||p.ctl&&(p.ctl.type==='knob'||p.ctl.type==='slider'))){orb.enabled=false;stopCam();el.setPointerCapture(e.pointerId);if(p.ctl)dockCtl(p.ctl)}},true);
el.addEventListener('pointermove',e=>{if(!drag){if(e.pointerType==='mouse'){const p=hitAt(e),t=$('#tip');el.style.cursor=p?'pointer':'grab';t.style.display=p?'block':'none';if(p){const r=$('#stage').getBoundingClientRect();t.textContent=p.name;t.style.left=clamp(e.clientX-r.left,110,r.width-110)+'px';t.style.top=Math.max(60,e.clientY-r.top)+'px'}}return}
 if(e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.mv+=Math.abs(dx)+Math.abs(dy);const p=drag.p;if(!p)return;hitRay(e);
 if(p.floor){const q=floorAt(.5);if(q&&Math.abs(q.x)<5&&q.z>-3.2&&q.z<5&&!(Math.abs(q.x)<2.3&&Math.abs(q.z)<.75))p.floor.position.set(q.x,0,q.z)}
 else if(p.ctl?.type==='knob'){drag.acc+=dx-dy;const n=Math.trunc(drag.acc/13);if(n){drag.acc-=n*13;turn(p.ctl,n)}}
 else if(p.ctl?.type==='slider'){const pl=new T.Plane(new T.Vector3(0,0,1),0),q=new T.Vector3();if(ray.ray.intersectPlane(pl,q)&&drag.mv>4){S.mic=clamp(rd(q.x-X0,3),.05,.75);showVal()}}});
const hitRay=e=>{const r=el.getBoundingClientRect();nd.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(nd,cam)};
const up=e=>{if(!drag)return;orb.enabled=true;const p=drag.p,tap=drag.mv<8;drag=null;if(!p||!tap||e.type==='pointercancel')return;if(p.person)talkTo(p.person);else if(p.click)p.click();else if(p.ctl?.type==='btn'){press(p.ctl);dockCtl(p.ctl)}else if(p.ctl?.type==='jack')jackClick(p.ctl)};
el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('pointerleave',()=>$('#tip').style.display='none');
// ===== 課程 =====
let ci=0,si=0,done=new Set();try{done=new Set(JSON.parse(localStorage.getItem('wavelab-done')||'[]'))}catch(e){}
const step=()=>CHAPTERS[ci]?.s[si]||{};const total=CHAPTERS.reduce((n,c)=>n+c.s.length,0)+1;
$('#chap').innerHTML=CHAPTERS.map((c,i)=>`<option value="${i}">${i+1}　${c.n}</option>`).join('')+`<option value="${CHAPTERS.length}">${CHAPTERS.length+1}　學習測驗</option>`;
function mark(k){done.add(k);try{localStorage.setItem('wavelab-done',JSON.stringify([...done]))}catch(e){}prog()}
function prog(){$('#prog').style.width=Math.min(100,done.size/total*100)+'%'}
let passed=false;
function show(){hush();closeDock();$('#chap').value=ci;$('#prev').disabled=!ci&&!si;$('#body').scrollTop=0;if(ci===CHAPTERS.length)return quiz();
 const s=step(),key=ci+'-'+si;passed=false;cfg(s.c);shot=null;
 if(s.mys){const r=a=>a[Math.floor(Math.random()*a.length)];Object.assign(S.fg.ch[0],{a:r([2,3,4,6]),f:r([400,500,1000])});S.sc.sd=5;S.hide[0]=S.hideM=true}
 if(s.lissq){const f=[100,300,400,600][Math.floor(Math.random()*4)];Object.assign(S.fg.ch[1],{f,p:f===600?60:0});S.fg.sel=1;S.hide[1]=true}
 if(s.liss)S.fg.sel=1;
 rewire();moveMic();setHL(s.hl||[]);bdStep=s;go(s.v||'bench');
 if(s.v==='board')walkTo(teacher,-2.45,-2.7,.5);else walkTo(teacher,-2.6,-.35,.5);
 $('#body').innerHTML=`<h2>${s.t}</h2><p id="say" style="margin:0">${split(s.say).map(x=>`<span>${esc(x)}</span>`).join('')}</p>`+
 (s.task?`<div class="task" id="tk"><b>任務</b><span id="tkt">${s.task}</span><div class="row" style="margin-top:8px"><button id="sol">示範給我看</button></div></div>`:'')+
 (s.ans?`<form class="task" id="tk"><b>${s.ans.q}</b><div class="row"><input type="number" step="any" id="ansi" aria-label="答案" required><span>${s.ans.u}</span><button class="pri">檢查</button></div><div id="tkt" aria-live="polite"></div></form>`:'')+
 (s.liss?`<div class="task"><b>頻率比 f(CH1) : f(CH2)</b><div class="row">${[[1,1],[1,2],[2,3],[3,4],[3,5]].map(a=>`<button data-l="${a}">${a[0]} : ${a[1]}</button>`).join('')}<button data-l="1,1.005">差一點點</button></div><label>CH2 相位 <b id="pv" style="display:inline"></b><input type="range" id="pr" min="0" max="355" step="5"></label></div>`:'')+
 (s.mic?`<div class="task"><label><b>麥克風距離 <span id="micv"></span></b><input type="range" id="micr" min="5" max="75" step="0.1"></label></div>`:'')+
 `<small>第 ${si+1} 步，共 ${CHAPTERS[ci].s.length} 步${done.has(key)?'（已完成）':''}</small>`;
 const pass=t=>{if(passed)return;passed=true;mark(key);$('#tk').classList.add('ok');$('#tkt').textContent='完成！'+(t||s.task);win();Object.values(people).forEach(p=>p.joy=1.4);$('#next').classList.add('pri');if(autoP&&!speaking)later()};s.pass=pass;
 $('#sol')?.addEventListener('click',()=>{s.sol(S,API);shot=null});
 if(s.ans)$('#tk').onsubmit=e=>{e.preventDefault();const v=parseFloat($('#ansi').value);if(s.ans.ok(v,S)){S.hide=[false,false];S.hideM=false;pass('答對了。')}else{$('#tkt').textContent='還差一點。提示：'+s.ans.hint(S);beep(220)}};
 document.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{const[a,c]=b.dataset.l.split(',').map(Number);S.fg.ch[0].f=a===1&&c===1?1000:a*200;if(c===1.005)S.fg.ch[0].f=200;S.fg.ch[1].f=a===1&&c===1?1000:rd(c*200,1);S.fg.ch[1].p=a===1&&c===1?90:a===3&&c===5?20:0;pv()});
 const pv=()=>{if($('#pr')){$('#pr').value=S.fg.ch[1].p;$('#pv').textContent=S.fg.ch[1].p+'°'}};s.pv=pv;pv();if($('#pr'))$('#pr').oninput=e=>{S.fg.ch[1].p=+e.target.value;pv()};
 if($('#micr')){$('#micr').value=S.mic*100;$('#micv').textContent=(S.mic*100).toFixed(1)+' cm';$('#micr').oninput=e=>{S.mic=e.target.value/100}}
 $('#next').textContent='下一步';$('#next').classList.remove('pri');if(!s.task&&!s.ans)mark(key);prog()}
function later(){const k=ci+'-'+si;setTimeout(()=>{if(autoP&&k===ci+'-'+si)move(1)},1500)}
function say(){const s=step();if(!s.say)return;speak(split(s.say),()=>{if(autoP&&(passed||!(s.task||s.ans)))later()})}
function move(d){const n=CHAPTERS[ci]?.s.length||1;si+=d;if(si<0){if(ci>0){ci--;si=CHAPTERS[ci].s.length-1}else si=0}else if(si>=n){if(ci<CHAPTERS.length){ci++;si=0}else{si=0;qi=0;qs=0}}show();if(autoP||wasTalk)say()}
let wasTalk=false;
$('#next').onclick=()=>move(1);$('#prev').onclick=()=>move(-1);$('#chap').onchange=e=>{ci=+e.target.value;si=0;qi=qs=0;show();if(wasTalk)say()};
$('#talk').onclick=()=>{if(speaking){wasTalk=false;hush()}else{wasTalk=true;say();if(!zh())msg('找不到中文語音','這台裝置的瀏覽器沒有中文語音，會改用文字標示。建議使用 Chrome 或 Edge。')}};
$('#auto').onclick=e=>{autoP=!autoP;e.target.setAttribute('aria-pressed',autoP);if(autoP){wasTalk=true;say()}};
$('#rate').onclick=e=>{rate={1:1.25,1.25:.8,.8:1}[rate];e.target.textContent='語速 '+rate.toFixed(rate===1.25?2:1);if(speaking)say()};
$('#snd').onclick=e=>{sndOn=!sndOn;e.target.setAttribute('aria-pressed',sndOn);e.target.textContent='喇叭聲 '+(sndOn?'開':'關')};
let qi=0,qs=0;
function quiz(){cfg({f1:{f:400},f2:{out:true,f:600,p:0},c2:{on:true},sc:{xy:true},w:{S2:'F2'}});shot=null;rewire();moveMic();setHL([]);bdStep={t:'學習測驗',b:['共 10 題','答完會看到解析']};go('all');const B=$('#body');$('#next').textContent='重新測驗';
 if(qi>=QUIZ.length){B.innerHTML=`<h2>測驗完成</h2><p style="font-size:44px;font-weight:700;margin:0">${qs*10} 分</p><p>${qs>=8?'太棒了！你已經能獨立操作這兩台儀器。':qs>=6?'觀念大致掌握，回頭再做一次「動手操作」會更穩。':'別灰心，重看「認識示波器」再挑戰一次。'}</p>`;if(qs>=6){mark('quiz');win();Object.values(people).forEach(p=>p.joy=3)}return}
 const[q,op,a,ex]=QUIZ[qi];B.innerHTML=`<h2>${qi+1}. ${q}</h2>${op.map((t,i)=>`<button class="opt" data-i="${i}">${t}</button>`).join('')}<div id="ex" aria-live="polite"></div>`;
 B.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const ok=+b.dataset.i===a;B.querySelectorAll('.opt').forEach((x,i)=>{x.disabled=true;x.style.opacity=1;if(i===a)x.classList.add('r')});if(ok){qs++;win();teacher.joy=1}else{b.classList.add('w');beep(220)}$('#ex').innerHTML=`<p><b>${ok?'答對了！':'答錯了。'}</b>${ex}</p><button class="pri" id="nq">${qi<9?'下一題':'看成績'}</button>`;$('#nq').onclick=()=>{qi++;quiz()};$('#nq').scrollIntoView({block:'nearest'})})}
// ===== 主迴圈 =====
let last=now(),tS=0,tB=0,tC=0;const v3=new T.Vector3(),pg=$('#pip').getContext('2d');
function frame(){requestAnimationFrame(frame);if(document.hidden)return;const t=now(),dt=Math.min(.1,t-last);last=t;
 ticks.forEach(f=>f(dt,t));moveMic();orb.update();rings.forEach(r=>{const s=1+(CALM?0:Math.sin(t*5)*.12);r.scale.set(s,s,1);r.material.opacity=.75+Math.sin(t*5)*.25});
 for(const o of Object.values(ctl))if(o.lit){const l=o.lit();if(o._l!==l){o._l=l;o.m.emissive.set(l?(o.col?'#7a1508':'#2fae3f'):'#000');o.m.color.set(l&&!o.col?'#9df0a6':o.col||'#f6f7f4')}}
 const a=srcV(S.wires.SPA,t)+srcV(S.wires.SPB,t);cone.position.x=.07+(CALM?0:clamp(a,-5,5)*.0012);
 if(t-tS>.033){capture(t-tS);tS=t;drawScope();texS.needsUpdate=true;drawFG();texF.needsUpdate=true;const p=pipOn&&!['scope','all','board'].includes(view)&&!(view==='bench'&&!STACK.matches);$('#pip').style.display=p?'block':'none';$('#stage').classList.toggle('haspip',p);if(p)pg.drawImage(cvS,0,0);showVal()}
 if(t-tB>.25){tB=t;drawBoard();texB.needsUpdate=true;drawPC();texP.needsUpdate=true;drawDMM();texM.needsUpdate=true;sound();const s=step();if(s.pv&&document.activeElement!==$('#pr'))s.pv();if(s.ck&&!passed&&s.ck(S))s.pass()}
 const W=$('#stage').clientWidth,H=$('#stage').clientHeight;for(const P of Object.values(people)){P.g.getWorldPosition(v3);v3.y+=1.92;v3.project(cam);const ok=view==='all'&&v3.z<1&&Math.abs(v3.x)<.95&&v3.y<.8&&v3.y>-.8;P.tag.style.display=ok?'':'none';if(ok)P.tag.style.transform=`translate(${(v3.x+1)/2*W}px,${(1-v3.y)/2*H}px) translate(-50%,-50%)`}
 renderer.render(scene,cam)}
cfg();const ro=new ResizeObserver(resize);resize();show();go('all',true);frame();ro.observe($('#stage'));$('#load').remove();
window.LAB={T,cam,S,drawScope,buf,ctl,go,show,at(c,s){ci=c;si=s;show();go(view,true)}};
