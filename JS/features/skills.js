/**
 * Skills feature: skill CRUD, mission links, XP progression, and legacy HTML hydration.
 * The existing `skills` LocalStorage value remains HTML-backed for compatibility.
 */

function getSkillList() {
    return document.getElementById("skill-list");
}

function persistSkills() {
    // Persist the canonical record even if an unrelated dashboard save fails.
    const list = getSkillList();
    if (list) localStorage.setItem("skills", list.innerHTML);
    window.saveData?.();
}
const skillKey = name => String(name ?? "").normalize("NFC").trim().toLowerCase();

// Mission links are name-based in the existing save format. Keep the visible
// label separate from textContent, which is used for titles, history and Focus.
export function refreshMissionSkillLabels(list = document.getElementById("mission-list")) {
    if (!list) return;
    for (const mission of list.querySelectorAll("li")) {
        const title = mission.querySelector(".mission-text");
        if (!title) continue;
        const name = String(mission.dataset.skill || "").trim();
        if (name) {
            if (title.dataset.linkedSkill !== name) title.dataset.linkedSkill = name;
        } else if (title.hasAttribute("data-linked-skill")) {
            delete title.dataset.linkedSkill;
        }
    }
}

function installMissionSkillLabels() {
    if (!document.getElementById("so-linked-skill-style")) {
        const style = document.createElement("style");
        style.id = "so-linked-skill-style";
        style.textContent = `
#mission-list li[data-skill]:not([data-skill=""]) .mission-text[data-linked-skill] {display:block;min-width:0;}
#mission-list li[data-skill]:not([data-skill=""]) .mission-text[data-linked-skill]::after {
    content: "◇ " attr(data-linked-skill);
    display:block;margin-top:3px;font-size:11px;font-weight:500;line-height:1.3;
    letter-spacing:0;text-transform:none;white-space:normal;overflow-wrap:anywhere;
    color:var(--premium-accent,var(--so-button,currentColor));
}
`;
        document.head.append(style);
    }
    let observedList = null;
    const observer = new MutationObserver(() => refreshMissionSkillLabels(observedList));
    const attach = () => {
        const list = document.getElementById("mission-list");
        if (list === observedList) return;
        observer.disconnect();
        observedList = list;
        if (!list) return;
        // Ignore derived label attributes, so rendering cannot trigger itself.
        observer.observe(list, {childList:true, subtree:true, attributes:true, attributeFilter:["data-skill"]});
        refreshMissionSkillLabels(list);
    };
    attach();
    new MutationObserver(attach).observe(document.body, {childList:true, subtree:true});
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installMissionSkillLabels, {once:true});
else installMissionSkillLabels();

// Mirror the XP lookup, including deterministic handling of old duplicates.
function resolveSkill(name) {
    const key = skillKey(name);
    if (!key) return null;
    const matches = Array.from(document.querySelectorAll("#skill-list .skill")).filter(skill =>
        skillKey(skill.querySelector("strong")?.textContent) === key);
    return matches.find(s => s.querySelector("strong")?.textContent.trim() === String(name).trim()) || matches[0] || null;
}


function addSkill() {
    const input = document.getElementById("skillInput");
    const list = getSkillList();
    if (!input || !list) return;

    const skillName = input.value.trim();
    if (!skillName) {
        window.closeModal?.();
        return;
    }

    if (!createSkill(skillName)) {
        window.customAlert?.("A skill with that name already exists.");
        return;
    }
    persistSkills();
    window.closeModal?.();
}

export function createSkill(rawName) {
    const list = getSkillList();
    const skillName = String(rawName ?? "").trim().slice(0, 50);
    if (!list || !skillName || Array.from(list.querySelectorAll(".skill strong")).some(el => skillKey(el.textContent) === skillKey(skillName))) return false;
    const div = document.createElement("div");
    div.className = "skill show";
    div.dataset.xp = "0";
    const name = document.createElement("strong");
    name.textContent = skillName;
    div.append(name);
    list.appendChild(div);
    return true;
}

export function removeSkillRecord(skillDiv) {
    if (!skillDiv || skillDiv.parentElement !== getSkillList()) return false;
    const linked = Array.from(document.querySelectorAll("#mission-list li")).filter(mission => resolveSkill(mission.dataset.skill) === skillDiv);
    skillDiv.remove();
    linked.forEach(mission => { mission.dataset.skill = ""; });
    refreshMissionSkillLabels();
    persistSkills();
    return true;
}

function deleteSkillDirect(button) {
    const skillDiv = button?.closest(".skill");
    if (skillDiv) window.customConfirm?.("Remove this skill and its XP?", () => removeSkillRecord(skillDiv));
}

// Rename in place, preserving the skill element, XP and all other metadata.
export function renameSkillRecord(skillDiv, rawName) {
    const list = getSkillList();
    const title = skillDiv?.querySelector("strong");
    if (!list || skillDiv?.parentElement !== list || !title) return {ok:false, message:"This skill is no longer available."};
    const oldName = title.textContent.trim();
    const newName = String(rawName ?? "").trim();
    if (!newName) return {ok:false, message:"Please enter a skill name."};
    if (newName.length > 50) return {ok:false, message:"Skill names must be 50 characters or fewer."};
    if (newName === oldName) return {ok:true, changed:false};
    if (Array.from(list.querySelectorAll(".skill")).some(el => el !== skillDiv && skillKey(el.querySelector("strong")?.textContent) === skillKey(newName))) {
        return {ok:false, message:"A skill with that name already exists."};
    }
    // Resolve links BEFORE renaming, using the same matching as skill XP.
    const linked = Array.from(document.querySelectorAll("#mission-list li")).filter(mission => resolveSkill(mission.dataset.skill) === skillDiv);
    title.textContent = newName;
    linked.forEach(mission => { mission.dataset.skill = newName; });
    refreshMissionSkillLabels();
    persistSkills();
    return {ok:true, changed:true};
}

function updateSkill() {
    const input = document.getElementById("editSkillInput");
    if (!input) return;
    const result = renameSkillRecord(window.skillBeingEdited, input.value);
    if (!result.ok) {
        window.customAlert?.(result.message);
        return;
    }
    window.skillBeingEdited = null;
    window.closeModal?.();
}

export function cumulativeXP(level, xp) {
    const safe = value => Math.max(0, Math.min(Number.MAX_SAFE_INTEGER, Math.floor(Number(value) || 0)));
    return Math.min(Number.MAX_SAFE_INTEGER, safe(level) * 100 + safe(xp));
}

// One reader for the card, mission reward and Mjolnir. Prefer stored XP,
// using old visible counters only when the corresponding attribute is absent.
export function getSkillXP(skill) {
    if (!skill) return 0;
    const level = skill.dataset.level ?? skill.querySelector(".skill-level")?.textContent.match(/\d+/)?.[0] ?? 0;
    const xp = skill.dataset.xp ?? skill.querySelector(".xp-count")?.textContent.match(/\d+/)?.[0] ?? 0;
    return cumulativeXP(level, xp);
}
// Legacy compatibility entry point: migrate old level/remainder data once.
function checkSkillLevelUp(skillDiv) {
    if (!skillDiv) return;
    skillDiv.dataset.xp = String(getSkillXP(skillDiv));
    delete skillDiv.dataset.level;
    skillDiv.querySelectorAll(".skill-level, .progress, small, .remove-btn").forEach(el => el.remove());
}

export function increaseSkillXP(skillName, amount) {
    const targetName = skillKey(skillName);
    const points = Number(amount);
    if (!targetName || !Number.isSafeInteger(points) || points <= 0) return false;
    // Ambiguous old duplicate names must not earn XP twice.
    const skill = resolveSkill(skillName);
    if (!skill) return false;
    checkSkillLevelUp(skill);
    skill.dataset.xp = String(cumulativeXP(0, Number(skill.dataset.xp) + points));
    persistSkills();
    return true;
}

function deleteSkill(skillName) {
    document.querySelectorAll("#skill-list .skill").forEach(skill => {
        if (skill.querySelector("strong")?.textContent === skillName) removeSkillRecord(skill);
    });
    window.closeModal?.();
}

function initializeSkills() {
    document.querySelectorAll("#skill-list .skill").forEach(checkSkillLevelUp);
}

export const skillsFeature = Object.freeze({
    addSkill,
    deleteSkillDirect,
    updateSkill,
    checkSkillLevelUp,
    increaseSkillXP,
    deleteSkill,
    initializeSkills
});

// Explicit bridges preserve inline handlers and callers in classic scripts.
window.addSkill = addSkill;
window.deleteSkillDirect = deleteSkillDirect;
window.updateSkill = updateSkill;
window.checkSkillLevelUp = checkSkillLevelUp;
window.increaseSkillXP = increaseSkillXP;
window.deleteSkill = deleteSkill;
window.initializeSkills = initializeSkills;
