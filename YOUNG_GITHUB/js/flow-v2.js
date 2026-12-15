/* Moderate, continuous, time-based gallery with native scroll and manual control. */
(()=>{
 const root=document.querySelector('.v2-works');if(!root)return;
 const viewport=root.querySelector('.flow-viewport'),track=root.querySelector('.flow-track'),group=track.querySelector('.flow-group'),toggle=root.querySelector('.flow-toggle');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let mediaObserver=null;
 let copies=[],pos=0,last=0,visible=true,paused=reduce.matches,hover=false,focused=false,drag=null,suppress=false,manualUntil=0;
 function build(){copies.forEach(c=>{c.querySelectorAll("video").forEach(v=>{v.pause();mediaObserver?.unobserve(v);});c.remove();});copies=[];if(reduce.matches)return;const w=group.getBoundingClientRect().width;if(!w)return;const n=Math.max(1,Math.ceil(viewport.clientWidth/w));for(let i=0;i<n;i++){const clone=group.cloneNode(true);clone.setAttribute('aria-hidden','true');clone.querySelectorAll('a').forEach(a=>a.tabIndex=-1);track.append(clone);copies.push(clone);}observeVideos();}
 function syncVideos(){
 const bounds=viewport.getBoundingClientRect();
 track.querySelectorAll('video').forEach(v=>{
   const r=v.getBoundingClientRect();
   const onScreen=visible&&r.right>Math.max(0,bounds.left)&&r.left<Math.min(innerWidth,bounds.right)&&r.bottom>0&&r.top<innerHeight;
   if(onScreen&&!document.hidden&&!paused&&!reduce.matches){v.muted=true;v.defaultMuted=true;if(v.paused)v.play().catch(()=>{});}
   else if(!v.paused)v.pause();
 });
 }
 function observeVideos(){if(mediaObserver)track.querySelectorAll('video').forEach(v=>mediaObserver.observe(v));}
 if('IntersectionObserver'in window)mediaObserver=new IntersectionObserver(syncVideos,{threshold:0});
 function state(){toggle.textContent=paused?'▶':'Ⅱ';toggle.setAttribute('aria-label',paused?'작품 흐름 재생':'작품 흐름 일시정지');toggle.setAttribute('aria-pressed',String(paused));syncVideos();}
 build();observeVideos();toggle.hidden=reduce.matches;state();toggle.addEventListener('click',()=>{paused=!paused;if(!paused&&copies.length===0&&!reduce.matches)build();state();});
 const speed=75;
 function tick(now){const dt=Math.min((now-(last||now))/1000,.05);last=now;const w=group.getBoundingClientRect().width;
   if(visible&&!document.hidden&&!paused&&!hover&&!focused&&!drag&&now>manualUntil&&w>0&&copies.length){pos+=speed*dt;if(pos>=w)pos%=w;viewport.scrollLeft=pos;}
   else pos=viewport.scrollLeft;
   requestAnimationFrame(tick);
 }requestAnimationFrame(tick);
 if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;syncVideos();},{threshold:0}).observe(viewport);
 viewport.addEventListener('scroll',syncVideos,{passive:true});document.addEventListener('visibilitychange',syncVideos);
 viewport.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hover=true;});viewport.addEventListener('pointerleave',()=>hover=false);
 viewport.addEventListener('focusin',()=>focused=true);viewport.addEventListener('focusout',e=>{if(!viewport.contains(e.relatedTarget))focused=false;});
 viewport.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY))manualUntil=performance.now()+2200;},{passive:true});
 viewport.addEventListener('touchstart',()=>manualUntil=Infinity,{passive:true});viewport.addEventListener('touchend',()=>manualUntil=performance.now()+2400,{passive:true});viewport.addEventListener('touchcancel',()=>manualUntil=performance.now()+2400,{passive:true});
 viewport.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,scroll:viewport.scrollLeft,moved:false};});
 window.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const delta=e.clientX-drag.x;if(Math.abs(delta)>6)drag.moved=true;if(!drag.moved)return;viewport.classList.add('is-dragging');const w=group.getBoundingClientRect().width;let next=drag.scroll-delta;if(copies.length&&w){next=((next%w)+w)%w;}viewport.scrollLeft=next;pos=viewport.scrollLeft;});
 function end(e){if(!drag||e.pointerId!==drag.id)return;suppress=drag.moved;drag=null;viewport.classList.remove('is-dragging');manualUntil=performance.now()+1500;if(suppress)setTimeout(()=>suppress=false,100);}
 window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);viewport.addEventListener('click',e=>{if(suppress){e.preventDefault();e.stopPropagation();}},{capture:true});viewport.addEventListener('dragstart',e=>e.preventDefault());
 window.addEventListener('resize',()=>{build();pos=viewport.scrollLeft;},{passive:true});if(reduce.addEventListener)reduce.addEventListener('change',()=>{paused=reduce.matches;toggle.hidden=reduce.matches;build();state();});
})();
