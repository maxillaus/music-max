const DB_NAME="music-max-db", STORE="songs";
const audio=document.getElementById("audio");
let db, songs=[], currentIndex=-1, currentUrl=null, playlists=[];
const $=id=>document.getElementById(id);
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:"id"});req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function tx(mode="readonly"){return db.transaction(STORE,mode).objectStore(STORE);}
function getAll(){return new Promise((resolve,reject)=>{const r=tx().getAll();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
function put(song){return new Promise((resolve,reject)=>{const r=tx("readwrite").put(song);r.onsuccess=resolve;r.onerror=()=>reject(r.error);});}
function fmt(n){if(!Number.isFinite(n))return "0:00";return Math.floor(n/60)+":"+String(Math.floor(n%60)).padStart(2,"0");}
function safe(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function renderSongList(target,list){const el=$(target);if(!list.length){el.className="song-list empty";el.textContent="No hay canciones aquí todavía.";return;}el.className="song-list";el.innerHTML=list.map(s=>`<div class="song"><div class="art">♫</div><div class="song-main"><b>${safe(s.title)}</b><small>${safe(s.artist||"Archivo local")}</small></div><button data-play="${s.id}" aria-label="Reproducir">▶</button><button data-fav="${s.id}" aria-label="Favorito">${s.favorite?"♥":"♡"}</button></div>`).join("");}
async function refresh(){songs=await getAll();$("songCount").textContent=songs.length+" canciones";renderSongList("recent",songs.slice(-5).reverse());renderSongList("allSongs",songs);renderSongList("downloadSongs",songs);renderSongList("searchResults",songs);}
function showPage(name){document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===name));document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.page===name));}
function importFiles(){ $("filePicker").click(); }
async function addFiles(files){for(const f of files){if(!f.type.startsWith("audio/")&&!/\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(f.name))continue;const title=f.name.replace(/\.[^.]+$/,"");await put({id:crypto.randomUUID(),title,artist:"Archivo local",blob:f,favorite:false,added:Date.now()});}await refresh();}
async function playSong(id){const index=songs.findIndex(s=>s.id===id);if(index<0)return;currentIndex=index;const s=songs[index];if(currentUrl)URL.revokeObjectURL(currentUrl);currentUrl=URL.createObjectURL(s.blob);audio.src=currentUrl;audio.play().catch(()=>{});$("player").classList.remove("hidden");$("trackTitle").textContent=s.title;$("trackArtist").textContent=s.artist||"Archivo local";$("playPause").textContent="Ⅱ";}
document.addEventListener("click",async e=>{const p=e.target.closest("[data-play]");if(p)playSong(p.dataset.play);const f=e.target.closest("[data-fav]");if(f){const s=songs.find(x=>x.id===f.dataset.fav);if(s){s.favorite=!s.favorite;await put(s);await refresh();}}});
document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
$("importHero").onclick=importFiles;$("importLibrary").onclick=importFiles;
$("filePicker").addEventListener("change",async e=>{await addFiles([...e.target.files]);e.target.value="";});
$("searchInput").addEventListener("input",()=>{const q=$("searchInput").value.toLowerCase();renderSongList("searchResults",songs.filter(s=>(s.title+" "+s.artist).toLowerCase().includes(q)));});
$("playPause").onclick=()=>{if(audio.paused){audio.play();$("playPause").textContent="Ⅱ";}else{audio.pause();$("playPause").textContent="▶";}};
$("next").onclick=()=>{if(songs.length)playSong(songs[(currentIndex+1)%songs.length].id);};
$("prev").onclick=()=>{if(songs.length)playSong(songs[(currentIndex-1+songs.length)%songs.length].id);};
audio.addEventListener("timeupdate",()=>{$("seek").value=audio.duration?audio.currentTime/audio.duration*100:0;$("currentTime").textContent=fmt(audio.currentTime);$("duration").textContent=fmt(audio.duration);});
$("seek").oninput=()=>{if(audio.duration)audio.currentTime=audio.duration*Number($("seek").value)/100;};
audio.addEventListener("ended",()=>$("next").click());
$("makePlaylist").onclick=()=>$("playlistDialog").showModal();
$("savePlaylist").onclick=e=>{const name=$("playlistName").value.trim();if(!name){e.preventDefault();return;}playlists.push(name);$("playlists").className="playlist-list";$("playlists").innerHTML=playlists.map(n=>`<div class="playlist">♫ &nbsp; ${safe(n)}</div>`).join("");$("playlistName").value="";};
function connection(){const online=navigator.onLine;$("connection").textContent=online?"● Conectado":"● Sin Internet";$("connection").style.color=online?"#bca1e8":"#ffbd83";}
window.addEventListener("online",connection);window.addEventListener("offline",connection);
(async()=>{try{db=await openDB();await refresh();connection();if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});}catch(e){alert("No se pudo iniciar la biblioteca de música en este navegador.");}})();