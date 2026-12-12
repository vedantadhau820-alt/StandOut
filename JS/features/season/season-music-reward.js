/** Optional fifth reward, independent of Level 20 and calendar expiry. */
import { awardSong, hasRewardSong } from '../welcome-music.js';
import { SEASON_SONGS, SEASON_MUSIC_REWARDS } from '../music-disc/season-songs.js';
export function getCompletionMusic(season){
    if(!Object.prototype.hasOwnProperty.call(SEASON_MUSIC_REWARDS,season.id)) return season.completionMusic || null;
    const id=SEASON_MUSIC_REWARDS[season.id];
    if(!id)return null;
    return SEASON_SONGS.find(song=>song.id===id)||null;
}
export const seasonXPCap = season => season.maxLevel * season.xpPerLevel;
export function completionRewardStatus(season,state,started,hasSong=hasRewardSong){
    const reward=getCompletionMusic(season);
    if(!reward || typeof reward.id!=='string' || !reward.id || typeof reward.title!=='string')return null;
    const target=seasonXPCap(season), unlocked=!!started && Number(state.xp)>=target;
    return {reward,target,unlocked,claimed:hasSong(reward.id)};
}
export function claimCompletionMusic({season,state,started,save,grant=awardSong,hasSong=hasRewardSong}){
    const status=completionRewardStatus(season,state,started,hasSong);
    if(!status?.unlocked)return false;
    if(!status.claimed && !grant(status.reward.id))return false;
    // The library is authoritative: retries after a failed save cannot duplicate a song.
    state.rewards ||= {};
    const old=state.rewards.completionMusic;
    state.rewards.completionMusic={id:status.reward.id,unlocked:true,claimed:true,claimedAt:old?.id===status.reward.id&&old.claimedAt||new Date().toISOString()};
    save(state);
    return true;
}
export function renderCompletionMusic({season,state,started,onClaim,documentRef=document}){
    const status=completionRewardStatus(season,state,started);
    for(const track of documentRef.querySelectorAll('.season-reward-track')){
        let row=track.nextElementSibling;
        if(!row?.classList.contains('so-season-music'))row=null;
        if(!status){row?.remove();continue;}
        if(!row){
            row=documentRef.createElement('button');row.type='button';row.className='so-season-music';
            const icon=documentRef.createElement('i');icon.setAttribute('aria-hidden','true');
            const info=documentRef.createElement('span');info.className='so-season-music-info';
            const title=documentRef.createElement('strong'),sub=documentRef.createElement('small');info.append(title,sub);
            const action=documentRef.createElement('span');action.className='so-season-music-action';
            row.append(icon,info,action);track.after(row);
        }
        const {reward,target,unlocked,claimed}=status;
        row.querySelector('i').className=`fas ${claimed?'fa-check-circle':unlocked?'fa-compact-disc':'fa-lock'}`;
        row.querySelector('strong').textContent=reward.title;
        row.querySelector('small').textContent=`SEASON COMPLETION · ${target.toLocaleString()} XP`;
        row.querySelector('.so-season-music-action').textContent=claimed?'Claimed':unlocked?'Claim':'Locked';
        row.dataset.state=claimed?'claimed':unlocked?'unlocked':'locked';row.disabled=claimed||!unlocked;
        row.onclick=onClaim;
    }
}
