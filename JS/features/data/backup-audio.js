import { sound } from '../sound/sound.js';

const slots = Object.keys(sound.defaults);
const extension = /\.(mp3|wav|ogg|oga|m4a|aac|flac|opus|webm)$/i;
function validate(slot, name, type, size) {
    const validType = typeof type === 'string' && (/^audio\/[\w.+-]+$/i.test(type) ||
        (['', 'application/octet-stream', 'video/webm'].includes(type) && extension.test(name)));
    if (!slots.includes(slot) || typeof name !== 'string' || !name || !validType ||
        !Number.isSafeInteger(size) || size <= 0) throw Error('Invalid custom audio file.');
}

export function chooseAudio() {
    return new Promise(resolve => {
        const d = document.createElement('dialog');
        d.id = 'so-backup-choice';
        d.setAttribute('aria-labelledby', 'so-backup-heading');
        d.innerHTML = `
          <style>
            #so-backup-choice{box-sizing:border-box;position:fixed;inset:0;margin:auto;width:min(370px,calc(100% - 36px));height:fit-content;max-height:85dvh;overflow:auto;padding:21px;border:1px solid #8884;border-radius:15px;background:var(--premium-bg,var(--so-bg,#0a101b));color:#edf1fa;font:inherit;box-shadow:0 14px 50px #0006;text-align:left}
            #so-backup-choice::backdrop{background:#05081288;backdrop-filter:blur(3px)}
            #so-backup-choice h2{color:inherit;font-size:20px;line-height:1.25;margin:0 0 8px;letter-spacing:-.03em}
            #so-backup-choice p{font-size:13px;line-height:1.55;color:inherit;opacity:.8;margin:0 0 14px}
            #so-backup-choice button{display:block;position:static;width:100%;min-height:44px;margin:7px 0 0;padding:9px;border-radius:8px;border:1px solid #8884;font-family:inherit;font-size:14px;font-weight:600;background:#8881;color:inherit;cursor:pointer}
            #so-backup-choice button[value=yes]{background:var(--so-text,var(--premium-accent,#71aeff));color:#071021}
            #so-backup-choice button[value=cancel]{background:none;border:0;font-weight:400;margin-bottom:-9px}
          </style>
          <h2 id="so-backup-heading">Include custom music?</h2>
          <p>Include all uploads saved in Sound &amp; Tones in the same backup file. This can make the download larger. Temporary Focus and Sleep folders stay on your device.</p>
          <button type="button" value="yes">Include music and tones</button>
          <button type="button" value="no">Back up without music</button>
          <button type="button" value="cancel">Cancel</button>`;
        d.querySelectorAll('button').forEach(b => b.onclick = () => d.close(b.value));
        d.onclose = () => { d.remove(); resolve(d.returnValue || 'cancel'); };
        document.body.append(d);
        d.showModal();
    });
}

export async function exportAudio() {
    const files = [];
    for (const slot of slots) {
        const item = await sound.getCustomTone(slot);
        if (!item) continue;
        const {blob, name} = item;
        const type = blob.type || item.type || '';
        validate(slot, name, type, blob.size);
        const base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result.split(',').pop());
            reader.onerror = reader.onabort = () => reject(Error('Could not read saved audio.'));
            reader.readAsDataURL(blob);
        });
        files.push({slot, name, type, size:blob.size, base64});
    }
    return files;
}

export function decodeAudio(backup) {
    const rows = backup.customAudio;
    if (rows === undefined && backup.included?.customAudio !== true) return [];
    if (!Array.isArray(rows) || rows.length > slots.length ||
        (backup.included?.customAudio === true && !rows.length) ||
        (backup.included?.customAudio === false && rows.length)) throw Error('Invalid custom audio list.');
    const seen = new Set();
    return rows.map(({slot, name, type, size, base64}) => {
        validate(slot, name, type, size);
        if (seen.has(slot) || typeof base64 !== 'string' || base64.length !== 4*Math.ceil(size/3))
            throw Error('Duplicate or incomplete audio file.');
        seen.add(slot);
        const parts = [];
        for (let start=0; start<base64.length; start+=262144) {
            const block = atob(base64.slice(start,start+262144));
            const bytes = new Uint8Array(block.length);
            for(let i=0;i<block.length;i++) bytes[i]=block.charCodeAt(i);
            parts.push(bytes);
        }
        const blob = new File(parts, name, {type});
        if (blob.size !== size) throw Error('Incomplete audio file.');
        return {slot, record:{blob, name, type}};
    });
}

// Commit last. A failed transaction leaves all existing uploads in place.
export async function restoreAudio(files) {
    if (!files.length) return;
    const db = await sound.openSoundDB();
    await new Promise((resolve, reject) => {
        const tx = db.transaction('custom-tones', 'readwrite');
        tx.oncomplete = resolve;
        tx.onabort = () => reject(tx.error || Error('Could not save custom audio.'));
        try {
            const store = tx.objectStore('custom-tones');
            for (const {slot, record} of files) store.put(record, slot);
        } catch (error) { tx.abort(); reject(error); }
    });
}
