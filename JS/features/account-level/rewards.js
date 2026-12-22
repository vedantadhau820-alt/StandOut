// Only deterministic, non-consumable collection unlocks. Existing items are never replaced.
export async function grantReward(reward,storage=localStorage,win=window,loadTreasure=()=>import('../treasures/model.js'),loadMusic=()=>import('../welcome-music.js')){
  const {type,item}=reward;
  if(win.reloadAfterAlert)throw Error('Wait for restore to finish.');
  if(type==='card'){
    const card=win.StandOutCore?.cardCatalogue?.getById?.(item)||win.cardCatalog?.find?.(c=>c.id===item);
    if(!card)throw Error('Card ID not found in your catalogue.');
    if(card.specialCard||card.specialPower||card.seasonReward)throw Error('Use a standard collectible card, not a special-power or season-exclusive card.');
    const owned=JSON.parse(storage.getItem('ownedCards')||'{}');
    if(!owned||typeof owned!=='object'||Array.isArray(owned))throw Error('Card collection could not be read.');
    if(!Object.hasOwn(owned,item)){
      Object.defineProperty(owned,item,{value:{mintedAt:new Date().toISOString().slice(0,10),source:'account-level',accountLevel:reward.level},enumerable:true,writable:true,configurable:true});
      storage.setItem('ownedCards',JSON.stringify(owned));
    }
    win.ownedCards=owned;
    try{win.renderMarketplace?.(win.currentMarketplaceFilter||'ALL');}catch{}
    return;
  }
  if(type==='music'){
    const mod=await loadMusic();
    if(win.reloadAfterAlert)throw Error('Wait for restore to finish.');
    if(!mod.awardSong?.(item))throw Error('Song ID not found. Register it in the existing reward-song catalogue first.');
    return;
  }
  const mod=await loadTreasure();
  const list={frame:mod.FRAMES,banner:mod.BANNERS,accessory:mod.ACCESSORIES,portal:mod.PORTALS}[type];
  if(!Array.isArray(list)||!list.some(x=>x[0]===item))throw Error('Item ID not found in your Treasures catalogue.');
  if(win.reloadAfterAlert)throw Error('Wait for restore to finish.');
  // Preserve every existing Treasures field, including constellation shape, equipment and histories.
  const p=JSON.parse(storage.getItem(mod.KEY||'standout_treasures_v1')||'{}');
  if(!p||typeof p!=='object'||Array.isArray(p))throw Error('Treasures data could not be read.');
  if(p.owned===undefined)p.owned={};
  if(!p.owned||typeof p.owned!=='object'||Array.isArray(p.owned))throw Error('Treasures inventory could not be read.');
  const key=type+':'+item;
  if(!Object.hasOwn(p.owned,key)){p.owned[key]=new Date().toISOString();storage.setItem(mod.KEY||'standout_treasures_v1',JSON.stringify(p));}
}
