'use strict';
const root=document.documentElement;
const one=(s,el=document)=>el.querySelector(s);
const all=(s,el=document)=>Array.from(el.querySelectorAll(s));
const dialogs=all('dialog');
const nav=one('#directory'), menus=all('.nav-pop');
let pendingMenu,closingMenu;
function shutNav(keep){
  clearTimeout(pendingMenu);clearTimeout(closingMenu);
  menus.forEach(el=>{if(el!==keep)el.open=false});
  document.body.classList.toggle('nav-open',nav.open);
}
function openNav(el){
  shutNav(el);
  el.open=true;
}
for(const menu of menus){
 const summary=one('summary',menu);
 const area=menu.closest('.fee-menu')||menu;
 menu.addEventListener('toggle',()=>{
   if(menu.open)shutNav(menu);
   document.body.classList.toggle('nav-open',nav.open);
 });
 summary.addEventListener('keydown',e=>{
   if(e.key!=='ArrowDown')return;
   e.preventDefault();openNav(menu);
   all('a,button',menu).find(el=>el.offsetWidth>0)?.focus();
 });
 const canHover=()=>matchMedia('(hover:hover) and (min-width:1051px)').matches&&!root.dataset.size&&!root.dataset.space;
 area.addEventListener('pointerenter',e=>{
    if(!canHover()||e.pointerType==='touch')return;
    clearTimeout(closingMenu);clearTimeout(pendingMenu);
    if(!menu.open)pendingMenu=setTimeout(()=>openNav(menu),240);
 });
 area.addEventListener('pointerleave',e=>{
    clearTimeout(pendingMenu);
    if(!canHover()||e.pointerType==='touch'||!menu.open)return;
    if(!menu.contains(document.activeElement))closingMenu=setTimeout(()=>shutNav(),330);
 });
}
document.addEventListener('click',e=>{
  if(!menus.some(el=>el.contains(e.target))||e.target.closest('a,button'))shutNav()
});
document.addEventListener('focusin',e=>{
 if(!menus.some(el=>el.contains(e.target)))shutNav()
});
document.addEventListener('keydown',e=>{
 const opened=menus.find(el=>el.open);
 if(e.key==='Escape'&&opened){shutNav();one('summary',opened).focus()}
 if(e.key==='/' && !e.ctrlKey && !e.metaKey && !dialogs.some(d=>d.open) && !e.target.closest('input, textarea, [contenteditable]')){
    e.preventDefault();one('.tools [data-open=search]').click();
 }
});
matchMedia('(max-width:1050px)').addEventListener('change',()=>shutNav());
all('[data-open]').forEach(b=>{
 b.setAttribute('aria-haspopup','dialog');
 b.addEventListener('click',event=>{
  if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const layer=document.getElementById(b.dataset.open);
  if(!layer||!layer.showModal)return;
  event.preventDefault();
  const contextMenu=b.closest('.nav-pop');
  if(contextMenu)one('summary',contextMenu).focus({preventScroll:true});
  const parent=b.closest('dialog');
  if(parent&&parent!==layer)parent.close();
  shutNav();
  const popup=layer;
  popup.showModal();popup.scrollTop=0;
  if(popup.id==='start')one('.start-scroll',popup).scrollTop=0;
  if(popup.id==='search'){field.focus();field.select()}
});});
dialogs.forEach(d=>{
  d.addEventListener('click',e=>{
    if(e.target.closest('[data-close],a')||e.target===d)d.close();
  });
});
const notesPanel = one('#memo-panel');
notesPanel?.addEventListener('close',()=>{
  if (document.activeElement===document.body && !one('dialog[open]')) {
    one('#directory summary')?.focus({preventScroll:true});
  }
});
const jumpTabs=all('#start [role=tab]');
const jumpPanels=all('#start .start-group');
const compact=matchMedia('(max-width:800px)');
let currentJump=0;
function switchPanel(index=currentJump){
  currentJump=index;
  jumpTabs.forEach((tab,i)=>{
    const panel=jumpPanels[i];
    const selected=i===index;
    panel.id='start-view-'+i;
    tab.setAttribute('aria-controls',panel.id);
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex=selected?0:-1;
    panel.hidden=compact.matches&&!selected;
    if(compact.matches){
      panel.setAttribute('role','tabpanel');
      panel.setAttribute('aria-labelledby',tab.id);
    }else{
      panel.removeAttribute('role');
      panel.removeAttribute('aria-labelledby');
    }
  });
  one('#start .start-scroll').scrollTop=0;
}
jumpTabs.forEach((tab,i)=>{
 tab.addEventListener('click',()=>switchPanel(i));
 tab.addEventListener('keydown',e=>{
   const n=jumpTabs.length;
   const k={ArrowLeft:(i+n-1)%n,ArrowRight:(i+1)%n,Home:0,End:n-1}[e.key];
   if(k===undefined)return;
   e.preventDefault();switchPanel(k);jumpTabs[k].focus();
 });
});
compact.addEventListener('change',()=>switchPanel());
switchPanel();
const prefs=['size','palette','space','images'];
function reflect(){
  all('[data-pref]').forEach(b=>b.setAttribute('aria-pressed',String(b.value===(root.dataset[b.dataset.pref]||''))));
  all('[data-open=vision]').forEach(el=>el.classList.toggle('active',prefs.some(k=>!!root.dataset[k])));
}
all('[data-pref], [data-reset]').forEach(b=>b.addEventListener('click',()=>{
  if(b.hasAttribute('data-reset')){
    delete root.dataset.motion;
    try{localStorage.removeItem('soi-motion')}catch{}
  }
  for(const k of prefs){
    if(b.dataset.pref && b.dataset.pref!==k)continue;
    if(b.value)root.dataset[k]=b.value;else delete root.dataset[k];
    try{if(b.value)localStorage.setItem('soi-'+k,b.value);else localStorage.removeItem('soi-'+k)}catch{}
  }
  reflect();
}));
reflect();
const field=one('#query'),results=one('#results'),count=one('#count');
// Use the actual headings and status copy for every result, even a shortcut.
// Search and common phrases run locally. Text never becomes a URL or stored data.
const norm=s=>s.toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^a-zа-я0-9é]+/g,' ').trim();
const entries=(window.SEARCH||[]).map(([href,title,body])=>({href,title,body,key:norm(title),txt:norm(title+' '+body)}));
const directoryByUrl=new Map(entries.map(x=>[x.href,x]));
const intents=[
 [/экстрен|скорая|скорую|^103$|^112$/,'contacts.html#emergency'],
 [/росздрав|здравнадзор/,'authorities.html#supervision'],
 [/роспотреб|потребнадзор/,'authorities.html#consumer'],
 [/минздрав|министерств/,'authorities.html#ministry'],
 [/фонд.*омс|тфомс/,'authorities.html#fund'],
 [/пожалова|жалоб|претенз|обратиться с обращением|оставить обращение/,'patients.html#complaints','authorities.html'],
 [/отзыв|оценк.*качеств|анкет/,'patients.html#feedback'],
 [/руковод|директор|главн.*врач|главврач/,'contacts.html#management'],
 [/ваканс|трудоустр|работа в клинике/,'doctors.html#vacancies'],
 [/квалификац|образован|аккредит|диплом/,'doctors.html#qualification','doctors.html#team'],
 [/лиценз|лиценс|лицнз|лицез|лиценц|реестр лиценз/,'documents.html#license'],
 [/реквизит|огрн|инн|юридич|учредит|егрюл|егрип|устав|владелец сайта|юр адрес/,'documents.html#organization','documents.html#files'],
 [/персональн|конфиден|кук[иа]|cookie|хранени.*данн/,'privacy.html#personal','privacy.html#browser'],
 [/доступн.*сред|коляск|пандус|ступен|маломоб|инвалид|безбарьер/,'contacts.html#before'],
 [/подрост|ребен|дети|детям|детск|до 18|скольки лет|со скольких лет|несовершен|с какого возраста|родител/,'patients.html#age'],
 [/омс|полис|бесплатн/,'guarantees.html#oms','services.html#free'],
 [/лекарств|перечень препарат/,'guarantees.html#medications'],
 [/госгарант|государственн.*гарант/,'guarantees.html#programs'],
 [/соглас|отказ/,'rights.html#consent'],
 [/медкарт|выписк.*карт|копи.*документ|врачебн.*тайн/,'rights.html#records'],
 [/договор|оплат|возврат|расторж/,'services.html#terms'],
 [/(^| )смет/,'services.html#estimate'],
 [/цен[ауеы]|прайс|прейскурант|расцен|сколько (заплат|выйд|будет|денег|за |берете)|стоим|стоит|почем|прайз/,'services.html#prices','services.html#estimate'],
 [/записа|запис[ьи]|запиш|перенос|перенест|отмен|длится.*прием|длится.*консультац|на прием|свободн.*окн|онлайн прием|брон|можно прийти/,'patients.html#visit','contacts.html'],
 [/откр[ыо]|когда нач|начало при|уже работа|^работаете|когда вы работ|принимаете ли/,'contacts.html','patients.html#visit'],
 [/расписани.*врач|график.*врач|врач.*расписани|кто принима|кто ведет/,'doctors.html#team'],
 [/контакт|связа|звон|телеф|номер клиник|адрес|где вы|где нахо|где прини|как вас найти|скольки работа|как (доех|добрат|найти|пройти|проех)|маршрут|проезд|час[ыа]|время работ|режим|график|почт|e mail|email|парковк|мессендж|телеграм|whatsapp|ватсап/,'contacts.html#address','contacts.html'],
 [/заметк|pdf|пдф|распечатат/,'visit.html#memo','visit.html#questions'],
 [/памятк|шпаргал|список вопрос|вопрос.*врач|что спрос|что уточн|спросить/,'visit.html#questions','journal-questions.html'],
 [/перв.*(визит|встреч|консультац)|к консультац|как подготов|что с собой|первый раз|с чего нач/,'visit.html','visit.html#prepare'],
 [/доктор|врач|сколько лет.*принима|стаж|косметолог$|дерматолог$|специалист/,'doctors.html#team','doctors.html#qualification'],
 [/ботул|боток|ботакс|ботулин|диспорт/,'method-expression.html','journal-expression.html'],
 [/биорев|биорив|ревитал|гиалурон/,'method-hydration.html'],
 [/акне|прыщ|угр(и|ей|ев)|высып|комедон/,'journal-acne.html','method-acne.html'],
 [/красн|чувствительн|купероз|сосуд|розаце/,'journal-redness.html'],
 [/морщ|мимик|гусин|залом/,'journal-expression.html','method-expression.html'],
 [/сухо|суха|сушит|шелуш|стяну|стягив|умыва|барьер/,'journal-barrier.html'],
 [/солнц|спф|spf|ультрафиолет/,'journal-sun.html'],
 [/уход|профилакт/,'method-care.html'],
 [/вокруг глаз|глаз|веки/,'guide.html#eyes'],[/лоб/,'guide.html#forehead'],[/щек/,'guide.html#cheeks'],
 [/^нос/,'guide.html#nose'],[/губ/,'guide.html#lips'],[/подбород/,'guide.html#chin'],
 [/атлас|зон.*лиц/,'index.html#atlas','guide.html'],
 [/услуг|метод|процедур/,'services.html','index.html#directions'],
 [/фото|интерьер|кабинет/,'index.html#space'],
 [/документ|бумаги/,'documents.html','documents.html#files'],
 [/^консультаци/,'visit.html','services.html#prices']
];
const stem=t=>t.length<5?t:t.replace(/(ого|ами|иях|ия|ию|ии|ов|ах|ам|ях|ы|а|у|е|ю|я|ой|ом)$/,'');
function find(){
 const q=norm(field.value);
 results.replaceChildren();results.scrollTop=0;
 one('#suggest').hidden=!!q;
 if(!q){count.textContent='Часто ищут';return}
 const selected=new Set();
 const words=q.split(' ').filter(w=>w.length>1).map(stem);
 const intent=intents.find(([re])=>re.test(q));
 if(intent)intent.slice(1).forEach(url=>{const entry=directoryByUrl.get(url);if(entry)selected.add(entry)});
 // Contacts and emergency numbers must not be confused with agency numbers.
 if(!intent||!intent[1].match(/^(contacts|authorities)\.html/)){
   const rank=x=>Number(x.key===q)*100+Number(x.key.includes(q))*25+words.filter(w=>x.key.includes(w)).length*3+Number(!x.href.includes('#'));
   const matched=words.length?entries.filter(x=>words.every(w=>x.txt.includes(w))).sort((a,b)=>rank(b)-rank(a)):[];
   for(const hit of matched){
     if(intent&&selected.size>=6)break;
     if(intent&&/телефон|адрес|связа|позвон/.test(q)&&hit.href.startsWith('authorities'))continue;
     if(intent&&/^(index\.html#(questions|information|philosophy|time))/.test(hit.href))continue;
     if(intent&&/^(contacts|patients)\.html#(emergency|complaints|inquiries)/.test(hit.href))continue;
     selected.add(hit);
   }
 }
 count.textContent=selected.size?'Найдено разделов — '+selected.size:'Совпадений нет. Попробуйте другое слово или откройте карту сайта.';
 if(!selected.size)one('#suggest').hidden=false;
 for(const hit of selected){
  const link=document.createElement('a'),title=document.createElement('strong'),snippet=document.createElement('span');
  link.href=hit.href;title.textContent=hit.title;
  const pos=intent?0:hit.body.toLowerCase().replace(/ё/g,'е').indexOf(words[0]);
  const start=pos>60?hit.body.lastIndexOf(' ',pos-35)+1:0;
  const clip=hit.body.slice(start,start+159);
  const more=start+clip.length<hit.body.length;
  const trimmed=more&&clip.lastIndexOf(' ')>110?clip.slice(0,clip.lastIndexOf(' ')):clip;
  snippet.textContent=(start?'…':'')+trimmed.trim()+(more?'…':'');
  link.append(title,snippet);results.append(link);
 }
}
field.addEventListener('input',find);
field.addEventListener('keydown',ev=>{
 if(ev.key==='Enter'&&!ev.isComposing&&one('a',results)){ev.preventDefault();one('a',results).click()}
 if(ev.key==='ArrowDown'&&one('a',results)){ev.preventDefault();one('a',results).focus()}
});
one('#search').addEventListener('close',()=>{field.value='';find()});
function reveal(){
 const target=document.getElementById(decodeURIComponentSafe(location.hash.slice(1)));
 if(!target)return;
 if(target.matches('details'))target.open=true;
 if(target.closest('details'))target.closest('details').open=true;
}
function decodeURIComponentSafe(s){try{return decodeURIComponent(s)}catch{return ''}}
window.addEventListener('hashchange',reveal);reveal();
all('[data-print]').forEach(b=>b.addEventListener('click',()=>window.print()));
let closed=[];
window.addEventListener('beforeprint',()=>{
 all('details[name=values]').forEach(d=>{d.removeAttribute('name');d.dataset.printGroup='values'});
 closed=all('main details:not([open])');closed.forEach(d=>d.open=true)
});
window.addEventListener('afterprint',()=>{
  closed.forEach(d=>d.open=false);
  all('[data-print-group]').forEach(d=>{d.setAttribute('name',d.dataset.printGroup);delete d.dataset.printGroup});
});
const reading=one('.reading');
if(reading){
  const toc=one('aside details',reading);
  const links=all('aside .toc-link',reading);
  const sections=all('.article',reading);
  const header=one('.header');
  if(matchMedia('(max-width:760px)').matches)toc.open=false;
  const progress=document.createElement('i');
  progress.className='progress';
  progress.setAttribute('aria-hidden','true');
  header.append(progress);
  let frame=0,previous=-1;
  function track(){
    frame=0;
    const limit=header.offsetHeight+60;
    const rect=reading.getBoundingClientRect();
    const fraction=(innerHeight-rect.top)/Math.max(rect.height,1);
    progress.style.transform='scaleX('+Math.min(1,Math.max(0,fraction))+')';
    let active=0;
    sections.forEach((s,i)=>{if(s.getBoundingClientRect().top<=limit)active=i});
    if(previous===active)return;
    previous=active;
    links.forEach((link,i)=>i===active?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current'));
  }
  function plan(){if(!frame)frame=requestAnimationFrame(track)}
  window.addEventListener('scroll',plan,{passive:true});
  window.addEventListener('resize',plan);
  plan();
}

const filters=all('[data-filter]');
filters.forEach(current=>current.addEventListener('click',()=>{
  filters.forEach(b=>b.setAttribute('aria-pressed',String(b===current)));
  all('[data-category]').forEach(item=>{
    item.hidden=Boolean(current.dataset.filter && current.dataset.filter!==item.dataset.category);
  });
  one('.filter [role=status]').textContent='Статей — '+all('[data-category]:not([hidden])').length;
}));
if(window.IntersectionObserver && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  const appear=new IntersectionObserver(items=>items.forEach(({target,isIntersecting})=>{
    if(isIntersecting){target.classList.add('observed');appear.unobserve(target)}
  }),{rootMargin:'0px 0px 50px'});
  all('.rise').forEach(el=>appear.observe(el));
}

