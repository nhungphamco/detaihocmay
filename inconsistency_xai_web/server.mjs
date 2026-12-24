import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_JSONL = path.join(ROOT_DIR, 'data', 'processed', 'fashion_final_for_training.jsonl');
const IMAGES_DIR = path.join(ROOT_DIR, 'data', 'images');
const COLAB_EXPORT_PATH = path.join(__dirname, 'inconsistency_xai_demo_export.json');

const PORT = Number(process.env.PORT || 8770);

console.log('Loading fashion_final_for_training.jsonl (Test Gold)...');
const allRows = fs
  .readFileSync(DATA_JSONL, 'utf8')
  .trim()
  .split('\n')
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l));

const testGold = allRows
  .filter((r) => r.split_by_shop === 'test')
  .map((r) => {
    const adImgs = (r.product_images_paths || [])
      .map((p) => String(p || '').replace(/\\/g, '/'))
      .filter((p) => p && fs.existsSync(path.join(IMAGES_DIR, p)));
    const matchedAd = String(r.matched_ad_image || '').replace(/\\/g, '/');
    const revImg = String(r.primary_review_image || '').replace(/\\/g, '/');
    if (matchedAd && !adImgs.includes(matchedAd) && fs.existsSync(path.join(IMAGES_DIR, matchedAd))) {
      adImgs.unshift(matchedAd);
    }
    return {
      review_id: String(r.review_id),
      product_id: String(r.product_id),
      sub_category: r.sub_category || 'Fashion',
      product_name: r.product_name || '',
      variant: r.purchased_variant_primary || '',
      ad_text: r.ad_text || '',
      ad_visual_caption: r.ad_visual_caption || '',
      comment: r.clean_review_text || r.raw_comment || '',
      matched_ad_image: matchedAd,
      product_images: adImgs.slice(0, 8),
      primary_review_image: revImg,
      gold_overall: Number(r.overall_inconsistency || 0),
      gold_visual: Number(r.visual_inconsistency ?? 0),
      gold_textual: Number(r.textual_inconsistency || 0),
      gold_aspects: Array.isArray(r.inconsistency_aspects) ? r.inconsistency_aspects : [],
      clip_match_score: r.clip_match_score != null ? Number(r.clip_match_score) : null,
      clarity_score: r.review_img_clarity_score != null ? Number(r.review_img_clarity_score) : null,
      human_note: r.human_note || '',
      ai_reason: r.ai_reason || '',
    };
  });

// Sort so rich inconsistent cases appear first for quick demo inspection
testGold.sort((a, b) => {
  const scoreA = (a.gold_overall === 1 ? 4 : 0) + (a.gold_visual === 1 ? 3 : 0) + (a.gold_textual === 1 ? 2 : 0) + a.gold_aspects.length;
  const scoreB = (b.gold_overall === 1 ? 4 : 0) + (b.gold_visual === 1 ? 3 : 0) + (b.gold_textual === 1 ? 2 : 0) + b.gold_aspects.length;
  return scoreB - scoreA;
});

const byId = new Map(testGold.map((r) => [r.review_id, r]));
console.log(`Loaded ${testGold.length} Test Gold samples (${testGold.filter((x) => x.gold_overall === 1).length} inconsistent).`);

let colabExport = null;
if (fs.existsSync(COLAB_EXPORT_PATH)) {
  try {
    colabExport = JSON.parse(fs.readFileSync(COLAB_EXPORT_PATH, 'utf8'));
    console.log('Loaded saved Colab export:', COLAB_EXPORT_PATH);
  } catch (e) {
    console.warn('Could not load saved Colab export:', e.message);
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

function sendJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const p = decodeURIComponent(u.pathname);

  if (req.method === 'GET' && p === '/') {
    const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
    return;
  }

  if (req.method === 'GET' && p === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      test_gold: testGold.length,
      inconsistent: testGold.filter((x) => x.gold_overall === 1).length,
      has_colab_export: Boolean(colabExport),
    });
    return;
  }

  if (req.method === 'GET' && p === '/api/samples') {
    const list = testGold.map((r) => ({
      review_id: r.review_id,
      product_id: r.product_id,
      product_name: r.product_name,
      sub_category: r.sub_category,
      variant: r.variant,
      comment: r.comment,
      matched_ad_image: r.matched_ad_image,
      primary_review_image: r.primary_review_image,
      gold_overall: r.gold_overall,
      gold_visual: r.gold_visual,
      gold_textual: r.gold_textual,
      gold_aspects: r.gold_aspects,
      clip_match_score: r.clip_match_score,
      clarity_score: r.clarity_score,
    }));
    sendJson(res, 200, { samples: list, has_colab_export: Boolean(colabExport) });
    return;
  }

  if (req.method === 'GET' && p.startsWith('/api/sample/')) {
    const id = p.slice('/api/sample/'.length);
    const item = byId.get(id);
    if (!item) return sendJson(res, 404, { error: 'Sample not found' });
    sendJson(res, 200, item);
    return;
  }

  if (req.method === 'GET' && p === '/api/colab-export') {
    sendJson(res, 200, { loaded: Boolean(colabExport), data: colabExport });
    return;
  }

  if (req.method === 'POST' && p === '/api/colab-export') {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 60 * 1024 * 1024) {
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks)
          .toString('utf8')
          .replace(/^\uFEFF/, '')
          .replace(/:\s*-?Infinity\b/g, ': 0')
          .replace(/:\s*NaN\b/g, ': 0')
          .replace(/([\[,]\s*)-?Infinity\b/g, '$10')
          .replace(/([\[,]\s*)NaN\b/g, '$10');
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || !parsed.samples) {
          return sendJson(res, 400, { error: 'File JSON không đúng định dạng inconsistency_xai_demo_export.json' });
        }
        colabExport = parsed;
        fs.writeFileSync(COLAB_EXPORT_PATH, JSON.stringify(parsed), 'utf8');
        sendJson(res, 200, { ok: true, count: Object.keys(parsed.samples).length });
      } catch (e) {
        sendJson(res, 400, { error: 'Lỗi đọc JSON: ' + e.message });
      }
    });
    return;
  }

  if (req.method === 'POST' && p === '/api/live-health') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', async () => {
      try {
        const { api_url } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        const base = String(api_url || '').trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(base)) return sendJson(res, 400, { error: 'URL API phải bắt đầu bằng http:// hoặc https://' });
        const r = await fetch(`${base}/health`, { signal: AbortSignal.timeout(10000) });
        const j = await r.json();
        sendJson(res, r.ok ? 200 : r.status, j);
      } catch (e) {
        sendJson(res, 502, { error: 'Không kết nối được Live API: ' + e.message });
      }
    });
    return;
  }

  if (req.method === 'POST' && p === '/api/live-predict') {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > 25 * 1024 * 1024) { req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', async () => {
      try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        const base = String(body.api_url || '').trim().replace(/\/+$/, '');
        if (!/^https?:\/\//i.test(base)) return sendJson(res, 400, { error: 'URL API không hợp lệ' });
        const payload = {
          ad_text: body.ad_text || '',
          variant: body.variant || '',
          review_text: body.review_text || '',
          ad_image_b64: body.ad_image_b64 || '',
          rev_image_b64: body.rev_image_b64 || '',
        };
        const r = await fetch(`${base}/predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(45000),
        });
        const txt = await r.text();
        res.writeHead(r.status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(txt);
      } catch (e) {
        sendJson(res, 502, { error: 'Lỗi gọi Live API: ' + e.message });
      }
    });
    return;
  }

  if (req.method === 'GET' && p.startsWith('/images/')) {
    const rel = p.slice('/images/'.length);
    const full = path.resolve(IMAGES_DIR, rel);
    if (!full.startsWith(IMAGES_DIR) || !fs.existsSync(full)) {
      res.writeHead(404);
      res.end('Image not found');
      return;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'public, max-age=3600' });
    fs.createReadStream(full).pipe(res);
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n🚀 Web Demo Nhất quán / Không nhất quán & XAI running at: http://127.0.0.1:${PORT}\n`);
});
