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
    if (!list || !skillName || Array.from(list.querySelectorAll(".skill strong")).some(el => el.textContent.trim().toLowerCase() === skillName.toLowerCase())) return false;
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
    const skillName = skillDiv.querySelector("strong")?.textContent.trim() ?? "";
    skillDiv.remove();
    document.querySelectorAll("#mission-list li").forEach(mission => {
        if (mission.dataset.skill === skillName) mission.dataset.skill = "";
    });
    persistSkills();
    return true;
}

function deleteSkillDirect(button) {
    const skillDiv = button?.closest(".skill");
    if (skillDiv) window.customConfirm?.("Remove this skill and its XP?", () => removeSkillRecord(skillDiv));
}

function updateSkill() {
    const skillDiv = window.skillBeingEdited;
    if (!skillDiv) {
        window.closeModal?.();
        return;
    }

    const input = document.getElementById("editSkillInput");
    if (!input) return;
    const oldName = skillDiv.querySelector("strong")?.textContent.trim() ?? "";
    const newName = input.value.trim();

    if (!newName) {
        window.customAlert?.("Please enter a skill name.");
        return;
    }
    if (newName === oldName) {
        window.closeModal?.();
        return;
    }

    if (Array.from(document.querySelectorAll("#skill-list .skill")).some(el => el !== skillDiv && el.querySelector("strong")?.textContent.trim().toLowerCase() === newName.toLowerCase())) {
        window.customAlert?.("A skill with that name already exists.");
        return;
    }
    skillDiv.querySelector("strong").textContent = newName;
    document.querySelectorAll("#mission-list li").forEach(mission => {
        if (mission.dataset.skill === oldName) mission.dataset.skill = newName;
    });

    persistSkills();
    window.closeModal?.();
    window.skillBeingEdited = null;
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
    const matches = Array.from(document.querySelectorAll("#skill-list .skill")).filter(skill =>
        skillKey(skill.querySelector("strong")?.textContent) === targetName);
    // Ambiguous old duplicate names must not earn XP twice.
    const skill = matches.find(s => s.querySelector("strong")?.textContent.trim() === String(skillName).trim()) || matches[0];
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
