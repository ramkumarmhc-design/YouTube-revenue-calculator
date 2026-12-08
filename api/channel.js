// Vercel serverless function: GET /api/channel?q=<link | @handle | channel id | name>
const API = 'https://www.googleapis.com/youtube/v3';
const DAY = 864e5;
const LOW = new Set(['IN','PK','BD','LK','NP','ID','PH','VN','NG','KE','GH','EG','MA','DZ']);
const HIGH = new Set(['US','GB','CA','AU','NZ','IE','CH','NO','SE','DK','NL','DE','AT']);
const NICHES = [[/music/i,'Music'],[/game/i,'Gaming'],[/food|cook/i,'Food & Cooking'],[/technology|electronic/i,'Gadgets & Tech'],
  [/knowledge|educat|science/i,'Education & Science'],[/politic|news|society/i,'News & Politics'],[/lifestyle|hobby|fashion|beauty|travel|tourism/i,'Lifestyle'],
  [/health|sport|fitness/i,'Health & Sport'],[/vehicle|automotive/i,'Transport'],[/business|financ|invest/i,'Business & Finance'],[/film|entertain|humou?r|television|performing/i,'Entertainment']];

async function yt(path, params) {
  const u = new URL(API + path);
  for (const [k, v] of Object.entries({ ...params, key: process.env.YOUTUBE_API_KEY })) u.searchParams.set(k, v);
  const r = await fetch(u);
  const j = await r.json();
  if (!r.ok) { const e = new Error(j.error?.message || 'YouTube API error'); e.reason = j.error?.errors?.[0]?.reason; throw e; }
  return j;
}
function parseQuery(q) {
  q = q.trim().slice(0, 200); let m;
  if ((m = q.match(/youtube\.com\/channel\/(UC[\w-]{22})/i)) || (m = q.match(/^(UC[\w-]{22})$/))) return { id: m[1] };
  if ((m = q.match(/youtube\.com\/(@[\w.%-]+)/i)) || (m = q.match(/^(@[\w.-]+)$/))) return { handle: decodeURIComponent(m[1]) };
  if ((m = q.match(/youtube\.com\/(?:user|c)\/([\w.-]+)/i))) return { search: m[1] };
  return { search: q };
}
const secs = iso => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso) || []; return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0); };
const median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };

export default async function handler(req, res) {
  if (!process.env.YOUTUBE_API_KEY) return res.status(500).json({ error: 'Server is missing YOUTUBE_API_KEY.' });
  const q = String(req.query.q || '').trim();
  if (!q) return res.status(400).json({ error: 'Enter a channel link, @handle or name.' });
  try {
    const p = parseQuery(q);
    const base = { part: 'snippet,statistics,contentDetails,topicDetails' };
    let ch;
    if (p.id) ch = (await yt('/channels', { ...base, id: p.id })).items?.[0];
    else if (p.handle) ch = (await yt('/channels', { ...base, forHandle: p.handle })).items?.[0];
    else {
      const s = await yt('/search', { part: 'snippet', type: 'channel', q: p.search, maxResults: 1 }); // costs 100 quota units
      const id = s.items?.[0]?.snippet?.channelId || s.items?.[0]?.id?.channelId;
      if (id) ch = (await yt('/channels', { ...base, id })).items?.[0];
    }
    if (!ch) return res.status(404).json({ error: 'Channel not found. Try its @handle or full link.' });

    const uploads = ch.contentDetails.relatedPlaylists.uploads;
    let ids = [], page;
    for (let i = 0; i < 2; i++) {
      const r = await yt('/playlistItems', { part: 'contentDetails', playlistId: uploads, maxResults: 50, ...(page ? { pageToken: page } : {}) });
      ids.push(...r.items.map(x => x.contentDetails.videoId)); page = r.nextPageToken; if (!page) break;
    }
    const vids = [];
    for (let i = 0; i < ids.length; i += 50) {
      const r = await yt('/videos', { part: 'snippet,contentDetails,statistics', id: ids.slice(i, i + 50).join(',') });
      for (const v of r.items) vids.push({ d: secs(v.contentDetails.duration), views: +v.statistics?.viewCount || 0, t: Date.parse(v.snippet.publishedAt) });
    }
    const now = Date.now(), st = ch.statistics, ageMonths = Math.max(1, (now - Date.parse(ch.snippet.publishedAt)) / DAY / 30.4);
    vids.sort((a, b) => b.t - a.t);
    const oldest = vids.length ? (now - vids[vids.length - 1].t) / DAY : 0;
    const win = Math.max(14, vids.length >= 100 && oldest < 90 ? oldest : 90);
    const kinds = { shorts: v => v.d <= 180, long: v => v.d > 180 };
    const out = {};
    for (const [k, f] of Object.entries(kinds)) {
      const all = vids.filter(f), inWin = all.filter(v => now - v.t <= win * DAY);
      const settled = all.filter(v => now - v.t >= 7 * DAY && now - v.t <= 365 * DAY).slice(0, 25);
      const perMonth = inWin.length / win * 30;
      out[k] = { perMonth: +perMonth.toFixed(1), medianViews: Math.round(median(settled.map(v => v.views))), monthlyViews: Math.round(perMonth * median(settled.map(v => v.views))), medLen: median(all.map(v => v.d)) / 60 };
    }
    const lifetimeMonthly = Math.round((+st.viewCount || 0) / ageMonths);
    const noRecent = out.long.monthlyViews + out.shorts.monthlyViews === 0;
    const cats = (ch.topicDetails?.topicCategories || []).map(u => decodeURIComponent(u.split('/').pop()));
    const niche = (NICHES.find(([re]) => cats.some(c => re.test(c))) || [0, 'Entertainment'])[1];
    const cc = ch.snippet.country || '';
    res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
    res.status(200).json({
      title: ch.snippet.title, handle: ch.snippet.customUrl || '', thumb: ch.snippet.thumbnails?.default?.url || '', country: cc,
      subs: st.hiddenSubscriberCount ? 0 : +st.subscriberCount || 0, subsHidden: !!st.hiddenSubscriberCount,
      totalViews: +st.viewCount || 0, videoCount: +st.videoCount || 0, ageMonths: Math.round(ageMonths),
      niche, audTier: LOW.has(cc) ? 0 : HIGH.has(cc) ? 3 : cc ? 2 : 1,
      longViews: noRecent ? lifetimeMonthly : out.long.monthlyViews, shortsViews: noRecent ? 0 : out.shorts.monthlyViews,
      longPerMonth: out.long.perMonth, shortsPerMonth: out.shorts.perMonth,
      avgLenMin: +(out.long.medLen || 8).toFixed(1), sample: vids.length, windowDays: Math.round(win), lifetimeMonthly, usedLifetime: noRecent
    });
  } catch (e) {
    const quota = /quota/i.test(e.reason || '') || /quota/i.test(e.message);
    res.status(quota ? 429 : 502).json({ error: quota ? 'Daily lookup limit reached. Please try again tomorrow.' : 'Could not read this channel right now.' });
  }
}
