(() => {
  'use strict';
  const section = document.querySelector('#atlas');
  if (!section || section.querySelector('.atlas-beam') || !window.HTMLDialogElement ||
      !HTMLDialogElement.prototype.showModal) return;
  section.setAttribute('data-atlas-ready','');
  const root = document.documentElement;
  const wrap = section.querySelector('.wrap');
  const face = section.querySelector('.face');
  const options = [...section.querySelectorAll('.zones button')];
  const pins = [...section.querySelectorAll('.pinpoint')];
  const panels = [...section.querySelectorAll('.zone')];
  // Native buttons and the six points share a single local selection.
  const controls = [...options,...pins];
  function selectZone(key) {
    if(!options.some(el=>el.dataset.zone===key))return;
    for(const el of controls)el.setAttribute('aria-pressed',String(el.dataset.zone===key));
    for(const panel of panels){
      const current=panel.id==='topic-'+key;
      panel.classList.toggle('chosen',current);
      panel.setAttribute('aria-hidden',String(!current));
      panel.inert=!current;
    }
  }
  for(const control of controls)control.addEventListener('click',()=>selectZone(control.dataset.zone));
  const fromHash=()=>selectZone(location.hash.slice(1));
  selectZone((panels.find(item=>item.classList.contains('chosen'))||panels[0]).id.replace('topic-',''));
  fromHash();
  window.addEventListener('hashchange',fromHash);
  const mobile = matchMedia('(max-width:1000px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = () => root.dataset.motion !== 'off' && !reduce.matches;
  section.querySelector('.zones').addEventListener('keydown',event=>{
    if (event.altKey || event.shiftKey || event.metaKey || event.ctrlKey) return;
    const index=options.indexOf(event.target);
    if(index<0) return;
    const previous=(index+options.length-1)%options.length;
    const next=(index+1)%options.length;
    const to={ArrowUp:previous,ArrowLeft:previous,ArrowDown:next,ArrowRight:next,Home:0,End:options.length-1}[event.key];
    if(to===undefined) return;
    event.preventDefault();
    options[to].focus();
    options[to].click();
  });
  document.querySelectorAll('.atlas-return').forEach(link=>{
    link.addEventListener('click',()=>{
      const key=link.closest('.sheet').id;
      options.find(button=>button.dataset.zone===key)?.click();
    });
  });
  document.querySelectorAll('dialog.atlas-note').forEach(dialog=>{
    // A local download is not navigation. Keep the selected area and article in view.
    dialog.querySelector('.atlas-save').addEventListener('click',event=>event.stopPropagation());
    dialog.addEventListener('close',()=>{dialog.scrollTop=0});
  });
  const svg = (name, attrs, parent) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg',name);
    for (const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
    parent.append(node);
    return node;
  };
  const drawing = svg('svg', {class:'atlas-drawing','aria-hidden':'true',viewBox:'0 0 1120 1500'},face);
  const rim = svg('ellipse',{cx:560,cy:690,rx:474,ry:610,pathLength:1},drawing);
  const meridian = svg('ellipse',{
    cx:560,cy:690,rx:460,ry:635,transform:'rotate(24 560 690)',pathLength:1,class:'atlas-meridian'
  },drawing);
  // Short, engraved ticks on two arcs of the meridian.
  const polar=(angle,radius=0)=> {
    const rad=angle*Math.PI/180;
    return [(560+(474+radius)*Math.sin(rad)).toFixed(2),(690-(610+radius)*Math.cos(rad)).toFixed(2)];
  };
  let ticks='';
  for(const start of [8,188]){
    for(let i=0;i<=40;i++){
      const a=start+i*1.55;
      ticks+='M'+polar(a,8)+'L'+polar(a,i%10 ? 18 : 31);
    }
  }
  svg('path',{class:'atlas-dashes',d:ticks},drawing);
  for(const a of [103,283]){
    const [cx,cy]=polar(a);
    svg('circle',{cx,cy,r:6,class:'atlas-orb'},drawing);
  }
  const beam=svg('svg',{class:'atlas-beam','aria-hidden':'true'},wrap);
  const gradient=svg('linearGradient',{id:'atlas-gold',x1:0,x2:1,y1:0,y2:0},svg('defs',{},beam));
  [['0%','#fff7d8'],['45%','#e9c281'],['100%','#90602b']].forEach(([offset,color])=>{
    svg('stop',{offset,'stop-color':color},gradient);
  });
  const trail=(color,width)=>svg('path',{pathLength:1,stroke:color,'stroke-width':width,'stroke-linecap':'round'},beam);
  const shadow=trail('#6b47163d',2);
  const ray=trail('url(#atlas-gold)',1.3);
  const glint=trail('#fffee9',2.5);
  const tip=svg('circle',{r:2.6,fill:'#a47338'},beam);
  glint.setAttribute('opacity',0);
  let active=null,seen=false,frame=0;
  const fades=new Set();
  const move=(el,frames,ms,wait=0,easing='cubic-bezier(.25,.66,.28,1)')=>{
    if (!motion() || !el.animate) return;
    const animation=el.animate(frames,{duration:ms,delay:wait,easing,fill:'backwards'});
    fades.add(animation);
    animation.onfinish=animation.oncancel=()=>fades.delete(animation);
  };
  function settle(){
    fades.forEach(animation=>animation.cancel());
    fades.clear();
  }
  function render(){
    if (!section.hasAttribute('data-orbit') || !active) return;
    const pin=pins.find(p=>p.dataset.zone===active);
    const label=options.find(b=>b.dataset.zone===active);
    const target = mobile.matches ? label : section.querySelector('.chosen .atlas-selected');
    if (!target || !pin) return;
    const a=pin.getBoundingClientRect(), b=target.getBoundingClientRect(), c=wrap.getBoundingClientRect();
    const x=a.left+a.width/2-c.left, y=a.top+a.height/2-c.top;
    const sign=x<b.left-c.left ? 1 : -1;
    const endX=(sign>0 ? b.left : b.right)-c.left-sign*(mobile.matches?7:16);
    const endY=b.top+b.height/2-c.top;
    const dx=endX-x,dy=endY-y, length=Math.max(1,Math.hypot(dx,dy));
    const inset=mobile.matches ? 14:19;
    // Start outside the selected dot. The connector never captures touch events.
    const lower=active==='lips'||active==='chin';
    const startSlope=mobile.matches ? 1 : lower ? .035 : active==='nose' ? .65 : .14;
    const norm=mobile.matches ? length : Math.max(1,Math.hypot(dx,dy*startSlope));
    const sx=x+(dx/norm)*inset, sy=y+(dy/norm)*inset*startSlope;
    // Run underneath the cheek marker when leaving the lower jaw.
    const reach=lower ? .84 : .62;
    const tangent=lower ? .18 : .33;
    const path=mobile.matches
      ? `M${sx} ${sy} L${endX} ${endY}`
      : `M${sx} ${sy} C${x+dx*reach} ${y+dy*reach*startSlope} ${endX-dx*tangent} ${endY} ${endX} ${endY}`;
    gradient.setAttribute('x1',sign>0?0:1);
    gradient.setAttribute('x2',sign>0?1:0);
    for(const line of [shadow,ray,glint]) line.setAttribute('d',path);
    tip.setAttribute('cx',endX);
    tip.setAttribute('cy',endY);
  }
  function queueDraw(){
    if(!frame)frame=requestAnimationFrame(()=>{frame=0;render()});
  }
  function reveal(entry=false){
    if (!section.hasAttribute('data-orbit')) return;
    const selected=section.querySelector('.zone.chosen');
    if(!selected) return;
    active=selected.id.replace('topic-','');
    settle();
    render();
    if (!seen || !motion()) return;
    const delay=entry?170:0;
    const tracing=[{strokeDasharray:'1 1',strokeDashoffset:1},{strokeDasharray:'1 1',strokeDashoffset:0}];
    if(entry){
      move(rim,tracing,980);
      move(meridian,tracing,1050,110);
      move(drawing,[{opacity:0},{opacity:1}],630);
    }
    for(const line of [shadow,ray])move(line,tracing,520,delay);
    move(glint,[
      {strokeDasharray:'.09 1.2',strokeDashoffset:.1,opacity:0},
      {opacity:1,offset:.17},
      {opacity:.92,offset:.77},
      {strokeDasharray:'.09 1.2',strokeDashoffset:-1.08,opacity:0}
    ],530,delay);
    move(tip,[{opacity:0},{opacity:1}],160,delay+330);
    // The label is a stationary endpoint while the paragraph opens beneath it.
    [...selected.children].forEach((child,i)=>{
      if(i===0)move(child,[{opacity:.26},{opacity:1}],390);
      else move(child,[{opacity:.08,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],410,i*48);
    });
  }
  const preferences=()=>{
    const enabled=!root.matches('[data-space],[data-size],[data-images=off],[data-palette]');
    section.toggleAttribute('data-orbit',enabled);
    settle();
    if(enabled)reveal();
  };
  preferences();
  new MutationObserver(preferences).observe(root,{attributes:true,attributeFilter:['data-motion','data-size','data-space','data-images','data-palette']});
  reduce.addEventListener('change',preferences);
  new MutationObserver(()=>{
    if(section.querySelector('.zone.chosen')?.id!=='topic-'+active) reveal();
  }).observe(section.querySelector('.explanations'),{attributes:true,attributeFilter:['class'],subtree:true});
  const observer=new ResizeObserver(queueDraw);
  for(const el of [wrap,face,...options,...panels])observer.observe(el);
  document.fonts?.ready.then(queueDraw);
  window.addEventListener('resize',queueDraw,{passive:true});
  if('IntersectionObserver' in window){
    const enter=new IntersectionObserver(entries=>{
      if(!entries[0].isIntersecting)return;
      seen=true;reveal(true);enter.disconnect();
    },{threshold:.12});
    enter.observe(face);
  }else{seen=true}
})();
