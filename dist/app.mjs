import { C, MAX_SPEED, relativity, circularSpeed, circularAltitude, orbitalPeriod, EARTH_RADIUS, newClock, advance } from './physics.mjs';

const $ = id => document.getElementById(id);
const parts = [
  { title:'One light beam. Two different clocks.', description:'A pulse bounces between two mirrors. Give its satellite a horizontal velocity and compare the moving light clock with the laboratory clock.', label:'LIGHT-CLOCK OBSERVATORY', frame:'LAB FRAME', object:'SATELLITE VELOCITY', defaultSpeed:C*.5, range:'cosmic', scale:1, everydayMax:30000/3.6, note:'Special relativity only. Mirrors are 0.5 light-seconds apart. The pulse follows the same proper-time rate as the moving clock; its total laboratory-frame speed remains c. Horizontal and vertical distances share one spatial scale. The track repeats at the viewport boundary.', insight:'The longer path takes longer.', explanation:'In the laboratory frame, the moving light pulse takes a diagonal path between the mirrors. Light still moves at c, so each bounce takes more laboratory time. The moving clock accumulates less proper time. At everyday speeds the difference is real, but almost impossible to see.', formula:'Δτ = Δt / γ', next:'Life in orbit' },
  { title:'The Earth turns. The clocks disagree.', description:'Explore a satellite’s motion around Earth. In circular-orbit mode, speed and altitude are linked by gravity. Switch to artificial velocity to explore a different thought experiment.', label:'ORBITAL OBSERVATORY', frame:'EARTH-CENTRED INERTIAL', object:'SATELLITE VELOCITY', defaultSpeed:circularSpeed(400), range:'everyday', scale:60, everydayMax:40000/3.6, note:'Newtonian circular-orbit kinematics + special-relativistic clock rates. The reference is an ideal Earth-centred inertial coordinate clock, not a physical Earth-surface clock. Gravitational time dilation and Earth rotation are excluded, so this is not a GPS time-correction model.', insight:'A circular orbit chooses its own speed.', explanation:'At a fixed altitude there is one circular-orbit speed in this model. Changing the speed slider changes the corresponding altitude. Artificial-velocity mode uses a straight, schematic flyby and makes no claim to a free circular orbit. Real satellite clocks also respond to gravity.', formula:'v = √(GM / r)', next:'Time in flight' },
  { title:'Your flight arrives a little younger.', description:'Choose a commercial jet or a fighter, adjust its speed, and measure the tiny amount of proper time it loses relative to an ideal stationary ground-frame clock.', label:'FLIGHT OBSERVATORY', frame:'IDEAL GROUND LAB', object:'AIRCRAFT CRUISING SPEED', defaultSpeed:880/3.6, range:'everyday', scale:3600, everydayMax:3000/3.6, note:'An ideal constant-speed flight in a flat-spacetime ground laboratory. Altitude, gravity, Earth rotation, and takeoff are excluded. The 8,000 km track wraps at the edge. Both clock displays use the same selected simulation time scale.', insight:'Tiny does not mean zero.', explanation:'At 880 km/h, a full reference day of continuous flight loses about 28.7 nanoseconds to the speed effect alone. The analog clocks appear synchronized because that difference is truly tiny. Choose a longer time scale to accumulate a measurable difference, or a relativistic preset for an explicitly fictional aircraft.', formula:'Δt − Δτ', next:'The daily drive' },
  { title:'Even the morning commute counts.', description:'Drive at an ordinary road speed and see just how small relativity can be. The mathematics is the same as in space; the scale of the result is very different.', label:'COMMUTE OBSERVATORY', frame:'IDEAL ROAD LAB', object:'CAR COMMUTING SPEED', defaultSpeed:50/3.6, range:'everyday', scale:3600, everydayMax:200/3.6, note:'An ideal constant-speed journey relative to a stationary road laboratory. Gravity, Earth rotation, stops, and acceleration transients are excluded. The schematic 200 km road repeats at the boundary. The one-day figure assumes continuous driving at the selected speed.', insight:'Relativity is already in your routine.', explanation:'A moving car accumulates less proper time than an ideal clock stationary in the road frame. At 50 km/h the deficit is about 3.86 picoseconds per hour. It is far too small to notice, but a cancellation-resistant calculation can still preserve it.', formula:'dτ = dt √(1 − β²)', next:'Chasing light' },
  { title:'Can you make a spacecraft reach c?', description:'One last experiment. Push a 1,000 kg spacecraft toward the universal speed limit. Watch its time slow down, then confront the boundary that mass cannot cross.', label:'DEEP-SPACE TEST RANGE', frame:'IDEAL EARTH INERTIAL', object:'SPACECRAFT VELOCITY', defaultSpeed:C*.9, range:'cosmic', scale:1, everydayMax:C, note:'A fictional spacecraft acceleration experiment in flat spacetime. Rest mass stays 1,000 kg until you explicitly choose the hypothetical massless transformation. The 6 light-second track wraps at the edge. Earth is a reference-frame marker; gravitational effects are excluded.', insight:'Closer forever. Never across.', explanation:'As a massive spacecraft approaches c, its Lorentz factor and required kinetic energy grow without bound. Reducing its rest mass to zero is not a physical shortcut: the final permission experiment deliberately replaces it with a different, idealized null-path model.', formula:'K = (γ − 1)mc²', next:'' },
];

function makeState(p) { return { speed:p.defaultSpeed, range:p.range, scale:p.scale, clock:newClock(), distance:0, angle:0, running:true, massless:false, altitude:400, orbitMode:'circular', reachedBoundary:false, trail:[], lastTrailX:null }; }
let states=parts.map(makeState), active=0, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let previous=performance.now(), lastPaint=0, toastTimer;
const canvas=$('scene'), ctx=canvas.getContext('2d');
const number = (n, digits=3) => n.toLocaleString('en-US',{maximumFractionDigits:digits});
function scientific(n, digits=3) { return n.toExponential(digits).replace('e-','e−').replace('e+','e+'); }
function precise(n) { if(n===0)return '0'; if(Math.abs(n)<.00001)return scientific(n,3); return number(n,Math.abs(n)<1?9:6); }
function timeAmount(s) {
  if(s===0)return '0 s';
  const units=[[86400,'days'],[3600,'h'],[60,'min'],[1,'s'],[1e-3,'ms'],[1e-6,'μs'],[1e-9,'ns'],[1e-12,'ps'],[1e-15,'fs']];
  for(const [unit,label] of units) if(Math.abs(s)>=unit) return `${number(s/unit,3)} ${label}`;
  return `${scientific(s,3)} s`;
}
function clockTime(t) {
  const days=Math.floor(t/86400), hours=Math.floor(t/3600)%24, minutes=Math.floor(t/60)%60, seconds=t%60;
  return `${days?days+'d ':''}${String(hours).padStart(2,'0')}:${String(minutes).padStart(2,'0')}:${seconds.toFixed(3).padStart(6,'0')}`;
}
function gammaText(f) { return f.gammaExcess>0&&f.gammaExcess<1e-5 ? `1 + ${scientific(f.gammaExcess)}` : number(f.gamma,7); }
function rateText(f) { return f.deficit>0&&f.deficit<1e-5 ? `1 − ${scientific(f.deficit)}` : number(f.rate,9); }
function notify(message) { $('toast').textContent=message; $('toast').classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('toast').classList.remove('show'),4800); }
function rangeFill(el) { const pct=(Number(el.value)-Number(el.min))/(Number(el.max)-Number(el.min))*100;el.style.setProperty('--progress',`${pct}%`); }
function flush(now=performance.now()) {
  const dt=Math.max(0,Math.min((now-previous)/1000,1)); previous=now;
  const s=states[active];
  if(!s.running||document.hidden)return;
  const simDt=dt*s.scale;
  advance(s.clock,simDt,s.speed,s.massless);
  s.distance+=(s.massless?C:s.speed)*simDt;
  if(active===1&&s.orbitMode==='circular')s.angle=(s.angle+s.speed/(EARTH_RADIUS+s.altitude*1000)*simDt)%(2*Math.PI);
}

function presetSpecs() {
  if(active===4) return [['10% c',C*.1],['50% c',C*.5],['90% c',C*.9],['99% c',C*.99],['99.9% c',C*.999],['99.99% c',C*.9999]];
  return [['Walking',5/3.6],['Car',50/3.6],['Jet',880/3.6],['Fighter',2450/3.6],['Orbital',circularSpeed(states[1].altitude)],['10% c',C*.1],['50% c',C*.5],['90% c',C*.9],['99% c',C*.99],['99.9% c',C*.999]];
}
function updatePresets() {
  $('presets').replaceChildren(...presetSpecs().map(([label,speed])=>{
    const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.speed=speed;
    b.title=`${number(speed*3.6,2)} km/h · ${number(speed,3)} m/s`;
    b.setAttribute('aria-label',`${label}: ${number(speed*3.6,2)} kilometres per hour`);
    b.disabled=states[active].massless;
    b.addEventListener('click',()=>{if(active===1&&label==='Orbital')setAltitude(states[1].altitude);else setSpeed(speed,{preset:true});});return b;
  }));
}
function setupSlider() {
  const s=states[active], p=parts[active], slider=$('velocity'), circular=active===1&&s.orbitMode==='circular';
  slider.disabled=s.massless;
  $('speed-range').hidden=circular||active===4;
  $('speed-range').value=s.range;
  if(circular){slider.min=circularSpeed(100000);slider.max=circularSpeed(160);$('slider-min').textContent=`${number(Number(slider.min)*3.6,0)} km/h`;$('slider-max').textContent=`${number(Number(slider.max)*3.6,0)} km/h`;}
  else {slider.min=0;slider.max=(s.range==='cosmic'||active===4)?C:p.everydayMax;$('slider-min').textContent='0';$('slider-max').textContent=(s.range==='cosmic'||active===4)?'c · locked for mass':`${number(p.everydayMax*3.6,0)} km/h`;}
  slider.step='any';slider.value=s.speed;slider.setAttribute('aria-label',parts[active].object.toLowerCase());
  slider.setAttribute('aria-valuetext',`${number(s.speed,3)} metres per second, ${number(s.speed/C*100,8)} percent of c`);
  rangeFill(slider);
  $('orbit-controls').hidden=active!==1;$('orbit-mode').value=s.orbitMode;$('altitude').value=s.altitude;$('altitude').disabled=s.orbitMode==='artificial';rangeFill($('altitude'));
  $('altitude-readout').textContent=`${number(s.altitude,1)} km`;
  $('orbit-status').textContent=s.orbitMode==='circular'?`Circular period: ${number(orbitalPeriod(s.altitude)/60,2)} min. Speed and altitude are linked.`:'Artificial straight flyby. This is not a freely orbiting satellite at the selected altitude.';
  $('orbit-status').style.color=s.orbitMode==='circular'?'var(--teal)':'var(--gold)';
  $('range-notice').textContent=s.massless?'Fictional transformation complete. The beam propagates at c in vacuum; it has no rest frame.':active===1&&circular?'Velocity changes automatically select the matching circular-orbit altitude. Other presets switch to artificial mode.':active===4?'Theoretical boundary: c = 299,792,458 m/s. Massive speeds stop strictly below c.':s.speed>p.everydayMax?'Relativistic thought experiment. This speed is not physically achievable for this everyday vehicle.':s.range==='cosmic'?'Large range: ordinary speeds sit very close to zero. Use a preset or switch to the everyday range.':'Everyday speeds: expect nearly synchronized clock hands and very small numerical differences.';
  $('scene-scale').textContent=active===0?'Spatial scale: 0.5 light-second mirror gap · equal x/y units':active===1&&circular?'Orbit to scale in radius · same selected simulation time':active===2?(s.range==='cosmic'?'Spatial scale: 6 light-seconds · repeating flight track':'Spatial scale: 8,000 km · repeating flight track'):active===3?(s.range==='cosmic'?'Spatial scale: 6 light-seconds · repeating road track':'Spatial scale: 200 km · repeating road track'):'Spatial scale: 6 light-seconds · repeating track';
  if(reduced)$('scene-scale').textContent+=' · motion reduced';
  $('motion-toggle').textContent=reduced?'Enable motion':'Reduce motion';$('motion-toggle').setAttribute('aria-pressed',String(reduced));
}
function setSpeed(speed,{preset=false,boundary=false}={}) {
  flush(); const s=states[active];if(s.massless)return;
  if(!Number.isFinite(speed))return;
  const hitLimit=speed>=MAX_SPEED;
  s.speed=Math.min(MAX_SPEED,Math.max(0,speed));s.trail=[];
  if(active===1&&preset){s.orbitMode='artificial';notify('Artificial velocity selected. The satellite is shown on a straight flyby, not a circular orbit.');}
  if(active===1&&s.orbitMode==='circular'){s.altitude=Math.min(100000,Math.max(160,circularAltitude(s.speed)));s.speed=circularSpeed(s.altitude);}
  if(active!==4&&s.speed>parts[active].everydayMax)s.range='cosmic';
  if(active===4&&(boundary||hitLimit)){s.reachedBoundary=true;notify('Boundary locked: a massive spacecraft cannot reach c.');if(!$('permission-dialog').open)$('permission-dialog').showModal();}
  setupSlider();renderNumbers();
}
function renderPart(scroll=false) {
  const p=parts[active],s=states[active];document.body.dataset.part=active;
  $('challenge-slider-slot').hidden=active!==4;
  if(active===4)$('challenge-slider-slot').append($('velocity-control'));
  else document.querySelector('.control-panel').insertBefore($('velocity-control'),$('orbit-controls'));
  $('range-velocity-label').textContent=active===4?'SPACECRAFT VELOCITY':'VELOCITY';
  document.querySelectorAll('.chapter').forEach(b=>{const selected=Number(b.dataset.part)===active;b.classList.toggle('active',selected);if(selected)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
  $('chapter-kicker').textContent=active===4?'FINAL EXPERIMENT / THE SPEED OF LIGHT CHALLENGE':`EXPERIMENT 0${active+1} / SPECIAL RELATIVITY`;
  $('experiment-title').textContent=p.title;$('experiment-description').textContent=p.description;$('current-part').textContent=`0${active+1}`;
  $('scene-label').textContent=p.label;$('frame-label').textContent=`REFERENCE: ${p.frame}`;$('velocity-label').textContent=p.object;
  $('reference-clock-label').textContent=active===4?'EARTH-FRAME CLOCK':'REFERENCE CLOCK';$('object-clock-label').textContent=s.massless?'LIGHTLIKE PATH':'MOVING CLOCK';
  $('proper-caption').textContent=s.massless?'Null segment · no rest frame':'Proper time · Δτ';$('simulation-note').textContent=p.note;
  if(s.massless)$('simulation-note').textContent+=' The massive journey has ended. Zero proper time refers only to the new null segment.';
  $('insight-number').textContent=`0${active+1} /`;$('insight-title').textContent=p.insight;$('insight-text').textContent=p.explanation;$('insight-formula').textContent=p.formula;
  $('next-chapter').hidden=active===4;$('next-chapter').textContent=`Next: ${p.next} ↗`;$('replay').hidden=active!==4;
  $('chapter-footer-copy').textContent=active===4?'The universe has a final say.':'The same physics. A different scale.';
  $('time-scale').value=s.scale;$('play-toggle').innerHTML=s.running?'Ⅱ <span>Pause</span>':'▶ <span>Resume</span>';$('play-toggle').setAttribute('aria-pressed',String(s.running));
  document.querySelectorAll('.mass-metric').forEach(el=>el.hidden=active!==4);
  $('final-result').hidden=active!==4||!s.massless;
  updatePresets();setupSlider();renderNumbers();
  if(scroll){$('lab').scrollIntoView({behavior:reduced?'instant':'smooth',block:'start'});}
}
function renderNumbers() {
  const s=states[active],massless=s.massless,f=massless?null:relativity(s.speed),speed=s.speed;
  $('reference-time').textContent=clockTime(s.clock.reference);
  $('object-time').textContent=massless?'0 s · null path':clockTime(s.clock.proper);
  $('reference-dial').style.setProperty('--angle',`${s.clock.reference%60*6}deg`);
  $('object-dial').hidden=massless;$('object-dial').style.setProperty('--angle',`${s.clock.proper%60*6}deg`);
  const cosmic=s.range==='cosmic'||active===4;
  $('speed-main').textContent=active===4?number(speed,3):cosmic?precise(speed/C*100):number(speed*3.6,2);
  $('speed-unit').textContent=active===4?'m/s':cosmic?'% of c':'km/h';
  $('speed-conversions').textContent=active===4?`${number(speed/1000,6)} km/s · ${number(speed/C*100,8)}% of c · ${number(speed*3.6,3)} km/h`:`${number(speed,6)} m/s · ${number(speed*3.6,3)} km/h`;
  $('beta-metric').textContent=`${precise(speed/C*100)}% of c`;
  $('gamma-metric').textContent=massless?'Undefined · no rest frame':gammaText(f);
  $('rate-metric').textContent=massless?'Not defined for light':rateText(f);
  $('mass-metric').textContent=massless?'0 kg':'1,000 kg';
  $('energy-metric').textContent=massless?'Different null-path model':f.gammaExcess===0?'0 J':`${scientific(f.gammaExcess*1000*C*C,3)} J`;
  $('difference-label').textContent=massless?'PROPER TIME ALONG THIS LIGHTLIKE PATH':'ACCUMULATED TIME DIFFERENCE';
  $('time-difference').textContent=massless?'ZERO':timeAmount(s.clock.lag);
  $('slower-label').textContent=massless?'A mathematical null interval, not a photon’s subjective clock.':f.deficit===0?'Same rate at rest in this frame.':`${precise(f.deficit*100)}% slower than the reference clock.`;
  $('daily-difference').textContent=massless?'Zero proper time along the null segment':`${timeAmount(86400*f.deficit)} behind`;
  $('history-note').textContent=massless?'The original massive history is not reset or relabelled as zero.':'Live total integrates every speed you select.';
  $('limit-warning').hidden=active!==4||massless||!(s.speed>=.99*C||s.reachedBoundary);
  document.querySelectorAll('#presets button').forEach(b=>{const match=Math.abs(Number(b.dataset.speed)-speed)<Math.max(.0001,speed*1e-12);b.classList.toggle('active',match);b.setAttribute('aria-pressed',String(match));});
}

document.querySelectorAll('.chapter').forEach(b=>b.addEventListener('click',()=>{flush();active=Number(b.dataset.part);renderPart();}));
$('next-chapter').addEventListener('click',()=>{flush();active=Math.min(4,active+1);renderPart(true);});
$('velocity').addEventListener('input',()=>{const s=states[active],value=Number($('velocity').value);setSpeed(value,{boundary:active===4&&value>=MAX_SPEED});});
$('speed-range').addEventListener('change',()=>{flush();const s=states[active];s.range=$('speed-range').value;if(s.range==='everyday'&&s.speed>parts[active].everydayMax){s.speed=parts[active].everydayMax;notify('Everyday range selected. Velocity set to the top of this range.');}s.trail=[];setupSlider();renderNumbers();});
$('orbit-mode').addEventListener('change',()=>{flush();const s=states[active];s.orbitMode=$('orbit-mode').value;if(s.orbitMode==='circular')s.speed=circularSpeed(s.altitude);s.trail=[];setupSlider();renderNumbers();});
function setAltitude(altitude) {flush();const s=states[1];s.altitude=altitude;s.orbitMode='circular';s.speed=circularSpeed(altitude);s.trail=[];setupSlider();updatePresets();renderNumbers();}
$('altitude').addEventListener('input',()=>setAltitude(Number($('altitude').value)));
document.querySelectorAll('[data-altitude]').forEach(b=>b.addEventListener('click',()=>setAltitude(Number(b.dataset.altitude))));
$('play-toggle').addEventListener('click',()=>{flush();states[active].running=!states[active].running;renderPart();});
$('reset-clock').addEventListener('click',()=>{flush();const s=states[active];s.clock=newClock();s.distance=0;s.angle=0;s.trail=[];renderNumbers();notify('This experiment’s clocks have been reset.');});
$('time-scale').addEventListener('change',()=>{flush();states[active].scale=Number($('time-scale').value);setupSlider();});
$('motion-toggle').addEventListener('click',()=>{reduced=!reduced;setupSlider();notify(reduced?'Scene motion reduced. Numerical clock calculations continue.':'Scene motion enabled.');});
for(const id of ['about-open','about-footer'])$(id).addEventListener('click',()=>$('about-dialog').showModal());
document.querySelectorAll('.dialog-close').forEach(b=>b.addEventListener('click',()=>b.closest('dialog').close()));
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d){const rect=d.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)d.close();}}));
$('permission-open').addEventListener('click',()=>$('permission-dialog').showModal());
$('keep-mass').addEventListener('click',()=>{$('permission-dialog').close();states[4].reachedBoundary=true;notify('Mass retained. You can approach c, but your spacecraft remains strictly below it.');renderNumbers();});
$('go-massless').addEventListener('click',()=>{
  flush();const s=states[4];s.massless=true;s.speed=C;s.range='cosmic';s.distance=0;s.trail=[];
  $('permission-dialog').close();renderPart();notify('Fictional transformation: spacecraft replaced by a massless beam. No photon rest frame is assigned.');
});
$('replay').addEventListener('click',()=>{flush();states=parts.map(makeState);active=0;previous=performance.now();renderPart(true);notify('All five experiments reset. Your journey starts again.');});
document.addEventListener('visibilitychange',()=>{previous=performance.now();});

// Canvas scenes share actual integrated displacement and the same simulation time as the clocks.
let W=1,H=1,DPR=1;
function resize() {const rect=canvas.getBoundingClientRect();W=rect.width;H=rect.height;DPR=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);}
new ResizeObserver(resize).observe(canvas);
function line(x1,y1,x2,y2,color,width=1,dash=[]) {ctx.beginPath();ctx.setLineDash(dash);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();ctx.setLineDash([]);}
function text(t,x,y,color='#a4bcb0',size=9,align='left') {ctx.font=`${size}px "Space Grotesk", Arial, sans-serif`;ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(t,x,y);ctx.textAlign='left';}
function circle(x,y,r,fill,stroke=null) {ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
function roundRect(x,y,w,h,r,fill,stroke=null){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}}
function stars(t=0) {
  const grad=ctx.createLinearGradient(0,0,W,H);grad.addColorStop(0,active===4?'#12172b':'#0f1e22');grad.addColorStop(1,'#13271f');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  for(let i=0;i<95;i++){const x=((Math.sin(i*133.7)*.5+.5)*W),y=(Math.cos(i*71.3)*.5+.5)*H;circle(x,y,i%7===0?1.1:.5,`rgba(199,222,210,${.13+(i%5)*.06})`);}
  if(active===4){const g=ctx.createRadialGradient(W*.7,H*.4,0,W*.7,H*.4,W*.5);g.addColorStop(0,'#8576be17');g.addColorStop(1,'#8576be00');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);}
}
function earth(cx,cy,r) {
  ctx.save();circle(cx,cy,r,'#24464a','#628780');ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();
  ctx.fillStyle='#6a8c70';ctx.beginPath();ctx.moveTo(cx-r*.85,cy-r*.5);ctx.bezierCurveTo(cx-r*.1,cy-r*1.1,cx+r*.1,cy-r*.2,cx-r*.2,cy+r*.05);ctx.bezierCurveTo(cx-r*.4,cy+r*.3,cx-r*.2,cy+r*.9,cx-r*.6,cy+r*.6);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(cx+r*.05,cy-r*.7);ctx.bezierCurveTo(cx+r*1.2,cy-r*.7,cx+r*1.1,cy+r*.1,cx+r*.3,cy+r*.1);ctx.lineTo(cx+r*.1,cy+r*.65);ctx.lineTo(cx-r*.03,cy+r*.2);ctx.closePath();ctx.fill();
  for(let i=-2;i<=2;i++){ctx.beginPath();ctx.ellipse(cx,cy+i*r*.3,r*Math.sqrt(1-(i*.3)**2),r*.12,0,0,Math.PI*2);ctx.strokeStyle='#9bc2b414';ctx.stroke();}
  const shade=ctx.createLinearGradient(cx-r,cy,cx+r,cy);shade.addColorStop(0,'#00000000');shade.addColorStop(.45,'#00000010');shade.addColorStop(1,'#000000b0');ctx.fillStyle=shade;ctx.fillRect(cx-r,cy-r,2*r,2*r);ctx.restore();circle(cx,cy,r+3,null,'#8ad8c522');
}
function satellite(x,y,scale=1,angle=0) {ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);roundRect(-11,-9,22,18,2,'#cedacc','#e4f0de');roundRect(-42,-11,27,22,1,'#2d6467','#71b5b4');roundRect(15,-11,27,22,1,'#2d6467','#71b5b4');for(let i=0;i<3;i++){line(-36+i*8,-10,-36+i*8,10,'#739b9666');line(20+i*8,-10,20+i*8,10,'#739b9666');}line(0,-9,0,-18,'#aebfa9');circle(0,-20,2,'#d7f5a5');ctx.restore();}
function spacecraft(x,y,scale=1,beta=0) {ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);if(beta>0){const flame=ctx.createLinearGradient(-65,0,-20,0);flame.addColorStop(0,'#d7f5a500');flame.addColorStop(1,'#c8f5b0');ctx.fillStyle=flame;ctx.beginPath();ctx.moveTo(-23,-6);ctx.lineTo(-25-45*beta,0);ctx.lineTo(-23,6);ctx.closePath();ctx.fill();}ctx.beginPath();ctx.moveTo(42,0);ctx.lineTo(8,-12);ctx.lineTo(-25,-10);ctx.lineTo(-15,0);ctx.lineTo(-25,10);ctx.lineTo(8,12);ctx.closePath();ctx.fillStyle='#d7e1d1';ctx.fill();ctx.strokeStyle='#f0f5e8';ctx.stroke();ctx.beginPath();ctx.moveTo(-1,-9);ctx.lineTo(-12,-28);ctx.lineTo(-19,-27);ctx.lineTo(-15,-7);ctx.fillStyle='#7da998';ctx.fill();ctx.beginPath();ctx.moveTo(-1,9);ctx.lineTo(-12,28);ctx.lineTo(-19,27);ctx.lineTo(-15,7);ctx.fill();roundRect(12,-4,12,8,3,'#5d928c');line(-5,0,6,0,'#7e9c91');ctx.restore();}
function aircraft(x,y,fighter=false) {ctx.save();ctx.translate(x,y);ctx.scale(W<550?.7:1, W<550?.7:1);ctx.beginPath();ctx.moveTo(48,0);ctx.bezierCurveTo(32,-9,-23,-7,-40,-5);ctx.lineTo(-49,-17);ctx.lineTo(-57,-17);ctx.lineTo(-52,2);ctx.lineTo(-38,7);ctx.lineTo(31,6);ctx.closePath();ctx.fillStyle=fighter?'#99b6ad':'#d9e5d4';ctx.fill();ctx.beginPath();ctx.moveTo(8,-3);ctx.lineTo(-17,-29);ctx.lineTo(-27,-29);ctx.lineTo(-15,0);ctx.lineTo(-25,25);ctx.lineTo(-13,25);ctx.lineTo(10,4);ctx.closePath();ctx.fillStyle='#8eb5a5';ctx.fill();for(let i=-30;i<31;i+=8)roundRect(i,-3,3,3,1,'#4e817c');ctx.restore();}
function car(x,y) {ctx.save();ctx.translate(x,y);ctx.scale(W<550?.8:1,W<550?.8:1);ctx.beginPath();ctx.moveTo(-45,10);ctx.lineTo(-42,-4);ctx.lineTo(-27,-8);ctx.lineTo(-13,-24);ctx.lineTo(13,-24);ctx.lineTo(29,-8);ctx.lineTo(43,-3);ctx.lineTo(47,10);ctx.closePath();ctx.fillStyle='#d0ec9d';ctx.fill();ctx.beginPath();ctx.moveTo(-21,-8);ctx.lineTo(-10,-20);ctx.lineTo(10,-20);ctx.lineTo(22,-8);ctx.closePath();ctx.fillStyle='#35554a';ctx.fill();line(1,-20,1,-8,'#acc283');for(const wheel of [-27,28]){circle(wheel,10,10,'#121d1b','#89a482');circle(wheel,10,4,'#879a84');}roundRect(38,-2,7,4,1,'#f3efc2');ctx.restore();}

function drawLightClock(s) {
  const groundY=H*.52, topY=H*.24, bottomY=H*.73, height=bottomY-topY;
  const left=65,right=W-65,span=right-left;
  const x=reduced?W*.63:left+((s.distance/C*(height/.5)+span*.55)%span);
  for(let i=0;i<=6;i++)line(left+i*span/6,65,left+i*span/6,H-48,'#93b2a00e');
  line(left,groundY,right,groundY,'#75958a22',1,[4,6]);
  const referenceX=Math.min(W*.22,120), referencePhase=reduced?0:(s.clock.reference*2)%2;
  const movingPhase=reduced?0:(s.clock.proper*2)%2;
  const refY=bottomY-height*(referencePhase<=1?referencePhase:2-referencePhase),movingY=bottomY-height*(movingPhase<=1?movingPhase:2-movingPhase);
  // Each half-bounce is 0.5 seconds of proper time, with mirrors 0.5 light-seconds apart.
  for(const [cx,py,color,moving] of [[referenceX,refY,'#81cfc6',false],[x,movingY,'#d7f5a5',true]]){
    roundRect(cx-30,topY-8,60,height+16,7,moving?'#d7f5a50c':'#7ddbd10a',moving?'#d7f5a52a':'#7ddbd12a');
    line(cx-22,topY,cx+22,topY,color,3);line(cx-22,bottomY,cx+22,bottomY,color,3);line(cx,topY,cx,bottomY,color+'35',1,[2,4]);
    ctx.shadowColor=color;ctx.shadowBlur=12;circle(cx,py,3.5,color);ctx.shadowBlur=0;
    text(moving?'MOVING CLOCK':'LAB CLOCK',cx,bottomY+27,color,7,'center');
  }
  if(!reduced){
    if(s.lastTrailX!==null&&Math.abs(x-s.lastTrailX)>span*.4)s.trail=[];
    const last=s.trail[s.trail.length-1];if(!last||Math.hypot(last[0]-x,last[1]-movingY)>1)s.trail.push([x,movingY]);
    s.lastTrailX=x;if(s.trail.length>180)s.trail.shift();
    if(s.trail.length>1){ctx.beginPath();ctx.strokeStyle='#d7f5a56a';ctx.lineWidth=1;ctx.moveTo(...s.trail[0]);s.trail.forEach(p=>ctx.lineTo(...p));ctx.stroke();}
  }
  satellite(x,topY-26,.4);
  text('c',referenceX+10,groundY,'#7ddbd1',13);text(`v = ${precise(s.speed/C*100)}% c`,W-30,65,'#d7f5a5',9,'right');
  line(x+36,groundY,x+36+Math.min(s.speed/C*50,50),groundY,'#d7f5a5',1.5);
  text('0.5 light-second mirror gap',20,H-43,'#7e9a8c',7);
}
function drawOrbit(s) {
  if(s.orbitMode==='artificial'){
    earth(W*.23,H*.66,Math.min(55,W*.12));const x=reduced?W*.65:50+(s.distance/(6*C)%1)*(W-100);
    line(30,H*.36,W-30,H*.36,'#d7f5a535',1,[4,5]);satellite(x,H*.36,W<550?.65:.9);
    text('ARTIFICIAL STRAIGHT FLYBY',W/2,H*.79,'#f2c77c',9,'center');text('No free circular orbit is implied.',W/2,H*.85,'#9cb0a0',8,'center');return;
  }
  const cx=W*.5,cy=H*.51,rOrbit=Math.min(H*.31,W*.34),rEarth=rOrbit*EARTH_RADIUS/(EARTH_RADIUS+s.altitude*1000),angle=reduced?-.7:s.angle-.7;
  circle(cx,cy,rOrbit,null,'#99b7a94a');circle(cx,cy,rOrbit*1.11,null,'#99b7a90b');line(cx-rOrbit-20,cy,cx+rOrbit+20,cy,'#a9c5b312',1,[2,5]);
  earth(cx,cy,rEarth);const x=cx+rOrbit*Math.cos(angle),y=cy+rOrbit*Math.sin(angle);
  line(cx,cy,x,y,'#c8d8b72a',1,[2,5]);satellite(x,y,W<550?.55:.7,angle+Math.PI/2);
  text(`h = ${number(s.altitude,1)} km`,22,68,'#c7ddb8',9);text(`T = ${number(orbitalPeriod(s.altitude)/60,2)} min`,W-22,68,'#c7ddb8',9,'right');text('EARTH',cx,cy+rEarth+18,'#91b1a1',8,'center');
}
function drawFlight(s) {
  const cosmic=s.range==='cosmic',worldWidth=cosmic?6*C:8000000,x=reduced?W*.58:55+(s.distance/worldWidth%1)*(W-110),y=H*.45;
  ctx.fillStyle='#8ebf9c07';ctx.beginPath();ctx.ellipse(W*.5,H*1.8,W*1.4,H*1.04,0,0,Math.PI*2);ctx.fill();
  for(let i=0;i<4;i++){const cx=W*(.15+i*.25),cy=H*(.25+(i%2)*.27);ctx.fillStyle='#b6d2ba08';ctx.beginPath();ctx.ellipse(cx,cy,47,7,0,0,Math.PI*2);ctx.fill();}
  line(35,y,W-35,y,'#91b7a22b',1,[3,7]);aircraft(x,y,s.speed>400);
  text(s.speed>parts[2].everydayMax?'FICTIONAL RELATIVISTIC FLIGHT':s.speed>=2000/3.6?'FIGHTER AIRCRAFT':'COMMERCIAL AIRCRAFT',W/2,H*.76,'#c7ddb8',9,'center');
  text('Same speed effect. No gravity or rotation included.',W/2,H*.82,'#7e9a8c',8,'center');
}
function drawRoad(s) {
  const cosmic=s.range==='cosmic',worldWidth=cosmic?6*C:200000,x=reduced?W*.55:55+(s.distance/worldWidth%1)*(W-110),y=H*.6;
  ctx.fillStyle='#1d3129';ctx.beginPath();ctx.moveTo(0,H*.55);for(let i=0;i<=10;i++)ctx.lineTo(i*W/10,H*(.48+.05*Math.sin(i*2)));ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fill();
  for(let i=0;i<8;i++){const tx=(i+.5)*W/8;line(tx,H*.54,tx,H*.45,'#314c39',3);ctx.fillStyle='#304e3a';ctx.beginPath();ctx.moveTo(tx,H*.36);ctx.lineTo(tx-12,H*.49);ctx.lineTo(tx+12,H*.49);ctx.closePath();ctx.fill();}
  ctx.fillStyle='#17211f';ctx.fillRect(0,y+12,W,55);line(0,y+13,W,y+13,'#7f9a7050');line(0,y+58,W,y+58,'#7f9a7050');line(0,y+39,W,y+39,'#b4c49d44',2,[20,20]);car(x,y+10);
  text(s.speed>parts[3].everydayMax?'FICTIONAL RELATIVISTIC DRIVE':'THE ORDINARY. THE EXTRAORDINARY.',W/2,H*.83,'#a9c998',9,'center');
}
function drawChallenge(s) {
  const x=reduced?W*.58:60+(s.distance/(6*C)%1)*(W-120),y=H*.47;
  earth(59,H*.74,W<550?20:28);text('EARTH FRAME',59,H*.74+(W<550?35:43),'#809d95',7,'center');
  line(28,y,W-28,y,'#b0bfca20',1,[3,7]);
  // Speed is integrated in metres; a 6-light-second track is used at every massive beta.
  if(s.massless){
    const g=ctx.createLinearGradient(Math.max(0,x-140),y,x,y);g.addColorStop(0,'#d7f5a500');g.addColorStop(1,'#efffd2');ctx.strokeStyle=g;ctx.lineWidth=3;ctx.shadowColor='#d7f5a5';ctx.shadowBlur=22;ctx.beginPath();ctx.moveTo(Math.max(0,x-140),y);ctx.lineTo(x,y);ctx.stroke();circle(x,y,4,'#f4ffe0');ctx.shadowBlur=0;
    text('NULL WORLDLINE',W/2,H*.72,'#d7f5a5',13,'center');text('Δτ = 0 · NO REST FRAME',W/2,H*.79,'#a0b79b',9,'center');
  }else{
    spacecraft(x,y,W<550?.65:.95,s.speed/C);
    const f=relativity(s.speed);text(`${number(s.speed/C*100,6)}% c`,W/2,H*.74,'#d7f5a5',18,'center');text(`ONBOARD RATE: ${rateText(f)} × EARTH-FRAME RATE`,W/2,H*.81,'#a2b5a7',8,'center');
    if(s.speed>=C*.99){roundRect(W*.5-81,61,162,22,3,'#f2c77c12','#f2c77c44');text('UNIVERSAL LIMIT AHEAD',W*.5,76,'#f2c77c',8,'center');}
  }
  // A worldline inset shows why the lightlike limit is a distinct path.
  const ix=W-86,iy=H-55;line(ix-30,iy,ix+28,iy,'#b1c7b044');line(ix-30,iy,ix-30,iy-52,'#b1c7b044');line(ix-30,iy,ix+20,iy-50,'#a1bda04a',1,[3,3]);line(ix-30,iy,ix-30+(s.speed/C)*50,iy-50,'#d7f5a5',1.5);text('ct',ix-39,iy-51,'#8a9f91',7);text('x',ix+31,iy+3,'#8a9f91',7);
}
function draw() {if(W<2||H<2)return;ctx.clearRect(0,0,W,H);stars();const s=states[active];if(active===0)drawLightClock(s);else if(active===1)drawOrbit(s);else if(active===2)drawFlight(s);else if(active===3)drawRoad(s);else drawChallenge(s);}
function frame(now) {flush(now);if(now-lastPaint>45){renderNumbers();draw();lastPaint=now;}requestAnimationFrame(frame);}
renderPart();resize();requestAnimationFrame(frame);
