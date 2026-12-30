const $ = (q, root = document) => root.querySelector(q);
const $$ = (q, root = document) => Array.from(root.querySelectorAll(q));

const menu = $('.toggle'), navigation = $('nav');
function setMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');
  navigation.classList.toggle('open', open);
}
menu.addEventListener('click',()=>setMenu(!navigation.classList.contains('open')));
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && navigation.classList.contains('open')){
    setMenu(false);
    menu.focus();
  }
});
document.addEventListener('focusin',e=>{if(!e.target.closest('header')) setMenu(false)});
window.matchMedia('(max-width:740px)').addEventListener('change',()=>setMenu(false));
const sections = $$('nav a').map(el=>[el,$(el.hash)]);
function updateNav(){
  let current = sections[0][0];
  if(window.scrollY+innerHeight>=document.documentElement.scrollHeight-3)current=sections.at(-1)[0];
  else for(const [link,section] of sections)if(section.getBoundingClientRect().top<=innerHeight*.32)current=link;
  for(const [link] of sections){
    if(link===current)link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
window.addEventListener('scroll',updateNav,{passive:true});
updateNav();
const filters = $$('[data-filter]'), cards=$$('article[data-kind]');
filters.forEach(button=>button.addEventListener('click',()=>{
  const category=button.dataset.filter;
  filters.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  $('.gallery').classList.toggle('filtered',category!=='all');
  cards.forEach(card=>{card.hidden=category!=='all' && card.dataset.kind!==category});
  const visible = cards.filter(card=>!card.hidden);
  $('#count').textContent=visible.length+(visible.length===1?' project shown':' projects shown');
}));

const dialog=$('#detail'), body=$('#body');
let demoTimeout;
function addVideo(box) {
  const app = box.dataset.app;
  const video=document.createElement('video');
  video.controls=true;
  video.playsInline=true;
  video.muted=true;
  video.setAttribute('aria-label',$('#project-title').textContent+' walkthrough');
  const fallback = () => {
    clearTimeout(demoTimeout);
    if(!box.isConnected || !box.contains(video))return;
    const p=document.createElement('p');
    p.append('The video can’t play here.',document.createElement('br'));
    const link = $('.resources a',body);
    link.textContent='Open the original recording on GitHub';
    p.append(link);
    box.replaceChildren(p);
    video.removeAttribute('src');
    video.load();
  };
  video.addEventListener('error',fallback,{once:true});
  video.addEventListener('loadeddata',()=>clearTimeout(demoTimeout),{once:true});
  demoTimeout=setTimeout(fallback,14000);
  box.append(video);
  video.src='https://raw.githubusercontent.com/kzizo/'+app+'/main/Video.mp4';
  video.play().catch(()=>{if(video.error)fallback()});
}
function setupExample(scenario){
  const tests = $$('.scenario button',body);
  const choose = name => {
    tests.forEach(t=>t.setAttribute('aria-pressed',String(t.dataset.test===name)));
    $('.bills',body).hidden = name==='repeat';
    $('.repeat',body).hidden = name!=='repeat';
  };
  tests.forEach(button=>button.addEventListener('click',()=>choose(button.dataset.test)));
  choose(scenario || 'bills');
  const repeat=$('.repeat',body), retry=$('#retry',repeat);
  const sequence=[
    [500,0,0,'Simulate payment','A simulation of my SQL Server integration test.'],
    [390,110,0,'Retry payment','The biller timed out. EGP 110 is on hold until the system knows whether the payment went through.'],
    [390,0,110,'Send the same request again','The retry succeeded. The wallet used the money on hold to pay the bill and fee.'],
    [390,0,110,'Reset example','PayLink recognized the request and returned the same payment ID. The balance stayed at EGP 390.']
  ];
  let step=0;
  retry.addEventListener('click',()=>{
    step=(step+1)%sequence.length;
    const data=sequence[step];
    $$('.balance strong, .attempt b',repeat).forEach((label,i)=>label.textContent='EGP '+data[i].toFixed(2));
    retry.textContent=data[3];
    $('[role="status"]',repeat).textContent=data[4];
  });
  const run=$('#run',body), amounts=$$('.bills .attempt span:last-child',body);
  let done=false;
  run.addEventListener('click',()=>{
    done=!done;
    $('.bills .balance strong',body).textContent=done?'EGP 20.00':'EGP 100.00';
    amounts[0].textContent=done?'Paid':'Ready';
    amounts[1].textContent=done?'Declined':'Ready';
    amounts[0].classList.toggle('paid',done);
    amounts[1].classList.toggle('declined',done);
    run.textContent=done?'Reset example':'Try both payments';
    $('.bills .example p',body).textContent=done?'Either request can win. Only one should go through, leaving EGP 20.':'Illustration of the test’s expected result.';
  });
}
$$('[data-detail]').forEach(trigger=>trigger.addEventListener('click',()=>{
  const id = trigger.dataset.detail;
  $('#project-title').textContent=$('#'+id+' h3').textContent;
  body.replaceChildren($('#detail-'+id).content.cloneNode(true));
  $$('a',body).forEach(a=>{a.target='_blank';a.rel='noopener noreferrer'});
  dialog.showModal();
  dialog.scrollTop=0;
  if($('.video',body))addVideo($('.video',body));
  if($('#run',body))setupExample(trigger.dataset.scenario);
}));
$('#close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return;
  const rect=dialog.getBoundingClientRect();
  if(e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom)dialog.close();
});
dialog.addEventListener('close',()=>{
  clearTimeout(demoTimeout);
  const video=$('video',body);
  if(video){video.pause();video.removeAttribute('src');video.load()}
  body.replaceChildren();
});

const copyButton=$('.copy-address');
if(navigator.clipboard?.writeText){
  copyButton.hidden=false;
  let copyTimeout;
  copyButton.addEventListener('click',async()=>{
    const email=$('.email a');
    const label=$('.copy-status');
    try {
      await navigator.clipboard.writeText(email.textContent);
      label.textContent='Email copied';
    } catch {
      const range=document.createRange();
      range.selectNodeContents(email);
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent='Email selected. Use Copy to save it.';
    }
    clearTimeout(copyTimeout);
    copyTimeout=setTimeout(()=>label.textContent='',3200);
  });
}

// Animated opening illustration
(() => {
  'use strict';
  const hero = document.querySelector('.hero');
  const sky = document.createElement('canvas');
  sky.className = 'sky';
  sky.setAttribute('aria-hidden','true');
  hero.prepend(sky);
  const ctx=sky.getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const consoleText=hero.querySelector('.cmd');
  const reflection=hero.querySelector('.reflection');
  let width,height,stars=[],frameId,clock=0,prev=0,visible=true,paused=reduced.matches;
  const pointer={x:0,y:0,active:false,dx:0,dy:0};
  const dot=document.createElement('canvas');
  dot.width=dot.height=48;
  const glow=dot.getContext('2d');
  const halo=glow.createRadialGradient(24,24,0,24,24,24);
  halo.addColorStop(0,'#ffffff');halo.addColorStop(.09,'#d0f0ff');
  halo.addColorStop(.18,'#68baff83');halo.addColorStop(.44,'#327aff36');halo.addColorStop(1,'#1066ff00');
  glow.fillStyle=halo;glow.fillRect(0,0,48,48);

  function sizeSky(){
    width=hero.clientWidth;height=hero.clientHeight;
    const dpr=Math.min(devicePixelRatio,2);
    sky.width=width*dpr;sky.height=height*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    let seed=227;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    stars=Array.from({length:Math.max(157,Math.min(420,Math.floor(width*height/2350)))},()=>{
      const z=rand();
      return {x:rand(),y:rand(),z,base:.4+z**3*1.08,glint:rand()<.15,phase:rand()*Math.PI*2};
    });
    drawSky(clock,0);
  }
  function drawSky(time,dt){
    ctx.clearRect(0,0,width,height);
    const follow=1-Math.exp(-dt*4.8);
    pointer.dx+=((pointer.active?pointer.x/width-.5:0)*40-pointer.dx)*follow;
    pointer.dy+=((pointer.active?pointer.y/height-.5:0)*28-pointer.dy)*follow;
    ctx.fillStyle='#c2e1ff';
    for(const star of stars){
      const {z,phase}=star;
      const speed=3+z*z*17;
      let x=(star.x*(width+80)+time*speed+pointer.dx*z+80)%(width+80)-40;
      let y=(star.y*(height+80)-time*speed*.46+pointer.dy*z+Math.sin(time*.53+phase)*3)%(height+80);
      y=(y+height+80)%(height+80)-40;
      const dx=x-pointer.x,dy=y-pointer.y;
      const near=pointer.active && !paused?Math.max(0,1-Math.hypot(dx,dy)/140):0;
      x+=near*near*dx*.92;y+=near*near*dy*.92;
      const reading=width>740 ? x<width*.46 && x>width*.056 && y>height*.17 && y<height*.84 : y>height*.47 && x<width*.82 && x>width*.05;
      const beam=.68+.32*Math.sin(phase+time*(1+z*1.7));
      const r=star.base*(1.06+near*.85);
      ctx.globalAlpha=Math.min(1,beam*(reading ? .56 : .98)*(.68+z*.35)+near*.55);
      if(star.glint||near>.15){
        const d=r*(star.glint?17:12);
        ctx.drawImage(dot,x-d/2,y-d/2,d,d);
      } else {
        ctx.beginPath();ctx.arc(x,y,r*.74,0,Math.PI*2);ctx.fill();
      }
    }
    // A short shooting star crosses the space above the heading.
    const u=((time+4.6)%8.7)/1.43;
    if(u<1 && !paused){
      const x=width*(.56-.59*u), y=height*(.008+.25*u);
      const gradient=ctx.createLinearGradient(x,y,x+width*.12,y-height*.051);
      gradient.addColorStop(0,'#c4edff');gradient.addColorStop(1,'#489aff00');
      ctx.globalAlpha=.86*Math.sin(u*Math.PI);
      ctx.strokeStyle=gradient;ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+width*.12,y-height*.051);ctx.stroke();
      ctx.drawImage(dot,x-13,y-13,26,26);
    }
    ctx.globalAlpha=1;
  }
  const track=e=>{
    const rect=hero.getBoundingClientRect();
    pointer.x=e.clientX-rect.left;pointer.y=e.clientY-rect.top;pointer.active=true;
  };
  hero.addEventListener('pointermove',track,{passive:true});
  hero.addEventListener('pointerdown',track,{passive:true});
  hero.addEventListener('pointerleave',()=>{pointer.active=false});
  hero.addEventListener('pointercancel',()=>{pointer.active=false});
  hero.addEventListener('pointerup',e=>{if(e.pointerType!=='mouse')pointer.active=false});

  // Coordinate origin is the upper-left of the small keyboard scene,
  // in the same 1536 × 1024 reference frame as the laptop.
  const hands=hero.querySelector('.hands').getContext('2d');
  hands.setTransform(2,0,0,2,-1240,-860);
  const fingers=[
    [689,465,669,475,660,506,10.3],
    [710,467,690,478,688,511,12.2],
    [760,493,738,503,728,525,10.5],
    [781,502,757,510,742,534,11.2],
    [802,517,779,521,765,539,11.4]
  ];
  const strokes=[0,3,1,4,2,0,4,1,3,2,1,4,0,3,1,4,2,1];
  // Rotate each padded segment at its joint. Depth shortens the projected
  // finger as it curls. Keycaps depress only at the bottom of the stroke.
  function glove(finger,lift,hit){
    const [x,y,kx,ky,tx,ty,r]=finger;
    const a=lift*.31, b=lift*.43;
    const jointX=kx-2*lift, jointY=y+(ky-y)*Math.cos(a)-16*Math.sin(a);
    const tipX=jointX+(tx-kx)*Math.cos(b)-3*Math.sin(b);
    const tipY=jointY+(ty-ky)*Math.cos(b)-17*Math.sin(b)+hit*2;
    const brush=hands.createLinearGradient(jointX-r*.71,jointY-r*.85,jointX+r*1.28,jointY+r*1.6);
    ['#fff9e8','#f3d8be','#d0b79f','#9f8c82','#595362','#30354a'].forEach((color,i)=>brush.addColorStop(i/5,color));
    const arc=new Path2D();arc.moveTo(x,y);
    arc.quadraticCurveTo(jointX,jointY-2,tipX,tipY);
    hands.lineCap='round';
    function coat(path,size,color){
      hands.strokeStyle=color;hands.lineWidth=size;hands.stroke(path);
    }
    coat(arc,2*r+2,'#292536');coat(arc,r*2,brush);
    const seam=new Path2D();
    const mx=(tipX+jointX)*.5, my=(tipY+jointY)*.5;
    seam.moveTo(mx-r*.82,my-4);seam.quadraticCurveTo(mx+2,my-2,mx+r*.72,my+6);
    coat(seam,1,'#785947b5');
    const blue=new Path2D();
    blue.moveTo(x+1,y-.6);blue.lineTo(x+(jointX-x)*.36,y+(jointY-y)*.2-1.4);
    const rib=hands.createLinearGradient(x-4,y-r,x+6,y+r);
    rib.addColorStop(0,'#6b98ea');rib.addColorStop(.42,'#244ca1');rib.addColorStop(1,'#0d1e4a');
    coat(blue,r*1.42,rib);
  }
  function typeHands(t){
    hands.clearRect(620,430,240,138);
    if(t>keyTimes.at(-1)+.36)return;
    hands.save();
    hands.globalAlpha=Math.min(1,(keyTimes.at(-1)+.36-t)*6);
    // Keep the far glove behind the laptop lid and the near one above the deck.
    hands.clip(new Path2D('M645 454L715 451L746 483L784 475L820 510L812 534L789 550L748 553L706 536L667 529Z'));
    for(let i=0;i<fingers.length;i++){
      const [,,kx,ky,x,y,r]=fingers[i];
      const contact=keyTimes.reduce((m,keyTime,j)=>strokes[j]===i?Math.max(m,1-Math.abs(t-keyTime)/.137):m,0);
      const press=contact*contact*(3-2*contact);
      const moving=Math.max(0,Math.min(1,(t+.25)*5,(keyTimes.at(-1)+.36-t)*4));
      const lift=moving*(.78+.16*Math.cos(t*9+i*1.8))*(1-press);
      const keyY=y+r*.86;
      hands.fillStyle='#10111d';
      hands.beginPath();hands.moveTo(kx-r,ky+1);hands.lineTo(x-r-1,y-4);
      hands.lineTo(x-r,keyY+2);hands.lineTo(x+r,keyY+3);
      hands.lineTo(x+r+3,ky+4);hands.fill();
      hands.fillStyle=press>.48?'#406093':'#262d3e';
      hands.beginPath();hands.moveTo(x-10,keyY-4+press*2);hands.lineTo(x+6,keyY-4+press*2);
      hands.lineTo(x+12,keyY+press*2);hands.lineTo(x-6,keyY+press*2);hands.fill();
      glove(fingers[i],lift,press);
    }
    hands.restore();
  }
  const commands=['flutter run','dart format .','flutter test'];
  const delays=[.1,.31,.44,.62,.75,.94,1.14,1.42,1.57,1.74,1.89,2.07,2.24];
  let keyTimes=[],lastCommand=-1;
  function typeCommand(time){
    const index=Math.floor(time/4.45)%commands.length, command=commands[index];
    if(index!==lastCommand){keyTimes=delays.slice(0,command.length);lastCommand=index;}
    const t=time%4.45;
    const count=t<3.66?keyTimes.filter(keyTime=>keyTime<=t).length:Math.max(0,command.length-Math.ceil((t-3.66)*21));
    const text=command.slice(0,count);
    if(consoleText.textContent!==text)consoleText.textContent=text;
    typeHands(t);
    const flash=keyTimes.some(keyTime=>t>=keyTime && t<keyTime+.09);
    reflection.style.opacity=flash?'.42':count?'.19':'0';
  }
  function animate(now){
    frameId=requestAnimationFrame(animate);
    if(prev && now-prev<1000/40-1)return;
    const dt=prev?Math.min((now-prev)/1000,.08):0;
    prev=now;clock+=dt;
    drawSky(clock,dt);
    typeCommand(clock);
  }
  function sync(){
    cancelAnimationFrame(frameId);
    prev=0;
    const suspend=!visible||document.hidden||!!document.querySelector('dialog[open]');
    hero.classList.toggle('paused',paused);
    hero.classList.toggle('suspended',suspend);
    if(!suspend&&!paused)frameId=requestAnimationFrame(animate);
  }
  reduced.addEventListener('change',()=>{paused=reduced.matches;sync()});
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()}).observe(hero);
  new MutationObserver(sync).observe(document.querySelector('dialog'),{attributes:true,attributeFilter:['open']});
  new ResizeObserver(sizeSky).observe(hero);
  consoleText.textContent=commands[0];
  sizeSky();sync();
})();
