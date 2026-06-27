// Vercel Serverless Function - GoldAPI proxy
// Deploy this file with Vercel as an endpoint.
// It returns JSON in the shape expected by script.js.

import 'dotenv/config';

const handler = async (req, res) => {
  try {
    if (req.method !== 'GET') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    const apiKey = process.env.GOLDAPI_KEY;
    if (!apiKey) {
      res.status(500).json({ error: 'Missing GOLDAPI_KEY in environment variables' });
      return;
    }

    // GoldAPI endpoint example (spot + prices per carat)
    // NOTE: You may need to adjust the exact URL/params based on GoldAPI docs/version.
    // Keeping it generic for now.
    const url = new URL('https://www.goldapi.io/api/xau/egypt');
    url.searchParams.set('currency', 'EGP');

    const r = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'x-access-token': apiKey,
        'accept': 'application/json'
      }
    });

    if (!r.ok) {
      const text = await r.text().catch(() => '');
      res.status(r.status).json({ error: 'GoldAPI request failed', details: text });
      return;
    }

    const data = await r.json();

    // Transform to expected shape for your UI
    // Your script.js expects something like:
    // {
    //   gold: { '24': { sell, buy }, '21': { sell, buy }, '18': { sell, buy }, '14': { sell, buy }, pound, spot },
    //   fx: { ...optional }
    // }
    // We map fields if present; otherwise fallback to placeholders.

    const gold = {
      '24': data?.data?.carat24 ?? data?.carat24 ?? undefined,
      '21': data?.data?.carat21 ?? data?.carat21 ?? undefined,
      '18': data?.data?.carat18 ?? data?.carat18 ?? undefined,
      '14': data?.data?.carat14 ?? data?.carat14 ?? undefined,
      pound: data?.data?.pound ?? data?.pound ?? undefined,
      spot: data?.data?.spot ?? data?.spot ?? undefined
    };

    // Normalize nested {sell,buy} if GoldAPI returns plain numbers
    const normalizeCarat = (v) => {
      if (!v) return { sell: undefined, buy: undefined };
      if (typeof v === 'number') return { sell: v, buy: v };
      return {
        sell: v.sell ?? v.price ?? v.ask ?? undefined,
        buy: v.buy ?? v.price ?? v.bid ?? undefined
      };
    };

    const normalized = {
      '24': normalizeCarat(gold['24']),
      '21': normalizeCarat(gold['21']),
      '18': normalizeCarat(gold['18']),
      '14': normalizeCarat(gold['14']),
      pound: gold.pound?.sell ?? gold.pound?.value ?? gold.pound,
      spot: gold.spot?.sell ?? gold.spot?.value ?? gold.spot
    };

    res.status(200).json({ gold: normalized, fetchedAt: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ error: 'Server error', details: String(err?.message || err) });
  }
};

export default handler;

