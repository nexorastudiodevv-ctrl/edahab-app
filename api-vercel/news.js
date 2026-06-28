// Vercel Serverless Function - NewsAPI proxy (optional)
// This endpoint returns a normalized list of news items to render in news.html.
//
// NOTE:
// - You must provide either:
//   1) NEWS_API_KEY (newsapi.org) OR
//   2) GOOGLE_NEWS_API_KEY (custom) OR
// - Replace implementation if you want a different provider.

import 'dotenv/config';

const normalizeArticles = (articles = []) => {
  return (articles || []).map((a) => ({
    title: a?.title ?? "",
    url: a?.url ?? "",
    source: a?.source?.name ?? "",
    publishedAt: a?.publishedAt ?? a?.pubDate ?? null
  }));
};

const handler = async (req, res) => {
  try {
    if (req.method !== 'GET') {
      res.status(405).json({ error: 'Method not allowed' });
      return;
    }

    const key = process.env.NEWS_API_KEY;

    if (!key) {
      // Return a friendly payload so the frontend can show a message
      res.status(200).json({
        ok: false,
        error: 'Missing NEWS_API_KEY. Set it in Vercel environment variables.' ,
        items: []
      });
      return;
    }

    // Using NewsAPI (example). Adjust query based on your needs.
    const q = encodeURIComponent('gold OR الذهب');
    const country = encodeURIComponent('eg');

    // NewsAPI example endpoint
    const url = new URL('https://newsapi.org/v2/everything');
    url.searchParams.set('q', 'gold OR الذهب');
    url.searchParams.set('language', 'ar');
    url.searchParams.set('sortBy', 'publishedAt');
    url.searchParams.set('pageSize', '12');

    // Optionally restrict to Egypt if desired
    url.searchParams.set('country', 'eg');

    const r = await fetch(url.toString(), {
      method: 'GET',
      headers: {
        'accept': 'application/json',
        'X-Api-Key': key
      }
    });

    if (!r.ok) {
      const text = await r.text().catch(() => '');
      res.status(500).json({ error: 'News request failed', details: text });
      return;
    }

    const data = await r.json();

    const items = normalizeArticles(data?.articles);

    res.status(200).json({
      ok: true,
      source: 'newsapi.org',
      fetchedAt: new Date().toISOString(),
      items
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error', details: String(err?.message || err) });
  }
};

export default handler;

