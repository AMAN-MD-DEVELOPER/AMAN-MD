// Connect hone par jane wala message: info box + CATEGORIES aur VIEW CHANNEL buttons
const path = require('path');
const config = require('../config');
const { getBotPic } = require('./botpic');
const { icon } = require('./menu-style');

// Bot pic na chale (link band ho waghera) to ye local image lagti hai
const BACKUP_PIC = { url: path.join(__dirname, '..', 'data', 'assets', 'banner.jpg') };

const PORTFOLIO = 'https://amanullah-dev.vercel.app';

function uptime() {
    const s = Math.floor(process.uptime());
    return `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m ${s % 60}s`;
}

function connectText({ prefix, mode, total }) {
    return `╭━━〔 𝗔𝗠𝗔𝗡 𝗧𝗘𝗖𝗛 𝗠𝗗 〕━━┈⊷
┃ 👑 𝗢𝘄𝗻𝗲𝗿: 𝗔𝗠𝗔𝗡 𝗨𝗟𝗟𝗔𝗛
┃ 🟢 𝗦𝘁𝗮𝘁𝘂𝘀: 𝗖𝗼𝗻𝗻𝗲𝗰𝘁𝗲𝗱
┃ ⚙️ 𝗦𝘆𝘀𝘁𝗲𝗺: 𝗔𝗰𝘁𝗶𝘃𝗲
┃ 🌐 𝗦𝗲𝗿𝘃𝗲𝗿: 𝗥𝘂𝗻𝗻𝗶𝗻𝗴
┃ 🔥 𝗠𝗼𝗱𝘂𝗹𝗲𝘀: 𝗔𝗰𝘁𝗶𝘃𝗲
┃ 📱 𝗕𝗮𝗶𝗹𝗲𝘆𝘀: 𝗠𝘂𝗹𝘁𝗶 𝗗𝗲𝘃𝗶𝗰𝗲
┃ ⏳ 𝗨𝗽𝘁𝗶𝗺𝗲: ${uptime()}
┃ 🔑 𝗣𝗿𝗲𝗳𝗶𝘅: [ ${prefix} ]
┃ 🛡️ 𝗠𝗼𝗱𝗲: ${mode}
┃ 📂 𝗧𝗼𝘁𝗮𝗹 𝗖𝗼𝗺𝗺𝗮𝗻𝗱𝘀: ${total}
┃ 📦 𝗩𝗲𝗿𝘀𝗶𝗼𝗻: 𝟐.𝟗.𝟎
┣━━━━━━━━━━━━━━━━━━━┈⊷
┣➤𝙲𝙻𝙸𝙲𝙺 𝙾𝙽 𝐂𝐚𝐭𝐞𝐠𝐨𝐫𝐢𝐞𝐬 𝙱𝚄𝚃𝚃𝙾𝙽
┗➤𝚂𝙴𝙴 𝙰𝙻𝙻 𝐂𝐚𝐭𝐞𝐠𝐨𝐫𝐢𝐞𝐬`;
}

// TAP FOR MENU: dabane par categories ki list khulti hai
function menuButton(prefix) {
    const rows = require('../plugins3/carousel-menu').groupCommands().cats.map(c => ({
        title: `${icon(c)} ${c.toUpperCase()}`,
        description: `Tap to view ${c} commands ✌️ツ`,
        id: `${prefix}menu ${c}`
    }));
    return { name: 'single_select', buttonParamsJson: JSON.stringify({
        title: '✨ 𝐓𝐚𝐩 𝐅𝐨𝐫 𝐌𝐞𝐧𝐮',
        sections: [{ title: '🎀 CATEGORIES 🎀', rows }]
    }) };
}

async function sendConnectMessage(conn, jid, { prefix, mode }) {
    const total = require('../plugins3/carousel-menu').groupCommands().total;
    const text = connectText({ prefix, mode, total });
    try {
        const { proto, prepareWAMessageMedia, generateWAMessageFromContent } = require('@whiskeysockets/baileys');
        const IM = proto.Message.InteractiveMessage;
        const upload = async (image) => (await prepareWAMessageMedia({ image }, { upload: conn.waUploadToServer })).imageMessage;
        const imageMessage = await upload(getBotPic(conn)).catch(() => upload(BACKUP_PIC));
        const header = { hasMediaAttachment: true, imageMessage };
        const url = config.CHANNEL_LINK || config.FORCE_CHANNEL_1;
        const interactive = IM.create({
            header: IM.Header.fromObject(header),
            body: IM.Body.create({ text }),
            nativeFlowMessage: IM.NativeFlowMessage.fromObject({ buttons: [
                menuButton(prefix),
                { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '🎧 𝐀𝐦𝐚𝐧 𝐏𝐨𝐫𝐭𝐟𝐨𝐥𝐢𝐨', url: PORTFOLIO, merchant_url: PORTFOLIO }) },
                { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '🪀 𝐕𝐢𝐞𝐰 𝐂𝐡𝐚𝐧𝐧𝐞𝐥', url, merchant_url: url }) }
            ] })
        });
        const msg = generateWAMessageFromContent(jid, {
            viewOnceMessage: { message: { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 }, interactiveMessage: interactive } }
        }, { userJid: conn.user && conn.user.id });
        await conn.relayMessage(jid, msg.message, {
            messageId: msg.key.id,
            additionalNodes: [{ tag: 'biz', attrs: {}, content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' },
                content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }] }]
        });
    } catch (e) {
        // Buttons na chalein to sirf text jaye
        console.error('connect message error:', e && e.message);
        const caption = `${text}\n\n${prefix}menu list\n🌐 ${PORTFOLIO}`;
        try { await conn.sendMessage(jid, { image: BACKUP_PIC, caption }); }
        catch (_) { await conn.sendMessage(jid, { text: caption }); }
    }
}

module.exports = { menuButton, connectText, sendConnectMessage };
