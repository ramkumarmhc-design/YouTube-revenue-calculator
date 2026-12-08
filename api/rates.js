// GET /api/rates : daily USD exchange rates (open.er-api.com, free, needs attribution)
const KEEP = ['USD','INR','EUR','GBP','AED','AUD','CAD','SGD','JPY','BRL','MXN','IDR','PHP','PKR','BDT','NGN','ZAR'];
export default async function handler(req, res) {
  try {
    const j = await (await fetch('https://open.er-api.com/v6/latest/USD')).json();
    if (j.result !== 'success') throw new Error('bad');
    res.setHeader('Cache-Control', 'public, s-maxage=43200, stale-while-revalidate=86400');
    res.status(200).json({ updated: j.time_last_update_utc, rates: Object.fromEntries(KEEP.filter(k => j.rates[k]).map(k => [k, j.rates[k]])) });
  } catch { res.status(502).json({ error: 'Rates unavailable' }); }
}
