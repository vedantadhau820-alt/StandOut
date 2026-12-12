/** Disc yields to all other HTML audio/video elements, including detached new Audio(). */
export function createMediaPriority(disc,{onInterrupt,onClear,prototype=globalThis.HTMLMediaElement?.prototype,documentRef=globalThis.document,resumeDelay=160}={}){
    const active=new Set(),pending=new Map(),observed=new WeakSet();
    let resumeTimer=null,blocked=false;
    const sync=()=>{
        if(active.size){clearTimeout(resumeTimer);resumeTimer=null;if(!blocked){blocked=true;onInterrupt?.();}}
        else if(blocked&&!resumeTimer){resumeTimer=setTimeout(()=>{resumeTimer=null;if(!active.size){blocked=false;onClear?.();}},resumeDelay);}
    };
    function remove(media){pending.delete(media);active.delete(media);sync();}
    function observe(media){
        if(media===disc||observed.has(media))return;
        observed.add(media);
        for(const ev of ['play','playing'])media.addEventListener(ev,()=>{
            if(media.paused||media.ended)return;
            active.add(media);sync();
        });
        for(const ev of ['pause','ended','error','emptied','abort'])media.addEventListener(ev,()=>{
            if(media.paused||media.ended||media.error)remove(media);
        });
    }
    const nativePlay=prototype?.play;
    if(typeof nativePlay==='function'){
        prototype.play=function(...args){
            if(this===disc)return nativePlay.apply(this,args);
            observe(this);const token={};pending.set(this,token);active.add(this);sync();
            let result;try{result=nativePlay.apply(this,args);}catch(e){if(pending.get(this)===token)remove(this);throw e;}
            Promise.resolve(result).then(()=>{
                if(pending.get(this)!==token)return;pending.delete(this);
                if(this.paused||this.ended)remove(this);
            },()=>{if(pending.get(this)===token){pending.delete(this);if(this.paused||this.ended)remove(this);}});
            return result;
        };
    }
    // Native controls/autoplay on attached media do not necessarily call play().
    documentRef?.addEventListener('play',e=>{const media=e.target;if(media===disc||typeof media?.pause!=='function'||media.paused)return;observe(media);active.add(media);sync();},true);
    for(const media of documentRef?.querySelectorAll('audio,video')||[]){if(media!==disc&&!media.paused&&!media.ended){observe(media);active.add(media);}}
    sync();
    // Reconcile missed events, e.g. a source removed during a modal transition.
    const timer=setInterval(()=>{for(const media of active){if(!pending.has(media)&&(media.paused||media.ended||media.error))active.delete(media);}sync();},250);
    timer.unref?.();
    return {isBlocked:()=>blocked||active.size>0};
}
