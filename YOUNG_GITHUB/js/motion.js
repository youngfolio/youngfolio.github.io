/* One-shot, non-blocking entrance motion. No scroll locking or animation library. */
(()=>{
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 // Natural wordmark proportions: fit actual glyph bounds instead of stretching text.
 const svg=document.querySelector('.v2-contact-wordmark svg');
 if(svg){const text=svg.querySelector('text');const fit=()=>{try{const b=text.getBBox();if(b.width>0&&b.height>0)svg.setAttribute('viewBox',`${b.x-2} ${b.y-3} ${b.width+4} ${b.height+6}`);}catch(_){}};fit();document.fonts?.ready.then(fit);window.addEventListener('resize',fit,{passive:true});}
 if(!('IntersectionObserver'in window)||reduce.matches)return;
 const observer=new IntersectionObserver(entries=>{for(const e of entries){if(!e.isIntersecting)continue;const el=e.target;observer.unobserve(el);if(!reduce.matches){el.classList.add('motion-enter');}}},{threshold:0.08,rootMargin:'0px 0px 0px 0px'});
 function add(selector,type='fade',stagger=0,base=0){document.querySelectorAll(selector).forEach((el,i)=>{el.dataset.motion=type;el.style.setProperty('--motion-delay',`${base+i*stagger}s`);observer.observe(el);el.addEventListener('focusin',()=>{observer.unobserve(el);el.classList.remove('motion-enter');},{once:true});});}
 add('#about-title','about-title');add('.v2-about-intro,.v2-about-rule','fade',.07);add('.v2-ingredients li','fade',.075);
 add('.v2-profile-heading');add('.v2-profile-photo','mask');add('.v2-profile-bio');add('.v2-resume-label,.v2-resume-experience,.v2-resume-details','fade',.07);
 add('.v2-design-heading');add('.v2-design .card_info','fade',.06);
 add('.flow-heading');add('.flow-bottom');add('.v2-contact','color');add('.v2-contact-wordmark','wordmark');
 add('.archive-intro');
 reduce.addEventListener?.('change',()=>{if(reduce.matches){observer.disconnect();document.querySelectorAll('.motion-enter').forEach(el=>el.classList.remove('motion-enter'));}});
})();
