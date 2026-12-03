/* Navigation, honest email enquiry and gallery controls. No data is transmitted. */
(()=>{'use strict';const $=(s)=>document.querySelector(s), $$=(s)=>[...document.querySelectorAll(s)];const nav=$('#nav'),toggle=$('.menu-toggle');function closeMenu(){nav?.classList.remove('open');toggle?.setAttribute('aria-expanded','false')}toggle?.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open))});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav?.classList.contains('open')){closeMenu();toggle.focus()}});nav?.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});document.addEventListener('pointerdown',e=>{if(nav?.classList.contains('open')&&!e.target.closest('.site-header'))closeMenu()});window.addEventListener('resize',()=>{if(innerWidth>850)closeMenu()});$$('[data-year]').forEach(e=>e.textContent=new Date().getFullYear());const form=$('#contact-form');form?.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;const d=new FormData(form),name=String(d.get('name')).trim(),message=String(d.get('message')).trim();if(!name||!message){$('.form-status').textContent='Please enter a name and message.';return}const body=`Name: ${name}\nEmail: ${d.get('email')}\n\n${message}`;$('.form-status').textContent='Your email app may open. If it does not, email solicitude@gmail.com directly. Nothing has been sent by this website.';location.href=`mailto:solicitude@gmail.com?subject=${encodeURIComponent(d.get('subject'))}&body=${encodeURIComponent(body)}`});const filters=$$('[data-filter]');filters.forEach(b=>b.addEventListener('click',()=>{filters.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$$('.gallery-item').forEach(x=>{x.hidden=b.dataset.filter!=='all'&&x.dataset.category!==b.dataset.filter;if(!x.hidden){x.classList.remove('pending');x.classList.add('visible')}})}));const dialog=$('#gallery-dialog');let opener;$$('.gallery-open').forEach(b=>b.addEventListener('click',()=>{if(!dialog)return;opener=b;const img=$('#gallery-image');img.src=`assets/${b.dataset.art}.svg`;img.alt=b.dataset.title;$('#gallery-title').textContent=b.dataset.title;dialog.showModal();$('.dialog-close').focus()}));$('.dialog-close')?.addEventListener('click',()=>dialog.close());dialog?.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});dialog?.addEventListener('close',()=>opener?.focus());})();

/* Interaction polish: header state, native semantic accordions, and independent
   marquee motion. Each animation can be interrupted or reversed gracefully. */
(()=>{'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const header=document.querySelector('.site-header');
 const syncHeader=()=>header?.classList.toggle('is-scrolled',scrollY>16);
 window.addEventListener('scroll',syncHeader,{passive:true});syncHeader();
 const nav=document.querySelector('#nav'),menu=document.querySelector('.menu-toggle'),mobileNav=matchMedia('(max-width:850px)');
 function syncNav(){if(!nav)return;nav.inert=mobileNav.matches&&!nav.classList.contains('open')}
 if(nav&&menu){new MutationObserver(syncNav).observe(nav,{attributes:true,attributeFilter:['class']});mobileNav.addEventListener('change',syncNav);syncNav()}
 document.querySelectorAll('details').forEach(details=>{
  const summary=details.querySelector('summary');if(!summary)return;
  const content=document.createElement('div');content.className='accordion-content';while(summary.nextSibling)content.append(summary.nextSibling);details.append(content);
  let expanded=details.open,animation=null;
  details.dataset.expanded=String(expanded);
  summary.addEventListener('click',e=>{
   if(reduced.matches||!content.animate){expanded=!details.open;details.dataset.expanded=String(expanded);return}
   e.preventDefault();const start=details.open?content.getBoundingClientRect().height:0;
   if(animation){animation.cancel();animation=null}
   expanded=!expanded;details.dataset.expanded=String(expanded);details.open=true;
   const end=expanded?content.scrollHeight:0;
   animation=content.animate([{height:start+'px',opacity:Math.min(1,start/Math.max(content.scrollHeight,1))},{height:end+'px',opacity:expanded?1:0}],{duration:390,easing:'cubic-bezier(.22,.75,.24,1)',fill:'both'});
   const current=animation;current.onfinish=()=>{if(animation!==current)return;details.open=expanded;current.cancel();animation=null};
  });
  details.addEventListener('toggle',()=>{if(!animation){expanded=details.open;details.dataset.expanded=String(expanded)}});
 });
 const ticker=document.querySelector('.ticker');if(!ticker)return;
 const svg=ticker.querySelector('.ticker-ribbon'),spine=svg.querySelector('#ticker-spine'),pathText=svg.querySelector('textPath'),measure=svg.querySelector('.ribbon-measure'),pause=ticker.querySelector('.ticker-toggle');
 const mobile=matchMedia('(max-width:760px)'),fine=matchMedia('(pointer:fine) and (hover:hover)');
 // Compact-support magnetic field: exactly zero beyond RADIUS CSS pixels.
 const RADIUS=180, SPEED=36, LEAD=1000;
 let width=0,height=0,period=0,offset=0,anchor=0,paused=false,visible=true,frame=0,last=0,px=0,py=0,pointer=false;
 let knots=[],dirty=true;
 const phrase=measure.textContent;
 function profile(x){
  if(mobile.matches)return height/2+22*Math.sin((x/Math.max(300,width))*Math.PI*2-Math.PI/2);
  return height/2;
 }
 function target(x){
  if(!pointer||!fine.matches||mobile.matches||reduced.matches)return 0;
  const dy=py-height/2, distance=Math.hypot(x-px,dy),u=Math.min(1,distance/RADIUS);
  // Smooth falloff, zero displacement and zero slope at the radius boundary.
  const weight=(1-u*u)**3;
  return Math.max(-29,Math.min(29,dy*.8))*weight;
 }
 function buildPath(){
  // Flat extensions keep the repeating text stream populated beyond the viewport.
  const points=[{x:-LEAD,y:profile(-LEAD)},{x:-48,y:profile(-48)},...knots.map(k=>({x:k.x,y:profile(k.x)+k.value})),{x:width+48,y:profile(width+48)},{x:width+LEAD+period*2,y:profile(width+LEAD+period*2)}];
  // Use smooth cubic interpolation through the sampled spine. On mobile extend
  // the sinusoid only a little past the viewport; the offscreen lead stays flat.
  points[0].y=points[1].y;points[points.length-1].y=points[points.length-2].y;
  let d=`M ${points[0].x} ${points[0].y}`;
  for(let i=0;i<points.length-1;i++){
   const a=points[i],b=points[i+1],p=points[Math.max(0,i-1)],n=points[Math.min(points.length-1,i+2)],dx=b.x-a.x;
   const m1=i===0?0:(b.y-p.y)/(b.x-p.x),m2=i===points.length-2?0:(n.y-a.y)/(n.x-a.x);
   // Keep long offscreen extensions straight to avoid exaggerated tangents.
   if(dx>100)d+=` L ${b.x} ${b.y}`;
   else d+=` C ${(a.x+dx/3).toFixed(2)} ${(a.y+m1*dx/3).toFixed(2)} ${(b.x-dx/3).toFixed(2)} ${(b.y-m2*dx/3).toFixed(2)} ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
  }
  spine.setAttribute('d',d);
  // Pause control rides the same centerline while remaining a real HTML button.
  const bx=width-8-pause.offsetWidth/2;let i=Math.max(0,Math.min(knots.length-2,Math.floor(bx/width*(knots.length-1))));
  const a=knots[i],b=knots[i+1],t=Math.max(0,Math.min(1,(bx-a.x)/(b.x-a.x)));
  pause.style.top=`${profile(bx)+a.value+(b.value-a.value)*t}px`;
 }
 function tick(now){
  frame=0;const dt=last?Math.min(50,now-last):0;last=now;
  let moving=false;const easing=1-Math.exp(-dt/85);
  for(const k of knots){const goal=target(k.x),diff=goal-k.value;if(Math.abs(diff)>.025){k.value+=diff*easing;moving=true;dirty=true}else if(k.value!==goal){k.value=goal;dirty=true}}
  if(dirty){buildPath();dirty=false}
  if(!paused&&!reduced.matches&&period>0){offset=(offset+dt*SPEED/1000)%period;pathText.setAttribute('startOffset',String(anchor-offset))}
  if(visible&&!reduced.matches&&(!paused||moving))frame=requestAnimationFrame(tick);else last=0;
 }
 function start(){if(!frame&&visible&&!reduced.matches){last=0;frame=requestAnimationFrame(tick)}}
 function clearPointer(){pointer=false;start()}
 function updatePointer(e){if(e.pointerType==='touch'||!fine.matches||mobile.matches||reduced.matches)return;const r=ticker.getBoundingClientRect();px=e.clientX-r.left;py=e.clientY-r.top;pointer=true;start()}
 ticker.addEventListener('pointermove',updatePointer,{passive:true});ticker.addEventListener('pointerleave',clearPointer);ticker.addEventListener('pointercancel',clearPointer);window.addEventListener('blur',clearPointer);
 window.addEventListener('scroll',clearPointer,{passive:true});
 pause.addEventListener('click',()=>{paused=!paused;ticker.classList.toggle('paused',paused);pause.setAttribute('aria-pressed',String(paused));pause.setAttribute('aria-label',paused?'Resume moving banner':'Pause moving banner');pause.firstElementChild.textContent=paused?'▶':'Ⅱ';start()});
 function layout(){
  ticker.classList.add('ribbon-ready');width=ticker.clientWidth;height=ticker.clientHeight;if(!width||!height)return;
  svg.setAttribute('viewBox',`0 0 ${width} ${height}`);period=measure.getComputedTextLength()||600;
  const count=Math.max(2,Math.ceil(width/12));knots=Array.from({length:count+1},(_,i)=>({x:i*width/count,value:0}));
  // Begin sufficiently before the left edge; enough repeats for any viewport.
  anchor=LEAD-period;pathText.textContent=phrase.repeat(Math.ceil((width+period*4)/period)+2);
  offset=offset%period;pathText.setAttribute('startOffset',String(anchor-offset));pointer=false;buildPath();dirty=false;start();
 }
 mobile.addEventListener('change',layout);window.addEventListener('resize',layout,{passive:true});document.fonts?.ready.then(layout);
 reduced.addEventListener('change',()=>{if(frame)cancelAnimationFrame(frame);frame=0;last=0;layout()});
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start();else{if(frame)cancelAnimationFrame(frame);frame=0;last=0;pointer=false}},{threshold:0}).observe(ticker);
 layout();
})();
