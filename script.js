(() => {
  const demoItems = [
    {id:"demo-1",title:"Открытое кино",type:"Пример каталога",mark:"NX",kind:"movies",demo:true},
    {id:"demo-2",title:"Космическая история",type:"Демонстрационная карточка",mark:"✦",kind:"movies",demo:true},
    {id:"demo-3",title:"Зелёная планета",type:"Демонстрационная карточка",mark:"◈",kind:"series",demo:true},
    {id:"demo-4",title:"Вечерняя подборка",type:"Демонстрационная карточка",mark:"▶",kind:"series",demo:true}
  ];
  const cards=document.getElementById("cards"),tabs=[...document.querySelectorAll(".tab")],sourceDialog=document.getElementById("sourceDialog"),playerDialog=document.getElementById("playerDialog"),video=document.getElementById("videoPlayer");
  const tvTools=document.getElementById("tvTools"),tvStatus=document.getElementById("tvStatus"),tvCategories=document.getElementById("tvCategories");
  const adultGate=document.getElementById("adultGate");
  const playlistUrl="https://iptv-org.github.io/iptv/languages/rus.m3u";
  const adultPlaylistUrl="https://raw.githubusercontent.com/Wh1t3zZ/YanG-1989/main/Adult.m3u";
  let view="home",sources=load("nxmedia-sources",[]),favorites=load("nxmedia-favorites",[]),channels=[],adultChannels=[],activeCategory="Все каналы",playlistLoaded=false,adultLoaded=false,adultAllowed=false,hls=null;
  function load(k,f){try{return JSON.parse(localStorage.getItem(k))||f}catch{return f}}
  function save(){localStorage.setItem("nxmedia-sources",JSON.stringify(sources));localStorage.setItem("nxmedia-favorites",JSON.stringify(favorites))}
  function allItems(){return [...demoItems,...sources]}
  function attr(line,name){const m=line.match(new RegExp(name+'="([^"]*)"'));return m?m[1]:""}
  function parseM3U(text){
    const lines=text.replace(/^\uFEFF/,"").split(/\r?\n/);const result=[];let meta=null;
    for(const raw of lines){const line=raw.trim();if(line.startsWith("#EXTINF")){meta=line;continue}if(line&&!line.startsWith("#")&&meta){const comma=meta.indexOf(",");const title=comma>=0?meta.slice(comma+1).trim():"Канал";result.push({id:"tv-"+result.length,title,url:line,group:attr(meta,"group-title")||"Другие",logo:attr(meta,"tvg-logo")});meta=null}}
    return result;
  }
  async function loadTv(){
    if(playlistLoaded)return;
    tvStatus.textContent="Загружаю список русскоязычных каналов…";
    try{
      const response=await fetch(playlistUrl,{cache:"no-store"});
      if(!response.ok)throw new Error("HTTP "+response.status);
      channels=parseM3U(await response.text());playlistLoaded=true;
      if(!channels.length)throw new Error("Плейлист пуст");
      tvStatus.textContent="Загружено каналов: "+channels.length+". Список предоставлен открытым проектом IPTV-org; доступность потоков зависит от вещателя.";
      renderCategories();render();
    }catch(error){tvStatus.textContent="Не удалось загрузить список каналов. Проверь интернет и попробуй обновить страницу. ("+error.message+")"}
  }
  async function loadAdult(){
    if(adultLoaded)return;
    tvStatus.textContent="Загружаю плейлист 18+…";
    try{
      const response=await fetch(adultPlaylistUrl,{cache:"no-store"});
      if(!response.ok)throw new Error("HTTP "+response.status);
      adultChannels=parseM3U(await response.text()).map((c,i)=>({...c,id:"adult-"+i,group:c.group||"18+"}));
      if(!adultChannels.length)throw new Error("Плейлист пуст или имеет неподдерживаемый формат");
      adultLoaded=true;tvStatus.textContent="Загружено каналов: "+adultChannels.length+". Доступность трансляций зависит от источника.";
      renderAdultChannels();render();
    }catch(error){tvStatus.textContent="Не удалось загрузить плейлист 18+. Проверь ссылку и доступность источника. ("+error.message+")"}
  }
  function renderAdultChannels(){
    const groups=["Все каналы",...new Set(adultChannels.map(c=>c.group).filter(Boolean).sort((a,b)=>a.localeCompare(b,"ru")))];
    tvCategories.innerHTML="";
    groups.forEach(group=>{const b=document.createElement("button");b.className="category-btn"+(group===activeCategory?" active":"");b.textContent=group;b.addEventListener("click",()=>{activeCategory=group;renderAdultChannels();render()});tvCategories.append(b)});
  }
  function renderCategories(){
    const groups=["Все каналы",...new Set(channels.map(c=>c.group).filter(Boolean).sort((a,b)=>a.localeCompare(b,"ru")))];
    tvCategories.innerHTML="";
    groups.forEach(group=>{const b=document.createElement("button");b.className="category-btn"+(group===activeCategory?" active":"");b.textContent=group;b.addEventListener("click",()=>{activeCategory=group;renderCategories();render()});tvCategories.append(b)});
  }
  function card(item,i,click){
    const el=document.createElement("button");el.className="card focusable";
    const poster=document.createElement("div");poster.className="poster p"+((i%4)+1);
    if(item.logo){const img=document.createElement("img");img.src=item.logo;img.alt="";img.loading="lazy";img.onerror=()=>{img.remove();poster.textContent=item.mark||"▶"};poster.append(img)}else poster.textContent=item.mark||"▶";
    const info=document.createElement("div");info.className="card-info";const title=document.createElement("p");title.className="card-title";title.textContent=item.title;const type=document.createElement("span");type.className="card-type";type.textContent=item.group||item.type||(item.kind==="series"?"Сериал":"Мой источник");info.append(title,type);el.append(poster,info);el.addEventListener("click",click);return el;
  }
  function render(){
    tabs.forEach(t=>t.classList.toggle("active",t.dataset.view===view));
    const titles={home:["ТВОЯ КОЛЛЕКЦИЯ","Популярное"],tv:["ПРЯМОЙ ЭФИР","Телеканалы"],adult:["ТОЛЬКО ДЛЯ ВЗРОСЛЫХ","Каналы 18+"],movies:["КАТАЛОГ","Фильмы"],series:["КАТАЛОГ","Сериалы"],favorites:["СОХРАНЁННОЕ","Избранное"]};
    document.getElementById("sectionEyebrow").textContent=titles[view][0];document.getElementById("sectionTitle").textContent=titles[view][1];
    tvTools.classList.toggle("hidden",view!=="tv"&&view!=="adult");
    cards.innerHTML="";let list=[];
    if(view==="tv"){list=activeCategory==="Все каналы"?channels:channels.filter(c=>c.group===activeCategory);list.forEach((item,i)=>cards.append(card(item,i,()=>play(item))))}
    else if(view==="adult"){list=activeCategory==="Все каналы"?adultChannels:adultChannels.filter(c=>c.group===activeCategory);list.forEach((item,i)=>cards.append(card(item,i,()=>play(item))))}
    else {list=allItems();if(view==="movies")list=list.filter(x=>x.kind==="movies");if(view==="series")list=list.filter(x=>x.kind==="series");if(view==="favorites")list=list.filter(x=>favorites.includes(x.id));list.forEach((item,i)=>cards.append(card(item,i,()=>item.demo?showDemoInfo():play(item))))}
    document.getElementById("emptyState").classList.toggle("hidden",list.length>0||(view==="tv"&&!playlistLoaded)||(view==="adult"&&!adultLoaded));
  }
  function showDemoInfo(){alert("Это демонстрационная карточка. Добавь собственную прямую ссылку через «Добавить источник», чтобы проверить воспроизведение.")}
  function toggleFavorite(id){favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];save();render()}
  function play(item){
    if(hls){hls.destroy();hls=null}video.pause();video.removeAttribute("src");video.load();
    playerDialog.showModal();
    if(window.Hls&&Hls.isSupported()){hls=new Hls();hls.loadSource(item.url);hls.attachMedia(video);hls.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)document.getElementById("playerMessage").textContent="Не удалось запустить этот поток. Попробуй другой канал."})}
    else {video.src=item.url;video.play().catch(()=>{document.getElementById("playerMessage").textContent="Браузер или телевизор не поддерживает этот поток."})}
  }
  function enterAdult(){adultAllowed=true;activeCategory="Все каналы";view="adult";render();loadAdult();}
  tabs.forEach(t=>t.addEventListener("click",()=>{
    const next=t.dataset.view;
    if(next==="adult"){
      if(!adultAllowed){adultGate.classList.remove("hidden");document.getElementById("adultGateAccept").focus();return;}
      enterAdult();return;
    }
    view=next;render();if(view==="tv")loadTv();
  }));
  document.getElementById("adultGateAccept").addEventListener("click",()=>{adultGate.classList.add("hidden");enterAdult()});
  document.getElementById("adultGateCancel").addEventListener("click",()=>adultGate.classList.add("hidden"));
  document.getElementById("openSource").addEventListener("click",()=>sourceDialog.showModal());
  document.getElementById("saveSource").addEventListener("click",e=>{e.preventDefault();const url=document.getElementById("sourceUrl").value.trim(),name=document.getElementById("sourceName").value.trim()||"Мой источник";if(!/^https?:\/\//i.test(url)){alert("Введи корректную ссылку, начинающуюся с http:// или https://");return}sources.push({id:"src-"+Date.now(),title:name,type:"Мой источник",mark:"▶",kind:"movies",url});save();sourceDialog.close();document.getElementById("sourceUrl").value="";document.getElementById("sourceName").value="";view="home";render()});
  document.getElementById("closePlayer").addEventListener("click",()=>{video.pause();if(hls){hls.destroy();hls=null}video.removeAttribute("src");video.load();playerDialog.close()});
  playerDialog.addEventListener("close",()=>{video.pause();if(hls){hls.destroy();hls=null}video.removeAttribute("src");video.load()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"||e.key==="Backspace"){if(playerDialog.open){document.getElementById("closePlayer").click();e.preventDefault()}return}if(["ArrowRight","ArrowLeft","ArrowDown","ArrowUp"].includes(e.key)){const items=[...document.querySelectorAll(".tabs .tab,.tv-categories .category-btn,.cards .card,#openSource")].filter(x=>x.offsetParent!==null),current=items.indexOf(document.activeElement);if(current<0)return;const step=e.key==="ArrowRight"||e.key==="ArrowDown"?1:-1;items[(current+step+items.length)%items.length].focus();e.preventDefault()}});
  render();
})();