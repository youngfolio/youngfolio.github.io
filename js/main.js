/* 알약 커서 인터랙션: 인트로가 끝난 알약만 가까운 커서에 반응한다.
   별도 레이어를 이동시켜 낙하 모션 및 최종 각도를 유지한다. */
(function () {
  const scene = document.querySelector('.visual_img');
  if (!scene) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const states = Array.from(scene.querySelectorAll('.pill'), el => ({
    el, react: el.querySelector('.pill_react'), img: el.querySelector('img'),
    x:0, y:0, vx:0, vy:0, tx:0, ty:0, ready:false
  }));
  let frame=0, previous=0;
  states.forEach(s => {
    s.el.addEventListener('animationend', e => {
      if (e.target === s.el && e.animationName === 'pill-drop') s.ready=true;
    });
  });
  function tick(now) {
    const dt = previous ? Math.min((now-previous)/16.67, 2) : 1;
    previous=now;
    let active=false;
    states.forEach(s => {
      // 작은 스프링 반동: 커서가 멀어지면 원래 위치로 자연스럽게 돌아온다.
      const damping=Math.pow(.73,dt);
      s.vx=(s.vx+(s.tx-s.x)*.15*dt)*damping;
      s.vy=(s.vy+(s.ty-s.y)*.15*dt)*damping;
      s.x+=s.vx*dt; s.y+=s.vy*dt;
      if(Math.abs(s.tx-s.x)+Math.abs(s.ty-s.y)+Math.abs(s.vx)+Math.abs(s.vy)>.06) active=true;
      else {s.x=s.tx;s.y=s.ty;s.vx=s.vy=0;}
      s.react.style.setProperty('--mx',s.x.toFixed(2)+'px');
      s.react.style.setProperty('--my',s.y.toFixed(2)+'px');
    });
    if(active) frame=requestAnimationFrame(tick);
    else {frame=0;previous=0;}
  }
  function run(){if(!frame) frame=requestAnimationFrame(tick);}
  function reset(){
    states.forEach(s=>{s.tx=s.ty=0;});
    run();
  }
  window.addEventListener('pointermove', e=>{
    if(motion.matches || !pointer.matches || e.pointerType==='touch') return;
    states.forEach(s=>{
      if(!s.ready) return;
      const r=s.el.getBoundingClientRect();
      const dx=r.left-e.clientX, dy=r.top-e.clientY;
      const distance=Math.hypot(dx,dy);
      const radius=Math.max(28,s.img.getBoundingClientRect().width*.85);
      const power=Math.max(0,1-distance/radius);
      const reach=Math.min(26,radius*.45);
      s.tx=power*reach*(distance>1 ? dx/distance : 1);
      s.ty=-power*(8+10*Math.abs(distance>1 ? dy/distance : 0));
    });
    run();
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',reset);
  window.addEventListener('blur',reset);
  window.addEventListener('scroll',reset,{passive:true});
  function preferenceChanged(){
    if(motion.matches){
      if(frame) cancelAnimationFrame(frame);
      frame=0;previous=0;
      states.forEach(s=>{
        s.x=s.y=s.vx=s.vy=s.tx=s.ty=0;
        s.react.style.setProperty('--mx','0px');
        s.react.style.setProperty('--my','0px');
      });
    }
  }
  if(motion.addEventListener) motion.addEventListener('change',preferenceChanged);
})();

/* DESIGN: 세 카드가 화면에 들어올 때 한 번만 순차 등장 */
(function(){
  const grid=document.querySelector('.design_grid');
  if(!grid || !('IntersectionObserver' in window) ||
     window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  grid.classList.add('reveal-ready');
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){
      grid.classList.add('is-visible');
      observer.disconnect();
    }
  },{threshold:0.12});
  observer.observe(grid);
  // 키보드 탐색 또는 페이지 내 복귀 시 숨은 카드에 포커스되지 않도록 함
  grid.addEventListener('focusin',()=>{grid.classList.add('is-visible');observer.disconnect();});
})();


/* ABOUT ME: 문구가 실제로 보이면 한 번만 재생 */
(function(){
  const phrase=document.querySelector('.about_reveal');
  if(!phrase || !('IntersectionObserver' in window) ||
     window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const header=document.querySelector('.header');
  const top=Math.ceil(header ? header.getBoundingClientRect().height : 0);
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting && entry.intersectionRatio>=.35)){
      phrase.classList.add('is-visible');
      observer.disconnect();
    }
  },{threshold:.35,rootMargin:`-${top}px 0px 0px 0px`});
  phrase.classList.add('reveal-ready');
  observer.observe(phrase.closest('h3') || phrase.parentElement);
})();

/* FINAL V3: 원본 비율 그리드 / 필터 / 상세 보기 */
(function(){
  const root=document.querySelector('#works');
  if(!root)return;
  const grid=root.querySelector('.archive_grid');
  const cards=[...grid.querySelectorAll('.archive_card')];
  const filters=[...root.querySelectorAll('.archive_filters button')];
  const dialog=document.querySelector('.archive_dialog');
  const media=dialog.querySelector('.archive_dialog_media');
  const nav=dialog.querySelector('.archive_dialog_nav');
  const prev=dialog.querySelector('.archive_prev');
  const next=dialog.querySelector('.archive_next');
  const pageLabel=dialog.querySelector('.archive_page');
  const titleEl=dialog.querySelector('#archive-dialog-title');
  const metaEl=dialog.querySelector('.archive_dialog_label');
  const descEl=dialog.querySelector('.archive_dialog_desc');
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const videos=[...grid.querySelectorAll('video')];
  let files=[],kind='image',page=0,opener=null;

  function pack(){
    const style=getComputedStyle(grid);
    const n=Number(style.getPropertyValue('--gallery-columns').trim())||1;
    const gap=parseFloat(style.getPropertyValue('--gallery-gap'))||18;
    const width=(grid.clientWidth-(n-1)*gap)/n;
    if(width<=0)return;
    grid.classList.toggle('is-packed',n>1);
    const heights=Array(n).fill(0);
    cards.forEach(card=>{
      card.style.removeProperty('grid-row');
      card.style.removeProperty('grid-column');
      if(card.hidden||n===1)return;
      const col=heights.indexOf(Math.min(...heights));
      const height=Math.ceil(width*Number(card.dataset.ratio));
      const row=heights[col]+1;
      card.style.gridColumn=String(col+1);
      card.style.gridRow=`${row} / span ${height}`;
      heights[col]+=height+gap;
    });
  }
  function syncVideos(){
    videos.forEach(v=>{
      v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;
      const r=v.getBoundingClientRect();
      if(reduce.matches||dialog.open||v.closest('.archive_card').hidden||r.bottom<0||r.top>innerHeight){
        v.pause();
      }else if(v.paused){const promise=v.play();if(promise)promise.catch(()=>{});}
    });
  }
  function filter(value){
    grid.classList.toggle('is-motion-view',value==='motion');
    let count=0;
    cards.forEach(card=>{
      card.hidden=value==='all'
        ? card.dataset.motionOnly==='true'
        : card.dataset.category!==value;
      if(!card.hidden)count++;
    });
    filters.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===value)));
    const status=root.querySelector('.archive_status');
    if(status){status.hidden=false;status.textContent=`${count}개 이미지 및 영상`;}
    pack();syncVideos();requestAnimationFrame(syncVideos);
  }
  function renderMedia(){
    media.replaceChildren();
    if(kind==='video'){
      const v=document.createElement('video');
      v.src=files[page];v.controls=true;v.loop=true;v.muted=true;v.defaultMuted=true;v.playsInline=true;
      v.autoplay=!reduce.matches;media.append(v);
      if(v.autoplay){const promise=v.play();if(promise)promise.catch(()=>{});}
    }else{
      const img=document.createElement('img');img.src=files[page];img.alt=titleEl.textContent;media.append(img);
    }
    nav.hidden=files.length<2;
    pageLabel.textContent=`${page+1} / ${files.length}`;
    prev.disabled=page===0;next.disabled=page===files.length-1;
  }
  filters.forEach(b=>b.addEventListener('click',()=>filter(b.dataset.filter)));
  root.addEventListener('click',e=>{
    const a=e.target.closest('.archive_link');
    if(!a||typeof dialog.showModal!=='function'||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();opener=a;
    files=JSON.parse(a.dataset.media);kind=a.dataset.kind;page=Number(a.dataset.index)||0;
    titleEl.textContent=a.dataset.title;metaEl.textContent=a.dataset.label;descEl.textContent=a.dataset.desc;
    dialog.showModal();renderMedia();syncVideos();dialog.querySelector('.archive_close').focus();
  });
  function change(delta){if(page+delta>=0&&page+delta<files.length){page+=delta;renderMedia();}}
  prev.addEventListener('click',()=>change(-1));next.addEventListener('click',()=>change(1));
  dialog.querySelector('.archive_close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{
    if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}
  });
  dialog.addEventListener('keydown',e=>{
    if(kind==='video')return;
    if(e.key==='ArrowLeft'){e.preventDefault();change(-1);}
    if(e.key==='ArrowRight'){e.preventDefault();change(1);}
  });
  dialog.addEventListener('close',()=>{media.replaceChildren();if(opener)opener.focus();syncVideos();});
  if(reduce.matches)videos.forEach(v=>{v.autoplay=false;v.pause();});
  pack();
  window.addEventListener('resize',()=>{pack();syncVideos();},{passive:true});
  if('ResizeObserver' in window){
    let previousWidth=grid.clientWidth;
    new ResizeObserver(()=>{if(grid.clientWidth!==previousWidth){previousWidth=grid.clientWidth;pack();}}).observe(grid);
  }
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(syncVideos,{threshold:0});
    videos.forEach(v=>observer.observe(v));
  }else window.addEventListener('scroll',syncVideos,{passive:true});
  if(reduce.addEventListener)reduce.addEventListener('change',syncVideos);
  syncVideos();
})();

/* FINAL: 헤더 실제 높이를 반영하여 메뉴 이동 시 섹션 제목이 가려지지 않게 함 */
(function(){
  const header=document.querySelector('.header');
  if(!header)return;
  const update=()=>document.documentElement.style.setProperty('--header-offset',Math.ceil(header.getBoundingClientRect().height+12)+'px');
  update();
  if('ResizeObserver' in window)new ResizeObserver(update).observe(header);
  window.addEventListener('resize',update,{passive:true});
})();
