/**
 * Season DOM rendering.
 * Keeps selectors and visible labels compatible with the existing Season UI.
 */
export function renderSeasonUI({
    state,
    progress,
    season,
    started,
    documentRef = document,
    countdownUpdater = updateSeasonCountdown
}) {
    documentRef.querySelectorAll(".season-status").forEach(element => {
        if (state.completed || (started && Number(state.xp) >= season.maxLevel * season.xpPerLevel)) {
            element.textContent = "COMPLETED";
        } else if (!started) {
            element.textContent = "ARIVING";
        } else {
            element.textContent = "ACTIVE";
        }
    });

    documentRef.querySelectorAll("[data-season-level]").forEach(element => {
        element.textContent = progress.level;
    });

    documentRef.querySelectorAll("[data-season-xp]").forEach(element => {
        element.textContent = state.xp;
    });

    documentRef.querySelectorAll("[data-season-progress]").forEach(element => {
        element.textContent = progress.level >= season.maxLevel && progress.currentXP >= progress.requiredXP
            ? "MAX LEVEL"
            : `${progress.currentXP} / ${progress.requiredXP} XP`;
    });

    documentRef.querySelectorAll("[data-season-progress-bar]").forEach(bar => {
        bar.style.width = `${progress.percentage}%`;
    });

    documentRef.querySelectorAll("[data-season-name]").forEach(element => {
        element.textContent = season.name;
    });

    countdownUpdater(season, documentRef);

    for(const track of documentRef.querySelectorAll('.season-reward-track')){
        const levels=Object.keys(season.rewards||{}).map(Number).filter(n=>Number.isInteger(n)&&n>=1&&n<=season.maxLevel+1).sort((a,b)=>a-b);
        const kind = {frame:'Frame',banner:'Banner',title:'Title',portal:'Portal',accessory:'Kitsune'};
        const signature=JSON.stringify(levels.map(n=>[n,season.rewards[n].type,season.rewards[n].title]));
        if(track.dataset.rewardLayout!==signature){track.replaceChildren();track.dataset.rewardLayout=signature;track.style.flexWrap='wrap';track.style.gridTemplateColumns='repeat(auto-fit,minmax(54px,1fr))';
            for(const level of levels){const btn=documentRef.createElement('button');btn.type='button';btn.className='season-milestone locked';btn.dataset.seasonPreviewLevel=level;btn.dataset.seasonClaim=level;const icon=documentRef.createElement('i');icon.className='fas fa-lock';icon.setAttribute('aria-hidden','true');const label=documentRef.createElement('span');label.textContent=level===season.maxLevel+1?'Finish':`Lv. ${level}`;btn.append(icon,label);
                const item=season.rewards[level];
                if(Object.hasOwn(kind,item.type)){
                    const detail=documentRef.createElement('small');
                    detail.textContent=kind[item.type]+' · '+(item.title||item.id||item.item);
                    detail.style.cssText='font:inherit;font-size:10px;line-height:1.3;white-space:normal;overflow-wrap:anywhere;max-width:100%';
                    btn.append(detail);
                    track.style.gridTemplateColumns='repeat(auto-fit,minmax(88px,1fr))';
                }
                track.append(btn);}
        }
    }
    // Direct claim buttons mirror actual saved reward state.
    documentRef.querySelectorAll("[data-season-preview-level]").forEach(element => {
        const level = Number(element.dataset.seasonPreviewLevel);
        const reward = state.rewards[level];
        const unlocked = !!reward?.unlocked;
        const claimed = !!reward?.claimed;
        element.classList.toggle("locked", !unlocked);
        element.classList.toggle("unlocked", unlocked);
        element.classList.toggle("claimed", claimed);
        const icon = element.querySelector("i");
        if (icon) icon.className = `fas ${claimed ? "fa-check" : unlocked ? "fa-gift" : "fa-lock"}`;
        element.disabled = !unlocked || claimed;
        const configuredReward = season.rewards?.[level];
        const rewardTitle = configuredReward?.type === "improvement-points"
            ? `+${configuredReward.amount} Improvement Points`
            : configuredReward?.title;
        const label = `${level===season.maxLevel+1?"Season Completion":`Level ${level}`}${rewardTitle ? ` — ${rewardTitle}` : ""}: ${claimed ? "claimed" : unlocked ? "tap to claim" : "locked"}`;
        element.setAttribute("aria-label", label);
        element.title = label;
    });

    documentRef.querySelectorAll("[data-season-reward-level]").forEach(element => {
        const level = Number(element.dataset.seasonRewardLevel);
        const rewardState = state.rewards[level];
        const unlocked = !!(rewardState && rewardState.unlocked);
        const claimed = !!(rewardState && rewardState.claimed);

        element.classList.toggle("unlocked", unlocked);
        element.classList.toggle("claimed", claimed);
        element.classList.toggle("locked", !unlocked);

        const button = element.querySelector("[data-season-claim]");
        const lock = element.querySelector(".season-reward-lock");

        if (button) {
            button.style.display = unlocked ? "" : "none";
            button.disabled = claimed;
            button.textContent = claimed ? "CLAIMED" : "CLAIM";
        }

        if (lock) {
            lock.style.display = unlocked ? "none" : "";
        }
    });
}

export function updateSeasonCountdown(season, documentRef = document, now = new Date()) {
    const elements = documentRef.querySelectorAll("[data-season-countdown]");
    if (!elements.length) return;

    const currentTime = now.getTime();
    const startTime = new Date(season.start).getTime();
    const endTime = new Date(season.end).getTime();
    let text = "";

    if (currentTime < startTime) {
        const difference = startTime - currentTime;
        const days = Math.floor(difference / 86400000);
        const hours = Math.floor((difference % 86400000) / 3600000);
        const minutes = Math.floor((difference % 3600000) / 60000);
        const seconds = Math.floor((difference % 60000) / 1000);
        text = days > 0
            ? `Starts in ${days}d ${hours}h`
            : `${hours}h ${minutes}m ${seconds}s until start`;
    } else if (currentTime <= endTime) {
        const difference = endTime - currentTime;
        const days = Math.floor(difference / 86400000);
        const hours = Math.floor((difference % 86400000) / 3600000);
        const minutes = Math.floor((difference % 3600000) / 60000);
        text = days > 0
            ? `${days}d ${hours}h remaining`
            : `${hours}h ${minutes}m remaining`;
    } else {
        text = "Season Complete";
    }

    elements.forEach(element => {
        element.textContent = text;
    });
}
