/**
 * Music player feature.
 * Owns preset playback, local folder playlists, and preset audio caching.
 * Existing global names remain available for inline HTML and legacy features.
 */

let playlist = [];
let currentTrackIndex = 0;
let musicMode = "preset"; // "preset" | "playlist" | "none"
const music = new Audio();
music.preload = "auto";
// A shuffle cycle visits every other track before repeating one.
const PLAYBACK_MODES=['order','shuffle','one'];
const playbackMode=value=>PLAYBACK_MODES.includes(value)?value:'order';
function nextTrackIndex(index,length,mode,bag){
 if(length<=1||mode==='one')return Math.max(0,index);
 if(mode==='order')return (index+1)%length;
 if(!bag.length){
  const firstCycle=!bag.started;bag.started=true;
  for(let i=0;i<length;i++)if(!firstCycle||i!==index)bag.push(i);
  for(let i=bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}
  // Include every track in later rounds, but avoid a duplicate at the boundary.
  if(bag[0]===index&&bag.length>1){const j=1+Math.floor(Math.random()*(bag.length-1));[bag[0],bag[j]]=[bag[j],bag[0]];}
 }
 return bag.shift();
}

const MODE_KEY="standout_focus_playback_mode";
let chosenMode=null;
try { const saved=localStorage.getItem(MODE_KEY); if(PLAYBACK_MODES.includes(saved))chosenMode=saved; }catch{}
let presetQueue=[],shuffleBag=[],playToken=0,switching=false,playing=false,objectURL=null,pendingGesture=null;
const activeQueue=()=>musicMode==="playlist"?playlist:musicMode==="preset"?presetQueue:[];
const effectiveMode=()=>chosenMode||(musicMode==="playlist"?"order":"one");
const presetOptions=()=>Array.from(document.querySelectorAll("#musicSelect option")).filter(o=>!!o.value).map(o=>({source:o.value,name:o.textContent.trim()}));


const MUSIC_CACHE_NAME = "mission-app-music-v1";
const MUSIC_FILES = [
    "Music/m1.mp3",
    "Music/m2.mp3",
    "Music/m3.mp3",
    "Music/m4.mp3",
    "Music/m5.mp3",
    "Music/m6.mp3"
];

async function cacheAllMusic() {
    try {
        const cache = await caches.open(MUSIC_CACHE_NAME);
        for (const file of MUSIC_FILES) {
            try {
                if (await cache.match(file)) continue;
                await cache.add(file);
                console.log("Music cached:", file);
            } catch (error) {
                console.warn("Could not cache music:", file, error);
            }
        }
        console.log("Preset music cache ready.");
    } catch (error) {
        console.warn("Music cache unavailable:", error);
    }
}

async function getCachedMusicURL(file) {
    try {
        const cache = await caches.open(MUSIC_CACHE_NAME);
        let response = await cache.match(file);
        if (!response) {
            console.log("Music not cached yet. Downloading:", file);
            response = await fetch(file);
            if (!response.ok) throw new Error(`Failed to load music: ${response.status}`);
            await cache.put(file, response.clone());
        }
        return URL.createObjectURL(await response.blob());
    } catch (error) {
        console.warn("Cached music failed, using normal URL:", error);
        return file;
    }
}

function cancelGesture(){
    if(!pendingGesture)return;
    document.removeEventListener("click",pendingGesture);
    document.removeEventListener("touchstart",pendingGesture);
    pendingGesture=null;
}

function releaseURL(url){if(url&&String(url).startsWith("blob:"))URL.revokeObjectURL(url);}
function stopAllMusic() {
    playToken++;playing=false;switching=false;cancelGesture();
    music.pause();
    music.onended = null;
    music.onerror = null;
    music.removeAttribute("src");
    music.load();
    releaseURL(objectURL);objectURL=null;
    refreshPlaybackUI();
}

function chooseMode(value){
    chosenMode=playbackMode(value);
    try{localStorage.setItem(MODE_KEY,chosenMode);}catch{}
    shuffleBag=[];
    music.loop=effectiveMode()==="one"||activeQueue().length<=1;
    refreshPlaybackUI();
}

function openFolderPicker() {
    const picker = document.getElementById("folderPicker");
    if (picker) picker.click();
    else console.error("folderPicker not found");
}

function handleFolderSelection(event) {
    const files = Array.from(event.target.files || []).filter(file =>
        file.type?.startsWith("audio/") || /\.(mp3|wav|ogg|oga|m4a|aac|flac|opus|webm)$/i.test(file.name)
    ).sort((a,b)=>(a.webkitRelativePath||a.name).localeCompare(b.webkitRelativePath||b.name,undefined,{numeric:true}));
    event.target.value = "";
    if (!files.length) {window.customAlert?.("No audio files found in this folder.");return;}
    const start=()=>{
        window.stopAllAppAudio?.();stopAllMusic();
        playlist=files;musicMode="playlist";currentTrackIndex=0;shuffleBag=[];
        refreshPlaybackUI();
        void startTrack(playToken);
        closeMusicModal();
    };
    if(typeof window.customConfirm==="function")window.customConfirm(`Play ${files.length} songs from this folder?`,start);
    else start();
}

function resumeMusicOnUserGesture(token=playToken) {
    cancelGesture();
    const resume = () => {
        cancelGesture();
        if(token!==playToken||!playing||!music.src)return;
        Promise.resolve(music.play()).catch(()=>{if(token===playToken){stopAllMusic();window.customAlert?.("Playback blocked. Select music again to retry.");}});
    };
    pendingGesture=resume;
    document.addEventListener("click",resume);
    document.addEventListener("touchstart",resume);
}

async function playWithTimeout(){
    let timeout;
    try{await Promise.race([Promise.resolve(music.play()),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error("Track could not start")),12000);})]);}
    finally{clearTimeout(timeout);}
}

function failPlaylist(message,token){
    if(token!==playToken)return false;
    stopAllMusic();window.customAlert?.(message);return false;
}

function advanceTrack(failed=false){
    if(!playing||switching)return;
    const count=activeQueue().length;
    if(!count)return stopAllMusic();
    if(failed&&(effectiveMode()==="one"||count<=1))return failPlaylist("This track could not play. Choose another track.",playToken);
    currentTrackIndex=nextTrackIndex(currentTrackIndex,count,effectiveMode(),shuffleBag);
    void startTrack(playToken);
}

async function startTrack(token){
    if(token!==playToken||switching)return false;
    const queue=activeQueue(),count=queue.length;
    if(!count)return false;
    switching=true;playing=true;cancelGesture();
    const tried=new Set();
    try{
        const attempts=effectiveMode()==="one"?1:count;
        for(let attempt=0;attempt<attempts;attempt++){
            if(token!==playToken)return false;
            if(attempt){
                let next=nextTrackIndex(currentTrackIndex,count,effectiveMode(),shuffleBag);
                if(tried.has(next))next=Array.from({length:count},(_,i)=>i).find(i=>!tried.has(i));
                if(next===undefined)break;
                const queued=shuffleBag.indexOf(next);if(queued!==-1)shuffleBag.splice(queued,1);
                currentTrackIndex=next;
            }
            tried.add(currentTrackIndex);
            try{
                const item=queue[currentTrackIndex];
                if(!item)throw Error("No track");
                const src=musicMode==="playlist"?URL.createObjectURL(item):await getCachedMusicURL(item.source);
                if(token!==playToken){releaseURL(src);return false;}
                const old=objectURL;objectURL=src;
                try{music.src=src;}finally{releaseURL(old);}
                music.loop=effectiveMode()==="one"||count<=1;
                music.volume=Number(document.getElementById("musicVolume")?.value??1);
                music.onended=()=>{if(token===playToken&&music.ended)advanceTrack();};
                music.onerror=()=>{if(token===playToken&&music.error)advanceTrack(true);};
                if(musicMode==="preset"){
                    const select=document.getElementById("musicSelect");
                    if(select)select.value=item.source;
                }
                refreshPlaybackUI();
                try{await playWithTimeout();}catch(error){
                    if(error?.name==="AbortError"&&token===playToken)await playWithTimeout();
                    else throw error;
                }
                if(token!==playToken)return false;
                music.loop=effectiveMode()==="one"||count<=1;
                return true;
            }catch(error){
                if(token!==playToken)return false;
                if(error?.name==="NotAllowedError"){resumeMusicOnUserGesture(token);return true;}
                // A bad file must not strand the playlist or create an infinite retry loop.
            }
        }
        return failPlaylist("No playable track found. Choose another song or folder.",token);
    }finally{
        if(token===playToken){
            switching=false;
            // A very short file may end while play() is still settling.
            if(playing&&(music.ended||music.error))Promise.resolve().then(()=>{
                if(token===playToken&&playing&&!switching&&(music.ended||music.error))advanceTrack(!!music.error);
            });
        }
    }
}

function playCurrentTrack() {
    if(musicMode!=="playlist"||!playlist[currentTrackIndex])return;
    window.stopAllAppAudio?.();stopAllMusic();shuffleBag=[];
    return startTrack(playToken);
}

async function setSelectedMusic() {
    const file=document.getElementById("musicSelect")?.value||"";
    window.stopAllAppAudio?.();stopAllMusic();
    playlist=[];shuffleBag=[];currentTrackIndex=0;
    if(!file){musicMode="none";presetQueue=[];refreshPlaybackUI();closeMusicModal();return;}
    musicMode="preset";
    presetQueue=presetOptions();
    if(!presetQueue.some(p=>p.source===file))presetQueue.push({source:file,name:"Music"});
    currentTrackIndex=Math.max(0,presetQueue.findIndex(p=>p.source===file));
    const token=playToken;
    refreshPlaybackUI();
    await startTrack(token);
    if(token===playToken)closeMusicModal();
}

function ensurePlaybackUI(){
    const content=document.querySelector("#musicModal .modal-content");
    if(!content||document.getElementById("soFocusPlaybackMode"))return;
    const row=document.createElement("label");row.className="so-focus-playback-row";
    row.textContent="Playback";
    const mode=document.createElement("select");mode.id="soFocusPlaybackMode";mode.setAttribute("aria-label","Playback mode");
    for(const [value,name] of [["order","Normal order"],["shuffle","Shuffle"],["one","Repeat one"]]){
        const o=document.createElement("option");o.value=value;o.textContent=name;mode.append(o);
    }
    mode.addEventListener("change",()=>chooseMode(mode.value));row.append(mode);
    const trackRow=document.createElement("label");trackRow.className="so-focus-playback-row";trackRow.id="soFocusFolderTrackRow";trackRow.textContent="Folder track";
    const tracks=document.createElement("select");tracks.id="soFocusFolderTrack";tracks.setAttribute("aria-label","Folder track");
    tracks.addEventListener("change",()=>{
        const index=Number(tracks.value);
        if(musicMode!=="playlist"||!Number.isInteger(index)||!playlist[index])return;
        window.stopAllAppAudio?.();stopAllMusic();currentTrackIndex=index;shuffleBag=[];void startTrack(playToken);
    });
    trackRow.append(tracks);trackRow.hidden=true;
    const anchor=content.querySelector(".music-volume-label")||content.querySelector("#musicVolume");
    if(anchor?.parentElement===content){content.insertBefore(row,anchor);content.insertBefore(trackRow,anchor);}else content.append(row,trackRow);
    if(!document.getElementById("soFocusPlaybackStyle")){
        const style=document.createElement("style");style.id="soFocusPlaybackStyle";
        style.textContent="#musicModal .so-focus-playback-row{display:grid;grid-template-columns:minmax(75px,auto) minmax(0,1fr);gap:8px;align-items:center;margin:8px 0;font:inherit;font-size:13px;text-align:left;color:inherit}#musicModal .so-focus-playback-row[hidden]{display:none!important}#musicModal .so-focus-playback-row select{width:100%;min-width:0;max-width:100%;min-height:40px;margin:0;box-sizing:border-box;font:inherit}";document.head.append(style);
    }
    refreshPlaybackUI();
}

function refreshPlaybackUI(){
    const mode=document.getElementById("soFocusPlaybackMode");
    if(mode)mode.value=effectiveMode();
    const row=document.getElementById("soFocusFolderTrackRow"),tracks=document.getElementById("soFocusFolderTrack");
    if(!row||!tracks)return;
    row.hidden=musicMode!=="playlist"||!playlist.length;
    if(row.hidden)return;
    if(tracks.options.length!==playlist.length||Array.from(tracks.options).some((o,i)=>o.textContent!==playlist[i]?.name)){
        tracks.replaceChildren();playlist.forEach((f,i)=>{const o=document.createElement("option");o.value=String(i);o.textContent=f.name;tracks.append(o);});
    }
    tracks.value=String(currentTrackIndex);
}

function showPresetUI() {
    const controls = document.getElementById("presetControls");
    if (controls) controls.style.display = "block";
}

function hidePresetUI() {
    const controls = document.getElementById("presetControls");
    if (controls) controls.style.display = "none";
}

function openMusicModal() {
    ensurePlaybackUI();refreshPlaybackUI();
    document.getElementById("musicModal")?.classList.add("active");
    if (musicMode === "preset") showPresetUI();
}

function closeMusicModal() {
    document.getElementById("musicModal")?.classList.remove("active");
}

function initialize() {
    ensurePlaybackUI();
    document.getElementById("folderPicker")?.addEventListener("change", handleFolderSelection);
    document.getElementById("timerMusicBtn")?.addEventListener("click", openMusicModal);
}

const musicFeature = Object.freeze({
    initialize,
    get playlist() { return playlist; },
    get currentTrackIndex() { return currentTrackIndex; },
    get mode() { return musicMode; },
    get audio() { return music; },
    get playbackMode() { return effectiveMode(); },
    setPlaybackMode:chooseMode,
    cacheAllMusic,
    getCachedMusicURL,
    stopAllMusic,
    openFolderPicker,
    resumeMusicOnUserGesture,
    playCurrentTrack,
    setSelectedMusic,
    showPresetUI,
    hidePresetUI,
    openMusicModal,
    closeMusicModal
});

// Classic scripts already expose compatibility wrappers for the legacy
// global function names. Do not redefine those properties here: a classic
// global function can be non-configurable, and redefining it would abort the
// entire bootstrap module graph. The focus timer only needs the shared audio
// element, so expose that one reference without replacing any existing API.
if (!Object.prototype.hasOwnProperty.call(window, "music")) {
    window.music = music;
}

export { musicFeature as music };
