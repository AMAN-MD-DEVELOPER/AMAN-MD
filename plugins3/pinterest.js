// plugins/pinterest.js — PINTEREST DOWNLOADER
//   .pinterest <link>     -> video/image download (pin ya pin.it short link)
//   .pin <link>           (alias)
//
// 🔑 OPTIONAL KEY (.env mein daalo):
//     RAPIDAPI_KEY=xxxxxxxx   (rapidapi.com — Pinterest Downloader API)
//
// 📡 Methods:
//   1. Pin page se direct video extraction (FREE — og:video / video_list)
//   2. Pinterest REST pinner endpoint (FREE — public pin data)
//   3. RapidAPI Pinterest Downloader (🔑 key — optional fallback)

const axios = require('axios');
const { cmd } = require('../ahmadcore');
const config = require('../config');

const P = () => config.PREFIX || '.';
const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY || '';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36';

// pin.it ya pinterest.com link ko asli pin URL mein resolve karo
async function resolvePinUrl(url) {
    if (/pin\.it\//i.test(url)) {
        try {
            const r = await axios.get(url, {
                maxRedirects: 5, timeout: 15000,
                headers: { 'User-Agent': UA }
            });
            return r.request?.res?.responseUrl || r.config?.url || url;
        } catch (e) {
            if (e.response?.request?.res?.responseUrl) return e.response.request.res.responseUrl;
            throw e;
        }
    }
    return url;
}

// ================= METHOD 1: Pin page se direct extraction (FREE) =================
async function methodScrape(url) {
    const pinUrl = await resolvePinUrl(url);
    const { data: html } = await axios.get(pinUrl, {
        timeout: 20000,
        headers: {
            'User-Agent': UA,
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept': 'text/html,application/xhtml+xml'
        }
    });

    // Video: video_list JSON object extract karo
    const vlMatch = html.match(/"video_list"\s*:\s*(\{[\s\S]*?\})\s*,\s*"/);
    if (vlMatch) {
        try {
            const vlist = JSON.parse(vlMatch[1]);
            const qualities = Object.keys(vlist).sort((a, b) => {
                const qa = parseInt((vlist[a].width || 0), 10);
                const qb = parseInt((vlist[b].width || 0), 10);
                return qb - qa;
            });
            const best = vlist[qualities[0]];
            return {
                video: best.url,
                width: best.width, height: best.height,
                method: 'Scrape(video_list)'
            };
        } catch (_) {}
    }

    // Video: og:video meta tag
    const og = html.match(/<meta[^>]+property="og:video"[^>]+content="([^"]+)"/i)
              || html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:video"/i);
    if (og) {
        return { video: og[1].replace(/&amp;/g, '&'), method: 'Scrape(og:video)' };
    }

    // Image fallback: og:image
    const img = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i)
               || html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:image"/i);
    if (img) {
        let image = img[1].replace(/&amp;/g, '&');
        image = image.replace(/\/\d+x(\\d+)?\//, '/originals/'); // best quality
        return { image, method: 'Scrape(og:image)' };
    }
    return null;
}

// ================= METHOD 2: Pinterest REST pinner endpoint (FREE) =================
async function methodRest(url) {
    const pinUrl = await resolvePinUrl(url);
    const idMatch = pinUrl.match(/\/pin\/(\d+)/);
    if (!idMatch) return null;
    try {
        const { data } = await axios.get(
            `https://www.pinterest.com/pin/${idMatch[1]}`,
            { timeout: 20000, headers: { 'User-Agent': UA, 'Accept': 'application/json' } }
        );
        const story = data?.resource_response?.data;
        if (story?.videos) {
            const keys = Object.keys(story.videos.video_list || {});
            if (keys.length) {
                const best = story.videos.video_list[keys.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))[0]];
                return { video: best.url, method: 'REST(videos)' };
            }
        }
    } catch (_) {}
    return null;
}

// ================= METHOD 3: RapidAPI (🔑 optional) =================
async function methodRapidAPI(url) {
    if (!RAPIDAPI_KEY) return null;
    try {
        const { data } = await axios.get('https://pinterest-downloader-download-pinterest-video-image.p.rapidapi.com/pinterestdlp/get', {
            params: { url: await resolvePinUrl(url) },
            headers: {
                'X-RapidAPI-Key': RAPIDAPI_KEY,
                'X-RapidAPI-Host': 'pinterest-downloader-download-pinterest-video-image.p.rapidapi.com'
            },
            timeout: 15000
        });
        const d = data?.data;
        if (d?.url?.[0]) {
            const v = d.url[0];
            if (v.type === 'video') return { video: v.url, method: 'RapidAPI' };
            return { image: v.url, method: 'RapidAPI' };
        }
    } catch (_) {}
    return null;
}

// 🔄 Fallback chain: pehli successful method
async function downloadPin(url) {
    const errors = [];
    const methods = [methodScrape, methodRest, methodRapidAPI];
    for (const fn of methods) {
        try {
            const r = await fn(url);
            if (r) return r;
        } catch (e) {
            errors.push(`${fn.name}: ${e.message}`);
        }
    }
    throw new Error('Saare methods fail ho gaye 😔\n' + errors.join(' | '));
}

cmd({
    pattern: 'pinterest',
    alias: ['pin', 'pindl', 'pinvideo'],
    desc: 'Pinterest video/image download karo',
    use: '.pinterest <pinterest link>',
    category: 'downloader',
    react: '📌',
    filename: __filename
}, async (conn, mek, m, { from, q, reply }) => {
    const url = String(q || '').trim();
    if (!url || (!url.includes('pinterest.') && !url.includes('pin.it'))) {
        return reply(`❌ Pinterest link do!\n\n*Usage:* ${P()}pinterest https://pin.it/xxxxx\nYa: ${P()}pinterest https://www.pinterest.com/pin/xxxxx`);
    }

    const wait = await reply('⏳ *Pinterest* se download ho raha hai...');

    try {
        const result = await downloadPin(url);

        // Video download
        if (result.video) {
            const vid = await axios.get(result.video, {
                responseType: 'arraybuffer', timeout: 120000,
                headers: { 'User-Agent': UA, Referer: 'https://www.pinterest.com/' }
            });
            const sizeMB = (vid.data.byteLength / 1024 / 1024).toFixed(1);
            await conn.sendMessage(from, {
                video: Buffer.from(vid.data),
                caption: `📌 *Pinterest Video*\n📦 Size: ${sizeMB} MB\n✅ Method: ${result.method}`
            }, { quoted: mek });
        }
        // Image download
        else if (result.image) {
            const img = await axios.get(result.image, {
                responseType: 'arraybuffer', timeout: 60000,
                headers: { 'User-Agent': UA, Referer: 'https://www.pinterest.com/' }
            });
            await conn.sendMessage(from, {
                image: Buffer.from(img.data),
                caption: `📌 *Pinterest Image*\n✅ Method: ${result.method}`
            }, { quoted: mek });
        } else {
            return reply('❌ Is pin se kuch nahi mila.');
        }

        if (wait?.key) await conn.sendMessage(from, { delete: wait.key });

    } catch (e) {
        console.error('[Pinterest]', e);
        if (wait?.key) await conn.sendMessage(from, { delete: wait.key });
        return reply(`❌ Download failed!\n\n${e.message}\n\n💡 Check karein:\n• Link public pin ka ho\n• Pin mein video/image ho\n• Internet/VPN theek ho`);
    }
});
