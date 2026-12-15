/* FINAL V3: 원본 비율 그리드 / 필터 / 상세 보기 */
(function(){
  const root=document.querySelector('#works');
  if(!root || !root.classList.contains('archive-page'))return;
  const grids=[...root.querySelectorAll('.archive_grid')];
  const groups=[...root.querySelectorAll('.archive-group')];
  const cards=[...root.querySelectorAll('.archive_card')];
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
  const videos=[...root.querySelectorAll('video')];
  let files=[],kind='image',page=0,opener=null;

  function pack(){
    grids.forEach(grid=>{
    const style=getComputedStyle(grid);
    const n=Number(style.getPropertyValue('--gallery-columns').trim())||1;
    const gap=parseFloat(style.getPropertyValue('--gallery-gap'))||18;
    const width=(grid.clientWidth-(n-1)*gap)/n;
    if(width<=0)return;
    grid.classList.toggle('is-packed',n>1);
    const heights=Array(n).fill(0);
    [...grid.querySelectorAll('.archive_card')].forEach(card=>{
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
    });
  }
  function syncVideos(){
    videos.forEach(v=>{
      v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;
      const r=v.getBoundingClientRect();
      if(reduce.matches||dialog.open||v.closest('.archive_card').hidden||r.width===0||r.bottom<0||r.top>innerHeight){
        v.pause();
      }else if(v.paused){const promise=v.play();if(promise)promise.catch(()=>{});}
    });
  }
  function filter(value){
    groups.forEach(g=>g.hidden=g.dataset.group!==value);
    let count=0;
    cards.forEach(card=>{
      card.hidden=card.dataset.category!==value;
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
    let previousWidth=root.clientWidth;
    new ResizeObserver(()=>{if(root.clientWidth!==previousWidth){previousWidth=root.clientWidth;pack();}}).observe(root);
  }
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(syncVideos,{threshold:0});
    videos.forEach(v=>observer.observe(v));
  }else window.addEventListener('scroll',syncVideos,{passive:true});
  if(reduce.addEventListener)reduce.addEventListener('change',syncVideos);
  const params=new URLSearchParams(location.search);
  const selected=params.get('work');
  const requestedCard=cards.find(c=>c.id==='work-'+selected);
  const initial=params.get('category') || requestedCard?.dataset.category;
  filter(filters.some(b=>b.dataset.filter===initial)?initial:filters[0].dataset.filter);
  if(selected!==null){const target=cards.find(c=>c.id==='work-'+selected);if(target&&!target.hidden){target.scrollIntoView({block:'center',behavior:'instant'});target.querySelector('a').click();}}
  syncVideos();
})();

