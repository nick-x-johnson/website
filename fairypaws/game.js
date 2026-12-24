const $=id=>document.getElementById(id), canvas=$('view'),ctx=canvas.getContext('2d',{alpha:false})
const {sin,cos,atan2,PI,hypot,max,min,abs,floor,round,exp}=Math,T=2*PI
const clamp=(a,l,h)=>min(h,max(l,a)), mix=(a,b,t)=>a+(b-a)*t
const lands=[
 ['Blossom Grove','#62cbff','#ffefd9','#91da58','#ffdf9c','pink','mush',0,['Rosie','Minty','Violet']],
 ['Crystal Cove','#43cfff','#ebfff4','#55dbbc','#fff3c2','tree','crystal',98,['Pearl','Iris','Coral']],
 ['Honey Hollow','#ffad7b','#fff4bd','#edc847','#ffe1a4','tree','hive',-53,['Sunny','Bumble','Maple']],
 ['Candy Clouds','#db96f9','#fff1fa','#faa5d2','#fff0d9','pink','pop',35,['Sugar','Bonbon','Taffy']],
 ['Snowbell Vale','#76b5fa','#fff1ff','#d2f4ff','#a1d8ff','pine','snow',118,['Flurry','Belle','Frost']],
 ['Starlight Woods','#252070','#b585f7','#6453af','#c59aed','pink','moon',-64,['Nova','Luna','Twinkle']]
]
const colors=['#ff638e','#ffae55','#fff16b','#61eb9b','#5cceff','#a685ff']
const art={},imageURL=n=>'art/'+n+'.webp'
const names='pink tree bush hut mush pop crystal cake pine castle flower0 flower1 flower2 flower3 fairy0 fairy1 fairy2 fairy3 fairy4 fairy5'.split(' ')
names.push('hive','snow','moon',...Array.from({length:12},(_,i)=>'fairy'+(i+6)))
for(let i=0;i<4;i++)for(let j=0;j<9;j++)if(i!=2||j%8)names.push('cat'+i+'_'+j)
function load(n){return new Promise((resolve,reject)=>{const im=new Image();im.onload=resolve;im.onerror=reject;im.src=imageURL(n);art[n]=im})}
const tile=(w,h=w)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a}
let W,H,F,horizon,cx,cy,cz,co,si,cp,sp,ratio,pitch,dt,time=0,last=0,seed
let land=0,theme,items,decor,trees,followers,tex,ground,buffer,pixels,skyDust,objects,bag={friends:[],cakes:[],rest:[],land:0}
try{Object.assign(bag,JSON.parse(localStorage.getItem('fairy-paws-v1')))}catch{}
function save(){try{localStorage.setItem('fairy-paws-v1',JSON.stringify(bag))}catch{}}
const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const random=(a,b)=>mix(a,b,rnd()),pick=a=>a[floor(rnd()*a.length)]
const guy={x:0,z:7,y:0,a:0,walk:0},keys=new Set()
let yaw=0,goal=null,flying=false,alt=0,moving=false,face=0,boost=0,modal=false,particles=[],joy=[0,0],toastId,slant=0,atEdge=false
function resize(){
 ratio=min(devicePixelRatio||1,1.65,2000/innerWidth,1450/innerHeight)
 W=canvas.width=round(innerWidth*ratio);H=canvas.height=round(innerHeight*ratio)
 ground=tile(min(W,1200),min(H,820));buffer=ground.getContext('2d');pixels=buffer.createImageData(ground.width,ground.height)
}
resize();addEventListener('resize',resize)
function camera(){
 F=H*min(1.06,.49+.54*W/H)
 pitch=.239+min(guy.y*.067,.41)+slant
 cp=cos(pitch);sp=sin(pitch);co=cos(yaw);si=sin(yaw)
 const d=7.42+guy.y*.35+(W<H?1.24:0),angle=pitch+.147
 cx=guy.x+si*d*cos(angle);cy=.84+guy.y+sin(angle)*d;cz=guy.z+co*d*cos(angle)
 horizon=H/2-F*sp/cp
}
function project(x,y,z){
 const dx=x-cx,dz=z-cz,down=cy-y,depth=-dx*si-dz*co,dist=depth*cp+down*sp
 if(dist<.26)return null
 const f=F/dist
 return {x:W*.5+(dx*co-dz*si)*f,y:H*.5+(down*cp-depth*sp)*f,f,depth,dist}
}
function unproject(x,y,height=0){
 const u=(x-W*.5)/F,v=(y-H*.5)/F
 const dist=min(65,(cy-height)/max(.001,v*cp+sp)),front=dist*(cp-v*sp)
 return {x:cx+u*dist*co-front*si,z:cz-u*dist*si-front*co}
}
function path(z){return sin((z-7)*.41+land*.7)*1.68+sin((z-7)*.197)*1.62-1.68*sin(land*.7)}
function side(x){return -4+2.1*sin(.4*x+land)}
function bake(){
 const m=tile(2048),c=m.getContext('2d')
 c.scale(32,32);c.translate(32,32)
 c.fillStyle=theme[3];c.fillRect(-32,-32,64,64)
 function spot(x,z,w,h,col){c.fillStyle=col;c.beginPath();c.ellipse(x,z,w,h,0,0,T);c.fill()}
 function shadow(x,z,w,h,col){
  c.save();c.translate(x,z);c.scale(w,h)
  const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(1,'transparent');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 for(let j=0;j<6400;j++)spot(random(-29,29),random(-29,29),random(.12,1.3),random(.16,.95),pick(['#005f6911','#fffbd313','#3c8b4816','#fffe9b21']))
 for(let j=0;j<32000;j++)spot(random(-27,27),random(-27,27),random(.02,.121),random(.02,.09),pick(['#fffdd351','#00885b1c','#f4fdc044']))
 for(const other of [false,true]){
  c.beginPath()
  for(let i=-29;i<=29;i+=.14)other?c.lineTo(i,side(i)):c.lineTo(path(i),i)
  c.lineJoin='round'
  for(const [w,col] of [[4.12,'#ffe89547'],[3.62,theme[4]+'99'],[3.27,theme[4]]]){c.lineWidth=w*(other?.71:1);c.strokeStyle=col;c.stroke()}
 }
 for(let j=0;j<6900;j++){
  const z=random(-26,26),x=path(z)+random(-1.86,1.86)
  spot(x,z,random(.024,.129),random(.03,.114),pick(['#ffffec70','#cf742b22','#ffd78f77']))
 }
 for(let j=0;j<237;j++){
  let z=random(-22,22),x=path(z)+random(-1.4,1.4),w=random(.053,.25)
  spot(x,z,w,w*.7,'#f7ad7044');spot(x,z-.03,w,w*.64,'#ffffea89')
 }
 for(let a of decor){
  if(a.name.startsWith('flower'))continue
  let w=a.w*(a.big?.51:.43)
  shadow(a.x,a.z,w,w*.72,'#17304459')
  if(a.big)shadow(a.x+1,a.z+.64,w*1.33,w*.89,'#44367c38')
 }
 for(let a of items)spot(a.x,a.z,.664,.606,theme[4]+'66')
 tex=new Uint32Array(c.getImageData(0,0,2048,2048).data.buffer)
}
function floorLayer(){
 const w=ground.width,h=ground.height,bits=new Uint32Array(pixels.data.buffer),begin=clamp(floor(horizon*h/H),0,h)
 for(let j=begin;j<h;j++){
  let v=(j/h-.5)*H/F,dist=min(100,(cy)/max(.0001,v*cp+sp)),front=dist*(cp-v*sp),left=-W*.5/F*dist
  let x=32*(32+cx+left*co-front*si),z=32*(32+cz-left*si-front*co)
  let dx=dist*W/(F*w)*32*co,dz=-dist*W/(F*w)*32*si
  for(let i=0,k=j*w;i<w;i++,k++,x+=dx,z+=dz)bits[k]=tex[((z&2047)<<11)+(x&2047)]
 }
 buffer.putImageData(pixels,0,0,0,begin,w,h-begin)
 ctx.drawImage(ground,0,begin,w,h-begin,0,begin*H/h,W,(h-begin)*H/h)
 const g=ctx.createLinearGradient(0,horizon,0,horizon+F*.43*cy/3.65)
 g.addColorStop(0,theme[2]);g.addColorStop(.13,theme[2]);g.addColorStop(.32,theme[2]+'77');g.addColorStop(1,theme[2]+'00');ctx.fillStyle=g;ctx.fillRect(0,horizon-2,W,H-horizon+2)
 if(horizon>-.15*F){
  const fade=ctx.createLinearGradient(0,horizon-.069*F,0,horizon+.112*F)
  let hue=['#82d4bf','#8fe2ff','#ecb776','#ffb4de','#dbe4ff','#9d79d8'][land]
  fade.addColorStop(0,hue);fade.addColorStop(.46,hue);fade.addColorStop(1,hue+'00')
  for(let j=0;j<29;j++){
   let ang=j*2.4+yaw,x=W*.5+F*atan2(sin(ang),cos(ang))
   ellipse(x,horizon+.08*F,F*.268,F*(.118+.05*skyDust[j][0]),fade)
  }
 }
}
function count(arr,i,n){return arr.filter(a=>floor(a/n)==i).length}
function update(){
 $('cakeCount').textContent=bag.cakes.length;$('friendCount').textContent=bag.friends.length;$('landName').textContent=theme[0]
 followers=bag.friends.filter(a=>!bag.rest.includes(a)).map(id=>followers?.find(o=>o.id==id)||{id,x:guy.x,y:guy.y+1,z:guy.z})
 save()
}
function portal(i){
 previous=null;land=bag.land=i;theme=lands[i];seed=3861+i*533
 Object.assign(guy,{x:0,z:7,a:0});yaw=0;slant=0;goal=null;particles=[];followers=[];atEdge=false
 skyDust=Array.from({length:152},()=>[rnd(),rnd(),rnd()])
 decor=[];trees=[];items=[]
 function put(name,x,z,w,flip=false){
  let big=['pink','tree','pine','hut','pop','crystal','castle','snow','moon','hive'].includes(name)&&w>2
  const h=({pink:.422,tree:.422,bush:.145,hut:.355,mush:.353,castle:.416,crystal:.393,pop:.414,pine:.409,hive:.36,snow:.416,moon:.373})[name]||.344
  let ob={name,x,y:w*h,z,w,flip,big}
  decor.push(ob);if(big)trees.push(ob)
 }
 const tint=theme[7]
 for(let n of ['tree','pink','bush','castle','hut','mush','pine','crystal','pop']){
  let im=art[n],c=tile(im.width),q=c.getContext('2d')
  let rotation=tint
  if(land===5&&['tree','bush'].includes(n))rotation=116
  if(land===4&&['hut','mush','castle','pink'].includes(n))rotation=-61
  if(land===1&&n==='pink')rotation=-97
  if(land===2&&n==='pink')rotation=56
  if(land===4&&n==='pine'||land===3&&n==='pop'||land===1&&n==='crystal')rotation=0
  q.filter='hue-rotate('+rotation+'deg)'+(land===5?' brightness(.78) saturate(1.32)':land===4?' saturate(.6)':'')
  q.drawImage(im,0,0);art['@'+n]=c
  let distant=tile(im.width),dc=distant.getContext('2d')
  dc.drawImage(c,0,0);dc.globalCompositeOperation='source-atop'
  dc.fillStyle=theme[2]+(n==='castle'?'23':'51');dc.fillRect(0,0,c.width,c.height);art['~'+n]=distant
 }
 const first=land==0
 const spots=first?[[-2.45,4.85],[1,-1.7],[-8,-5],[9.5,-9],[1,-14]]:[[1.84,3.94],[path(-3),-3],[random(-12,-7),-6],[random(7,12),-5],[random(-5,5),-14]]
 const pals=first?[[3.18,3.67],[-5.8,-10.9],[8.9,-2.4]]:[[-3.04,3.3],[random(-10,-5),-11.3],[random(6,11),-11]]
 for(let j=0;j<5;j++)if(!bag.cakes.includes(i*5+j)){
  const [x,z]=spots[j];items.push({name:'cake',kind:'cake',id:i*5+j,x,z,y:.94,w:1.37})
 }
 for(let j=0;j<3;j++)if(!bag.friends.includes(i*3+j)){
  const [x,z]=pals[j],id=i*3+j;items.push({name:'fairy'+(id),kind:'pal',id,x,z,y:1.62,w:1.79})
 }
 const far=(x,z)=>[...pals,...spots].every(([u,v])=>hypot(x-u,z-v)>2.1)
 function tree(x,z,w,n){
  put(n||pick([theme[5],theme[5],'tree','pink']),x,z,w,rnd()<.5)
  for(let j=0;j<4;j++)put('bush',x+random(-1.9,1.9),z+random(.1,1.4),random(1.45,3.6))
 }
 put('castle',1.1,-24,11.7)
 for(let j=-5;j<=5;j++)put('bush',j*1.22,-22.6+sin(j)*.54,3+.81*cos(j*4.2))
 for(let j=0;j<66;j++){
  let a=j*2.4,r=random(19.6,27.5),x=sin(a)*r,z=cos(a)*r
  if(z<0&&abs(x)<6.6)continue
  put(land===4?'pine':pick([theme[5],'tree','pink']),x,z,random(5.4,12.1),j%2)
  put('bush',x,z+1,random(4,8))
 }
 for(let j=0;j<70;j++){
  let x=random(-17,17),z=random(-17,16)
  if(abs(x)<7||abs(z-side(x))<2||!far(x,z)||trees.some(o=>hypot(x-o.x,z-o.z)<4.75))continue
  tree(x,z,random(5,9.8))
 }
 for(let [x,z,w,n] of [[-6.6,4,8.1,'pink'],[6.74,3,8.35,'tree'],[-6,-4.4,7.3,'tree'],[6.3,-6.4,8,'pink'],[-7.3,-14,8.9,'pink'],[7.66,-15,9.4,'tree']])tree(x,z,w,land===4?'pine':n)
 put('hut',-4.25,-.93,3.86);put(land?theme[6]:'hut',5.1,-3,3.03,true)
 for(let k of [-1,1]){
  put(theme[6],k*4.34,5.92,land===0?1.98:2.25,k<0)
  put('mush',k*3.63,6.26,.95)
  put('bush',k*4.74,7.54,2.67)
  put('bush',k*3.79,8.88,2.96)
  for(let j=0;j<36;j++){
   let x=k*random(2.11,5.78),z=random(5.18,9.7)
   if(z>8.7&&abs(x)<2.57)continue
   put('flower'+floor(rnd()*4),x,z,random(.32,1.038),rnd()<.5)
  }
 }
 for(let j=0;j<620;j++){
  let x=random(-18,18),z=random(-17,17)
  if(abs(x-path(z))<1.81||abs(z-side(x))<1.36||abs(x)<5&&z>3)continue
  if(j<57&&far(x,z)&&(z<2.1||abs(x)>7.2))put(theme[6],x,z,random(.7,2.64))
  else if(j<140&&far(x,z))put('bush',x,z,random(1.07,2.85))
  else put('flower'+floor(rnd()*4),x,z,random(.4,1.1),rnd()<.5)
 }
 for(let j=0;j<116;j++){
  let z=random(-16,5.36),x=path(z)+pick([1,-1])*random(1.81,2.55)
  put('flower'+(j%4),x,z,random(.26,.67))
 }
 bake();update();camera()
}

function ellipse(x,y,w,h,c,a=0){
 ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,T);ctx.fill()
}
function sparkle(x,y,r,c){
 ctx.fillStyle=c;ctx.beginPath()
 ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+r*.13,y-r*.1,x+r*.8,y)
 ctx.quadraticCurveTo(x+r*.13,y+r*.1,x,y+r);ctx.quadraticCurveTo(x-r*.13,y+r*.1,x-r*.8,y)
 ctx.quadraticCurveTo(x-r*.13,y-r*.1,x,y-r);ctx.fill()
}
function glow(x,y,r,col){
 const g=ctx.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
 ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
}
function sky(){
 const top=horizon+.02*F,g=ctx.createLinearGradient(0,min(-.03*F,top-.3*F),0,top)
 g.addColorStop(0,theme[1]);g.addColorStop(1,theme[2]);ctx.fillStyle=g;ctx.fillRect(0,0,W,H)
 if(top<0)return
 let shift=atan2(sin(yaw),cos(yaw))
 const X=W*.5+F*shift
 if(land===5||land===4){
  for(let [u,v,r] of skyDust)sparkle((u*W+X+10*W)%W,v*top,r*4,'#fff')
  glow(X+.195*F,top-.165*F,.127*F,'#fffeeeba')
  ellipse(X+.195*F,top-.165*F,.052*F,.052*F,'#fffdee')
 }else{
  ctx.save();ctx.globalAlpha=.74
  for(let i=0;i<6;i++){
   ctx.strokeStyle=colors[i];ctx.lineWidth=F*.0095
   ctx.beginPath();ctx.arc(X+.086*F,top+.137*F,(.315-.009*i)*F,PI,T);ctx.stroke()
  }ctx.restore()
 }
 for(let j=0;j<17;j++){
  let [u,v,r]=skyDust[j],x=W*.5+F*atan2(sin(j*2.4+yaw+.005*time),cos(j*2.4+yaw+.005*time)),y=top-F*(.05+.155*v)
  let w=F*(.036+r*.071)
  if(x<-w*2||x>W+w*2)continue
  for(let k=-2;k<=2;k++)ellipse(x+k*.48*w,y-w*(2-abs(k))*.11,w*.65,w*(.54-.13*abs(k)),land==5?'#d4adff33':'#fffdf5ad')
 }
 for(let j=0;j<36;j++){
  let x=W*.5+F*atan2(sin(j*2.4+yaw),cos(j*2.4+yaw)),[u,v,r]=skyDust[j]
  ellipse(x,top+.04*F,F*(.09+v*.14),F*(.09+.101*r),land===5?'#9f7ae1':land===4?'#dbe4ff':j<18?'#acb5ef':'#7fd1da')
 }
}
function wings(x,y,w,a,color){
 ctx.save();ctx.translate(x,y);ctx.scale(w*(.83+.17*sin(a)),w)
 for(let k of [-1,1]){
  ctx.save();ctx.scale(k,1);ctx.rotate(.124*cos(a))
  for(let j=0;j<2;j++){
   ctx.save()
   if(j){ctx.rotate(.939);ctx.scale(.73,.71)}
   let g=ctx.createLinearGradient(.095,.045,.626,-.65)
   g.addColorStop(0,color);g.addColorStop(.56,'#b5faff');g.addColorStop(1,'#fffafd')
   ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(.12,-.4,.642,-.78,.75,-.62);ctx.bezierCurveTo(.884,-.378,.472,.032,0,0)
   ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='white';ctx.lineWidth=.022;ctx.stroke()
   ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(.483,-.248,.65,-.526);ctx.stroke()
   ellipse(.65,-.345,.044,.046,'white');ellipse(.543,-.23,.028,.028,'white')
   ctx.restore()
  }ctx.restore()
 }ctx.restore()
}
function shadow(o){
 const p=project(o.x,0,o.z)
 if(!p||p.depth<.8)return
 let r=p.f*o.w*(o.kind==='cat'?.235:.241),h=r*min(.98,cy/p.dist)
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(r,h)
 const g=ctx.createRadialGradient(0,0,0,0,0,1.16)
 g.addColorStop(0,o.kind==='cat'?'#5d37529e':'#48294560');g.addColorStop(.67,'#70234539');g.addColorStop(1,'#76245c00')
 ctx.globalAlpha=o.kind==='cat'?1/(1+guy.y*.55):.76
 ellipse(0,0,1.16,1.16,g);ctx.restore()
}
function drawObject(o){
 const {x,y,f,dist,depth}=o.p,w=o.w*f,r=w/2
 if(o.a<.02)return
 ctx.save();ctx.globalAlpha=o.a
 if(o.kind==='star'){glow(x,y,w,o.col+'88');sparkle(x,y,r,o.col);ctx.restore();return}
 let name=o.name
 if(o.kind==='cat'){
  const rel=atan2(sin(guy.a-yaw),cos(guy.a-yaw)),idx=round(abs(rel)*8/PI)
  let pose=flying?3:moving?[1,0,2,0][floor(guy.walk*9)%4]:0
  if(pose==2&&idx%8==0)pose=1
  name='cat'+pose+'_'+idx;o.flip=rel<0
  if(flying){
   glow(x,y,w*.71,'#fff3a780')
   wings(x,y+w*.04,w*.811,time*12,'#ff79d4')
  }
 }else if(o.kind==='pal'||o.kind==='follow'){
  glow(x,y,w*.773,'#ffefaacf')
  wings(x,y+w*.046,w*.61,time*14+o.id,'#ff90e3')
 }else if(o.kind==='cake'){
  glow(x,y,w*.72,'#ffffa4ef')
  glow(x,y,w*.49,'#fffad2e1')
 }
 ctx.save();ctx.translate(x,y)
 if(o.flip)ctx.scale(-1,1)
 if(o.kind==='cat'&&flying)ctx.rotate(.08*sin(time*3))
 let im=(o.p.depth>20&&art['~'+name])||art['@'+name]||art[name]
 ctx.drawImage(im,-r,-r,w,w)
 ctx.restore()
 if(o.kind==='cake'||o.kind==='pal'||flying&&o.kind==='cat'){
  for(let i=0;i<8;i++){
   let t=i*2.4+time*.62,rad=r*(.81+i%3*.211),u=x+cos(t)*rad,v=y+sin(t)*rad
   let size=w*(.022+.035*(.5+.5*sin(i*9+time*5)))
   glow(u,v,size*2,'#fff473f4');sparkle(u,v,size,i%2?'#fffa9c':'white')
  }
 }
 ctx.restore()
}
let scenery,previous
function draw(){
 camera();objects=[]
 // Cache the distant, stationary part of the view when the camera is still.
 const pose=[cx,cy,cz,yaw,pitch,W,H,land]
 const rebuild=!previous||previous.some((v,i)=>Math.abs(v-pose[i])>.0005)
 if(rebuild){
  sky();floorLayer()
  previous=pose
 }else ctx.drawImage(scenery,0,0)
 function add(o){
  const p=project(o.x,o.y,o.z)
  if(!p||p.depth<.56||o.kind==='star'&&p.dist<2.75)return
  const r=o.w*p.f*.53
  if(p.x+r<0||p.x-r>W||p.y+r<0||p.y-r>H)return
  o.p=p;o.a=clamp((58-p.depth)/9,.24,1)
  if(!o.kind){
   if(o.name==='castle')o.a=.96
   else if(p.depth>20)o.a*=clamp(1-(p.depth-20)*.004,.9,1)
   if(o.big||o.name==='bush'||o.name==='mush'){
    const d=(guy.x-o.x)*si+(guy.z-o.z)*co
    if(d<.55){
     let dx=abs(p.x-W*.5)
     let fade=(dx-r*.54)/max(1,r*.46)
     if(p.y+r>H*.47&&p.y-r<H*.78)o.a*=clamp(fade,.09,1)
    }
   }
   o.a*=clamp((p.depth-.9)/1.3,0,1)
  }
  objects.push(o)
 }
 for(let o of decor){
  if(rebuild||!o.distant)add(o)
 }
 if(rebuild){
  objects.sort((a,b)=>b.p.dist-a.p.dist)
  for(let o of decor)o.distant=false
  // Keep the near trees in the depth-sorted list with the kitten and the fairies.
  let cut=0
  while(cut<objects.length&&objects[cut].p.dist>26){
   let o=objects[cut++];o.distant=true;drawObject(o)
  }
  objects.splice(0,cut)
  if(!scenery||scenery.width!==W||scenery.height!==H)scenery=tile(W,H)
  scenery.getContext('2d').drawImage(canvas,0,0)
 }
 for(let o of items){
  o.y=(o.kind==='pal'?1.677:.941)+.13*sin(time*2.18+o.id)
  shadow(o);add(o)
 }
 let cat={x:guy.x,y:guy.y+.82+(flying?.11*sin(time*3):moving?.068*abs(sin(guy.walk*14)):.018*sin(time*2.4)),z:guy.z,w:2.52,kind:'cat'}
 shadow(cat);add(cat)
 for(let o of followers)add({...o,kind:'follow',name:'fairy'+o.id,w:followers.length>6?.84:1.01})
 for(let j=0;j<100;j++){
  let [u,v,r]=skyDust[j],x=(u-.5)*29+guy.x*.28+.36*sin(time*.8+j),z=(v-.5)*29+guy.z*.28
  add({x,z,y:.39+((r*8+time*.18)%7),kind:'star',w:(.045+.077*(1+sin(time*2+j)))*(.42+v),col:j%2?'#fffa92':'#ffffff'})
 }
 for(let o of particles)add(o)
 if(goal){
  const p=project(goal.x,.04,goal.z)
  if(p){ctx.strokeStyle='#fffcf5';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(p.x,p.y,p.f*.48,p.f*.48*cy/p.dist,0,0,T);ctx.stroke()}
 }
 objects.sort((a,b)=>b.p.dist-a.p.dist)
 for(let o of objects)drawObject(o)
}

function show(s,ms=2600){
 clearTimeout(toastId);$('toast').textContent=s;$('toast').style.opacity=1
 toastId=setTimeout(()=>$('toast').style.opacity=0,ms)
}
function burst(x,y,z,n=32){
 for(let i=0;i<n;i++){
  const a=random(0,T),b=random(.4,2.9),life=random(.55,1.25)
  particles.push({kind:'star',x,y,z,dx:sin(a)*b,dy:random(.3,3.4),dz:cos(a)*b,life,w:.27,col:pick([...colors,'#fffabe','#ffffff'])})
 }
}
function toggle(){
 flying=!flying;alt=flying?3.1:0
 $('flyLabel').textContent=flying?'Land':'Fly';$('updown').hidden=!flying
 burst(guy.x,guy.y+1,guy.z,54)
 if(flying)show('Fairy kitten! Use ⌃ and ⌄ to change height.')
 hideHint()
}
function hideHint(){$('hint').style.opacity=0}
function take(o){
 if(o.kind==='cake'){
  bag.cakes.push(o.id);boost=12
  show(bag.cakes.length===30?'All 30 cupcakes! Rainbow magic lasts forever!':count(bag.cakes,land,5)===5?'All five cupcakes! Pick a new land on the map.':'Rainbow magic! You can zoom for 12 seconds.')
 }else{
  bag.friends.push(o.id)
  show(theme[8][o.id%3]+' is your friend!'+(bag.friends.length===18?' You met all 18!':''))
 }
 items.splice(items.indexOf(o),1);update();burst(guy.x,guy.y+1,guy.z)
 if(!items.length)show('All friends and cupcakes found here! Try the map.',3600)
 if(bag.friends.length+bag.cakes.length===48){burst(guy.x,guy.y+2,guy.z,150);show('All 18 friends and 30 cupcakes! You’re a Fairyland star!',5500)}
}
function pressed(...a){return a.some(k=>keys.has(k))?1:0}
function tick(){
 time+=dt;boost-=dt
 const magic=boost>0||bag.cakes.length===30
 yaw+=(pressed('KeyE')-pressed('KeyQ'))*dt*1.82
 if(flying)alt=clamp(alt+dt*4*(pressed('up','KeyR','PageUp')-pressed('down','KeyF','PageDown')),.86,8.6)
 guy.y=mix(guy.y,alt,1-exp(-dt*3.9))
 if(guy.y<.001)guy.y=0;else if(abs(alt-guy.y)<.001)guy.y=alt
 let u=joy[0]+pressed('ArrowRight','KeyD')-pressed('ArrowLeft','KeyA'),v=joy[1]+pressed('ArrowDown','KeyS')-pressed('ArrowUp','KeyW')
 let x=u*co+v*si,z=-u*si+v*co,speed=(flying?6.2:4.22)*(magic?1.39:1)
 if(u||v){goal=null;hideHint()}
 if(goal){
  x=goal.x-guy.x;z=goal.z-guy.z
  let gap=hypot(x,z)
  if(gap<.105){goal=null;x=z=0}else speed=min(speed,gap/dt)
 }
 let len=hypot(x,z);moving=len>.01
 if(moving){
  face=atan2(x,z);let step=speed*dt/(goal?len:max(1,len))
  guy.walk+=dt;guy.x+=x*step;guy.z+=z*step
  let r=hypot(guy.x,guy.z)
  if(r>18){
   guy.x*=18/r;guy.z*=18/r;goal=null
   if(!atEdge)show('Forest edge! Turn around or choose another Fairyland.')
   atEdge=true
  }else if(r<17)atEdge=false
  if(magic||flying){
   for(let j=0;j<(magic?3:1);j++)particles.push({kind:'star',x:guy.x+random(-.31,.31),y:guy.y+random(.29,.71),z:guy.z,dx:0,dz:0,dy:.29,life:.78,w:.19,col:magic?colors[floor(time*15+j)%6]:'#fff0a5'})
  }
 }else face=yaw
 let da=face-guy.a;guy.a+=atan2(sin(da),cos(da))*(1-exp(-dt*(moving?17:4)))
 for(let o of [...items])if(hypot(o.x-guy.x,o.z-guy.z)<1.28)take(o)
 particles=particles.filter(o=>(o.life-=dt)>0)
 for(let o of particles){o.x+=o.dx*dt;o.y+=o.dy*dt;o.z+=o.dz*dt;o.w=min(o.w,o.life*.42)}
 followers.forEach((o,j)=>{
  let k=j%2?1:-1,b=floor(j/2),side=k*(1.51+b%3*1.04),back=.27-floor(b/3)*1.15
  let t=1-exp(-dt*(moving?3.8:2.7))
  o.x=mix(o.x,guy.x+side*co+back*si+.144*sin(time+j),t)
  o.z=mix(o.z,guy.z-side*si+back*co+.17*cos(time+j),t)
  o.y=mix(o.y,guy.y+1.1+.35*(b%3)+.76*floor(b/3)+.19*cos(time*3+j),t)
 })
}
function frame(now){
 dt=clamp((now-last)/1000,.001,.098);last=now
 if(!modal){tick();draw()}
 requestAnimationFrame(frame)
}
function close(){modal=false;$('veil').hidden=true;document.activeElement?.blur()}
function dialog(title,html){
 keys.clear();joy=[0,0];modal=true;$('veil').hidden=false;$('title').textContent=title;$('inside').innerHTML=html;$('inside').scrollTop=0;$('close').focus()
}
$('close').onclick=close;$('veil').onclick=e=>{if(e.target===$('veil'))close()}
function go(i){close();portal(i);show(theme[0]+' • '+count(bag.friends,i,3)+'/3 friends')}
function map(){
 dialog('Six Fairylands','<p>Choose a land to visit. Your friends come too!</p><div class="grid">'+lands.map(([name,a,b,c,d,tree,special,hue],i)=>`<button data-i="${i}" class="card ${i===land?'now':''}"><div class="scene" style="background:linear-gradient(${a},${b} 74%,${c} 75%)"><img src="${imageURL(tree)}" style="filter:hue-rotate(${i===4?0:hue}deg)"><img src="${imageURL(special)}"></div><b>${name}</b><small>${count(bag.friends,i,3)}/3 friends</small><small>${count(bag.cakes,i,5)}/5 cupcakes</small></button>`).join('')+'</div>')
 document.querySelectorAll('[data-i]').forEach(el=>el.onclick=()=>go(+el.dataset.i))
}
function guide(o){
 if(!o)return
 close();goal={x:o.x,z:o.z};hideHint();yaw=atan2(guy.x-o.x,guy.z-o.z);show(o.kind==='cake'?'Off to a magic cupcake!':'Let’s say hello!')
}
function book(){
 
 dialog('Friendship book','<p>Tap a fairy to find them. Friends can follow you or rest in your book.</p>'+lands.map((l,i)=>'<h2>'+l[0]+'</h2><div class="grid buddies">'+l[8].map((n,j)=>{
  const id=3*i+j,met=bag.friends.includes(id)
  return `<button data-f="${id}" class="card fairy ${met?'joined':''}"><img src="${imageURL('fairy'+id)}"><b>${n}</b><small>${met?bag.rest.includes(id)?'Resting':'Following':'Find me'}</small></button>`
 }).join('')+'</div>').join(''))
 document.querySelectorAll('[data-f]').forEach(el=>el.onclick=()=>{
  let id=+el.dataset.f,i=floor(id/3)
  if(!bag.friends.includes(id)){if(land!==i)go(i);guide(items.find(o=>o.kind==='pal'&&o.id===id))}
  else{let y=$('inside').scrollTop;bag.rest=bag.rest.includes(id)?bag.rest.filter(n=>n!==id):[...bag.rest,id];update();book();$('inside').scrollTop=y}
 })
}
function sweets(){
 let left=items.filter(o=>o.kind==='cake').sort((a,b)=>hypot(guy.x-a.x,guy.z-a.z)-hypot(guy.x-b.x,guy.z-b.z))
 dialog('Magical cupcakes',`<img class="illustration" src="art/cake.webp"><p>${count(bag.cakes,land,5)} of 5 found in ${theme[0]}</p><p>Each cupcake gives you rainbow speed for 12 seconds. Collect all 30 to keep it forever!</p><button class="action" id="find">${left.length?'Find a cupcake':'Visit another land'}</button>`)
 $('find').onclick=()=>left.length?guide(left[0]):map()
}
function help(){
 dialog('Fairy Paws',`<img src="art/cat0_0.webp" class="illustration"><p>Make friends with all 18 fairies and find 30 magical cupcakes across six Fairylands.</p><div class="guide"><b>Move</b><span>Tap the ground, drag the joystick or use WASD or the arrow keys.</span><b>Look</b><span>Drag the forest or press Q and E to turn.</span><b>Fly</b><span>Tap Fly or press Space to grow wings. Use the height buttons or R and F to rise or dip. Tap Land to walk again.</span><b>Explore</b><span>Walk up to a fairy or fly over a cupcake. Open the heart book to find friends, or tap the map to travel.</span></div><button class="action" id="resume">Let’s play</button>`)
 $('resume').onclick=close
}
$('book').onclick=$('friends').onclick=book;$('map').onclick=$('place').onclick=map;$('cakes').onclick=sweets;$('help').onclick=help
$('fly').onclick=()=>{toggle();$('fly').blur()}
addEventListener('keydown',e=>{
 if(e.code==='Escape'){close();return}
 if(modal)return
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','PageUp','PageDown'].includes(e.code))e.preventDefault()
 if(e.repeat)return
 keys.add(e.code);if(e.code==='Space')toggle();if(e.code==='KeyM')map();if(e.code==='KeyB')book()
})
addEventListener('keyup',e=>keys.delete(e.code))
let drag=null
canvas.onpointerdown=e=>{drag={id:e.pointerId,x:e.clientX,y:e.clientY,a:yaw,b:slant,m:false};canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(hypot(dx,dy)>6)drag.m=true
 if(drag.m){
  hideHint();yaw=drag.a+dx*4/innerWidth;slant=clamp(drag.b-dy*1.2/innerHeight,-.105,.31)
 }
}
canvas.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 if(!drag.m){
  hideHint()
  let x=e.clientX*ratio,y=e.clientY*ratio
  let hit=items.filter(o=>objects.includes(o)&&hypot(o.p.x-x,o.p.y-y)<max(o.p.f*o.w*.55,23*ratio)).sort((a,b)=>a.p.dist-b.p.dist)[0]
  goal=hit?{x:hit.x,z:hit.z}:unproject(x,y)
  let r=hypot(goal.x,goal.z)
  if(r>18){goal.x*=18/r;goal.z*=18/r}
 }
 drag=null
}
canvas.onpointercancel=()=>drag=null
const stick=$('stick')
function steer(e){
 let b=stick.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2,d=max(b.width*.26,hypot(dx,dy))
 joy=[dx/d,dy/d];$('knob').style.transform='translate('+joy[0]*54+'%,'+joy[1]*54+'%)'
}
function release(){joy=[0,0];$('knob').style.transform=''}
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);steer(e)}
stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))steer(e)}
stick.onlostpointercapture=release
for(let k of ['up','down']){
 $(k).onpointerdown=e=>{$(k).setPointerCapture(e.pointerId);keys.add(k);alt=clamp(alt+(k==='up'?.42:-.42),.86,8.6)}
 $(k).onlostpointercapture=()=>keys.delete(k)
}
addEventListener('blur',()=>{release();keys.clear();drag=null})
Promise.all(names.map(load)).then(()=>{portal(bag.land);draw();$('loading').hidden=true;requestAnimationFrame(frame)}).catch(e=>{$('loading').innerHTML='<small>Fairyland couldn’t load. Please refresh to try again.</small>';console.error(e)})

