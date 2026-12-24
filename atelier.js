(() => {
 const d=document.documentElement, speed=document.querySelector('.motion-control');
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');
 const jewel=document.querySelector('.jewel');
 let loaded=false,nearby=false;
 const followJewel=()=>{speed.hidden=reduce.matches||!(jewel.classList.contains('ready')||d.dataset.motion==='off')};
 function loadJewel(){
   followJewel();
   if(loaded||!nearby||reduce.matches||d.dataset.motion==='off'||d.dataset.images||d.dataset.size||d.dataset.palette||d.dataset.space||navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType))return;
   loaded=true;
   const script=document.createElement('script');
   script.src='jewel.js';script.async=true;script.fetchPriority='low';
   document.head.appendChild(script);
 }
 const loadIfNeeded=()=>{
   if('IntersectionObserver' in window){
     new IntersectionObserver(([entry])=>{nearby=entry.isIntersecting;if(nearby)loadJewel()},{rootMargin:'140px'}).observe(jewel);
   }else{nearby=true;loadJewel()}
 };
 if('requestIdleCallback' in window)requestIdleCallback(loadIfNeeded,{timeout:550});
 else requestAnimationFrame(loadIfNeeded);
 reduce.addEventListener('change',loadJewel);
 new MutationObserver(loadJewel).observe(d,{attributes:true,attributeFilter:['data-motion','data-size','data-space','data-palette','data-images']});
 new MutationObserver(followJewel).observe(jewel,{attributes:true,attributeFilter:['class']});
 followJewel();
 function reflectMotion(){
   const text=d.dataset.motion==='off'?'Включить анимацию':'Остановить анимацию';
   speed.setAttribute('aria-label',text);
   speed.title=text;
 }
 speed.addEventListener('click',()=>{
   d.dataset.motion=d.dataset.motion==='off'?'live':'off';
   try{localStorage.setItem('soi-motion',d.dataset.motion)}catch{}
 });
 new MutationObserver(reflectMotion).observe(d,{attributes:true,attributeFilter:['data-motion']});
 reflectMotion();
 const arch=document.querySelector('.atelier');
 const frame=arch.querySelector('.panorama'), photos=[...frame.querySelectorAll('button')], tabs=[...arch.querySelectorAll('[data-room-select]')];
 const popup=arch.querySelector('.viewer'), display=popup.querySelector('img');
 let slide=0;
 function switchTo(n){
   slide=(n+photos.length)%photos.length;
   photos.forEach((el,i)=>{
     const pos=(i-slide+photos.length)%photos.length;
     el.dataset.pos=String(pos);
     el.disabled=false;
     el.inert=pos!==0;
     if(pos===0)el.setAttribute('aria-haspopup','dialog');
     else el.removeAttribute('aria-haspopup');
     const pic=el.querySelector('img');
     el.setAttribute('aria-label',(pos?'Перейти к изображению. ':'Показать крупнее. ')+pic.alt);
     tabs[i].setAttribute('aria-pressed',String(!pos));
   });
   const img=photos[slide].querySelector('img');
   if(popup.open){
     display.src=img.src;display.alt=img.alt;
     popup.querySelector('p').textContent='0'+(slide+1)+' / 0'+photos.length+'   ·   '+img.alt;
   }
 }
 photos.forEach((button,i)=>{
   button.addEventListener('click',()=>{
     if(i===slide)popup.showModal();
     switchTo(i);
   });
   tabs[i].addEventListener('click',()=>switchTo(i));
 });
 for(const next of arch.querySelectorAll('.pan-next,.pan-prev'))next.addEventListener('click',()=>switchTo(slide+(next.classList.contains('pan-next')?1:-1)));
 arch.addEventListener('keydown',ev=>{
   if(!['ArrowLeft','ArrowRight'].includes(ev.key))return;
   ev.preventDefault();
   switchTo(slide+(ev.key==='ArrowLeft'?-1:1));
   if(ev.target.matches('.arch-choice'))tabs[slide].focus();
   else if(ev.target.matches('.arch-image'))photos[slide].focus();
 });
 for(const el of [frame,display]){
   let startX,startY;
   el.addEventListener('touchstart',ev=>{startX=ev.touches[0].clientX;startY=ev.touches[0].clientY},{passive:true});
   el.addEventListener('touchend',ev=>{
     const dx=ev.changedTouches[0].clientX-startX,dy=ev.changedTouches[0].clientY-startY;
     if(Math.abs(dx)>45&&Math.abs(dy)<Math.abs(dx)*.55)switchTo(slide+Math.sign(-dx));
   },{passive:true});
 }
 switchTo(0);
})();
