// Menu ka tree style (category menu aur .cmdlist)
const SMALL = { a:'ᴀ', b:'ʙ', c:'ᴄ', d:'ᴅ', e:'ᴇ', f:'ꜰ', g:'ɢ', h:'ʜ', i:'ɪ', j:'ᴊ', k:'ᴋ', l:'ʟ', m:'ᴍ', n:'ɴ', o:'ᴏ', p:'ᴘ', q:'ǫ', r:'ʀ', s:'s', t:'ᴛ', u:'ᴜ', v:'ᴠ', w:'ᴡ', x:'x', y:'ʏ', z:'ᴢ' };
const small = (t) => String(t).toLowerCase().replace(/[a-z]/g, ch => SMALL[ch]);
// Pehla harf 𝙰, baqi small caps: alive -> 𝙰ʟɪᴠᴇ
const fancy = (name) => String(name).replace(/^[a-z]/i, ch => String.fromCodePoint(0x1D670 + ch.toUpperCase().charCodeAt(0) - 65))
    .replace(/(?<=^.+?)[a-z]/gi, ch => SMALL[ch.toLowerCase()] || ch);
const bold = (t) => String(t).toUpperCase().replace(/[A-Z]/g, ch => String.fromCodePoint(0x1D400 + ch.charCodeAt(0) - 65));

const FOOTER = '𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝗔𝗠𝗔𝗡-𝐌𝐃';

const ICONS = {
    ai: '🤖', anime: '🎌', audioedit: '🎧', download: '📥', downloader: '📥', emotions: '😊', fun: '🎮', game: '🎲', games: '🎲',
    general: '🏠', group: '👥', host: '🔗', image: '🖼️', islamic: '🕌', kashmir: '🏔️', love: '💞', main: '🏠', name: '✍️',
    owner: '👑', photoedit: '📸', prank: '😈', search: '🔎', settings: '⚙️', sticker: '🏷️', system: '💻', textfx: '🔤',
    tools: '🧰', video: '🎬', videoedit: '🎞️', vip: '💎', voice: '🎙️', voicechange: '🗣️'
};
const icon = (category) => ICONS[category] || '📌';

// rows: command names (hint ke sath "<text>" bhi ho sakta hai)
function box(category, rows) {
    const title = category === 'owner' ? 'aman' : category;
    const lines = rows.map((row, i) => {
        const [name, ...hint] = String(row).split(' ');
        const branch = i === rows.length - 1 ? '┋╰⟡' : (i === 0 ? '┣┬⟡' : '┋├⟡');
        return `${branch} ${fancy(name)}${hint.length ? ' ' + small(hint.join(' ')) : ''}`;
    });
    return `╭━═❲ ${icon(category)} ${bold(title)}\n${lines.join('\n')}\n╰┉┉┉┉┉┉┉┉┉┉┉┉┉┉┉┉❥`;
}

module.exports = { icon, box, fancy, FOOTER };
