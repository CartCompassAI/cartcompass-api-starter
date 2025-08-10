import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';

const app = express();
const PORT = process.env.PORT || 3001;

// CORS: allow all by default for simplicity; set ALLOWED_ORIGINS="https://yourdomain.com,https://app.yourdomain.com" to restrict
const allowed = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({
  origin: (origin, cb) => {
    if (!origin || allowed.length === 0 || allowed.includes(origin)) return cb(null, true);
    return cb(new Error('Not allowed by CORS: ' + origin));
  }
}));

app.use(express.json());

// Health check
app.get(['/health', '/healthz', '/'], (req, res) => res.json({ ok: true }));

// Helper: Best Buy search (optional)
async function bestBuySearch(query) {
  const apiKey = process.env.BBY_API_KEY;
  if (!apiKey) return []; // no key, skip
  try {
    // Use Best Buy v1 Open API: search by query
    const url = `https://api.bestbuy.com/v1/products((search=${encodeURIComponent(query)}))?apiKey=${apiKey}&format=json&show=name,salePrice,regularPrice,sku,image,customerReviewAverage,onlineAvailability,url`;
    const r = await fetch(url);
    const j = await r.json();
    const items = (j?.products || []).slice(0, 5).map(p => ({
      retailer: 'Best Buy',
      name: p.name,
      price: p.salePrice ?? p.regularPrice ?? null,
      rating: p.customerReviewAverage ?? null,
      inStock: !!p.onlineAvailability,
      image: p.image,
      url: p.url,
      source: 'api.bestbuy'
    }));
    return items;
  } catch(e) {
    console.error('BestBuy error:', e.message);
    return [];
  }
}

// Helper: very simple Google Shopping scrape via "shopping" search (placeholder / not guaranteed)
async function googleFallback(query) {
  // This is a placeholder. In production, use a provider like SerpAPI/PriceAPI or your own scraper.
  // Return empty to keep this starter compliant.
  return [];
}

// POST /compare  { url? , title? , upc? }
app.post('/compare', async (req, res) => {
  const { url, title, upc } = req.body || {};
  const needle = title || upc || url || '';

  if (!needle) return res.status(400).json({ error: 'Provide url, title or upc' });

  // If a URL is provided, try to extract a rough title from it (very naive)
  const rough = needle.replace(/https?:\/\/(www\.)?/i, '').replace(/[\/\-_]+/g, ' ').replace(/\?.*$/, '');
  const q = title || upc || rough;

  const out = [];

  // Best Buy (optional)
  const bb = await bestBuySearch(q);
  out.push(...bb);

  // Google fallback (placeholder empty)
  const gg = await googleFallback(q);
  out.push(...gg);

  // If nothing found at all, return a small demo list for UX sanity
  if (out.length === 0) {
    out.push(
      { retailer:'Demo Store A', name:`${q}`, price:129.99, inStock:true, rating:4.5, url:'https://example.com/a', image:'', source:'demo' },
      { retailer:'Demo Store B', name:`${q}`, price:119.00, inStock:true, rating:4.2, url:'https://example.com/b', image:'', source:'demo' }
    );
  }

  // Sort by price asc when price present
  out.sort((a,b) => {
    const pa = a.price == null ? Infinity : a.price;
    const pb = b.price == null ? Infinity : b.price;
    return pa - pb;
  });

  res.json(out);
});

app.listen(PORT, () => {
  console.log(`CartCompass API listening on :${PORT}`);
});
