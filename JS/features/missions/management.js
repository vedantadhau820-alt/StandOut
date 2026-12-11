import { configureMissionRecurrence, weekdayOf, selectedWeekdays } from "./scheduler.js";
import { getTodayKey } from "../data/daily-cycle.js";
/**
 * Mission creation, editing, and deletion workflows.
 * Uses the existing DOM and legacy application services to preserve behavior.
 */

function readRepeatSettings(id, repeat, deadline) {
    const days = [...document.querySelectorAll(`#${id} + .so-weekdays [aria-pressed="true"]`)].map(el=>Number(el.dataset.day)).sort((a,b)=>a-b);
    if (repeat === "weekdays") {
        if (!days.length) { customAlert("Select at least one day."); return null; }
        if (deadline && !days.includes(weekdayOf(getTodayKey(new Date(deadline))))) { customAlert("Choose a deadline on a selected day."); return null; }
    }
    return {days,enabled:repeat!=="none" && !!document.getElementById(id+"Streak")?.checked};
}

function addMission() {

    const text =
        document.getElementById("missionInput")
            .value.trim();

    const deadline =
        document.getElementById("missionDeadline")
            .value;

    const linkedSkill =
        document.getElementById("linkedSkill")
            .value;

    const isHardcore =
        document.getElementById("hardcoreToggle")
            .checked;

    const repeat =
        document.getElementById("missionRepeat")
            .value;


    // ❌ Text required
    if (!text) {
        closeModal();
        return;
    }


    // 🔥 HARDCORE → DEADLINE REQUIRED
    if (isHardcore && !deadline) {

        customAlert(
            "🔥 Hardcore missions require a deadline."
        );

        return;
    }


    // ❌ Past deadline not allowed
    if (
        deadline &&
        isPastDateTime(deadline)
    ) {

        customAlert(
            "Deadline cannot be in the past."
        );

        return;
    }


    const settings = readRepeatSettings("missionRepeat",repeat,deadline);
    if (!settings) return;

    const li =
        document.createElement("li");

    li.dataset.missionId = crypto.randomUUID();


    /* =====================================================
       MISSION DATA
    ===================================================== */

    li.dataset.deadline =
        deadline || "";

    li.dataset.skill =
        linkedSkill || "";

    li.dataset.completed =
        "false";

    li.dataset.hardcore =
        isHardcore
            ? "true"
            : "false";




    /* =====================================================
       FORMAT DEADLINE
    ===================================================== */

    let deadlineText = "";

    if (deadline) {

        const d =
            new Date(deadline);

        const date =
            d.toLocaleDateString(
                [],
                {
                    day: "numeric",
                    month: "short"
                }
            );

        const time =
            d.toLocaleTimeString(
                [],
                {
                    hour: "2-digit",
                    minute: "2-digit"
                }
            );

        deadlineText =
            `${date}, ${time}`;
    }


    /* =====================================================
       MISSION DOM
    ===================================================== */

    const missionText = document.createElement("span");
    missionText.className = "mission-text";

    const deadlineRow = document.createElement("div");
    deadlineRow.className = "deadline-row";

    const deadlineDisplay = document.createElement("span");
    deadlineDisplay.className = "deadlineDisplay";
    deadlineDisplay.textContent = deadlineText;

    const repeatLabels = {
        daily: "Daily",
        weekly: "Weekly",
        monthly: "Monthly"
    };
    const repeatLabel = repeatLabels[repeat];
    if (repeatLabel) {
        const repeatBadge = document.createElement("span");
        repeatBadge.className = "repeat-badge";
        repeatBadge.textContent = `↻ ${repeatLabel}`;
        deadlineRow.append(deadlineDisplay, repeatBadge);
    } else {
        deadlineRow.append(deadlineDisplay);
    }

    const overdueMark = document.createElement("span");
    overdueMark.className = "overdueMark";

    const completeButton = document.createElement("button");
    completeButton.className = "complete-btn";
    completeButton.type = "button";
    completeButton.textContent = "✔";

    deadlineRow.append(overdueMark, completeButton);
    li.replaceChildren(missionText, deadlineRow);
    configureMissionRecurrence(li,repeat,settings.days,settings.enabled,deadline ? new Date(deadline) : new Date());

    // Mission names are user-controlled text. Never interpolate them into HTML.
    li.querySelector(".mission-text").textContent = text + (isHardcore ? " 🔥" : "");
    li.querySelector(".complete-btn")?.addEventListener("click", event => {
        event.stopPropagation();
        window.completeMission?.(event.currentTarget);
    });

    /* =====================================================
       CLICK TO EDIT
    ===================================================== */

    li.addEventListener(
        "click",
        (e) => {

            if (
                e.target.classList
                    .contains("complete-btn")
            ) {
                return;
            }

            openModal(
                "edit-mission",
                li
            );
        }
    );


    /* =====================================================
       ADD + SAVE
    ===================================================== */

    document
        .getElementById("mission-list")
        .appendChild(li);

    saveData();
    window.StandOutFocus?.missionCreated(li);

    closeModal();
}

function updateMission() {
    const li = window.missionBeingEdited;
    if (!li || !li.isConnected) return;

    const newText = document.getElementById("editMissionInput").value.trim();
    const oldDeadline = li.dataset.deadline || "";
    const wasHardcore = li.dataset.hardcore === "true";
    const isHardcore = wasHardcore || (li.dataset.completed !== "true" && !!document.getElementById("editHardcoreToggle")?.checked);
    const newDeadline = wasHardcore ? oldDeadline : document.getElementById("editMissionDeadline").value;
    const newRepeat = document.getElementById("editMissionRepeat").value;
    const newSkill = document.getElementById("editLinkedSkill")?.value ?? li.dataset.skill ?? "";
    const deadlineChanged = newDeadline !== oldDeadline;
    const enablingHardcore = isHardcore && !wasHardcore;
    if (!newText) { closeModal(); return; }
    if (enablingHardcore && !newDeadline) {
        customAlert("🔥 Hardcore missions require a deadline.");
        return;
    }
    // Unchanged past deadlines must not prevent a skill-only edit.
    if ((deadlineChanged || enablingHardcore) && newDeadline && isPastDateTime(newDeadline)) {
        customAlert("Deadline cannot be in the past.");
        return;
    }
    const days = [...document.querySelectorAll('#editMissionRepeat + .so-weekdays [aria-pressed="true"]')].map(el => Number(el.dataset.day)).sort((a,b)=>a-b);
    const enabled = newRepeat !== "none" && !!document.getElementById("editMissionRepeatStreak")?.checked;
    const scheduleChanged = (li.dataset.repeat || "none") !== newRepeat || (newRepeat === "weekdays" && selectedWeekdays(li.dataset.repeatDays).join(",") !== days.join(",")) || (li.dataset.streakEnabled === "true") !== enabled;
    let settings = { days, enabled };
    if (scheduleChanged || deadlineChanged || enablingHardcore) {
        settings = readRepeatSettings("editMissionRepeat", newRepeat, newDeadline);
        if (!settings) return;
    }

    const title = li.querySelector(".mission-text");
    title.textContent = newText + (isHardcore ? " 🔥" : "");
    li.dataset.skill = newSkill;
    // Maintain the previous linked-skill label patch's derived attribute.
    if (newSkill) title.dataset.linkedSkill = newSkill;
    else delete title.dataset.linkedSkill;
    li.dataset.hardcore = String(isHardcore);

    if (deadlineChanged) {
        li.dataset.deadline = newDeadline;
        const display = li.querySelector(".deadlineDisplay");
        if (newDeadline) {
            const d = new Date(newDeadline);
            display.textContent = `${d.toLocaleDateString([], {day:"numeric",month:"short"})}, ${d.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}`;
        } else display.textContent = "";
        li.querySelector(".overdueMark")?.replaceChildren();
        delete li.dataset.deducted;
        delete li.dataset.overdueNotified;
        delete li.dataset.warned;
    }
    // Do not recompute the occurrence or reset streak/penalty data on a link-only edit.
    if (scheduleChanged || deadlineChanged) {
        configureMissionRecurrence(li, newRepeat, settings.days, settings.enabled, newDeadline ? new Date(newDeadline) : new Date());
    }
    saveData();
    closeModal();
}

function deleteMission() {
    const li = window.missionBeingEdited;
    if (!li || !li.isConnected) return;

    const isHardcore = li.dataset.hardcore === "true";
    const removeMission = () => {
        li.remove();
        window.missionBeingEdited = null;
        saveData();
        closeModal();
    };

    if (!isHardcore) {
        removeMission();
        return;
    }

    customConfirm(
        "🔥 Delete this Hardcore mission?\n\nIf its deadline has passed, the failure penalty will be applied before deletion.",
        () => {
            const deadlineTime = li.dataset.deadline
                ? new Date(li.dataset.deadline).getTime()
                : NaN;
            const overdue = Number.isFinite(deadlineTime) && deadlineTime <= Date.now();
            const unfinished = li.dataset.completed !== "true";

            if (overdue && unfinished && li.dataset.hardcorePunished !== "true") {
                if (typeof window.processMissionDeadline !== "function") {
                    customAlert("Unable to verify the Hardcore penalty. The mission was not deleted.");
                    return;
                }

                window.processMissionDeadline(li);
                if (li.dataset.hardcorePunished !== "true") {
                    customAlert("The Hardcore failure penalty could not be verified. The mission was not deleted.");
                    return;
                }
            }

            removeMission();
        }
    );
}

export const missionManagement = Object.freeze({
    addMission,
    updateMission,
    deleteMission
});

// Compatibility bridges for existing inline handlers and classic-script callers.
window.addMission = addMission;
window.updateMission = updateMission;
window.deleteMission = deleteMission;

// Reorder existing mission nodes, not their contents or IDs. The original saveData
// persists their DOM order and all occurrence/XP/deadline metadata unchanged.
export function installMissionOrdering(list = document.getElementById('mission-list')) {
    if (!list?.dataset || typeof list.addEventListener !== 'function' || typeof MutationObserver === 'undefined' || list.dataset.orderingReady === 'true') return;
    list.dataset.orderingReady = 'true';
    const rows = () => [...list.children].filter(n => n.matches('li'));
    let drag = null;
    function handles() {
        for (const li of rows()) {
            let handle = li.querySelector('.so-mission-grip');
            if (!handle) { handle = document.createElement('button'); handle.type='button'; handle.className='so-mission-grip'; }
            // Out of flow: no change to text, deadline, or completion layout.
            if(handle.parentNode!==li)li.append(handle);
            if(handle.textContent)handle.textContent='';
            handle.setAttribute('aria-label','Reorder mission. Use up or down arrow keys.');
            handle.title='Drag this right edge to reorder';
            if(getComputedStyle(li).position==='static')li.style.position='relative';
            Object.assign(handle.style,{position:'absolute',top:'0',right:'0',bottom:'0',left:'auto',width:'40px',minWidth:'0',maxWidth:'40px',height:'100%',minHeight:'0',padding:'0',margin:'0',touchAction:'none',cursor:'grab',background:'transparent',border:'0',borderRadius:'0',boxShadow:'none',color:'transparent',opacity:'0',zIndex:'1',transform:'none',WebkitTapHighlightColor:'transparent'});
            // The existing completion button always wins when it overlaps the drag strip.
            const complete=li.querySelector('.complete-btn');
            if(complete){if(getComputedStyle(complete).position==='static')complete.style.position='relative';complete.style.zIndex='2';}
        }
    }
    function saveOrder() { try { window.saveData?.(); } catch { window.customAlert?.('Could not save the mission order.'); } }
    list.addEventListener('click', e => {
        if (e.target.closest?.('.so-mission-grip')) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    list.addEventListener('keydown', e => {
        const h=e.target.closest?.('.so-mission-grip'); if(!h||!['ArrowUp','ArrowDown'].includes(e.key))return;
        e.preventDefault();e.stopPropagation();const li=h.closest('li'), all=rows(),i=all.indexOf(li),j=i+(e.key==='ArrowUp'?-1:1);
        if(j<0||j>=all.length)return;
        list.insertBefore(li,e.key==='ArrowUp'?all[j]:all[j].nextSibling);saveOrder();h.focus({preventScroll:true});
    });
    list.addEventListener('pointerdown', e => {
        const h=e.target.closest?.('.so-mission-grip'); if(!h||e.button!==0||!e.isPrimary||drag)return;
        e.preventDefault();e.stopPropagation();const li=h.closest('li');
        drag={id:e.pointerId,li,order:rows(),y:e.clientY,started:false,opacity:li.style.opacity};
        try{list.setPointerCapture(e.pointerId);}catch{}
    });
    list.addEventListener('pointermove', e => {
        if(!drag||drag.id!==e.pointerId)return;
        if(!drag.li.isConnected){end(e,true);return;}
        if(!drag.started&&Math.abs(e.clientY-drag.y)<5)return;
        drag.started=true; e.preventDefault(); drag.li.style.opacity='.65';
        const others=rows().filter(n=>n!==drag.li);
        const before=others.find(n=>{const r=n.getBoundingClientRect();return e.clientY<r.top+r.height/2;})||null;
        if(drag.li.nextElementSibling!==before)list.insertBefore(drag.li,before);
        if(e.clientY<60)window.scrollBy(0,-12);else if(e.clientY>innerHeight-90)window.scrollBy(0,12);
    });
    function end(e,cancel=false){
        if(!drag||drag.id!==e.pointerId)return;const d=drag;drag=null;d.li.style.opacity=d.opacity;
        if(cancel&&d.started){for(const n of d.order)if(n.parentNode===list)list.append(n);}
        if(!cancel&&d.started)saveOrder();
        try{if(list.hasPointerCapture(e.pointerId))list.releasePointerCapture(e.pointerId);}catch{}
    }
    list.addEventListener('pointerup',e=>end(e));list.addEventListener('pointercancel',e=>end(e,true));list.addEventListener('lostpointercapture',e=>end(e,true));
    new MutationObserver(handles).observe(list,{childList:true,subtree:true});handles();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>installMissionOrdering(),{once:true});else installMissionOrdering();
