(() => {
  const demoItems = [
    {id:"demo-1",title:"Открытое кино",type:"Пример каталога",mark:"NX",kind:"movies",demo:true},
    {id:"demo-2",title:"Космическая история",type:"Демонстрационная карточка",mark:"✦",kind:"movies",demo:true},
    {id:"demo-3",title:"Зелёная планета",type:"Демонстрационная карточка",mark:"◈",kind:"series",demo:true},
    {id:"demo-4",title:"Вечерняя подборка",type:"Демонстрационная карточка",mark:"▶",kind:"series",demo:true}
  ];
  const cards=document.getElementById("cards"),tabs=[...document.querySelectorAll(".tab")],sourceDialog=document.getElementById("sourceDialog"),playerDialog=document.getElementById("playerDialog"),video=document.getElementById("videoPlayer");
  const tvTools=document.getElementById("tvTools"),tvStatus=document.getElementById("tvStatus"),tvCategories=document.getElementById("tvCategories"),movieTools=document.getElementById("movieTools");
  const playlistUrl="https://iptv-org.github.io/iptv/languages/rus.m3u";
  let view="home",sources=load("nxmedia-sources",[]),favorites=load("nxmedia-favorites",[]),channels=[],movieItems=[],activeCategory="Все каналы",playlistLoaded=false,moviesLoaded=false,movieSearchToken=0,hls=null;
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
    const titles={home:["ТВОЯ КОЛЛЕКЦИЯ","Популярное"],tv:["ПРЯМОЙ ЭФИР","Телеканалы"],movies:["ОТКРЫТАЯ КОЛЛЕКЦИЯ","Фильмы из Internet Archive"],series:["КАТАЛОГ","Сериалы"],favorites:["СОХРАНЁННОЕ","Избранное"]};
    document.getElementById("sectionEyebrow").textContent=titles[view][0];document.getElementById("sectionTitle").textContent=titles[view][1];
    tvTools.classList.toggle("hidden",view!=="tv");movieTools.classList.toggle("hidden",view!=="movies");
    cards.innerHTML="";let list=[];
    if(view==="tv"){list=activeCategory==="Все каналы"?channels:channels.filter(c=>c.group===activeCategory);list.forEach((item,i)=>cards.append(card(item,i,()=>play(item))))}
    else if(view==="movies"){list=movieItems;list.forEach((item,i)=>cards.append(card(item,i,()=>play(item))))}
    else {list=allItems();if(view==="series")list=list.filter(x=>x.kind==="series");if(view==="favorites")list=list.filter(x=>favorites.includes(x.id));list.forEach((item,i)=>cards.append(card(item,i,()=>item.demo?showDemoInfo():play(item))))}
    document.getElementById("emptyState").classList.toggle("hidden",list.length>0||(view==="tv"&&!playlistLoaded)||(view==="movies"&&!moviesLoaded));
  }
  function showDemoInfo(){alert("Это демонстрационная карточка. Скоро здесь появится каталог сериалов.")}
  async function loadMovies(query=""){
    const status=document.getElementById("movieStatus");const token=++movieSearchToken;moviesLoaded=false;movieItems=[];render();status.textContent="Ищу фильмы в открытом архиве…";
    try{
      const q='collection:prelinger AND mediatype:movies'+(query.trim()?' AND title:"'+query.trim().replace(/[\\"]/g," ").replace(/[(){}\[\]^~*?:\\/]/g," ").slice(0,80)+'"':"");
      const params=new URLSearchParams({q,rows:"24",page:"1",output:"json"});["identifier","title","year","licenseurl"].forEach(f=>params.append("fl[]",f));params.append("sort[]","downloads desc");
      const response=await fetch("https://archive.org/advancedsearch.php?"+params.toString(),{cache:"no-store"});if(!response.ok)throw new Error("HTTP "+response.status);const data=await response.json();
      const docs=(data.response&&data.response.docs)||[];
      const found=await Promise.all(docs.map(async d=>{try{const m=await fetch("https://archive.org/metadata/"+encodeURIComponent(d.identifier),{cache:"force-cache"});if(!m.ok)return null;const meta=await m.json();const files=(meta.files||[]).filter(f=>f.name&&/\.mp4$/i.test(f.name)&&!f.name.endsWith("_thumb.mp4"));files.sort((a,b)=>(/\_ia\.mp4$/i.test(b.name)?1:0)-(/\_ia\.mp4$/i.test(a.name)?1:0));if(!files.length)return null;const file=files[0];return {id:"ia-"+d.identifier,title:d.title||d.identifier,year:d.year||"",type:"Internet Archive • открытая коллекция",kind:"movies",url:"https://archive.org/download/"+encodeURIComponent(d.identifier)+"/"+file.name.split("/").map(encodeURIComponent).join("/"),logo:"https://archive.org/services/img/"+encodeURIComponent(d.identifier),archiveUrl:"https://archive.org/details/"+encodeURIComponent(d.identifier)};}catch{return null}}));
      if(token!==movieSearchToken)return;movieItems=found.filter(Boolean);moviesLoaded=true;render();status.textContent=movieItems.length?"Найдено фильмов с MP4-файлом: "+movieItems.length+". Открой карточку для просмотра.":"В этой подборке не нашлось готовых MP4. Попробуй другое название.";
    }catch(error){if(token!==movieSearchToken)return;status.textContent="Не удалось получить каталог Internet Archive: "+error.message;document.getElementById("emptyState").classList.remove("hidden");}
  }
  function toggleFavorite(id){favorites=favorites.includes(id)?favorites.filter(x=>x!==id):[...favorites,id];save();render()}
  function play(item){
    if(hls){hls.destroy();hls=null}video.pause();video.removeAttribute("src");video.load();
    playerDialog.showModal();document.getElementById("playerMessage").textContent=item.archiveUrl?"Источник: Internet Archive. Если видео не запускается, открой страницу фильма в архиве.":"Если трансляция не запускается, канал может быть временно недоступен или не поддерживаться телевизором.";
    if(/\\.m3u8?(?:$|[?#])/i.test(item.url)&&window.Hls&&Hls.isSupported()){hls=new Hls();hls.loadSource(item.url);hls.attachMedia(video);hls.on(Hls.Events.ERROR,(_,data)=>{if(data.fatal)document.getElementById("playerMessage").textContent="Не удалось запустить этот поток. Попробуй другой канал."})}
    else {video.src=item.url;video.play().catch(()=>{document.getElementById("playerMessage").textContent="Не удалось запустить MP4 в этом браузере. Открой страницу источника: "+(item.archiveUrl||item.url)})}
  }
  tabs.forEach(t=>t.addEventListener("click",()=>{view=t.dataset.view;render();if(view==="tv")loadTv();if(view==="movies"&&!moviesLoaded)loadMovies();}));
  document.getElementById("movieSearchButton").addEventListener("click",()=>loadMovies(document.getElementById("movieSearch").value));
  document.getElementById("movieSearch").addEventListener("keydown",e=>{if(e.key==="Enter")loadMovies(e.currentTarget.value)});
  document.getElementById("openSource").addEventListener("click",()=>sourceDialog.showModal());
  document.getElementById("saveSource").addEventListener("click",e=>{e.preventDefault();const url=document.getElementById("sourceUrl").value.trim(),name=document.getElementById("sourceName").value.trim()||"Мой источник";if(!/^https?:\/\//i.test(url)){alert("Введи корректную ссылку, начинающуюся с http:// или https://");return}sources.push({id:"src-"+Date.now(),title:name,type:"Мой источник",mark:"▶",kind:"movies",url});save();sourceDialog.close();document.getElementById("sourceUrl").value="";document.getElementById("sourceName").value="";view="home";render()});
  document.getElementById("closePlayer").addEventListener("click",()=>{video.pause();if(hls){hls.destroy();hls=null}video.removeAttribute("src");video.load();playerDialog.close()});
  playerDialog.addEventListener("close",()=>{video.pause();if(hls){hls.destroy();hls=null}video.removeAttribute("src");video.load()});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"||e.key==="Backspace"){if(playerDialog.open){document.getElementById("closePlayer").click();e.preventDefault()}return}if(["ArrowRight","ArrowLeft","ArrowDown","ArrowUp"].includes(e.key)){const items=[...document.querySelectorAll(".tabs .tab,.tv-categories .category-btn,.cards .card,#openSource")].filter(x=>x.offsetParent!==null),current=items.indexOf(document.activeElement);if(current<0)return;const step=e.key==="ArrowRight"||e.key==="ArrowDown"?1:-1;items[(current+step+items.length)%items.length].focus();e.preventDefault()}});
  render();
})();