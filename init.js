(() => {
  const root=document.documentElement;
  root.classList.add('js');
  try{
    for(const key of ['size','palette','space','images','motion']){
      const value=localStorage.getItem('soi-'+key);
      if(value)root.dataset[key]=value;
    }
  }catch{}
})();
