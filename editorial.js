(() => {
  const cover = document.querySelector('.se-publication');
  if(!cover || !('IntersectionObserver' in window))return;
  const entrance = new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    if(document.documentElement.dataset.motion!=='off')cover.classList.add('se-on-desk');
    entrance.disconnect();
  },{threshold:.2});
  entrance.observe(cover);
})();
