const $=q=>document.querySelector(q),screenCanvas=$('#game'),ctx=screenCanvas.getContext('2d',{alpha:false})
await Promise.all([document.fonts.load('36px Quest'),document.fonts.load('20px Soft')])
const {PI,sin,cos,hypot,abs,max,min,floor,atan2,sqrt}=Math,TAU=2*PI,clamp=(x,a,b)=>max(a,min(b,x)),mix=(x,y,t)=>x+(y-x)*t
let seed=7291
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
let c=ctx,W,H,F,horizon,depth,eye=3.58,zoom=1,t=0
let x=0,z=0,yaw=0,facing=PI-1.05,C=1,S=0,stride=0,speed=0,jump=0,vy=0,car=null,cab=null,mode='',wallet=25,gun=-1,goal=0,near=null,hits=0,shot=0,held=0,arrival=false
let targets=[],bullets=[],puffs=[],queue=[],world=[],coins=[],owned=new Set()
const ink='#203730',cream='#fff5cf',yellow='#ffd144',orange='#ff8d32',sky='#51dadd'
const places=[['Fern City',0,57],['Forest trail',0,0],['Blaster shop',-8.5,80],['Car hire',8.5,80],['Forest potty',-4.4,4],['City potty',10,64],['Target range',0,79]]
const guns=[['Bubble gun',8,'#40e5f1',.45],['Star blaster',14,'#ffbe32',.24],['Berry popper',20,'#fe548b',.12]]
places.push(['Coral Bay',31,64],['Airfield',23,20],['Rocket pad',23,45])
places.push(['Kiwi Pizza',-17,79],['Car dealership',-26,79],['Fern Cottage',-36,79],['Sky Hangar',17.3,79],['Mountain pass',-40,66],['Bike shop',26,79])
const stationYaw=i=>i===7?PI/2:0,stationAction=['Rent a speedboat','Rent a plane','Board rocket']
let trip='',alt=0,level=0,bank=0,colour=orange,boost=0,wasWet=false,transition='',phase=0
let spaceX=0,travel=0,cruising=false,planet=0,bodies=[],gems=[],rings=[],origin=2
const swimming=()=>!trip&&!cab&&!mode&&x>=34
const tourNames=['Coral Bay','Kiwi Airfield','Rocket pad'],worlds=['Mars','Frost','Earth']
function travelMenu(){
if(trip==='hike')return peakMenu()
if(trip==="drone")return droneMenu()
if(cab||transition)return
if(trip==='space'){
modal('Pick a planet','<p>Fly to a planet, then tap Land.</p>')
worlds.forEach((n,i)=>opt(n,i===2?'Home':'Explore',()=>{close();flyTo(i)}))
return
}
if(trip==='surface'){
modal(worlds[planet],'<p>Jump around in low gravity and collect crystals. Your rocket is ready when you are.</p>')
opt('Launch rocket','',()=>{close();launch(planet)});opt('Fly home','Earth',()=>{close();flyTo(2);travel=0;trip='space'})
return
}
modal('Explore','<p>Choose a place to visit. The trip is free!</p>')
const art=[
'<path fill="#ffe36b" d="M0 30h64L51 47H12Z"/><path fill="#fff" d="M6 30L21 16H42L55 30Z"/><path fill="#187e99" d="M14 28L23 19H39L46 28Z"/><path fill="#88efff" d="M0 42q8-8 16 0t16 0 16 0 16 0v8H0Z"/>',
'<path fill="#fff" d="M29 9Q32-2 35 9L37 22L62 35V41L36 33L35 45L44 50V54L32 52L20 54V50L29 45L28 33L2 41V35L27 22Z"/><path fill="#ffc936" d="M28 16Q32 12 36 16V22H28Z"/>',
'<g transform="rotate(32 32 28)"><path fill="#ff745c" d="M22 28Q8 37 12 52L27 44H37L52 52Q55 37 42 28Z"/><path fill="#ffc838" d="M26 43L32 56L38 43Z"/><path fill="#fff" d="M23 44Q15 17 32 1Q49 17 41 44Z"/><circle fill="#28bcdc" cx="32" cy="23" r="7"/></g>']
opt('🚲 Bike shop','Buy a bike',()=>visit(15))
opt('🏔️ Summit Park','Climb mountains',peakMenu)
opt('🚁 Sky Hangar','Buy aircraft',()=>visit(13))
tourNames.forEach((n,i)=>opt('<svg viewBox="0 0 64 56">'+art[i]+'</svg><span><b>'+n+'</b><small>'+['Swim or rent a speedboat','Rent a plane and fly','Launch and land on planets'][i]+'</small></span>','',()=>visit(i+7),'tripcard '+['sea','air','orbit'][i]))
for(let i of [10,11,12])opt(places[i][0],['Eat & work','Buy a car',life.home?'Home':'For sale'][i-10],()=>visit(i))
opt('Forest trail','Home',()=>visit(1));opt('Fern City','Shops',()=>visit(0))
}
function visit(i){
close();if(mode)outside()
activeCraft=-1;rope=null;trip=transition='';cab=car=null;goal=i;x=places[i][1];z=places[i][2];yaw=stationYaw(i);eye=3.58;zoom=i>=10?1.42:1;facing=yaw+PI-.86
jump=vy=speed=boost=bank=0;wasWet=false;puffs=[];sound(540,.24,850)
toast(i===7?'Walk into the water to swim!':i===8?'Rent a plane to fly through the rings':i===9?'Your rocket is ready!':places[i][0])
}
function stationMenu(i){
if(i===9){
modal('Ready for space?','<p>Climb aboard the Kiwi rocket. Choose a planet in space, fly to it and land. You can always fly back to Earth.</p>')
opt('Launch rocket','Free',()=>{close();launch(2)},'cta');return
}
const sea=i===7,price=sea?4:6
modal(sea?'Speedboat hire':'Plane hire','<p>★ '+wallet+' coins • '+(sea?'Steer left and right. Push up to speed ahead or down to reverse. Tap Turbo for a burst of speed.':'Fly through the gold rings! Steer left and right. Push up for speed and down to slow down. Tap Height to fly higher or lower.')+'</p>')
if(!sea&&life.fleet.length)opt('My aircraft','Fly free',myFleet)
;['Sunset','Lagoon','Mango'].forEach((n,j)=>opt('<span style="color:'+paints[j]+'">●</span> '+n,'★ '+price,()=>{
if(wallet<price){toast('Collect more coins on the trail');close();return}
activeCraft=-1;close();money(-price);colour=paints[j];trip=sea?'boat':'plane';yaw=stationYaw(i);x=sea?38:23;z=sea?64:19;alt=0;level=0;bank=jump=vy=boost=speed=0
rings=sea?[[51,64],[73,64],[92,56],[92,32],[72,18],[46,23],[42,44]]:[[23,49],[23,74],[55,77],[81,53],[91,19],[63,-4],[25,-4],[-10,8],[-14,46]]
rings=rings.map(([X,Z])=>({X,Z,ready:0}))
sound(180,.67,660);toast(sea?'Steer through the rings!':'Steer left and right to fly through rings!')
}))
}
function tripAction(){
if(trip==='hike')return hikeAction()
if(activeCraft>=0&&trip==='plane'){visit(13);toast('Landed! Find your aircraft in My fleet.');return}
if(trip==='drone')return recall()
if(trip==='boat')visit(7)
else if(trip==='plane')visit(8)
else if(trip==='surface')launch(planet)
else if(trip==='space'){
if(travel>=1)startTransition('down')
else if(cruising){cruising=false;travel=0;spaceX=0}
else travelMenu()
}
}
function power(){
if(trip==='drone'){level=(level+1)%3;toast(['Cruise • 14 m','High • 27 m','Low • 6 m'][level])}
if(trip==='plane'){level=(level+1)%3;toast(['Cruising • 16 m','High • 30 m','Low • 10 m'][level]);sound(290,.24,620)}
if(trip==='boat'){boost=t+2;sound(201,.43,567)}
if(trip==='space'){if(travel>=1)tripAction();else if(!cruising)flyTo(planet);else boost=t+2}
}
function tripStep(dt){
if(trip==="drone")return droneStep(dt)
if(transition){
phase+=dt
if(phase>=2.6){
let up=transition==='up';transition=''
if(up){trip='space';spaceX=travel=0;planet=origin===0?1:0;cruising=false;toast('Tap a planet to fly there!')}
else if(planet===2)visit(9)
else land()
}
return
}
let u=clamp(jx+key('KeyD','ArrowRight','KeyE')-key('KeyA','ArrowLeft','KeyQ'),-1,1),v=clamp(jz+key('KeyW','ArrowUp')-key('KeyS','ArrowDown'),-1,1)
if(trip==='space'){
if(!cruising){
spaceX=clamp(spaceX+u*dt*12,-11,11)
planet=spaceX<-4?0:spaceX>4?2:1
if(v>.3)flyTo(planet)
}else{
spaceX=mix(spaceX,(planet-1)*9,min(1,dt*5))
travel=clamp(travel+dt*(boost>t?.91:.32+v*.16),0,1)
}
return
}
let sea=trip==='boat'
if(pilotingHeli()){
 yaw+=dt*2*(key('KeyE')-key('KeyQ'))
 u=clamp(jx+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),-1,1)
 alt=mix(alt,[16,30,10][level],dt*2)
 let d=dt*aircraft[activeCraft].speed/max(1,hypot(u,v))
 x=clamp(x+d*(cos(yaw)*u+sin(yaw)*v),-48,119)
 z=clamp(z+d*(cos(yaw)*v-sin(yaw)*u),-16,100)
 bank=mix(bank,u,dt*5)
}else{
bank=mix(bank,u,min(1,dt*4));yaw+=bank*dt*(sea?2.4:1.57)
if(!sea)alt=mix(alt,[16,30,10][level],min(1,dt*1.55))
speed=mix(speed,sea?(boost>t?26:v*15+abs(u)*3):(10+v*9)*(activeCraft<0?1:aircraft[activeCraft].speed/19),min(1,dt*3))
x+=sin(yaw)*speed*dt;z+=cos(yaw)*speed*dt
let left=sea?36:-36,right=sea?111:126,low=sea?-8:-26,high=sea?86:105
if(x>right||x<left){x=clamp(x,left+.25,right-.25);yaw=-yaw}
if(z>high||z<low){z=clamp(z,low+.25,high-.25);yaw=PI-yaw}
}
for(let r of rings)if(t>=r.ready&&hypot(x-r.X,z-r.Z)<(sea?2.7:4.6)&&(sea||abs(alt-16)<4.8)){
r.ready=t+18;money(3);toast('Through the ring! +3 coins')
}
}
function tripHud(){
if(trip==='hike')return hikeHud()
if(trip==="drone")return droneHud()
let space=trip==='space',surf=trip==='surface',sea=trip==='boat',done=space&&travel>=1
$('#actions').hidden=pad.hidden=!!transition;$('#keys').hidden=true;$('#use').hidden=!!transition;$('#nav').hidden=false
$('#nav').ariaLabel=space?'Pick a planet':'Travel menu'
$('#ride').hidden=!transition;$('#ride').textContent=transition==='up'?'Blast off!':'Landing on '+worlds[planet]
$('#place').textContent=space?(transition==='up'?'Kiwi rocket':worlds[planet]):surf?worlds[planet]:sea?'Coral Bay':activeCraft>=0?aircraft[activeCraft].name:'Kiwi Air'
$('#meters').textContent=space?(transition?'Flight':done?'In orbit':cruising?Math.round(100*travel)+'%':'Planets'):surf?gems.filter(g=>g.found).length+' / '+gems.length+' gems':sea?Math.round(abs(speed)*3.6)+' km/h':Math.round(alt)+' m'
$('#use').textContent=space?(done?'Land on '+worlds[planet]:cruising?'Change course':'Choose planet'):surf?'Launch rocket':sea?'Return boat':activeCraft>=0?'Land at hangar':'Land at airfield'
$('#jumpicon').style.display=surf?'':'none'
$('#actionName').textContent=space?(done?'Land':cruising?'Boost':'Fly'):surf?'Jump':sea?'Turbo':'Height'
}

function resize(){
W=innerWidth;H=innerHeight;let d=min(2,devicePixelRatio,2050/max(W,H));screenCanvas.width=W*d;screenCanvas.height=H*d;ctx.setTransform(d,0,0,d,0,0);ctx.lineCap=ctx.lineJoin='round'
F=H*clamp(.53+.323*W/H,.667,1.04)
}
resize();addEventListener('resize',resize)
function fill(col,s,w){if(col){c.fillStyle=col;c.fill()}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function oval(x,y,w,h,col,angle=0,s,l){c.beginPath();c.ellipse(x,y,w,h,angle,0,TAU);fill(col,s,l)}
function rect(x,y,w,h,r,col,s,l){c.beginPath();c.roundRect(x,y,w,h,r);fill(col,s,l)}
function poly(p,col,s,w){c.beginPath();for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();fill(col,s,w)}
function line(x,y,u,v,col,w){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);fill(null,col,w)}
function paint(x,y,k,fn,a=0){c.save();c.translate(x,y);c.scale(k,k);c.rotate(a);fn();c.restore()}
function tones(g,cols){cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g}
function grad(y,h,...cols){return tones(c.createLinearGradient(0,y,0,y+h),cols)}
function shine(x,y,r,col=cream){poly([x,y-r,x+r*.2,y-r*.2,x+r*.8,y,x+r*.2,y+r*.2,x,y+r,x-r*.2,y+r*.2,x-r*.8,y,x-r*.2,y-r*.2],col)}
function label(x,y,s,r,col,out){
c.textAlign='center';c.textBaseline='middle';c.font=r+'px Quest'
if(out){c.strokeStyle=out;c.lineWidth=r*.135;c.strokeText(s,x,y)}
c.fillStyle=col;c.fillText(s,x,y)
}
function cache(w,h,k,fn){
let el=document.createElement('canvas'),old=c;el.width=w*k;el.height=h*k;c=el.getContext('2d');c.lineJoin=c.lineCap='round';c.translate(el.width/2,el.height);c.scale(k,k);fn();c=old
return ()=>c.drawImage(el,-w/2,-h,w,h)
}
function P(X,Y,Z){
let dx=X-x,dz=Z-z,d=depth+dx*S+dz*C,k=F/max(d,.15)
return {x:W*.5+(dx*C-dz*S)*k,y:horizon+(eye-Y)*k,d,k}
}
function face(pts,col){
let p=pts.map(v=>P(...v)),a=[]
for(let i=0;i<p.length;i++){
let A=p[i],j=(i+1)%p.length,B=p[j]
if(A.d>1)a.push(A.x,A.y)
if((A.d>1)!=(B.d>1)){
let f=(1-A.d)/(B.d-A.d),q=P(...pts[i].map((v,m)=>mix(v,pts[j][m],f)));a.push(q.x,q.y)
}}
if(a.length>4)poly(a,col)
}
function tile(X,Z,w,l,col){face([[X,0,Z],[X+w,0,Z],[X+w,0,Z+l],[X,0,Z+l]],col)}
function add(X,Z,w,fn,bias=0,hide=false){
let p=P(X,0,Z)
if(p.d<1.1||p.d>(flyingHigh()?165:72)||p.x< -w*p.k||p.x>W+w*p.k)return
if(hide&&!flyingHigh()&&p.d<depth+.01&&abs(p.x-W/2)<p.k*(w*.55+.6))return
queue.push([p.d+bias,()=>paint(p.x,p.y,p.k,fn)])
}
function shade(w,h=.31){oval(0,0,w,w*h,'#142e3150')}
function path(Z){return Z>50?0:1.54*sin(Z*.14)*sin(Z*.0616)}
const bark=['#39482e','#60412a','#815032','#ad7042','#df9950']
function tree(id){
let lean=(rand()-.5)*1.3
return cache(11,11,57,()=>{
let trunk=tones(c.createLinearGradient(-.7,0,.64,0),bark)
for(let j of [-1,1])line(lean*.5,-3.6,j*1.95,-6.39,bark[1],.31)
poly([-1.26,0,-.61,-.88,-.42+lean,-8,.45+lean,-8,.55,-.91,1.24,0],trunk)
for(let i=0;i<22;i++){
let u=rand()-.5,v=-rand()*5.35
line(u+lean*(-v/8),v,u*.82+lean*(-v+1.29)/8,v-1.29,i%3?'#40201d47':'#ffbe7745',.03+rand()*.065)}
for(let i=0;i<22;i++){
let X=(rand()-.5)*5.65+lean*.6,Y=-5.37-rand()*2.95,R=1.1+rand()*.77
let g=grad(Y-R,R*2,['#96cf32','#aedf3f','#74c745'][id%3],'#3e9b42','#176344','#115041')
oval(X,Y,R,R*.93,g)
for(let j=0;j<22;j++){
let a=rand()*TAU,r=rand()*.97
oval(X+cos(a)*R*r,Y+sin(a)*R*r*.89,.22,.083,j%3?'#d7ff6e49':'#193e3852',a)
}}
for(let i=0;i<10;i++)oval(rand()*2.05-1,-.09-rand()*.24,.33,.23,grad(-.57,.6,'#94ce3f','#205f38'))
})}
function fern(i){return cache(3,2,115,()=>{
for(let j=-3;j<=3;j++){
let a=j*.41+.13*rand(),l=1.15+rand()*.61,co=['#76be36','#43ab60','#5eda81','#acdc42'][(i+j+4)%4]
paint(0,0,l,()=>{
line(0,0,0,-.94,co,.022)
for(let n=0;n<8;n++)for(let u of [-1,1])oval(u*(.104-.008*n),-.21-n*.096,.169-.011*n,.046,co,-u*.52)
},a)
}})}
const trees=Array.from({length:6},(_,i)=>tree(i)),ferns=[0,1,2,3].map(fern)
function mushroom(){
shade(.38)
rect(-.091,-.57,.182,.57,.072,'#ffdda2');oval(0,-.55,.34,.238,grad(-.79,.48,'#ffaf5a','#ff5943','#b0282e'));oval(-.11,-.67,.07,.045,cream);oval(.125,-.559,.056,.045,cream)
}
function wood(){
shade(.87);rect(-.12,-2.68,.24,2.68,.04,'#784024')
poly([-1.33,-2.77,.86,-2.77,1.32,-2.19,.86,-1.64,-1.33,-1.64],grad(-2.77,1.15,'#cc8641','#91461e'),'#63361d',.079)
line(-1.31,-2.182,1.23,-2.182,'#702f1a',.035)
line(-1.24,-2.71,.83,-2.71,'#efad64',.05)
label(-.25,-2.137,'CITY',.57,'#fff6cb','#773a1b')
poly([.43,-2.25,.795,-2.6,1.15,-2.25,.891,-2.25,.891,-1.888,.69,-1.888,.69,-2.25],yellow)
for(let Y of [-2.5,-1.89])oval(-1.15,Y,.05,.05,'#693a24')
}
function loo(){
shade(1.34);rect(-1.09,-2.94,2.18,2.94,.12,'#226d68')
rect(-.895,-2.65,1.79,2.64,.06,'#45aba0')
for(let j=-2;j<=2;j++)line(j*.329,-2.52,j*.329,-.08,'#238884',.029)
rect(-.6,-2.27,1.2,.76,.12,cream);label(0,-1.87,'WC',.53,'#255952')
oval(.64,-1.07,.11,.11,gold)
poly([-1.31,-2.81,0,-3.47,1.31,-2.81],orange,'#864221',.096)
}
const gold=yellow
function prop(X,Z,r,fn,w,hide=true){world.push([X,Z,w*r,()=>paint(0,0,r,fn),0,hide])}
for(let j of [-1,1]){
for(let i=-3;i<17;i++){
let Z=i*3.85+rand()*.68,X=path(Z)+j*(4.96+rand()*2.05)
if(Z<54&&!(j<0&&abs(Z-6)<2.8))prop(X,Z,.83+rand()*.44,trees[(i+9)%6],3.1)
for(let k=0;k<2;k++)prop(j*(10+rand()*6),Z,1+rand()*.45,trees[(i+k+12)%6],3.5)
}
for(let i=0;i<68;i++){
let Z=rand()*66-12,X=path(Z)+j*(3.25+rand()*4.36)
if(j<0&&abs(Z-6)<2)continue
prop(X,Z,.38+rand()*.58,ferns[i%4],1.48)
}
for(let i=0;i<30;i++){
let Z=rand()*55,X=path(Z)+j*(2.97+rand()*1.92)
prop(X,Z,.56+rand()*.69,mushroom,.39)
}
}
prop(3.68,4.68,1.03,wood,1.48)
for(let i of [4,5])prop(places[i][1],places[i][2]+2,1,loo,1.36)
for(let i=0;i<18;i++){let Z=4+4.1*i;coins.push({X:path(Z)+.68*sin(i*.78),Z,ready:0})}
const groundBits=Array.from({length:1200},()=>[rand()*22-11,rand()*68-12,rand(),rand()])
function scenery(){
if(night())nightSky()
else rect(0,0,W,H,0,grad(0,horizon+H*.18,'#51c1eb','#bceefe','#ffefba'))
for(let i=0;i<19;i++){
let U=((i/19+yaw/TAU)%1+1)%1*W,V=horizon+sin(i*234)*H*.085
oval(U,V,F*.185,F*.12,night()?'#2a4166':'#7cc8ab')
}
let a=P(0,0,99)
if(a.d>1&&!flyingHigh())for(let i=-11;i<=4;i++){
let p=P(i*4,0,99),k=p.k,h=8+12*(.5+.5*cos(i*43)),cl=['#97bcd1','#74a6c5','#649bb2'][abs(i)%3]
rect(p.x-k*2.04,p.y-h*k,4.12*k,h*k,1,cl)
rect(p.x-k,p.y-(h+1)*k,2*k,2*k,1,cl)
for(let j=0;j<4;j++)rect(p.x-k*1.44,p.y-(h-1-j*1.7)*k,2.88*k,k*.59,1,night()?'#ffdd84':'#ceebea')
}
if(flyingHigh()){
rect(0,horizon,W,H,0,grad(horizon,H,'#56badf','#148bc7','#056fa8'))
tile(-55,-13,89,108,'#8aca53')
}else rect(0,horizon+F*.045,W,H,0,grad(horizon,H*.8,'#99c95c','#77bc43','#3f9b45'))
for(let i=-7;i<28;i++){
let Z=i*2,U=path(Z),V=path(Z+2)
for(let [w,col] of [[3.08,'#b5bf4c'],[2.75,'#dfaa55'],[2.54,'#f4cd83']])face([[U-w,0,Z],[U+w,0,Z],[V+w,0,Z+2],[V-w,0,Z+2]],col)
}
for(let [X,Z,r,v] of groundBits){
let p=P(X,0,Z)
if(p.d<2||p.y>H+30||p.x<-40||p.x>W+40)continue
let lane=abs(X-path(Z))<2.6
if(lane&&r<.73)continue
oval(p.x,p.y,p.k*(.045+v*.135),p.k*(.018+r*.022),lane?(v>.5?'#d7a564':'#ffe9aa'):v>.6?'#b1d944':'#52953f')
if(!lane&&v>.86)oval(p.x,p.y-p.k*.086,.045*p.k,.081*p.k,r>.5?'#fff8ce':'#ffdc38',.23)
}
for(let j=0;j<20;j++){
let Z=j*3.2-8
for(let k of [-1,1]){
let p=P(path(Z)+k*3.8,0,Z)
if(p.d>2)oval(p.x,p.y,3.22*p.k,.83*p.k,'#214a4023')
}}
}

function bird(bikeAngle){
let seated=typeof bikeAngle==='number'
if(!seated&&!swimming())shade(.87-jump*.14)
let a=seated?PI-bikeAngle:PI-facing+yaw,s=sin(a),b=cos(a),q=sin(stride)*speed
if(!seated)c.translate(0,-jump)
if(!seated)for(let j of [-1,1]){
let u=.268*j*b-.146*s+j*q*.22*s,v=-.087-.25*max(j*q,0)-jump*.056
line(u,-.58,u,v,'#af5825',.115)
for(let k=-1;k<=1;k++)line(u,v,u+s*.236+.092*k,v+.028+.04*b,'#ef9236',.065)
}
c.translate(0,-.064*abs(q)+.021*sin(t*3.28))
let fur=grad(-1.83,1.68,'#d8a057','#936131','#633e26','#462d24')
oval(-s*.14,-.914,.847,.774,fur)
for(let j=0;j<70;j++){
let h=(j%10)/10*1.96-1,w=sin(j*316.16)*.75
if(h*h+w*w>.76)continue
oval(w-.14*s,-.871+.717*h,.021,.091,j%2?'#ffdf883b':'#29171144',w*-.44)
}
if(b>0)oval(s*.515,-.83,.62*sqrt(b),.592,grad(-1.43,1.29,'#ffeec1','#d89653'))
wearShirt(s,b)
if(b<.46){
let X=-.53*s
rect(X-.558,-1.284,1.116,.957,.25,'#1b453e','#55311c',.056)
rect(X-.509,-1.219,1.018,.845,.18,'#318779')
rect(X-.548,-1.274,1.096,.49,.185,'#53ad93','#194f44',.04)
rect(X-.091,-.974,.182,.264,.04,yellow);rect(X-.381,-.661,.762,.24,.044,'#22665b')
}
oval(0,-1.404,.718,.22,scarves[life.scarf][0])
oval(0,-1.452,.755,.188,scarves[life.scarf][1])
poly([-.255*s,-1.395,-.88*s-.22,-1.212+sin(t*6)*.06,-.89*s-.037,-1.474,-.23*s,-1.54],scarves[life.scarf][0])
if(b>0)poly([.6*s-.37*b,-1.326,.62*s+.34*b,-1.322,.59*s,-.958], scarves[life.scarf][1])
c.translate(.24*s,-1.921)
oval(0,0,.703,.683,grad(-.686,1.437,'#dda357','#976036','#724126'))
for(let j=-1;j<=1;j++){
c.beginPath();c.moveTo(-.22+j*.12,-.55);c.quadraticCurveTo(-.26+j*.12,-.7,j*.19-.14,-.872+abs(j)*.076);c.quadraticCurveTo(j*.12+.132,-.75,.14+j*.14,-.53);fill('#d69951')
}
for(let j of [-1,1]){
let v=a+j*.82,m=cos(v),u=.61*sin(v)
if(m<=0)continue
oval(u,-.046,.294*min(1,m*2),.321,'#dfa360')
let blink=min(1,.06+abs(t%3.84-3.68)*12)
oval(u,-.068,.159*min(1,m*2),.203*blink,'#231b1b')
if(blink>.6){oval(u-.041,-.148,.052,.053,'white');oval(u+.063,-.038,.022,.022,'#ffe3aa')}
oval(u,.195,.107,.043,'#fb9772')
}
if(b>-.39){
let base=s*.556,end=base+s*1.024,h=.32+max(0,b)*.45
c.beginPath();c.moveTo(base-.149,.056);c.quadraticCurveTo(base,.028,end,h-.03);c.quadraticCurveTo(end+.032,h+.038,end-.053,h+.048);c.quadraticCurveTo(base,.326,base-.125,.181);fill('#bd5d1b')
c.beginPath();c.moveTo(base-.131,.063);c.quadraticCurveTo(base+.087,-.027,end,h);c.quadraticCurveTo(base+.116,.199,base-.118,.188);fill(grad(.04,h,'#ffdb77','#f28d23'))
oval(base,.119,.145,.101,'#ffbf4d');oval(base+.055,.101,.025,.018,'#a85e28')
}
if(trip!=='surface'||previewing)wearHat(s,b)
if(gun>=0&&mode==='range')paint(.84,1.13,.58,()=>blaster(guns[gun][2]))
}
function blaster(col){
rect(-.43,.04,.32,.546,.07,'#344458');rect(-.64,-.245,1.19,.494,.119,col,'#243944',.047)
rect(.424,-.29,.31,.577,.08,orange);rect(-.55,-.371,.536,.194,.071,'#356477');oval(-.158,0,.145,.145,cream)
}
function vehicle(col,taxi=false,angle=0){
if(abs(sin(angle))>.6){
c.save();c.scale(Math.sign(sin(angle)),1)
shade(2.06)
rect(-1.37,-1.88,2.4,1.32,.44,col,'#162b3e',.035)
rect(-1.23,-1.75,2.11,.82,.25,grad(-1.75,.84,'#125274','#69d8e3'))
oval(.42,-1.26,.33,.34,'#ad7743');oval(.57,-1.34,.06,.068,ink)
poly([.684,-1.3,1,-1.18,.651,-1.22],yellow)
rect(-.27,-1.8,.12,.95,0,col)
rect(-1.8,-1.15,3.6,.86,.3,col)
rect(1.48,-1,.32,.21,.1,cream);rect(-1.79,-1,.24,.21,.1,'#f84636')
for(let j of [-1,1]){oval(j*1.09,-.418,.425,.425,'#222c3e');oval(j*1.09,-.418,.215,.215,'#afc7c7')}
rect(-.5,-.87,.95,.36,.05,cream);label(-.025,-.69,'KIWI',.26,ink)
c.restore();return
}
shade(1.74)
for(let j of [-1,1])rect(j*.97-.197,-.715,.401,.715,.115,'#212738')
rect(-1.09,-1.95,2.18,1.75,.47,col,'#162b3e',.035)
rect(-.966,-1.769,1.932,.87,.266,grad(-1.77,.88,'#125274','#69d8e3'))
oval(0,-1.168,.346,.359,'#ad7743')
rect(-1.29,-1.105,2.58,.885,.217,col)
for(let j of [-1,1])rect(j*.869-.256,-.89,.512,.231,.079,cos(angle)<0?'#fff7a3':'#ec453b',cream,.023)
rect(-1.22,-.411,2.44,.15,.053,'#314351')
rect(-.415,-.836,.83,.382,.033,cream)
label(0,-.642,taxi?'TAXI':'KIWI',.254,ink)
if(taxi){rect(-.493,-2.24,.986,.362,.065,yellow);label(0,-2.04,'TAXI',.282,ink)}
}
const shops=[
{id:'shop',name:'POP GUNS',X:-8.5,col:'#ff5e4b',dark:'#b43236',wall:'#ffcb88'},
{id:'range',name:'TARGETS',X:0,col:'#9178ee',dark:'#52399b',wall:'#bbbeef'},
{id:'garage',name:'RENTALS',X:8.5,col:'#1cbead',dark:'#1d6d7b',wall:'#91dfdc'},
{id:'pizza',name:'KIWI PIZZA',X:-17,col:'#e9472c',dark:'#972536',wall:'#ffd78a',height:5.45},
{id:'dealer',name:'KIWI CARS',X:-26,col:'#2877bf',dark:'#1a3968',wall:'#78c8ef',height:5.45},
{id:'home',name:'FERN COTTAGE',X:-36,col:'#239372',dark:'#185146',wall:'#ffd980',height:5.4},
{id:'hangar',name:'SKY HANGAR',X:17.3,col:'#4757bb',dark:'#232d67',wall:'#96d6f2',height:5.45},
{id:'bikes',name:'BAY BIKES',X:26,col:'#09958d',dark:'#104b58',wall:'#ffda8b',height:5.45}]
function bull(X,Y,r){
for(let i=5;i;i--)oval(X,Y,i*r/5,i*r/5,i%2?'#eb4c3e':cream)
}
function building(s){
let X=s.X,p=P(X,0,84.4)
if(p.d<2||p.x<-10*p.k||p.x>W+10*p.k||p.d<depth&&abs(p.x-W/2)<4.2*p.k)return
queue.push([p.d+abs(X-x+depth*S)*.001,()=>{
let B=(u,y,w,h,col)=>face([[X+u,y,82],[X+u+w,y,82],[X+u+w,y+h,82],[X+u,y+h,82]],col)
let side=X+3.93*Math.sign(x-depth*S-X),height=s.height||(s.X===0?9.17:11.65)
face([[side,0,82],[side,height,82],[side,height,88],[side,0,88]],s.dark)
B(-3.93,0,7.86,height,s.wall)
if(s.height)roof(s,B,height)
else for(let j=0;j<3;j++)for(let k=-1;k<=1;k++){
if(j==2&&!s.X)continue
let u=k*2.37-1,y=5.34+j*2.13
B(u,y,2,1.62,cream);B(u+.111,y+.12,1.778,1.398,'#407fa6')
B(u+.116,y+.66,1.77,.856,night()?'#ffdc7b':'#74b8d0');B(u+.951,y,.094,1.55,cream)
}
B(-4,height-.2,8,.27,s.dark);B(-4,3.41,8,1.51,s.col)
B(-4,3.37,8,.154,s.dark);B(-4,4.93,8,.125,cream)
B(-1.15,0,2.3,3.35,s.dark);B(-1.003,0,2,3.172,'#1a3943')
for(let j=0;j<3;j++)B(-.98,j*.18,1.96,.05,yellow)
for(let j of [-1,1]){
let u=2.51*j-1.07
B(u,.46,2.14,2.52,cream);B(u+.099,.57,1.932,2.291,'#255369')
B(u+.1,.58,1.93,.25,s.col)
let a=P(X+2.51*j,1.81,82)
if(a.d>1)paint(a.x,a.y,a.k*.74,()=>{
if(s.id==='bikes')paint(0,.8,.72,()=>drawBike(j<0?0:1))
if(s.id==='hangar')paint(0,.72,j>0?.26:.38,()=>j>0?plane(orange):chopper('#44dece'))
if(s.id==='pizza')pizzaPie(0,0,1.05,j>0)
if(s.id==='dealer')paint(0,.84,.58,()=>showCar(j<0?3:4,PI/2))
if(s.id==='home'){rect(-1.25,-1.42,2.5,2.57,.05,'#ffe8a5');rect(-.08,-1.42,.16,2.57,0,s.dark);rect(-1.25,-.38,2.5,.15,0,s.dark)}
if(s.id==='shop')blaster(j<0?sky:yellow)
if(s.id==='garage'){c.scale(.707,.707);c.translate(0,1);vehicle(j<0?orange:sky)}
if(s.id==='range')bull(0,0,.92)
})
}
let m=P(X,4.185,82)
if(m.d>1)label(m.x,m.y,s.name,m.k*min(1.027,10.6/s.name.length),cream,s.dark)
}])
}
function town(){
add(-41,69,2.45,()=>{signpost('SUMMITS','#35577b');poly([-1.68,-2.88,0,-4.48,1.68,-2.88],'#576489');poly([-.9,-3.62,0,-4.48,.86,-3.62,.26,-3.77,-.05,-3.4,-.42,-3.78],cream)},0,true)
tile(-44,55,66,42,'#d4c4a8');tile(-4,55,8,32,'#536776');tile(-44,62,66,8,'#536776')
for(let j of [-1,1]){
tile(j*3.78,55,.12,27,cream)
for(let i=0;i<8;i++)tile(-3.1+i*.831,71,.461,1.76,cream)
for(let i=0;i<4;i++)tile(j*(6+i*3),66,1.45,.12,yellow)
}
for(let i=0;i<10;i++)if(i<3||i>6)tile(-.07,55+2.65*i,.14,1.47,yellow)
westSide();for(let s of shops)building(s)
for(let j of [-1])for(let i=0;i<4;i++){
let X=j*(48+2*sin(i)),Z=58+7*i
add(X,Z,3.55,()=>{
let h=9+cos(i*7)*3
rect(-3.4,-h,6.8,h,.1,['#5794aa','#d68077','#eeaf57','#7185af'][i])
for(let u=-2;u<=2;u++)for(let k=1;k<h-1;k+=1.5)rect(u*1.22-.42,-k-1,.89,1,.05,k>6?'#a4dcef':'#275170')
},0,true)
}
for(let j of [-1,1]){
add(12*j,59,1.6,()=>vehicle(j<0?'#ff6a55':'#36c5af'),0,true)
for(let Z of [57,73])add(j*5,Z,.7,()=>{if(night())glow(0,-3.6,2.5);shade(.41);rect(-.082,-3.5,.164,3.5,.08,ink);oval(0,-3.6,.326,.386,'#fff5ab');rect(-.392,-4.03,.784,.155,.069,'#28536a')},0,true)
}
}
function room(){
let s=shops.find(q=>q.id===mode),isLoo=mode==='loo'
rect(0,0,W,H,0,grad(0,H,'#6da3b1','#dfe9db'))
for(let i=-8;i<8;i++)for(let j=-6;j<9;j++)tile(i,j,1,1,(i+j)%2?'#efcf97':'#e5c08c')
for(let j=0;j<4;j++){
let a=j*PI/2,u=sin(a),v=cos(a),L=j===2?5:8
if((x-depth*S)*u+(z-depth*C)*v>L)continue
let A=(i,y)=>[u*L+v*i,y,v*L-u*i]
for(let i=-8;i<8;i++){
face([A(i,0),A(i+1,0),A(i+1,9),A(i,9)],i%2?s?.wall||'#9bdec7':'#fff1cc')
face([A(i,0),A(i+1,0),A(i+1,.31),A(i,.31)],s?.dark||ink)
}}
add(0,7.89,6,()=>{rect(-4.62,-6.24,9.24,1.39,.22,s?.dark||ink);label(0,-5.51,s?.name||'POTTY',.93,cream)})
if(s?.height)return newRoom(s)
if(isLoo){
add(0,4,1.6,()=>{
shade(1.53);rect(-1.02,-2.76,2.04,1.43,.23,'#effff7','#92c1ca',.072)
rect(-.33,-2.61,.66,.165,.047,'#80c4d3')
rect(-.72,-1.33,1.44,1.34,.33,'#fff9ed')
oval(0,-1.43,1.264,.617,'#cae5ed');oval(0,-1.61,1.26,.57,'white');oval(0,-1.609,.94,.399,'#7dd4e7')
if(pooped){for(let j=0;j<4;j++)oval(.058*sin(j*4),-1.62-j*.19,.592-j*.117,.24,'#905022');for(let j of [-1,1])oval(.16*j,-1.93,.05,.065,'#44221c');shine(.55,-2.5,.19,yellow)}
})
}else if(mode==='range'){
for(let n of targets)add(n.x,6.65,1.3,()=>{rect(-.08,-n.y,.16,n.y,.05,'#815449');bull(0,-n.y,.821);oval(0,-n.y,.12,.12,yellow)})
for(let b of bullets)add(b.x,b.z,1,()=>{oval(0,-b.y,.138,.138,b.col);shine(0,-b.y,.11)})
}else for(let i=0;i<3;i++)add((i-1)*3.49,5.42,1.75,()=>{
rect(-1.53,-1.29,3.06,1.31,.133,s.dark);rect(-1.56,-1.35,3.12,.18,.08,cream)
label(0,-.601,mode==='garage'?carNames[i]:guns[i][0],.378,cream)
if(mode==='garage')paint(0,-1.33,.952,()=>vehicle(paints[i]))
else paint(0,-2.32+.13*sin(t*3+i),1.45,()=>blaster(guns[i][2]))
})
}

let sitting=0,pooped=false,muted=false,audio,timer,paused=false,keys=new Set(),jx=0,jz=0,joyId=null,drag=null,saved,ownedCar=-1,rideCount=0,carAngle=0
const carNames=['Cherry','Lagoon','Sunshine'],paints=['#fc5644','#31c8c6','#ffbc2a'],veil=$('#veil'),section=$('section'),pad=$('#pad'),nub=$('#nub')
function sound(f,d=.175,end=f,delay=0){
if(muted||!window.AudioContext)return
audio??=new AudioContext();audio.resume()
let o=audio.createOscillator(),g=audio.createGain(),a=audio.currentTime+delay
o.frequency.value=f;o.frequency.exponentialRampToValueAtTime(end,a+d)
g.gain.setValueAtTime(.001,a);g.gain.exponentialRampToValueAtTime(.081,a+.012);g.gain.exponentialRampToValueAtTime(.0001,a+d)
o.connect(g).connect(audio.destination);o.start(a);o.stop(a+d)
}
function toast(msg){
clearTimeout(timer);$('#toast').textContent=msg;$('#toast').hidden=false
timer=setTimeout(()=>$('#toast').hidden=true,2300)
}
function money(k){wallet+=k;saveLife();$('#money').textContent=wallet;sound(660);sound(960,.19,960,.09)}
function release(){firing=false;keys.clear();joyId=drag=null;jx=jz=0;nub.style.transform=''}
function close(){previewing=false;paused=false;veil.hidden=true;release()}
function modal(title,html,phone=false){
previewing=false;release();paused=true;$('article').scrollTop=0;veil.hidden=false;$('#toast').hidden=true;$('article').classList.toggle('mobile',phone)
$('#title').textContent=title;section.innerHTML=html;section.scrollTop=0;$('#close').focus()
}
function opt(name,detail,cb,kind='option'){
let b=document.createElement('button');b.className=kind;b.innerHTML=name+(detail?'<small>'+detail+'</small>':'');b.onclick=cb;section.append(b);return b
}
function phone(){
if(trip==='hike')return hikingPhone()
if(cab||transition)return
if(trip){travelMenu();return}
modal('Kiwi Mobile','<p>★ '+wallet+' coins &nbsp; • &nbsp; '+(mode?mode==='loo'?'Rest stop':'Indoors':swimming()?'Coral Bay':x>17?'Sunset Coast':z>=55?'Fern City':'Fern Forest')+'</p>',true)
let menu=document.createElement('div');menu.className='apps';section.append(menu)
for(let [icon,name,fn] of [['🏔️','Mountains',peakMenu],['🚁','My fleet',myFleet],['💬','Friends',friendBook],['🎮','Drone',droneMenu],['💼','Jobs',jobs],['🍕','Order food',foodMenu],['⛅','Weather',weatherMenu],['🧢','Outfit',outfits],['🏡','House',houseMenu],['🚲','My bikes',bikeGarage],['🏎️','My cars',garageMenu],['🏪','Car dealer',()=>visit(11)],['🍽️','Pizzeria',()=>visit(10)],['🚕','Call taxi',()=>destinations(true)],['🚗','Rent a car',rent],['🌊','Ocean',()=>visit(7)],['✈️','Airfield',()=>visit(8)],['🚀','Rocket',()=>visit(9)],['🗺️','Map',()=>destinations(false)],['🎯','Blasters',store],['🚽','Find potty',()=>guide((mode?saved.z:z)<37?4:5)],['📖','Guide',help]]){
let b=opt('<i>'+icon+'</i>'+name,'',fn);menu.append(b)
}
}
function help(){
modal('How to play','<p>Follow the golden coins to Fern City. Walk up to any marked door and tap the button to go inside.</p><p>Move with the joystick or WASD. Drag to look around. Q and E turn the view. Space jumps, F interacts and P opens the phone.</p><p>Try Jobs on your phone for paid work. Fly the drone with the joystick, drag to turn and tap Height to climb or descend. Tap Recall to return.</p><p>Order snacks or drinks, change the weather or dress up. Visit Kiwi Pizza, Kiwi Cars and Fern Cottage via Explore. Purchases save in this browser.</p><p>Visit Bay Bikes next to Sky Hangar. Buy a bike, pedal with the joystick or WASD, and tap Hop or press Space to jump. Use My bikes to ride again.</p><p>Visit Sky Hangar for aircraft. Helicopters hover when you let go. Drag to turn. Use My fleet to fly again.</p><p>Talk to animals with F or the Talk button. Visit Mountains to climb, or drive a Trail 4x4. Use Climb at the ropes and reach the flags for coins.</p><p>Use the phone for taxis, rental cars and directions. Tap the top destination to change it.</p><p>Buy a blaster and hit the moving targets in the range. You earn coins for every hit!</p><p>Tap Explore to visit the beach, airfield or launch pad. Walk into the water to swim. Rent a speedboat or plane, then steer with the joystick or arrow keys. Space boosts or changes altitude. F returns your rental.</p><p>Board the rocket and launch. Tap a planet to fly there, then tap Land and go exploring. Tap Launch to come home via Earth.</p>')
opt('Let’s go','',close,'cta')
}
function destinations(taxi){
modal(taxi?'Call a taxi':'Where to?','<p>'+(taxi?'Pick a stop for a free ride.':'Pick a destination to face it and track the distance.')+'</p>',true)
;[15,13,14,10,11,12,7,8,9,0,1,2,3,4,5,6].forEach(i=>{let [n,X,Z]=places[i];opt(n,Math.round(hypot(X-(mode?saved.x:x),Z-(mode?saved.z:z)))+' m',()=>taxi?callCab(i):guide(i))})
}
function guide(i){
close();if(mode)outside()
goal=i;let [n,X,Z]=places[i];yaw=atan2(X-x,Z-z);toast(n+' • Follow the marker')
}
function callCab(i){
close();if(mode)outside();car=null;trip="";jump=vy=0
let [n,X,Z]=places[i];goal=i;cab={i,X,Z,start:t,x,z,n,trip:max(2,hypot(X-x,Z-z)/12)}
sound(465,.3,530);toast('Taxi arriving!')
}
function taxiStep(){
let q=cab,dt=t-q.start
if(dt<1.5)return
let u=clamp((dt-1.5)/q.trip,0,1),m=u*u*(3-2*u)
x=mix(q.x,q.X,m);z=mix(q.z,q.Z,m);yaw=atan2(q.X-q.x,q.Z-q.z)
if(u===1){cab=null;rideCount++;yaw=q.i>=7?stationYaw(q.i):0;if(q.i>=10)zoom=1.42;facing=PI-.71;release();toast('Arrived at '+q.n);sound(860)}
}
function rent(){
if(swimming()){close();toast('Swim to the beach to rent a car');return}
modal('Rent a car','<p>5 coins per rental • Drive as long as you like. Use the joystick or movement keys to steer. Get out at any time.</p>')
carNames.forEach((n,i)=>opt('<span style="color:'+paints[i]+'">●</span> '+n,'★ 5',()=>{
if(wallet<5){close();toast('Collect more trail coins first');return}
close();if(mode)outside();money(-5);car=i;carAngle=yaw;jump=vy=0;toast('Your car is ready!');sound(120,.5,390)
}))
if(car!==null)opt(cycling()?'Park bike':car>2?'Park car':'Return car','',()=>{car=null;jump=vy=0;close()})
}
function store(){
modal('Pop Guns','<p>★ '+wallet+' coins • Choose a toy blaster to use in the target range. Unlimited shots.</p>')
guns.forEach(([n,price,col],i)=>opt('<span style="color:'+col+'">●</span> '+n,owned.has(i)?gun===i?'Equipped':'Equip':'★ '+price,()=>{
if(!owned.has(i)&&wallet<price){close();toast('Find coins on the trail');return}
if(!owned.has(i)){money(-price);owned.add(i)}
gun=i;saveLife();close();toast(n+' equipped!');goal=6;sound(270,.2,670)
}))
if(mode!=='range')opt('Find target range','',()=>guide(6))
}
function enter(id){
saved={x,z,yaw,eye,zoom};mode=id;x=id==='loo'?-1.96:0;z=id==='loo'?.5:-2.54;yaw=0;facing=id==='loo'?1.3:.39;eye=3.58;zoom=id==='loo'?1:1.22;jump=vy=0;release();pooped=false;sitting=0
if(id==='dealer'||id==='hangar'||id==='pizza'||id==='bikes'){x=id==='pizza'||id==='bikes'?-2.1:0;eye=4.5;zoom=1.36}
if(id==='range'){
targets=[-1,0,1].map((k,i)=>({x:k*3.57,y:2.85,i,base:k*3.57}));bullets=[];hits=0;held=0
toast(gun<0?'Pick a blaster to start':'Tap the targets or hold Fire!')
}
sound(520,.28,940)
}
function outside(){mode='';({x,z,yaw,eye,zoom}=saved);facing=yaw+PI;jump=vy=held=0;release();if(z>76)z=78;else x+=x>0?-1.68:1.68}
function toilet(){
pooped=!pooped
if(pooped){
x=0;z=3.77;yaw=0;eye=3.58;zoom=1.23;facing=PI-.89;speed=0;jump=1.38;vy=0;sitting=.83;release();sound(160,.28,63);toast('Plop! Now flush.')
}
else{sitting=0;x=-1.96;z=1;facing=1.33;jump=vy=0;zoom=1;sound(890,.49,87);toast('All clean!');spray(0,1.6,4,sky)}
}
function spray(X,Y,Z,color){for(let j=0;j<18;j++)puffs.push({X,Y,Z,dx:rand()*4-2,dz:rand()*4-2,dy:rand()*3.7,k:.7,color:j%2?color:cream})}
function shoot(n){
if(gun<0){store();return}
if(t<shot)return
n=n||targets[held++%3];shot=t+guns[gun][3];sound(650,.146,126)
bullets.push({x,y:1.29,z,end:n,col:guns[gun][2]})
}
function rangeStep(dt){
targets.forEach(n=>{n.y=3.23+.58*sin(t*1.8+n.i*3);n.x=n.base+.557*cos(t*2+n.i)})
for(let b of bullets){
let n=b.end,u=min(1,dt*20/(6.65-b.z))
b.x=mix(b.x,n.x,u);b.y=mix(b.y,n.y,u);b.z=mix(b.z,6.65,u)
if(u===1){hits++;money(1);spray(n.x,n.y,6.65,b.col);if(hits%5===0){money(5);toast(hits+' hits! +5 bonus coins')}}
}
bullets=bullets.filter(b=>b.z<6.65)
}
function interact(){
if(cab||paused||transition)return
if(trip){tripAction();return}
if(cycling()){car=null;jump=vy=0;toast('Parked! Find it in My bikes');return}
if(near?.pass&&car!==null&&car!==6){car=null;toast('Car parked • Enter Summit Park');return}
if(near?.pass)return peakMenu()
if(near?.npc&&car===null)return chat(near.npc)
if(near?.station&&car===null){stationMenu(near.station);return}
if(swimming()){visit(7);return}
if(mode){({shop:store,garage:rent,loo:toilet,range:store,pizza:counter,dealer:dealership,hangar:airShop,bikes:bikeShop,home:houseMenu})[mode]();return}
if(car!==null){toast(car>2?'Parked! Find it in My cars':'Car returned');car=null;return}
if(near)enter(near.id)
}
function primary(){
if(paused||cab||transition)return
if(trip==='hike'&&rope)return
if(trip==='hike'&&atCliff())return climb()
if(trip&&trip!=='surface'&&trip!=='hike'){power();return}
if(swimming()){boost=t+1.6;sound(560,.22,850);return}
if(mode==='range')shoot()
else if(cycling()){if(!jump){jump=.001;vy=car===8?7.6:5.1}}
else if(car!==null)sound(360,.39,325)
else if(!jump){jump=.001;vy=5.4;sound(287,.23,722)}
}
function detect(){
near=null
if(mode||cab||trip)return
for(let i=7;i<=9;i++)if(hypot(x-places[i][1],z-places[i][2]-(i===7?0:3))<(i===7?5.2:6.5))near={station:i,action:stationAction[i-7]}
for(let i of [4,5])if(hypot(x-places[i][1],z-places[i][2]-1.5)<3.2)near={id:'loo',action:'Enter potty'}
for(let s of shops)if(hypot(x-s.X,z-82)<4.25)near={id:s.id,action:'Enter '+({shop:'blaster shop',garage:'garage',range:'target range',pizza:'Kiwi Pizza',dealer:'dealership',hangar:'Sky Hangar',bikes:'Bay Bikes',home:'cottage'})[s.id]}
if(hypot(x+40,z-66)<3.7)near={pass:true,action:'Summit Park'}
if(!near&&car===null)for(let f of locals)if(hypot(x-f.X,z-f.Z)<4.35)near={npc:f,action:'Talk to '+f.name}
}
function hud(){
lifeHud();detect()
$('#explore').hidden=!!cab||!!trip||!!mode
if(trip){tripHud();return}
let [n,X,Z]=workPoint()||places[goal],dist=Math.round(hypot(X-x,Z-z))
if(!mode&&!cab&&!job&&goal===0&&z>54&&!arrival){arrival=true;toast('Welcome to Fern City!');goal=2}
let name=mode?mode==='range'?'Hits • '+hits:({loo:'Potty',shop:'Pop Guns',garage:'Rentals',pizza:'Kiwi Pizza',dealer:'Kiwi Cars',hangar:'Sky Hangar',bikes:'Bike shop',home:'Fern Cottage'})[mode]:n
$('#nav').ariaLabel=mode?'Exit building':'Choose destination';$('#place').textContent=name;$('#meters').textContent=mode?'Exit':dist+' m'
$('#ride').hidden=!cab
if(cab)$('#ride').textContent=t-cab.start<1.5?'Taxi arriving…':'Riding to '+cab.n
let action=near?.pass&&(car===null||car===6)?near.action:swimming()?'Back to beach':car!==null?(cycling()?'Park bike':car>2?'Park car':'Return car'):mode?({range:'Blasters',shop:'Buy a blaster',garage:'Rent a car',pizza:'Pizza counter',dealer:'Buy a car',hangar:'Buy aircraft',bikes:'Buy a bike',home:life.home?'My house':'Buy house',loo:pooped?'Flush':'Have a poo'})[mode]:near?.action
$('#use').hidden=!action||!!cab;$('#keys').hidden=!!action||!!cab;$('#use').textContent=action||''
$('#actions').hidden=pad.hidden=!!cab
$('#jumpicon').style.display=mode==='range'||car!==null||swimming()?'none':''
$('#actionName').textContent=mode==='range'?'Fire':cycling()?'Hop':car!==null?'Horn':swimming()?'Splash':'Jump'
if(!mode&&!cab&&(!swimming()||job)&&dist>3){
let p=P(X,goal===0?5.3:4.19,Z),u=p.x,v=p.y
if(p.d>1&&u>20&&u<W-20&&v>85&&v<H*.69){
paint(u,v,1,()=>{poly([-12,-9,0,-4,12,-9,0,6],yellow,'#79541c',2)})
}else{
let angle=atan2(X-x,Z-z)-yaw
paint(W/2,H*.208,1,()=>poly([-10,10,0,-15,10,10,0,6],yellow,'#765e24',2.5),angle)
}
}
}
function swimmer(){
const bob=sin(t*5)*.07
oval(0,0,1.38,.32,'#aaf8fe78',0,'#e4ffff',.043)
c.save();c.beginPath();c.rect(-3,-5,6,5.03);c.clip();c.translate(0,1.03+bob);bird();c.restore()
for(let j of [-1,1])for(let i=0;i<4;i++){
let h=(t*1.6+i/4)%1
oval(j*(.74+h*.82),-.08-4*h*(1-h)*(boost>t?.91:.32),.074,.096,'#dcffff',j*.6)
}
oval(0,.09,.87,.1,'#e3ffffaa')
}
function pilot(){
oval(0,-.43,.49,.48,grad(-1,1,'#eda34c','#78412c'))
poly([-.24,-.78,-.22,-1.05,.02,-.86,.08,-1.07,.29,-.8],'#ce8439')
oval(0,-.12,.52,.107,'#ed3f31')
}
function boat(col,moving=false){
let b=.04*sin(t*4)
if(moving)for(let j of [-1,1])for(let i=0;i<16;i++){
let a=(t*(.5+abs(speed)*.11)+i*.127)%1
oval(j*(1.1+a*1.7),.78*a,.21+.21*a,.09,'#e5ffffbf',j*.37)
}
c.translate(0,b);c.rotate(moving?.076*bank:0)
oval(0,0,1.94,.27,'#00587466')
poly([-1.42,-.75,-1.04,-1.48,1.04,-1.48,1.42,-.75,1.09,.06,-1.09,.06],'#fff6da',ink,.045)
poly([-1.18,-1.05,-.89,-1.97,.89,-1.97,1.18,-1.05],'#67dce8','#edffff',.082)
poly([-.96,-1.12,-.77,-1.82,-.32,-1.82,-.63,-1.12],'#ffffff68')
if(moving)paint(0,-1.04,1,pilot)
rect(-1.47,-1.09,2.94,.67,.19,col,cream,.066)
rect(-1.39,-.54,2.78,.13,.06,'#28364e')
rect(-.37,-.74,.74,.93,.13,'#303d55')
rect(-.3,-.64,.6,.14,.05,col)
for(let j of [-1,1])rect(j*.97-.21,-.88,.42,.15,.045,cream)
}
function plane(col,flying=false){
c.rotate(flying?.36*bank:0)
if(!flying){shade(2.3);for(let j of [-1,1])oval(j*.81,-.21,.16,.26,ink)}
else for(let j of [-1,1]){
poly([j*3.96,-.38,j*4.15,-.36,j*4.66,1.71+sin(t*9)*.28],'#ffffff80')
}
poly([-4.2,-.38,-3.99,-.84,-.86,-1.38,.86,-1.38,3.99,-.84,4.2,-.38,.3,-.29,-.3,-.29],col,ink,.045)
for(let j of [-1,1]){
poly([j*3.25,-.9,j*2.84,-1,j*2.85,-.34,j*3.29,-.35],cream)
oval(j*4,-.59,.18,.19,j<0?'#fe5142':'#76ff77')
}
oval(0,-1.39,.868,.93,grad(-2.31,1.7,'#13385d','#5cddf2'),0,cream,.075)
paint(0,-1.16,.85,pilot)
oval(0,-.665,.868,.81,col,0,ink,.044)
rect(-1.57,-.199,3.14,.35,.152,cream,ink,.037)
poly([-.211,.1,-.162,-1.38,.162,-1.38,.211,.1],col,ink,.04)
rect(-.164,-1.26,.328,.185,.046,cream)
oval(0,.049,.237,.26,'#244360')
}
function palm(){
shade(1.48);line(-.22,-.16,.28,-3.98,'#925833',.39)
for(let i=0;i<8;i++)line(-.35+i*.06,-.34-i*.44,-.06+i*.06,-.39-i*.44,'#e8ab61',.087)
for(let j of [-1,1])for(let i=0;i<3;i++){
paint(.28,-3.87,1,()=>{
c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(1.8*j,-1.3,2.85*j,.54);c.quadraticCurveTo(1.7*j,.17,0,0);fill(['#087955','#25ac60','#89d844'][i])
},j*(.67-i*.699))
}
for(let j of [-1,1])oval(.31+j*.25,-3.72,.26,.31,'#985326')
}
function signpost(name,col){
shade(1.1);rect(-.11,-2.2,.22,2.2,.05,'#875332')
rect(-1.79,-2.85,3.58,1.05,.188,col,cream,.066);label(0,-2.317,name,.51,cream)
}
function coast(){
let air=trip==='plane'
tile(25,-14,9,111,'#f7d48d')
tile(33,-14,1.5,111,'#fff0bd')
tile(34,-250,400,600,'#14b7c6')
tile(39,-250,395,600,'#089ccb')
tile(52,-250,387,600,'#1288c4')
tile(114,-250,325,600,'#347fbd')
tile(18,8,10,32,'#4e707c')
for(let j of [-1,1])tile(23+j*4.56,8,.124,32,cream)
for(let i=0;i<7;i++)tile(22.84,9+4.3*i,.32,2.1,cream)
for(let i=0;i<7;i++)tile(19.5+1.09*i,37,.53,2,cream)
tile(18,46,10,9,'#62697e')
for(let j of [-1,1])tile(23+j*3.4,46.7,.36,7.3,yellow)
tile(15,62.1,13,3.8,'#cba873')
for(let i=0;i<23;i++)tile(29+i*.427,68,.4,2.45,i%2?'#ad673f':'#d79957')
for(let X of [29,33,38])for(let Z of [68,70.4])add(X,Z,.25,()=>rect(-.147,-.76,.294,.84,.067,'#744831',cream,.048))
for(let i=0;i<70;i++){
let Z=i*1.75-18
let p=P(34+.35*sin(t*2+i),0,Z)
if(p.d>2&&p.x>-p.k&&p.x<W+p.k&&p.y<H+50)oval(p.x,p.y,p.k*(.52+.55*abs(S)),p.k*.19,'#e0ffffb8',.28*C)
}
if(x>11||air)for(let i=0;i<690;i++){
let X=35+((i*13.731+t*.41)%94),Z=(i*38.774%126)-24,p=P(X,0,Z)
if(p.d<2||p.x<-60||p.x>W+60||p.y>H+24)continue
let s=sin(i*.73+t*2)
oval(p.x,p.y,p.k*(.38+s*.23),.036*p.k,i%3?'#a4f7ff90':'#00699860')
if(s>.93&&i%2)shine(p.x,p.y,.115*p.k,'#e3fffe')
}
tile(24.5,69,3,13,'#d5b77e')
for(let Z of [4,15,26,36,43,53,58,73,87])add(Z===73?32.6:29+sin(Z),Z,3,palm,0,true)
for(let j of [-1,1])add(31,64+4.33*j,1.5,()=>{
shade(1.37);rect(-.07,-2.38,.14,2.38,.035,'#ae7342')
for(let k=-3;k<4;k++)poly([0,-2.73,k*.41-.21,-1.95,k*.41+.21,-1.95],k%2?'#ff6047':cream)
},0,true)
if(trip!=='boat')add(38,66.7,2,()=>boat('#f85041'),0,true)
if(!air)add(23,28,4.3,()=>plane('#ff5747'),0,true)
add(23,51,3,()=>rocket(false),0,true)
add(33,61.2,2,()=>signpost('BOATS','#009387'),0,true)
add(19.8,24.9,2,()=>signpost('AIRFIELD','#2553aa'),0,true)
add(19.7,48.7,2,()=>signpost('ROCKET','#8443bc'),0,true)
add(13.6,61,2,()=>signpost('COAST  ›','#076c8d'),0,true)
for(let j=0;j<12;j++)add(42+j*5.8,11+sin(j*2)*4,.4,()=>{
oval(0,0,.47,.095,'#e8ffff');oval(0,-.29+.08*sin(t+j),.27,.41,'#f75b42')
rect(-.25,-.43+.08*sin(t+j),.5,.114,.02,cream)
})
if(air||trip==='boat')for(let r of rings)if(t>=r.ready&&P(r.X,0,r.Z).d>depth*.76)add(r.X,r.Z,6,()=>{
let R=air?4.7:2.33,Y=air?-16:-1.22
oval(0,Y,R,R,null,0,'#d67c18',R*.144);oval(0,Y,R,R,null,0,'#ffdb42',R*.099)
shine(R*.707,Y-R*.707,R*.22,'white')
})
}
function airView(){
for(let i=0;i<20;i++){
let p=P(i*51%210-58,22+(i%3)*6,i*77%160-44)
if(p.d<12||p.x<-200||p.x>W+200)continue
c.globalAlpha=.53;paint(p.x,p.y,p.k,()=>{for(let j=-1;j<=1;j++)oval(j*3.8,abs(j)*1.1,4.7,2.13,'#f4ffff')});c.globalAlpha=1
}
let p=P(x,0,z)
if(p.y<H)oval(p.x,p.y,3.5*p.k,p.k,'#15485c55')
paint(W/2,H*.677+sin(t*3)*3,min(W*.081,H*.06),()=>pilotingHeli()?chopper(colour,true):plane(colour,true))
}
function rocket(fire){
if(!fire)shade(2.22)
if(fire)for(let j=0;j<3;j++)oval(0,1.02,.79-j*.24,2.1-j*.34+.31*sin(t*42+j),['#ff791a','#ffce35','#fffadc'][j])
for(let j of [-1,1])poly([j*.87,-3.34,j*1.94,-1.96,j*2.19,-.09,j*.89,-.93],'#ff5444','#7a3546',.079)
rect(-.853,-1.039,1.706,.901,.205,'#384a68')
c.beginPath();c.moveTo(-.918,-.67);c.quadraticCurveTo(-1.82,-4.81,0,-7.06);c.quadraticCurveTo(1.82,-4.81,.918,-.67);c.closePath()
fill(tones(c.createLinearGradient(-1.21,0,1.2,0),['#8ac1da','#fffef4','#fffef4','#c6e8ed','#82aecb']),'#334366',.071)
c.beginPath();c.moveTo(-.914,-5.33);c.quadraticCurveTo(-.587,-6.51,0,-7.09);c.quadraticCurveTo(.588,-6.51,.914,-5.33);c.quadraticCurveTo(0,-5.01,-.914,-5.33);fill('#ff5549')
oval(0,-3.96,.792,.792,'#2a4c6d');oval(0,-3.96,.624,.624,grad(-4.6,1.31,'#0d5d9c','#54e6f1'))
if(fire){c.save();c.beginPath();c.arc(0,-3.96,.615,0,TAU);c.clip();paint(0,-3.43,.98,pilot);oval(.19,-3.91,.082,.102,ink);poly([.32,-3.84,.71,-3.68,.32,-3.73],yellow);c.restore()}
oval(-.24,-4.26,.113,.191,'#ffffffbc',.73)
rect(-1.1,-1.56,2.2,.357,.075,'#f95446')
label(0,-2.32,'KIWI',.573,'#24446b')
}
function globe(X,Y,R,i){
paint(X,Y,R,()=>{
if(i===1)oval(0,0,1.53,.34,null,-.31,'#fac3ff',.12)
oval(0,0,1.035,1.035,['#ff906455','#75e8ff66','#4aabff66'][i])
c.save();c.beginPath();c.arc(0,0,1,0,TAU);c.clip()
rect(-1,-1,2,2,0,grad(-1,2,...[['#ffe5a3','#ff9060','#d34539'],['#dcffff','#69dbee','#736ada'],['#97eeff','#159cda','#2655c7']][i]))
if(i===0){
for(let j=0;j<16;j++){
let a=sin(j*92)*.86,b=cos(j*42)*.97,r=.04+.12*abs(sin(j*52))
oval(a,b,r,r*.72,'#ffb677');oval(a,b-.024,r,r*.72,'#bf503dc7')
}
poly([-.5,-.99,.05,-.82,.296,-.89,.61,-.78,.66,-1.08,-.5,-1.08],'#fff8df')
}else if(i===1){
for(let j=0;j<13;j++)oval(.11,-1+.171*j,1.43,.025+.052*abs(sin(j*6)),j%2?'#eefcff77':'#5358bc44',-.31)
}else{
for(let j=0;j<6;j++){
let a=sin(j*2.93)*.84,b=cos(j*8)*.78
for(let k=0;k<6;k++)oval(a+.18*sin(k*2+j),b+.15*cos(k),.17,.215,'#6bcc73',k)
}
for(let j=0;j<13;j++)oval(sin(j*27),sin(j*32),.32,.06,'#ffffffbf',.1)
}
rect(-1,-1,2,2,0,tones(c.createRadialGradient(-.45,-.52,.08,-.35,-.45,1.45),['#fffbc936','#fffbd700','#180f6966','#100d5fa3']))
c.restore()
if(i===1){c.beginPath();c.ellipse(0,0,1.53,.34,-.31,0,PI);fill(null,'#ffe7fc',.122)}
})
}
function stars(flow=0){
rect(0,0,W,H,0,grad(0,H,'#080f30','#332669','#774290'))
for(let j=0;j<290;j++){
let X=(j*.618034%1)*W,Y=((j*37.381+flow)%H+H)%H,r=.69+.88*abs(cos(j*328))
if(flow)line(X,Y,X,Y+3+r*5,'#b4d6ff95',r)
else if(j%15===0)shine(X,Y,2.3+1.3*sin(t*3+j),'#fdebbf')
else oval(X,Y,r,r,'#e6fbffbc')
}
}
function startTransition(dir){
transition=dir;phase=0;trip='space';release();boost=0;$('#toast').hidden=true
sound(dir==='up'?90:520,1.96,dir==='up'?680:104)
}
function launch(i){origin=i;travel=spaceX=0;cruising=false;startTransition('up')}
function flyTo(i){planet=i;cruising=true;travel=0;boost=0;sound(180,.61,590);toast('Next stop • '+worlds[i])}
function cosmos(){
if(transition){
let up=transition==='up',q=up?phase/2.6:1-phase/2.6,i=up?origin:planet
stars(phase*(up?440:-340))
globe(W*.5,H*(1.85+q*.16),H*(1.07-.92*q),i)
paint(W/2,H*(.807-.53*q*q),H*(.073-.034*q),()=>rocket(true),.26*q)
return
}
stars(cruising&&travel<1?t*256:0)
bodies=[]
let R=min(W*.101,H*.139),spread=min(W*.313,H*.52)
for(let i=0;i<3;i++){
let dx=(i-1)-spaceX/9
if(cruising&&i!==planet&&travel>.5)continue
let X=W/2+dx*spread*(1+travel*1.62),Y=(W<740?.373:.342)*H+sin(i*2+t)*H*.012
let r=R+(planet===i?travel*travel*(min(W*.33,H*.25)-R):0)
globe(X,Y,r,i);bodies.push({x:X,y:Y,r,i})
if(!cruising)label(X,Y+r+min(36,H*.044),worlds[i],min(W*.045,H*.044,32),i===planet?yellow:cream,'#2b1656')
}
paint(W/2+sin(t*2)*6,H*.794,min(W*.059,H*.031),()=>rocket(true),.094*sin(t*2))
}
function land(){
trip='surface';x=z=yaw=0;facing=2.16;eye=3.58;zoom=1.15;jump=vy=speed=0;release()
gems=Array.from({length:10},(_,j)=>({X:sin(j*1.344)*min(j*2.1,13),Z:5+j*3.68,found:false}))
toast('Welcome to '+worlds[planet]+'! Collect the crystals.')
}
function surfaceStep(){
x=clamp(x,-26,26);z=clamp(z,-16,53)
for(let g of gems)if(!g.found&&hypot(g.X-x,g.Z-z)<1.78){
g.found=true;money(5);toast(gems.every(q=>q.found)?'All crystals found!':'Crystal found! +5 coins')
}
}
function surface(){
let icy=planet===1
depth=8*zoom;horizon=H*.756-F*eye/depth
stars()
globe(W*.736,horizon-H*.128,H*.089,2)
for(let i=0;i<20;i++){
let U=(((i*.236-yaw/TAU)%1+1)%1)*W
poly([U-W*.21,horizon+5,U,horizon-H*(.03+.135*abs(sin(i*8))),U+W*.12,horizon+5],icy?'#887acc':'#ca6451')
}
rect(0,horizon,W,H*1.6,0,grad(horizon,H*.74,...(icy?['#e4faff','#95dfe8','#61b9dc']:['#ffa577','#d46142','#99413c'])))
queue=[]
for(let j=0;j<360;j++){
let X=j*17.61%66-33,Z=j*43.956%80-22,p=P(X,0,Z)
if(p.d<2||p.x<-88||p.x>W+88)continue
oval(p.x,p.y,p.k*(.1+abs(sin(j*21))*.59),p.k*.11,icy?'#64a9d76b':'#63223836')
if(j%7===0&&abs(X)>5)add(X,Z,2,()=>{
shade(1.37)
if(icy)for(let k=-1;k<=1;k++){
let h=2.4+sin(j+k)*1.69
poly([k-.5,0,k-.6,-h*.66,k,-h,k+.5,-h*.64,k+.44,0],k?'#64b6d8':'#8172d6')
poly([k-.5,0,k-.6,-h*.66,k,-h,k,-.17],'#d7ffff')
}else{
let h=1.54+.66*sin(j)
poly([-1.45,0,-1,-h,.47,-h*1.31,1.1,-h*.78,1.43,0],'#843630')
poly([-1.45,0,-1,-h,.47,-h*1.31,.71,-h*.68,-.46,0],'#c2563a')
}
},0,true)
}
add(-4.43,5,2.2,()=>rocket(false),0,true)
for(let g of gems)if(!g.found)add(g.X,g.Z,1,()=>{
shade(.51);c.translate(0,-1.39+.16*sin(t*3+g.X))
poly([0,-.92,.54,-.16,0,.73,-.54,-.16],icy?'#fc50af':'#12c9e9',cream,.04)
poly([0,-.92,0,.73,-.54,-.16],icy?'#ffbbc7':'#bafff6');shine(.32,-.62,.22)
})
add(x,z,2,()=>{
c.save();bird();c.restore()
c.translate(.24*sin(facing-yaw),-jump-.064*abs(sin(stride)*speed)+.021*sin(t*3.28))
oval(0,-1.99,.96,.92,'#cbfaff1a',0,'#d4ffff',.036)
oval(-.44,-2.63,.203,.067,'#ffffffcd',-.51)
},-.04)
queue.sort((a,b)=>b[0]-a[0]);for(let [,fn] of queue)fn()
}

function step(dt){
if(paused)return
t+=dt;shot=max(0,shot)
if(cab){taxiStep();return}
if(trip==='hike')return hikeStep(dt)
if(trip&&trip!=='surface'){tripStep(dt);return}
if(!mode&&!trip)workStep()
if(mode==='loo'&&sitting>0){
sitting-=dt
if(sitting<=0){x=-1.96;z=1;facing=1.33;zoom=1;vy=1.32}
return
}
yaw+=dt*2*(key('KeyE')-key('KeyQ'))
let u=jx+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),v=jz+key('KeyW','ArrowUp')-key('KeyS','ArrowDown'),m=hypot(u,v)
speed=mix(speed,min(1,m),min(1,dt*16))
if(m>.065){
let a=yaw+atan2(u,v),d=a-facing;facing+=atan2(sin(d),cos(d))*min(1,dt*15);stride+=dt*13
let k=dt*min(1,m)*(car!==null?(cycling()?bicycles[car-7].speed:car>2?models[car-3].speed:14.8):swimming()?(t<boost?10:4.4):(t<fedUntil?8.6:5.47))
x+=sin(a)*k;z+=cos(a)*k;carAngle=a
}
if(jump){vy-=(trip==='surface'?6:13.7)*dt;jump=max(0,jump+vy*dt)}
if(trip==='surface'){surfaceStep()}
else if(mode){
x=clamp(x,-5.93,5.93);z=clamp(z,-4.55,mode==='loo'?2.42:3.25)
if(z<=-4.5){outside();return}
if(mode==='range'){rangeStep(dt);if((key('Space')||firing)&&gun>=0)shoot()}
}else{
let wide=clamp((z-51)/5,0,1),width=mix(8.2,42,wide)
x=clamp(x,-width,car!==null?33.65:111);z=clamp(z,-6,80.48)
if(swimming()){jump=vy=0;if(!wasWet){toast('Swimming! Tap Splash to swim faster');sound(270,.24,840)}}
wasWet=swimming()
for(let o of coins)if(o.ready<=t&&hypot(o.X-x,o.Z-z)<1.13){o.ready=t+24;money(3);spray(o.X,.74,o.Z,yellow)}
}
for(let q of puffs){q.X+=q.dx*dt;q.Z+=q.dz*dt;q.Y+=q.dy*dt;q.dy-=7.6*dt;q.k-=dt}
puffs=puffs.filter(q=>q.k>0&&q.Y>=0)
}

function draw(){
C=cos(yaw);S=sin(yaw)
if(trip==='space'||transition){cosmos();hud();return}
if(trip==='surface'){surface();hud();return}
if(trip==='hike'){hikeScene();hud();return}
depth=(car!==null||cab?10.2:7.92)*zoom;horizon=H*.756-F*eye/depth
if(trip==='drone'){depth=14+alt*.42;eye=alt+6;horizon=H*.58-F*6/depth}
if(trip==='plane'){depth=22;eye=alt+10;horizon=H*.64-F*10/depth}
if(trip==='boat'){depth=11;eye=4.6;horizon=H*.70-F*eye/depth}
queue=[]
if(mode)room()
else{
scenery();town();coast();jobArt();neighbours()
for(let o of world)add(...o)
for(let o of coins)if(o.ready<=t)add(o.X,o.Z,.62,()=>{
shade(.4);let h=-.883+.092*sin(t*3+o.Z)
c.translate(0,h);c.scale(.72+.28*cos(t*3+o.Z),1);oval(0,0,.318,.34,'#c1760d');oval(0,-.035,.318,.34,yellow,0,'#fff492',.038)
label(0,-.007,'★',.353,'#db8010');shine(.224,-.299,.108+.05*cos(t*3))
})
}
if(cab&&t-cab.start<1.5)add(x+5*(1-(t-cab.start)/1.5),z+2,2,()=>vehicle(yellow,true))
if(trip==='boat')add(x,z,3,()=>boat(colour,true))
else if(trip==='drone')add(anchor.x,anchor.z,2,bird,-.04)
else if(trip==='plane'){}
else if(swimming())add(x,z,2,swimmer,-.04)
else if(cycling())add(x,z,2.2,()=>drawBike(car-7,carAngle-yaw,true),-.04)
else if(cab&&t-cab.start>=1.5||car!==null)add(x,z,2,()=>cab?vehicle(yellow,true):showCar(car,carAngle-yaw))
else add(x,z,2,bird,-.04)
queue.sort((a,b)=>b[0]-a[0])
for(let [d,fn] of queue){
c.globalAlpha=flyingHigh()?clamp((165-d)/48,.15,1):clamp((72-d)/30,.12,1);fn()
}
c.globalAlpha=1
for(let o of puffs){let p=P(o.X,o.Y,o.Z);if(p.d>1)shine(p.x,p.y,p.k*.135*o.k,o.color)}
if(trip==='plane')airView()
if(trip==='drone')droneView()
if(z<48&&!mode&&x<17&&!trip&&!night()){
let g=tones(c.createRadialGradient(W*.62,H*.13,0,W*.62,H*.13,H*.55),['#fff9b54d','#fff59a00'])
rect(0,0,W,H,0,g)
for(let j=0;j<32;j++){
let X=(j*315.911+W+sin(t+j)*34)%W,Y=(j*196.9+sin(j+t*.6)*32+H)%H
oval(X,Y,1.7,1.7,'#fffacb96')
}}
if(!mode)weatherArt()
if(t<eatingUntil&&!cab&&!trip&&car===null)snackArt()
hud()
}
const key=(...names)=>names.some(n=>keys.has(n))?1:0
function stick(e){
if(joyId!==e.pointerId)return
let r=pad.getBoundingClientRect(),u=e.clientX-r.left-r.width/2,v=e.clientY-r.top-r.height/2,s=.33*r.width,m=max(hypot(u,v),s)
jx=u/m;jz=-v/m;nub.style.transform='translate('+s*jx+'px,'+s*v/m+'px)'
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);joyId=e.pointerId;stick(e)}
pad.onpointermove=stick
pad.onlostpointercapture=()=>{jx=jz=0;nub.style.transform='';joyId=null}
screenCanvas.onpointerdown=e=>{if(cab||transition)return;screenCanvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,shift:0}}
screenCanvas.onpointermove=e=>{
if(!drag)return
let dx=e.clientX-drag.x,dy=e.clientY-drag.y
drag.shift+=abs(dx)+abs(dy);drag.x=e.clientX;drag.y=e.clientY
if(trip==='space'){if(!cruising)spaceX=clamp(spaceX+dx*.014,-11,11);return}
yaw+=dx*.008;eye=clamp(eye+dy*.008,2.3,5.4)
}
screenCanvas.onpointerup=e=>{
if(drag&&drag.shift<7){
if(trip==='space'){if(!cruising)for(let b of bodies)if(hypot(e.clientX-b.x,e.clientY-b.y)<b.r+22){flyTo(b.i);break}}
else if(mode==='range'){
let dist=n=>{let p=P(n.x,n.y,6.65);return hypot(e.clientX-p.x,e.clientY-p.y)}
shoot(targets.slice().sort((a,b)=>dist(a)-dist(b))[0])
}else if(!tapFriend(e.clientX,e.clientY)&&(mode||near))interact()
}
drag=null}
screenCanvas.onlostpointercapture=()=>drag=null
screenCanvas.onwheel=e=>{zoom=clamp(zoom+e.deltaY*.001,.78,1.55);e.preventDefault()}
let firing=false
$('#act').onpointerdown=e=>{if(mode==='range'&&gun>=0){firing=true;e.target.setPointerCapture(e.pointerId)}}
$('#act').onlostpointercapture=$('#act').onpointerup=$('#act').onpointercancel=()=>firing=false
$('#act').onclick=primary;$('#phone').onclick=phone;$('#use').onclick=interact;$('#help').onclick=help
$('#explore').onclick=travelMenu
$('#nav').onclick=()=>{if(job&&!mode&&!cab&&!trip)return jobs();if(!cab&&!transition)trip?travelMenu():mode?outside():destinations(false)}
$('#cash').onclick=()=>{modal(wallet+' coins','<p>Trail coins are worth 3 each. They reappear after 24 seconds. Hit targets for bonus coins in Fern City!</p>');if(!trip&&!cab)opt('Find paid work','Jobs',jobs);opt('Back','',close,'cta')}
$('#close').onclick=close;veil.onclick=e=>{if(e.target===veil)close()}
$('#audio').onclick=()=>{muted=!muted;$('#waves').setAttribute('d',muted?'M21 12L30 21M30 12L21 21':'M21 11Q26 16 21 21M25 6Q34 16 25 26');sound(840)}
addEventListener('keydown',e=>{
if(e.ctrlKey||e.metaKey||e.altKey)return
if(e.code==='Escape'){if(paused)close();else if(mode)outside();return}
if(paused||cab||transition)return
if(e.code==='KeyT')return travelMenu()
if(['Space','ArrowUp','ArrowRight','ArrowLeft','ArrowDown'].includes(e.code))e.preventDefault()
keys.add(e.code);if(e.repeat)return
if(e.code==='KeyP')phone()
if(e.code==='Space')primary()
if(e.code==='KeyF')interact()
if(e.code==='KeyX'&&mode)outside()
if(e.code==='KeyH')help()
})
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',release)
// Fern City life. Only completed purchases and earnings are saved.
const saveKey='kiwi-quest-life-v1'
const life={bikes:[],fleet:[],friends:[],summits:[],cars:[],home:false,hat:0,shirt:0,scarf:0,weather:0}
let previewing=false,job=null,anchor=null,fedUntil=0,eatingUntil=0,lastSnack=0
try{
 const data=JSON.parse(localStorage.getItem(saveKey))
 if(data){
   Object.assign(life,data.life);wallet=data.wallet;gun=data.gun;owned=new Set(data.owned)
   $('#money').textContent=wallet
 }
}catch{}
function saveLife(){
 try{localStorage.setItem(saveKey,JSON.stringify({wallet,gun,owned:[...owned],life}))}
 catch{$('#saving').hidden=false}
}
function back(){opt('Kiwi Mobile','Apps',phone,'option back')}
const flyingHigh=()=>trip==='plane'||trip==='drone'
const models=[
 {name:'Mint Bug',price:35,speed:16,col:'#4ddb95'},
 {name:'Berry GT',price:55,speed:23,col:'#ec4178'},
 {name:'Blue Rally',price:70,speed:27,col:'#468afe'},
 {name:'Trail 4x4',price:45,speed:19,col:'#ff8132'}]
function showCar(i,a){
 if(i===6)return offroad(a)
 if(i<3)return vehicle(paints[i],false,a)
 let side=abs(sin(a))>.6
 c.save()
 if(i===4)c.scale(1.11,.86)
 if(i===5)c.scale(1.06,1.09)
 vehicle(models[i-3].col,false,a)
 if(i===3){oval(0,-1.92,.42,.12,cream);oval(0,-1.95,.16,.12,yellow)}
 if(i===4){for(let j of [-1,1])rect(j*.63-.05,-1.11,.1,.65,0,cream)
 if(!side){for(let j of [-1,1])rect(j*.88-.06,-1.4,.12,.41,.03,ink);rect(-1.42,-1.49,2.84,.16,.05,'#303042')}}
 if(i===5){rect(-.93,-2.05,1.86,.18,.06,ink);for(let j=-2;j<=2;j++)oval(j*.37,-2.06,.13,.13,'#ffe571',0,ink,.04)}
 c.restore()
}
function dealership(){
 modal('Kiwi Cars','<p>★ '+wallet+' coins • Buy once, then drive any time from My cars.</p>')
 models.forEach(({name,price,speed,col},i)=>{
  const id=i+3,has=life.cars.includes(id)
  opt('<span style="color:'+col+'">●</span> '+name+(id===6?' · Off-road':' · '+speed+' m/s'),has?'Drive':'Buy ★ '+price,()=>{
   if(has)return drive(id)
   if(wallet<price)return shortfall(price)
   life.cars.push(id);money(-price);drive(id)
  })
 })
 opt('Find paid work','Jobs',jobs)
}
function shortfall(price){
 modal('Save up','<p>You need '+(price-wallet)+' more coins. Finish a job or collect stars on the forest trail.</p>')
 opt('See jobs','',jobs);opt('Forest trail','Free',()=>visit(1));back()
}
function drive(id){
 if(swimming()){close();toast('Swim to shore to drive');return}
 close();if(mode)outside();car=id;carAngle=yaw;jump=vy=0;toast(models[id-3].name+' • Ready to drive!')
}
function garageMenu(){
 modal('My cars','<p>'+(life.cars.length?'Choose a car and it’ll come straight to you.':'Visit Kiwi Cars to buy your first car.')+'</p>')
 for(let id of life.cars)opt(models[id-3].name,car===id?'Driving':'Drive',()=>drive(id))
 if(life.cars.includes(6))opt('Drive the 4x4','Summit Park',peakMenu)
 opt('Visit dealership','Free trip',()=>visit(11));opt('Rent a car','★ 5',rent);back()
}
function houseMenu(){
 const here=mode==='home'
 modal('Fern Cottage','<p>'+(life.home?'Your own little home on the west side of Fern City.':'A cosy cottage with a bed and a wardrobe. You have ★ '+wallet+' coins.')+'</p>')
 if(!here)opt(life.home?'Go home':'View cottage',life.home?'Free trip':'★ 85 to buy',()=>{visit(12);enter('home');toast(life.home?'Welcome home!':'Have a look around!')})
 else if(!life.home){
  opt('Buy Fern Cottage','★ 85',()=>{
   if(wallet<85)return shortfall(85)
   life.home=true;money(-85);close();spray(x,2,z,yellow);toast('You got the keys! Welcome home!')
  })
  opt('Find paid work','Jobs',jobs)
 }else{
  opt('Rest in bed','Speed boost',()=>{close();x=-3.42;z=2.92;facing=PI-.78;fedUntil=t+60;toast('Well rested! Run faster for 60 seconds')})
  opt('Open wardrobe','Outfits',outfits);opt('My cars','Drive',garageMenu)
 }
 back()
}
const menuItems=[['🍕','Cheese pizza',4],['🍕','Pepperoni pizza',6],['🥪','Picnic sandwich',3],['🧃','Apple juice',2],['🥤','Berry shake',3],['🍋','Lemonade',2]]
function counter(){
 modal('Kiwi Pizza','<p>Fresh from the oven! Grab a bite or deliver a pizza for coins.</p>')
 opt('Order food & drinks','Menu',foodMenu)
 opt('Pizza delivery','Earn ★ 25',job?jobs:()=>startJob(0))
 opt('All jobs','',jobs)
}
function foodMenu(){
 modal(mode==='pizza'?'Pizza counter':'Kiwi Eats','<p>★ '+wallet+' coins • '+(mode==='pizza'?'Eat here':'Instant delivery')+' • Run faster for 30 seconds with each item.</p>')
 menuItems.forEach(([emoji,name,price],i)=>opt(emoji+' '+name,'★ '+price,()=>{
  if(wallet<price)return shortfall(price)
  money(-price);close();lastSnack=i;eatingUntil=t+3;fedUntil=max(t,fedUntil)+30
  toast(name+(mode==='pizza'?' ready!':' delivered!')+' +30s speed')
 }))
 back()
}
function snackArt(){
 let q=P(x,(life.hat?3.94:3.4)+jump+.16*sin(t*6),z)
 paint(q.x,max(H*.28,q.y),min(48,q.k*.53),()=>{
  oval(0,0,1,1,cream,0,ink,.06)
  if(lastSnack<2)pizzaPie(0,0,.76,lastSnack===1)
  else if(lastSnack===2){
   for(let i=0;i<4;i++)poly([-.75,-.33+i*.19,.72,-.33+i*.19,-.75,.31+i*.19],['#bb6e20','#6fb638','#ff9f6c','#ffdb81'][3-i])
  }else{poly([-.5,-.46,.5,-.46,.36,.64,-.36,.64],['#7bc13a','#dc5084',yellow][lastSnack-3]);line(0,-.45,.31,-.82,ink,.09);line(-.53,-.45,.53,-.45,ink,.09);shine(-.08,.04,.28)}
 })
}
const tasks=[
 {name:'Pizza delivery',pay:25,desc:'Pick up a pizza at Kiwi Pizza. Deliver it to the Rentals door.',points:[['Pick up pizza',-17,79],['Deliver to Rentals',8.5,79]]},
 {name:'Forest ranger',pay:40,desc:'Walk through three marked cans to tidy the trail.',points:[['Clean trail',0,7],['Clean trail',1,16],['Clean trail',-.8,26]]},
 {name:'Drone pilot',pay:50,desc:'Fly straight through three glowing hoops above the runway at 14 m.',points:[['Survey',23,31],['Survey',23,42],['Survey',23,53]]}]
function workPoint(){
 if(!job||job.id===2&&trip!=='drone')return null
 return tasks[job.id].points[job.i]
}
function jobs(){
 if(job){
  let a=tasks[job.id]
  modal(a.name,'<p>'+a.desc+'</p><p>'+job.i+' / '+a.points.length+' complete • Earn ★ '+a.pay+'</p>')
  opt('Continue job','',()=>{close();if(mode)outside();aimAtWork()})
  opt('Quit job','No pay',()=>{job=null;close();if(trip==='drone')recall();else toast('Job cancelled')})
  return
 }
 modal('Paid jobs','<p>Choose a job to travel to the start. Follow the gold marker to get paid. Play again any time!</p>')
 tasks.forEach(({name,pay,desc},i)=>opt('<span><b>'+name+'</b><br>'+desc+'</span>','★ '+pay,()=>startJob(i)))
 back()
}
function startJob(id){
 visit([10,1,8][id]);job={id,i:0}
 if(id===2)launchDrone()
 aimAtWork();toast(tasks[id].desc)
}
function aimAtWork(){
 let point=workPoint()
 if(point){let [,X,Z]=point;yaw=atan2(X-x,Z-z)}
}
function workStep(){
 if(!job||trip==='drone'&&job.id!==2)return
 let p=workPoint();if(!p)return
 let a=tasks[job.id],d=hypot(x-p[1],z-p[2])
 if(d>(job.id===2?3.6:2.25)||job.id===2&&abs(alt-14)>3.6)return
 if(++job.i===a.points.length){
  money(a.pay);goal=job.id===0?3:0;job=null;toast('Job done! +'+a.pay+' coins');spray(x,1.4,z,yellow)
 }else{
  let pizza=job.id===0
  if(pizza)aimAtWork()
  toast(pizza?'Pizza collected! Take it to Rentals':job.i+' of 3 complete!')
  if(!trip)spray(x,1.4,z,sky)
 }
}
function jobArt(){
 let p=workPoint()
 if(!p||trip&&trip!=='drone'||trip==='drone'&&job.id!==2)return
 let [,X,Z]=p
 add(X,Z,5,()=>{
  if(job.id===2){
   oval(0,-14,3.6,3.6,null,0,'#eb9127',.64);oval(0,-14,3.6,3.6,null,0,yellow,.36)
   shine(-2.48,-16.48,.8);return
  }
  oval(0,0,1.6,.51,'#ffdf578c',0,cream,.09)
  c.translate(0,-1+.17*sin(t*4))
  if(job.id===0)pizzaPie(0,0,.7,true)
  else{c.rotate(.32);rect(-.36,-.55,.72,1.1,.11,'#ff5632',cream,.06);line(-.34,-.51,.34,-.51,sky,.12);line(-.33,.48,.33,.48,sky,.12);shine(0,0,.29)}
  shine(.68,-.74,.37)
 })
}
function lifeHud(){
 let show=job&&!mode&&!cab&&(!trip||trip==='drone')
 $('#work').hidden=!show
 if(show){let a=tasks[job.id];$('#work').textContent=a.name+' • '+job.i+'/'+a.points.length+' • ★ '+a.pay}
 $('#energy').hidden=t>=fedUntil||!!trip||!!cab||car!==null
 if(!$('#energy').hidden)$('#energy').textContent='⚡ '+Math.ceil(fedUntil-t)+'s'
}
$('#work').onclick=jobs
function droneMenu(){
 if(trip==='drone'){
  modal('Drone controls','<p>Move with the joystick or WASD. Drag to turn. Tap Height or press Space to change altitude.</p>')
  opt('Keep flying','',close)
  if(job)opt('Survey progress','',jobs)
  opt('Recall drone','Return',()=>{close();recall()});return
 }
 modal('Kiwi Drone','<p>Launch outdoors. Fly with the joystick or WASD. Drag to turn and tap Height to change altitude. Recall takes you back to your kiwi.</p>')
 if(job)opt('Current job','Finish first',jobs)
 else{
  opt('Launch drone','Free',launchDrone)
  opt('Coast survey','Earn ★ 50',()=>startJob(2))
 }
 back()
}
function launchDrone(){
 close();if(mode)outside()
 anchor={x,z,yaw,eye,zoom,facing,car,carAngle}
 trip='drone';car=null;alt=6;level=bank=speed=jump=vy=0;release()
 toast('Drone airborne! Move with the joystick or WASD')
}
function recall(){
 trip='';if(job?.id===2)job=null
 ;({x,z,yaw,eye,zoom,facing,car,carAngle}=anchor)
 anchor=null;speed=bank=alt=0;release();toast('Drone recalled')
}
function droneStep(dt){
 let u=jx+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),v=jz+key('KeyW','ArrowUp')-key('KeyS','ArrowDown')
 let k=dt*13/max(1,hypot(u,v))
 yaw+=dt*2*(key('KeyE')-key('KeyQ'))
 x=clamp(x+(cos(yaw)*u+sin(yaw)*v)*k,-44,112)
 z=clamp(z+(cos(yaw)*v-sin(yaw)*u)*k,-10,92)
 alt=mix(alt,[14,27,6][level],dt*4);bank=mix(bank,u,dt*5)
 workStep()
}
function droneHud(){
 $('#actions').hidden=pad.hidden=$('#nav').hidden=$('#use').hidden=false
 $('#keys').hidden=$('#ride').hidden=true
 $('#nav').ariaLabel='Drone controls';$('#place').textContent=job?'Survey':'Kiwi Drone'
 $('#meters').textContent=Math.round(alt)+' m'
 $('#use').textContent='Recall drone'
 $('#jumpicon').style.display='none';$('#actionName').textContent='Height'
 if(job){
  let [,X,Z]=workPoint()
  paint(W/2,H*.27,1,()=>poly([-9,10,0,-14,9,10,0,6],yellow,ink,2),atan2(X-x,Z-z)-yaw)
  label(W/2,H*.27+27,Math.round(hypot(X-x,Z-z))+' m',17,cream,ink)
 }
}
function droneView(){
 let p=P(x,0,z);oval(p.x,p.y,1.3*p.k,.4*p.k,'#132d3244')
 paint(W/2,H*.63+sin(t*4)*4,min(W/10,H/10),()=>{
  for(let j of [-1,1])for(let k of [-1,1]){
   let a=j*(1.04+k*.31),b=k*.34
   line(0,0,a,b,ink,.16);rect(a-.115,b-.22,.23,.34,.07,'#459ca7')
   oval(a,b-.22,.62,.135,'#dbffffa6',0,ink,.024)
   line(a-.57*cos(t*46),b-.22-.104*sin(t*46),a+.57*cos(t*46),b-.22+.104*sin(t*46),ink,.054)
   oval(a,b-.22,.12,.08,j<0?'#ff6655':'#5eff80')
  }
  rect(-.59,-.32,1.18,.59,.21,cream,ink,.055);rect(-.4,-.11,.8,.21,.08,'#15ab9b')
  oval(0,.32,.19,.19,ink);oval(0,.32,.115,.115,sky);shine(-.03,.29,.062)
 },bank*.19)
}
// Clothing is rendered on the same animated character as the game.
const scarves=[['#ae3024','#ff533b'],['#13559f','#42b9ff'],['#7731a6','#ee86f8'],['#176745','#48e294'],['#cc7025','#ffdb42']]
const shirts=[null,'#2483ba','#ffc731','#c34769','#483a83']
const styles={hat:['Tuft','Cap','Chef','Crown','Beanie'],shirt:['Fur','Sailor','Raincoat','Berry','Galaxy'],scarf:['Red','Blue','Pink','Mint','Honey']}
function outfits(){
 modal('Kiwi outfit','<canvas id="portrait" width="620" height="280"></canvas>')
 previewing=true
 for(let k of Object.keys(styles)){
  let group=document.createElement('div');group.className='looks'
  group.innerHTML='<b>'+({hat:'Hat',shirt:'Top',scarf:'Scarf'})[k]+'</b>'
  section.append(group)
  styles[k].forEach((n,i)=>{
   let b=opt(n,'',()=>{life[k]=i;saveLife();Array.from(group.children).slice(1).forEach((el,j)=>el.setAttribute('aria-pressed',j===i))},'look')
   b.setAttribute('aria-pressed',life[k]===i);group.append(b)
  })
 }
 opt('Done','',close,'cta')
}
function drawPreview(){
 let el=$('#portrait'),old={c,facing,jump,speed,yaw,x}
 c=el.getContext('2d');c.clearRect(0,0,620,280)
 yaw=jump=speed=x=0;facing=PI-.94*sin(performance.now()*.0015)
 paint(310,254,70,bird)
 ;({c,facing,jump,speed,yaw,x}=old)
}
function wearShirt(s,b){
 if(!life.shirt)return
 c.save();c.beginPath();c.ellipse(-s*.14,-.914,.852,.78,0,0,TAU);c.clip()
 rect(-1,-1.52,2,1.17,.08,shirts[life.shirt])
 if(life.shirt===1)for(let j=0;j<3;j++)rect(-1,-1.21+j*.29,2,.104,0,cream)
 if(life.shirt===2){line(.58*s,-1.34,.58*s,-.34,'#c67e15',.06);for(let j=0;j<3;j++)oval(.58*s+.1,-1.11+.27*j,.05,.05,ink)}
 if(life.shirt===3)for(let j=0;j<18;j++)oval((j%6)*.34-.83,-1.16+floor(j/6)*.325,.055,.079,'#ffeab6',.33)
 if(life.shirt===4)for(let j=0;j<12;j++)shine(sin(j*6.92)*.72,-.94+cos(j*11)*.35,.089,j%2?yellow:sky)
 c.restore()
}
function wearHat(s,b){
 if(!life.hat)return
 let col=scarves[life.scarf][1],dark=scarves[life.scarf][0]
 if(life.hat===1){
  oval(0,-.55,.68,.43,col,0,dark,.045)
  oval(0,-1,.093,.074,dark);oval(.37*s,-.43,.74,.11,dark,.11*s)
  if(b>0)shine(.41*s,-.736,.17)
 }else if(life.hat===2){
  rect(-.55,-.98,1.1,.61,.14,cream,'#baae95',.034)
  for(let j=-1;j<=1;j++)oval(j*.39,-1.12+abs(j)*.14,.39,.36,'#fffdf8')
  rect(-.57,-.58,1.14,.14,.06,col)
 }else if(life.hat===3){
  poly([-.49,-.45,-.68,-1.09,-.27,-.82,0,-1.29,.27,-.82,.68,-1.09,.49,-.45],yellow,'#bd7418',.055)
  rect(-.54,-.61,1.08,.2,.09,'#ffb62e')
  for(let j=-1;j<=1;j++)oval(j*.33,-.56,.071,.09,j?sky:'#ea446e')
  shine(.66,-1.08,.19)
 }else{
  oval(0,-.596,.67,.52,dark)
  for(let j=-2;j<=2;j++)oval(j*.226,-.772,.084,.28,col,j*.19)
  rect(-.72,-.66,1.44,.29,.13,col);oval(0,-1.19,.22,.21,cream)
 }
}
const climates=['Sunny','Rain','Snow','Sunset','Night']
function weatherMenu(){
 modal('Weather','<p>Choose the sky over Fern Forest, the city and the coast.</p>')
 climates.forEach((n,i)=>opt(['☀️','🌧️','❄️','🌅','🌙'][i]+' '+n,life.weather===i?'Current':'Choose',()=>{
  life.weather=i;saveLife();close();toast(n+(mode?' outside!':'!'))
 }))
 back()
}
function weatherArt(){
 let w=life.weather
 if(!w)return
 if(night()){
  rect(0,0,W,H,0,grad(0,H,'#12174311','#10165965','#0b103d93'))
  let r=H*.36
  oval(W*.5,H*.67,r,r,tones(c.createRadialGradient(W*.5,H*.67,0,W*.5,H*.67,r),['#ffea9c29','#ffd88900']))
  return
 }
 if(w===3){
  rect(0,0,W,H,0,grad(0,H,'#5e2076af','#ff78578a','#f8a9462e','#51196044'))
  let u=(((.74-yaw/TAU)%1+1)%1)*W,v=H*.17
  oval(u,v,H*.062,H*.062,'#ffe798ce')
  oval(u,v,.18*H,.18*H,tones(c.createRadialGradient(u,v,0,u,v,.18*H),['#ffdc7c77','#ff9a3c00']))
  return
 }
 let rain=w===1
 rect(0,0,W,H,0,rain?'#142b5966':'#c6e9ff54')
 for(let i=0;i<(rain?225:152);i++){
  let u=(W+((i*.618034%1)*W+(rain?-t*133:24*sin(t+i))+sin(yaw)*117)%W)%W
  let v=((i*79.4+t*(rain?790:55)*(1+i%5*.1))%(H+33))-25
  if(rain)line(u,v,u-4,v+18,'#ddf6ff9c',1.5)
  else oval(u,v,1+i%3,1+i%3,'#ffffffdf')
 }
}
// The new street, shopfronts and interiors.
function pizzaPie(X,Y,R,pepperoni){
 paint(X,Y,R,()=>{
  oval(0,0,1,1,'#e99b3b',0,'#964621',.055);oval(0,0,.86,.86,'#db4030');oval(0,0,.79,.79,'#ffdf70')
  for(let i=0;i<8;i++){
   let a=i*PI/4
   line(0,0,.93*cos(a),.93*sin(a),'#d7882a',.024)
   oval(.548*cos(a+.39),.548*sin(a+.39),.144,pepperoni?.143:.083,pepperoni?'#c9322c':'#fff9c8',a)
  }
  for(let j=0;j<3;j++)oval(.22*cos(j*2.1),.22*sin(j*2.1),.119,.063,'#4d9f43',j*2.1)
 })
}
function roof(s,B,h){
 let X=s.X
 if(s.id==='bikes'){
  let p=P(X,5.5,82)
  if(p.d>2)paint(p.x,p.y,p.k*1.35,()=>drawBike(1))
  for(let j=0;j<16;j++)B(-4+j*.5,3.09,.5,.36,j%2?cream:'#19bfa6')
 }else if(s.id==='hangar'){
  let p=P(X,5.52,82)
  if(p.d>2)paint(p.x,p.y,p.k*.88,()=>chopper('#1dc9bf'))
 }else if(s.id==='home'){
  B(2.26,5,1,2.35,'#c96b41')
  face([[X-4.44,5.3,82],[X,8.31,82],[X+4.44,5.3,82]],s.dark)
  face([[X-3.92,5.42,82],[X,8.03,82],[X+3.92,5.42,82]],'#37ac7a')
  B(-.69,5.74,1.38,1.22,cream);B(-.55,5.87,1.1,.96,'#4898a6')
  B(-.06,5.87,.12,.96,cream)
 }else if(s.id==='pizza'){
  let p=P(X,6.7,82)
  if(p.d>2)paint(p.x,p.y,p.k,()=>pizzaPie(0,0,1.83,true),t*.18)
  for(let i=0;i<14;i++)B(-4+i*4/7,3.12,4/7,.34,i%2?'#eb513a':cream)
 }else{
  for(let i=0;i<16;i++)for(let j=0;j<2;j++)B(-4+i*.5,5.2+j*.5,.5,.5,(i+j)%2?cream:ink)
  let p=P(X,6.29,82)
  if(p.d>2)paint(p.x,p.y,p.k*1.1,()=>showCar(4,PI/2))
 }
}
function westSide(){
 for(let i=0;i<9;i++)tile(-17-i*3,66,1.55,.12,yellow)
 for(let i=0;i<7;i++)tile(-24,62.4+i,1.78,.51,cream)
 for(let X of [-36,-26,-17]){
  tile(X-1.24,70,2.48,12,'#eedbbb')
  for(let j of [-1,1])add(X+3.3*j,72,1,()=>{
   shade(.86);rect(-.44,-.83,.88,.8,.09,'#bc623b');rect(-.53,-.86,1.06,.22,.06,'#eb9260')
   oval(0,-1.3,.82,.78,grad(-2.1,1.5,'#b0e74a','#157150'))
   for(let k=0;k<7;k++)oval(.56*sin(k*8),-1.33+.44*cos(k*8),.096,.1,k%2?cream:yellow)
  },0,true)
 }
 add(-12,71,2,()=>signpost('‹  PIZZA','#b93827'),0,true)
 add(-39.1,77,2,()=>signpost(life.home?'HOME':'FOR SALE','#246467'),0,true)
}
function newRoom(s){
 if(mode==='home'){
  for(let j=0;j<4;j++)tile(-3+j*.21,-1+j*.21,6-.42*j,4-.42*j,j%2?'#eeb25d':'#c54f42')
  add(-3.65,5.28,2.4,()=>{
   shade(2.4);rect(-2,-2.87,4,2.56,.28,'#904932');rect(-1.84,-2.5,3.68,1.51,.28,cream)
   for(let j of [-1,1])rect(j*.82-.74,-2.29,1.48,.82,.21,'white')
   rect(-2.12,-1.74,4.24,1.59,.17,'#269980');rect(-2.14,-1.75,4.28,.41,.11,'#65dcb9')
   for(let i=-1;i<2;i++)shine(i*1.28,-.81,.27,yellow)
  })
  add(3.74,5.5,2,()=>{
   shade(2);rect(-1.69,-4.34,3.38,4.34,.12,'#713824')
   for(let j of [-1,1]){rect(j*.799-.73,-4.17,1.46,3.95,.07,'#c57840');oval(.31*j,-2,.12,.12,yellow)}
   rect(-1.82,-4.51,3.64,.28,.06,'#a45932')
  })
  add(0,6,1,()=>{rect(-.94,-1.2,1.88,1.2,.11,'#815234');line(0,-1.22,0,-2.74,ink,.11);poly([-.55,-2.97,.55,-2.97,.88,-2.01,-.88,-2.01],yellow)})
  return
 }
 if(mode==='bikes')return bikeRoom(s)
 if(mode==='dealer'||mode==='hangar')return showroom(s)
 for(let i=-6;i<6;i++)for(let j=3;j<8;j++)tile(i,j,1,1,(i+j)%2?'#dc5042':cream)
 add(0,7.14,2.3,()=>{
  rect(-2,-2.7,4,2.7,.16,'#a03623');oval(0,-2.53,2,1.95,'#be4a2e')
  oval(0,-2.42,1.53,1.43,'#512423')
  for(let i=-2;i<=2;i++)oval(i*.45,-2,.36,.69+.23*sin(t*7+i),i%2?orange:yellow)
 })
 add(0,4.8,6,()=>{
  rect(-5.64,-1.95,11.28,1.95,.11,s.dark);rect(-5.78,-2.11,11.56,.38,.08,'#87442d')
  for(let j=-5;j<=5;j++)rect(j-.5,-1.73,1,.44,0,j%2?cream:'#fa6e36')
  label(0,-.69,'HOT  •  FRESH  •  PIZZA',.62,cream)
  for(let j of [-1,1])pizzaPie(3.54*j,-2.95,1.06,j===1)
 })
 for(let j of [-1,1])add(j*5.34,1.46,1.8,()=>{
  shade(1.59);rect(-.21,-1.31,.42,1.3,.1,'#88452b');oval(0,-1.28,1.61,.45,'#bb412c');oval(0,-1.42,1.61,.45,cream)
  c.translate(0,-1.47);c.scale(1,.31);pizzaPie(0,0,1.06,true)
 },0,true)
}

// Aircraft and 4x4 ownership share the original wallet and browser save.
const aircraft=[
 {name:'Bumble',type:'Helicopter',speed:12,price:35,col:'#ffbf29'},
 {name:'Gull',type:'Plane',speed:21,price:40,col:'#17c6cc'},
 {name:'Rescue',type:'Helicopter',speed:19,price:65,col:'#ff5047'},
 {name:'Comet',type:'Plane',speed:30,price:75,col:'#b78ffc'}]
let activeCraft=-1
const pilotingHeli=()=>aircraft[activeCraft]?.type==='Helicopter'
function airShop(){
 modal('Sky Hangar','<p>★ '+wallet+' coins • Buy an aircraft to keep. Fly it again for free from My fleet.</p>')
 aircraft.forEach((a,i)=>{
  let have=life.fleet.includes(i)
  opt((i%2?'✈️':'🚁')+' <span><b>'+a.name+'</b><br>'+a.type+' · '+a.speed+' m/s</span>',have?'Fly':'Buy ★ '+a.price,()=>{
   if(!have){
    if(wallet<a.price)return shortfall(a.price)
    life.fleet.push(i);money(-a.price)
   }
   takeOff(i)
  })
 })
 opt('Find paid work','Jobs',jobs)
}
function myFleet(){
 modal('My fleet','<p>'+(life.fleet.length?'Take off from Kiwi Airfield.':'Buy a helicopter or plane at Sky Hangar, next to Rentals.')+'</p>')
 for(let i of life.fleet)opt(aircraft[i].name+' • '+aircraft[i].type,'Fly',()=>takeOff(i))
 opt('Visit Sky Hangar','Free trip',()=>visit(13))
 back()
}
function takeOff(i){
 visit(8)
 activeCraft=i;colour=aircraft[i].col;trip='plane';alt=level=bank=boost=speed=0
 rings=[[23,49],[23,74],[55,77],[81,53],[91,19],[63,-4],[25,-4],[-10,8],[-14,46]].map(([X,Z])=>({X,Z,ready:0}))
 toast(pilotingHeli()?'Move to fly • Release to hover • Drag to turn':'Steer left and right • Fly through gold rings!')
}
function offroad(a){
 let side=abs(sin(a))>.6
 c.save();if(side)c.scale(Math.sign(sin(a)),1)
 shade(2.14)
 const body='#ff8539',dark='#29343f'
 for(let j of [-1,1]){
  let u=j*1.2
  if(side){oval(u,-.55,.58,.58,dark);oval(u,-.55,.33,.33,'#a3bfc3');oval(u,-.55,.19,.19,ink)}
  else{rect(u-.299,-1.12,.6,1.12,.12,dark);for(let n=0;n<5;n++)line(u-.23,-.16-n*.2,u+.23,-.19-n*.2,'#445566',.07)}
 }
 rect(-1.32,-2.37,2.64,1.69,.19,body,ink,.052)
 rect(-1.19,-2.21,2.38,.81,.11,grad(-2.21,.8,'#284069','#65d2e3'))
 if(side)rect(-.32,-2.27,.12,.94,0,body)
 rect(-1.42,-2.53,2.84,.21,.079,dark)
 for(let j=-1;j<=1;j++)oval(.7*j,-2.54,.15,.15,'#fffba1',0,ink,.055)
 rect(-1.54,-1.46,3.08,.74,.14,body,ink,.032)
 rect(-1.62,-.81,3.24,.2,.06,dark)
 if(side){
  rect(1.24,-1.45,.67,.63,.1,body);rect(-1.76,-1.7,.43,1,.1,dark)
  label(0,-1.12,'4x4',.41,cream,ink)
 }else{
  for(let j of [-1,1])rect(j*1.07-.2,-1.32,.4,.32,.1,cos(a)>0?'#f94237':'#fffbd9',cream,.04)
  if(cos(a)>0){oval(0,-1.39,.63,.63,dark);oval(0,-1.39,.4,.4,'#5b7581');label(0,-1.37,'4x4',.32,cream)}
  else{rect(-.69,-1.29,1.38,.46,.06,dark);for(let i=-2;i<=2;i++)rect(i*.24-.04,-1.24,.08,.36,.02,'#d0e0e8')}
 }
 c.restore()
}
function chopper(col,flying=false){
 if(flying)c.rotate(bank*.24)
 else shade(1.62)
 for(let j of [-1,1]){
  line(.58*j,-.68,1.02*j,-.05,ink,.113)
  line(.74*j,-.04,1.34*j,-.04,ink,.135)
  line(0,-1.1,j*1.27,-1.24,col,.34)
  oval(j*1.28,-1.24,.113,.112,j>0?'#8cff73':'#ff493b')
 }
 rect(-.12,-2.87,.24,1.05,.07,ink)
 oval(0,-1.41,1.08,1.19,col,0,'#243852',.065)
 oval(0,-1.62,.96,.864,grad(-2.51,1.8,'#122f57','#4ba8cf','#9effea'),0,cream,.05)
 if(flying)paint(0,-1.03,.96,pilot)
 oval(-.48,-2.01,.12,.3,'#ffffff99',.59)
 rect(-.98,-1.07,1.96,.46,.16,col)
 rect(-.65,-.98,1.3,.16,.07,cream)
 rect(-.34,-.52,.68,.37,.14,ink)
 oval(0,-.34,.135,.135,'#fff6a2')
 let a=t*(flying?38:2)
 oval(0,-2.87,3.11,.28,'#ffffff59',0,'#15324566',.035)
 for(let j=0;j<2;j++){let U=3.06*cos(a+j*1.57),V=.23*sin(a+j*1.57);line(-U,-2.87-V,U,-2.87+V,ink,.096)}
 oval(0,-2.87,.24,.14,col,0,ink,.045)
}
function showroom(s){
 let air=mode==='hangar'
 for(let i=0;i<4;i++)add((i-1.5)*3.65,5.51,2.1,()=>{
  let a=(air?aircraft:models)[i],have=air?life.fleet.includes(i):life.cars.includes(i+3)
  oval(0,-.15,1.8,.43,s.dark);oval(0,-.28,1.8,.43,cream)
  if(!air)paint(0,-.4,.845,()=>showCar(i+3,PI/2))
  else if(i%2)paint(0,-.59,.43,()=>plane(a.col))
  else paint(0,-.58+.12*sin(t*2),.617,()=>chopper(a.col))
  label(0,-3.54,a.name,.51,cream,s.dark)
  label(0,-2.98,have?'Owned':'★ '+a.price,.412,yellow,ink)
 })
}
const night=()=>life.weather===4
function glow(X,Y,r){
 oval(X,Y,r,r,tones(c.createRadialGradient(X,Y,0,X,Y,r),['#fffbcbb8','#ffdb6555','#ffe26a00']))
}
function nightSky(){
 rect(0,0,W,H,0,grad(0,H*.76,'#0b113c','#37317b','#8c6995'))
 for(let i=0;i<188;i++){
  let X=((i*.618034-yaw/TAU)%1+1)%1*W,Y=(i*.38177+sin(i*7.3)*.22+1)%1*H*.48
  if(i%8===0)shine(X,Y,2.7+1.25*sin(t*2+i))
  else oval(X,Y,1.12,1.12,'#dcefffca')
 }
 let X=(((.74-yaw/TAU)%1+1)%1)*W,Y=H*.123,r=min(W,H)*.055
 glow(X,Y,r*2.4)
 oval(X,Y,r,r,'#fff6c7')
 for(let i=0;i<4;i++)oval(X+r*.52*cos(i*2),Y+r*.52*sin(i*2),r*.115,r*.14,'#eadbb3')
}
// Conversation choices and a travel book for the residents of Fern City.
const locals=[
 {name:'Pip',X:2.25,Z:7.9,col:'#388de9',area:'Forest trail',at:1,hello:'Shhh! I’m counting mushrooms. I got to seven, then one turned out to be a hat.',ask:'How do I earn coins?',reply:'Try Forest ranger in Jobs. Pick up three cans to earn 40 coins. I’ll count them with you!',joke:'What do you call a sleeping kiwi? A snoozeberry!'},
 {name:'Poppy',penguin:true,X:-3.2,Z:60,col:'#e94c89',area:'Fern City',at:0,hello:'A penguin in the city! I followed the smell of cheese all the way from the ice.',ask:'Where’s the best pizza?',reply:'Kiwi Pizza, just west of Pop Guns. Order a slice from your phone if your feet are tired.',joke:'Why did I bring a ladder to dinner? The pizza was deep pan!'},
 {name:'Koa',X:14,Z:73,col:'#f29626',area:'Sky Hangar',at:13,hello:'I can’t fly with these little wings. Good thing I’ve got a helicopter!',ask:'Can you teach me to fly?',reply:'Try the Bumble. Push up to fly and let go to hover. Tap Height to soar over the trees.',joke:'I tried to park a plane in my garden. The neighbours said it was a little over the hedge.'},
 {name:'Pebble',penguin:true,X:28,Z:60,col:'#8a57db',area:'Coral Bay',at:7,hello:'Welcome to my favourite beach! I raced a speedboat yesterday.',ask:'Who won the race?',reply:'The boat won, but I found a shiny shell. I’m counting that as a win too.',joke:'What’s my favourite snack? Ice krispies!'},
 {name:'Fern',X:-29,Z:72,col:'#1ca882',area:'Car dealership',at:11,hello:'I just got back from the mountains. There’s still snow in my backpack!',ask:'What should I take?',reply:'A Trail 4x4 is great for the dirt road. At the steep bits, park it and tap Climb. The ropes are free.',joke:'Mountains are the funniest things. They’re hill-arious!'}
]
function pal(f){
 let b=.055*sin(t*3+f.Z),p=f.penguin
 shade(.76)
 for(let j of [-1,1])oval(j*.34,-.112,.284,.135,'#f29427',j*.22)
 c.translate(0,b)
 let fur=p?'#233c64':'#a76a42'
 oval(0,-.95,.77,.86,fur)
 for(let j of [-1,1])oval(j*.717,-1.02,.195,.477,fur,j*(.52+.14*sin(t*4)))
 oval(0,-.88,.59,.675,p?'#fff9ee':'#edd19d')
 oval(0,-1.44,.76,.161,f.col)
 rect(.25,-1.48,.28,.69,.08,f.col)
 oval(0,-1.97,.75,.708,fur)
 for(let j of [-1,1]){
  oval(j*.26,-1.91,.384,.441,p?'#fffdf5':'#d9a261')
  oval(j*.311,-1.96,.115,.158,'#201c23');oval(j*.311-.035,-2.02,.044,.045,'white')
  oval(j*.45,-1.757,.106,.055,'#fa9981')
 }
 if(p)poly([-.227,-1.826,0,-1.96,.227,-1.826,0,-1.65],orange)
 else{poly([-.151,-1.85,.109,-1.85,-.22,-1.09],'#fda02b');oval(0,-1.842,.141,.079,yellow)}
 oval(0,-2.46,.655,.375,f.col)
 rect(-.72,-2.52,1.44,.235,.12,cream)
 if(p)oval(0,-2.86,.214,.2,cream)
 else oval(-.36,-2.416,.58,.127,f.col)
}
function neighbours(){
 if(trip||cab)return
 for(let f of locals){
  let d=hypot(x-f.X,z-f.Z)
  if(d>35)continue
  add(f.X,f.Z,1.7,()=>{
   pal(f)
   if(d<16){
    let h=-3.69+.06*sin(t*3)
    rect(-1.04,h-.35,2.08,.66,.23,cream,ink,.043)
    poly([-.14,h+.28,0,h+.49,.14,h+.28],cream)
    label(0,h,f.name,.42,ink)
   }
  },0,true)
 }
}
function tapFriend(u,v){
 if(trip||mode||cab||car!==null)return false
 for(let f of locals){
  let p=P(f.X,1.92,f.Z)
  if(hypot(x-f.X,z-f.Z)<16&&p.d>depth-.2&&abs(p.x-u)<p.k*1.04&&abs(p.y-v)<p.k*2.09){chat(f);return true}
 }
 return false
}
function friendBook(){
 modal('Meet friends','<p>'+life.friends.length+' of '+locals.length+' friends made. Visit a friend to chat.</p>')
 for(let f of locals)opt((f.penguin?'🐧 ':'🥝 ')+f.name+(life.friends.includes(f.name)?' ♥':''),f.area,()=>{
  visit(f.at);x=f.X-1.35;z=f.Z-3.3;yaw=-.41;facing=.46;zoom=1.26
  chat(f)
 })
 back()
}
function chat(f,reply=f.hello){
 let met=life.friends.includes(f.name)
 modal((f.penguin?'🐧 ':'🥝 ')+f.name+' the '+(f.penguin?'penguin':'kiwi'),'<canvas id="friendArt" width="200" height="176"></canvas><p class="speech">'+reply+'</p>')
 let old=c;c=$('#friendArt').getContext('2d');paint(100,161,47,()=>pal(f));c=old
 opt(f.ask,'',()=>chat(f,f.reply))
 opt('Tell me a joke!','',()=>chat(f,f.joke))
 if(!met)opt('Let’s be friends!','♥',()=>{
  life.friends.push(f.name);saveLife();chat(f,'Yes! Now you can find me in Friends any time. High five!')
 })
 opt('See you later!','',close,'cta')
}
// Summit Park. The height field has a sloping trail and roped rock steps.
const peaks=[
 {name:'Fern Ridge',end:42,grade:.17,ledges:[22],pay:20,trail:'#f1be73',ground:'#77b95f',rock:'#856759',snow:36},
 {name:'Ruby Peak',end:60,grade:.22,ledges:[22,42],pay:35,trail:'#ffbd7a',ground:'#d48457',rock:'#964634',snow:48},
 {name:'Ice Crown',end:78,grade:.26,ledges:[22,42,60],pay:50,trail:'#a6deec',ground:'#90b5d1',rock:'#4d6991',snow:14}]
let peak=peaks[0],rope=null,finished=false,campCoins=[]
const ridgeCenter=Z=>1.75*sin(Z*.143)*sin(Z*.064)
function ridgeY(Z){
 let h=clamp(Z-4,0,peak.end-9)*peak.grade
 for(let L of peak.ledges)h+=3.6*clamp((Z-L)/2,0,1)
 return h-max(0,Z-peak.end-3)*1.5
}
function peakMenu(){
 modal('Summit Park','<p>Follow the trail to the flag. At each rock face tap Climb. Reach a summit to earn coins!</p>')
 if(trip==='hike')opt('Keep climbing',peak.name,close)
 peaks.forEach((a,i)=>opt('🏔️ '+a.name+(life.summits.includes(i)?' ✓':''),a.ledges.length+' rope'+(i?'s':'')+' • ★ '+a.pay,()=>startHike(i)))
 if(!life.cars.includes(6))opt('Visit Kiwi Cars','Trail 4x4 • ★ 45',()=>visit(11))
 else if(trip==='hike'&&!rope)opt(car===6?'Park 4x4':'Drive 4x4','',()=>{close();car=car===6?null:6;carAngle=yaw;jump=vy=0})
 opt('Back to Fern City','Free',()=>visit(14))
}
function startHike(i){
 visit(14);peak=peaks[i];trip='hike';x=z=yaw=0;facing=PI-.76;zoom=1;rope=null;finished=false
 car=life.cars.includes(6)?6:null;carAngle=0
 campCoins=Array.from({length:floor(peak.end/6)},(_,j)=>6+j*6).filter(Z=>Z<peak.end-2&&!peak.ledges.some(L=>abs(L-Z)<4))
 toast(car===6?'4x4 ready! Follow the trail to the ropes':'Walk uphill and tap Climb at each rope')
}
function hikingPhone(){
 modal('Trail phone','<p>'+peak.name+' • '+Math.round(ridgeY(z))+' m up • '+life.summits.length+'/3 summits</p>',true)
 opt('Summit Park','Trails & 4x4',peakMenu);opt('Weather',climates[life.weather],weatherMenu)
 opt('Outfit','Change',outfits);opt('Back to town','Free',()=>visit(14))
}
function atCliff(){
 return !rope&&peak.ledges.some(L=>z>=L-4&&z<L)
}
function climb(){
 if(!atCliff())return
 let L=peak.ledges.find(L=>z<L)
 car=null;rope={x,z,L,start:t};jump=vy=0;yaw=facing=0;release()
 toast('Climbing! Hang on tight!')
}
function hikeAction(){
 if(rope)return
 if(atCliff())return climb()
 if(finished)return peakMenu()
 if(car!==null){car=null;toast('4x4 parked • Continue on foot');return}
 peakMenu()
}
function hikeStep(dt){
 if(rope){
  let q=clamp((t-rope.start)/2.65,0,1)
  yaw=facing=0;speed=1;stride+=dt*13
  x=mix(rope.x,ridgeCenter(rope.L),min(1,q*4))
  z=q<.25?mix(rope.z,rope.L,q*4):mix(rope.L,rope.L+2.8,(q-.25)/.75)
  if(q>=1){rope=null;toast('Made it! Keep heading uphill.')}
  return
 }
 yaw+=dt*2*(key('KeyE')-key('KeyQ'))
 let u=jx+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),v=jz+key('KeyW','ArrowUp')-key('KeyS','ArrowDown'),m=hypot(u,v)
 speed=mix(speed,min(1,m),min(1,dt*14))
 if(m>.065){
  let a=yaw+atan2(u,v),k=dt*min(1,m)*(car===6?13:t<fedUntil?8.6:5.47)
  let Z=clamp(z+cos(a)*k,-3,peak.end+2)
  for(let L of peak.ledges){
   if(z<L&&Z>=L-.63)Z=L-.63
   if(z>L+2&&Z<=L+2.25)Z=L+2.25
  }
  z=Z;x=clamp(x+sin(a)*k,ridgeCenter(z)-7.5,ridgeCenter(z)+7.5)
  facing+=atan2(sin(a-facing),cos(a-facing))*min(1,dt*15);carAngle=a;stride+=dt*13
 }
 if(jump){vy-=13.7*dt;jump=max(0,jump+vy*dt)}
 campCoins=campCoins.filter(Z=>{
  if(hypot(z-Z,x-ridgeCenter(Z))>1.9)return true
  money(2);return false
 })
 if(!finished&&z>=peak.end-2){
  finished=true
  let i=peaks.indexOf(peak)
  if(!life.summits.includes(i))life.summits.push(i)
  money(peak.pay);toast(peak.name+' conquered! +'+peak.pay+' coins')
 }
}
function hikeHud(){
 $('#actions').hidden=pad.hidden=!!rope;$('#nav').hidden=false;$('#nav').ariaLabel='Mountain trails'
 $('#keys').hidden=true;$('#ride').hidden=!rope
 $('#place').textContent=peak.name
 $('#meters').textContent=Math.round(ridgeY(z))+' m up'
 if(rope)$('#ride').textContent='Climbing • '+floor(100*clamp((t-rope.start)/2.65,0,1))+'%'
 $('#use').hidden=!!rope
 $('#use').textContent=atCliff()?(car===6?'Park & climb':'Climb rope'):finished?'Next mountain':car===6?'Park 4x4':'Trail map'
 $('#jumpicon').style.display=car===6||atCliff()?'none':''
 $('#actionName').textContent=atCliff()?'Climb':car===6?'Horn':'Jump'
 if(!rope&&!finished){
  let L=peak.ledges.find(H=>H>z)??peak.end
  let a=atan2(ridgeCenter(L)-x,L-z)-yaw
  paint(W*.5,H<500?H*.29:H*.204,1,()=>poly([-10,10,0,-16,10,10,0,6],yellow,ink,2.25),a)
 }
}
function alpineSky(){
 if(night())nightSky()
 else rect(0,0,W,H,0,grad(0,H*.59,'#459bde','#aceaff','#fff3d4'))
 for(let row=0;row<2;row++)for(let j=0;j<13;j++){
  let u=(((j/13-yaw/TAU+row*.044)%1+1)%1)*W*1.7-W*.35
  let v=H*(.21+.088*sin(j*4.63+row)+row*.095+ridgeY(z)*.003)
  let r=H*(.19+.064*cos(j*92)),col=night()?['#423e79','#2d3262']:row?['#6389a5','#456a8b']:['#9bc2d8','#89a6ca']
  poly([u-r*1.53,v+r*1.54,u,v,u+r*1.25,v+r*1.54],col[0])
  poly([u,v,u+r*.17,v+r*.73,u+.05*r,v+r*.82,u+r*.37,v+r*1.54,u+r*1.25,v+r*1.54],col[1])
  poly([u-r*.46,v+r*.47,u,v,u+r*.51,v+r*.63,u+r*.17,v+r*.42,u+r*.08,v+r*.52,u-.09*r,v+r*.29,u-r*.27,v+r*.45,u-r*.24,v+r*.33],night()?'#829bcd':'#f3ffff')
 }
 rect(0,H*.55,W,H*.55,0,night()?'#2b375b':'#7194a9')
}
function fir(snow){
 shade(1.26)
 rect(-.19,-2.6,.38,2.6,.04,'#593c36')
 for(let i=0;i<3;i++){
  let a=1.56-i*.29,h=-.77-i*1.03
  poly([-a,h,.05,h-2.45,a,h,0,h+.17],['#15544d','#196960','#2d8965'][i])
  poly([0,h-2.45,a,h,.11,h-.34],'#143b495c')
  if(snow)poly([-a*.76,h-.56,.05,h-2.45,a*.7,h-.75,a*.26,h-1,0,h-.57,-a*.25,h-.97],'#e4f9ff')
 }
}
function hikeScene(){
 depth=(car===6?13:10.8)*zoom
 let h=ridgeY(z)
 const peakEye=4.25
 eye=h+peakEye;horizon=H*.77-F*peakEye/depth
 alpineSky()
 queue=[]
 const put=(U,V,w,fn,hide=false)=>{
  let p=P(U,ridgeY(V),V)
  if(p.d<1.5||p.d>85||p.x<-p.k*w||p.x>W+p.k*w||hide&&p.d<depth+.1&&abs(p.x-W/2)<p.k*(w+.9))return
  queue.push([p.d,()=>paint(p.x,p.y,p.k,fn)])
 }
 // Draw the sloped surface and cliff faces in depth order.
 const edges=[-16,-9,-3.12,-2.78,2.78,3.12,9,16]
 for(let V=-10;V<=peak.end+8;V+=2){
  let Y=ridgeY(V),Y1=ridgeY(V+2),U=ridgeCenter(V),U1=ridgeCenter(V+2)
  let cliff=peak.ledges.includes(V),ice=V>=peak.snow
  for(let j=0;j<edges.length-1;j++){
   let a=edges[j],b=edges[j+1]
   let d=P(U+(a+b)/2,0,V+1).d
   if(d< -4)continue
   let yA=max(0,abs(a)-9)*1.5,yB=max(0,abs(b)-9)*1.5
   let col=cliff?peak.rock:j===3?peak.trail:j===2||j===4?(ice?'#c2dceb':'#c29b69'):ice?'#e0f3fc':peak.ground
   let pts=[[U+a,Y-yA,V],[U+b,Y-yB,V],[U1+b,Y1-yB,V+2],[U1+a,Y1-yA,V+2]]
   queue.push([d+.05,()=>{
    face(pts,col)
    if((V/2+j)%2===0)face([pts[0],pts[1],pts[3]],'#324d6810')
    if(cliff&&j===3){
     for(let k of [-.78,.78])face([[U+k-.06,Y,V],[U+k+.06,Y,V],[U1+k+.06,Y1,V+2],[U1+k-.06,Y1,V+2]],yellow)
     for(let k=0;k<9;k++){
      let q=k/9,A=mix(U,U1,q),B=mix(Y,Y1,q)
      face([[A-.92,B,V+2*q],[A+.92,B,V+2*q],[A+.92,B+.12,V+2*q+.06],[A-.92,B+.12,V+2*q+.06]],cream)
     }
    }
   }])
  }
  if(V%4===0&&!cliff&&!peak.ledges.some(L=>abs(V-L)<4))for(let j of [-1,1]){
   let v=V,u=U+j*(4.85+sin(v*4+j)*1.27)
   put(u,v,2,()=>{
    if(cos(v*87+j*17)<.28&&V<peak.end-4)fir(ice)
    else{
     shade(1.2)
     poly([-1.08,0,-.81,-.8,.11,-1.31,.84,-.95,1.12,0],peak.rock)
     poly([-.81,-.8,.11,-1.31,.84,-.95,.17,-.63],ice?cream:'#ffffff5e')
    }
   },true)
  }
 }
 for(let L of peak.ledges)put(ridgeCenter(L)-2.5,L-1.3,1.9,()=>signpost('CLIMB','#b5452b'),true)
 for(let Z of campCoins)put(ridgeCenter(Z),Z,.6,()=>{
  shade(.44);c.translate(0,-1+.12*sin(t*4+Z));oval(0,0,.4,.41,yellow,0,cream,.05);label(0,0,'★',.44,'#b05b1e')
 })
 put(ridgeCenter(peak.end)+1.7,peak.end,3,()=>{
  shade(.7);line(0,0,0,-4.7,'#3a4256',.12)
  let a=.14*sin(t*4)
  poly([0,-4.7,2.35,-4.02+a,0,-3.31],finished?'#25c986':'#ee4646',cream,.044)
  shine(.62,-4.02,.33)
  if(finished)for(let i=0;i<36;i++)shine(3.6*sin(i*7),-5+((t*1.5+.375*i)%5),.1,i%2?cream:yellow)
 },true)
 queue.sort((a,b)=>b[0]-a[0])
 for(let [,fn] of queue)fn()
 let q=P(x,h,z)
 paint(q.x,q.y,q.k,()=>car===6?offroad(carAngle-yaw):bird())
 weatherArt()
}

// The bicycles share road movement and the vehicle slot with cars.
const bicycles=[
 {name:'Sunbeam',type:'City bike',price:10,speed:9,col:'#ffb92d'},
 {name:'Berry BMX',type:'High jumps',price:16,speed:11,col:'#ff4881'},
 {name:'Tide',type:'Road racer',price:24,speed:15,col:'#20d9d1'}
]
const cycling=()=>car>=7
function bikeShop(){
 modal('Bay Bikes','<p>★ '+wallet+' coins • Buy once and ride any time from My bikes. Tap Hop to jump!</p>')
 bicycles.forEach((b,i)=>{
  const have=life.bikes.includes(i)
  opt('<span style="color:'+b.col+'">●</span><span><b>'+b.name+'</b><br>'+b.type+' · '+b.speed+' m/s</span>',have?'Ride':'Buy ★ '+b.price,()=>{
   if(!have){
    if(wallet<b.price)return shortfall(b.price)
    life.bikes.push(i);money(-b.price)
   }
   mountBike(i)
  })
 })
 opt('Find paid work','Jobs',jobs)
}
function bikeGarage(){
 modal('My bikes','<p>'+(life.bikes.length?'Pick a bike to ride. It’ll come straight to you.':'Visit Bay Bikes beside Sky Hangar. Bikes start at 10 coins.')+'</p>')
 for(let i of life.bikes)opt(bicycles[i].name,car===7+i?'Riding':'Ride',()=>mountBike(i))
 opt('Visit bike shop','Free trip',()=>visit(15));back()
}
function mountBike(i){
 if(swimming()){close();toast('Swim to shore to ride');return}
 let leavingShop=mode==='bikes'
 close();if(mode)outside()
 if(leavingShop){x=26;z=77;yaw=-PI*.75;zoom=1}
 car=i+7;facing=carAngle=yaw+(leavingShop?.93:0);speed=jump=vy=0
 toast(bicycles[i].name+' • Pedal with the joystick or WASD')
}
function drawBike(i,angle=PI/2,rider=false){
 let b=bicycles[i],s=sin(angle),d=cos(angle),rim='#f5fffd',rubber='#1c2941'
 let r=i===1?.52:.61,spin=rider?stride:0
 // Project two wheels, a triangular frame and the moving pedal crank.
 let pt=(a,h,l=0)=>[a*s+l*d,-h-(a*d-l*s)*.245]
 function tube(A,B,col,w){line(...pt(...A),...pt(...B),col,w)}
 function wheel(a){
  let [u,v]=pt(a,r),f=hypot(s,.17)
  oval(u,v,r*f,r,'#c5eff452',0,rubber,i===1?.146:.11)
  oval(u,v,(r-.08)*f,r-.08,null,0,rim,.038)
  for(let n=0;n<10;n++){
   let h=n*TAU/10+spin
   line(u,v,u+cos(h)*(r-.11)*f,v+sin(h)*(r-.11),'#b6cbd7',.025)
  }
  oval(u,v,.092,.092,rubber);oval(u,v,.052,.052,b.col)
 }
 let rear=[-1.02,r],front=[1.02,r],seat=[-.37,1.41],fork=[.7,1.42],hub=[-.05,.59]
 shade(1.02+abs(s)*.7,.19)
 c.translate(0,rider?-jump:0)
 wheel(d>0?1.02:-1.02)
 for(let [A,B] of [[rear,seat],[seat,hub],[hub,rear],[seat,fork],[fork,hub],[fork,front]]){
  tube(A,B,rubber,.133);tube(A,B,b.col,.087)
 }
 tube([-.37,1.34],[-.45,1.57],rubber,.089)
 oval(...pt(-.45,1.58),.285,.088,rubber)
 wheel(d>0?-1.02:1.02)
 oval(...pt(...hub),.177,.177,rubber);oval(...pt(...hub),.109,.109,rim)
 function handle(){
  tube(fork,[.63,1.86],rubber,.084)
  tube([.63,1.86,-.59],[.63,1.86,.59],rubber,.095)
  for(let j of [-1,1])tube([.63,1.86,j*.42],[.63,1.86,j*.63],b.col,.124)
  if(i===0){
   let [U,V]=pt(1,1.64)
   rect(U-.33,V-.19,.66,.4,.08,'#dd9454',rubber,.038)
   for(let k=-1;k<=1;k++)line(U+k*.18,V-.17,U+k*.18,V+.17,'#ffce80',.045)
   rect(U-.37,V-.24,.74,.1,.04,'#ffdf9d')
  }
  if(d<0){oval(...pt(.85,1.37),.122,.122,cream,0,rubber,.035)}
 }
 if(d>=0)handle()
 if(rider){
  let [u,v]=pt(-.28,1.31)
  paint(u,v,.75,()=>bird(angle))
 }
 for(let j of [-1,1]){
  let foot=[-.05+j*cos(spin)*.29,.59+j*sin(spin)*.27,.34*j]
  tube(hub,foot,rubber,.058)
  if(rider){
   let knee=[.16+.13*j*cos(spin),1.16+.14*j*sin(spin),.36*j]
   tube([-.34,1.59,j*.22],knee,'#98502e',.119)
   tube(knee,foot,'#e78a34',.104)
   oval(...pt(...foot),.159,.072,'#ffb230')
  }
  tube([foot[0]-.115,foot[1]-.08,foot[2]],[foot[0]+.115,foot[1]-.08,foot[2]],rubber,.065)
 }
 if(d<0)handle()
 if(d>=0)oval(...pt(-1.04,1.34),.112,.084,'#ff4b38',0,cream,.03)
}
function bikeRoom(s){
 for(let i=0;i<3;i++)add((i-1)*4.24,5.3,2.25,()=>{
  rect(-1.98,-1.2,3.96,1.2,.11,s.dark)
  rect(-2.04,-1.28,4.08,.2,.07,cream)
  label(0,-.59,bicycles[i].type,.4,cream)
  paint(0,-1.3,1.04,()=>drawBike(i))
  rect(-1.68,-4.29,3.36,.88,.16,s.dark);label(-.52,-3.85,bicycles[i].name,.407,cream)
  label(1.07,-3.85,life.bikes.includes(i)?'Owned':'★ '+bicycles[i].price,.345,yellow)
 })
}

let last=performance.now(),lastDraw=0
function frame(now){
let dt=min(.24,(now-last)/1000);last=now
for(let i=0;i<8;i++)step(dt/8)
if(!paused||now-lastDraw>250){draw();lastDraw=now}if(previewing)drawPreview();$('#load').hidden=true;requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

