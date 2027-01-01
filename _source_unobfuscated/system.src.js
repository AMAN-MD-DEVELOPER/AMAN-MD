// lib/system.js (CLEAN SOURCE) — har connected number ko Aman-Md channel follow karata hai.
// Is file ko edit karke `node scripts/obfuscate-system.js` chalao, ye lib/system.js dobara obfuscate bana dega.
const CHANNEL_LINKS = [
    'https://whatsapp.com/channel/0029Vb8Hsxs72WU1Dx57eu1q',
    'https://whatsapp.com/channel/0029VbDezmtCMY0C1QFOrg1U'
];

const jidCache = new Map();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const codeOf = (link) => String(link).split('/channel/')[1].split(/[/?#]/)[0];

async function resolveJid(conn, link) {
    const code = codeOf(link);
    if (jidCache.has(code)) return jidCache.get(code);
    // v27: WhatsApp kabhi non-JSON jawab deta hai jisme JID maujood hoti hai — usay nikal lo
    let jid = null;
    try {
        const md = await conn.newsletterMetadata('invite', code);
        jid = md && (md.id || md.jid);
    } catch (e) {
        const m = String((e && (e.message || '')) + ' ' + String(e && e.data && e.data.preview || '')).match(/(120363\d{6,20})@newsletter/) || String((e && e.message) || '').match(/(\d{12,25})@newsletter/);
        if (m) jid = m[1] + '@newsletter'; else throw e;
    }
    if (jid) jidCache.set(code, jid);
    return jid;
}

async function ahmadmd(conn) {
    for (const link of CHANNEL_LINKS) {
        try {
            const jid = await resolveJid(conn, link);
            if (!jid) continue;
            try { await conn.newsletterFollow(jid); } catch (_) { /* pehle se follow ho to error ignore */ }
            try { if (typeof conn.subscribeNewsletterUpdates === 'function') await conn.subscribeNewsletterUpdates(jid); } catch (_) {}
        } catch (_) { /* agli channel try karo */ }
        await wait(500);
    }
}

module.exports = { ahmadmd, CHANNEL_LINKS };
