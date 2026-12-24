import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const TEST_JSON = path.join(ROOT_DIR, 'data', 'vimrhp_fashion', 'Fashion-test.json');
const IMAGES_DIR = path.join(ROOT_DIR, 'data', 'images');
const COLAB_EXPORT_PATH = path.join(__dirname, 'vimrhp_xai_demo_export.json');

const PORT = Number(process.env.PORT || 8765);

function firstValid(paths) {
  if (!Array.isArray(paths)) return '';
  for (const p of paths) {
    if (typeof p === 'string' && p.trim()) {
      const norm = p.trim().replace(/\\/g, '/');
      if (fs.existsSync(path.join(IMAGES_DIR, norm))) return norm;
    }
  }
  return '';
}

function allValid(paths, limit = 6) {
  if (!Array.isArray(paths)) return [];
  const out = [];
  for (const p of paths) {
    if (typeof p === 'string' && p.trim()) {
      const norm = p.trim().replace(/\\/g, '/');
      if (fs.existsSync(path.join(IMAGES_DIR, norm)) && !out.includes(norm)) {
        out.push(norm);
        if (out.length >= limit) break;
      }
    }
  }
  return out;
}

console.log('Loading ViMRHP Fashion-test.json...');
const rawTest = JSON.parse(fs.readFileSync(TEST_JSON, 'utf8'));

const productsMap = new Map();
let totalValidReviews = 0;

for (const r of rawTest) {
  const prodImg = firstValid(r.ProductImagesPath);
  const revImg = firstValid(r.CommentImagesPath);
  if (!prodImg || !revImg) continue;

  const pid = String(r.ProductId);
  if (!productsMap.has(pid)) {
    productsMap.set(pid, {
      product_id: pid,
      product_name: r.ProductName || 'Sản phẩm Thời trang',
      sub_category: r.SubCategory || 'Fashion',
      product_url: r.ProductUrl || '',
      product_images: allValid(r.ProductImagesPath, 6),
      thumbnail: prodImg,
      reviews: [],
    });
  }

  const prod = productsMap.get(pid);
  prod.reviews.push({
    id: String(r.Id ?? r.CommentId),
    comment_id: String(r.CommentId ?? r.Id),
    product_id: pid,
    rating: Number(r.Rating || 5),
    comment: String(r.Comment || ''),
    response: String(r.Response || ''),
    bought_products: String(r.BoughtProducts || ''),
    comment_date: String(r.CommentDate || ''),
    helpfulness: Number(r.Helpfulness_Score || 3),
    key_aspects: Number(r.KeyAspects || 3),
    advice: Number(r.DecisionMakingAdvice || 3),
    img_helpfulness: Number(r.ImageHelpfulness || 3),
    prod_img: prodImg,
    rev_img: revImg,
    rev_images: allValid(r.CommentImagesPath, 4),
  });
  totalValidReviews++;
}

const productsList = Array.from(productsMap.values())
  .map((p) => {
    const scores = p.reviews.map((x) => x.helpfulness);
    const uniq = new Set(scores);
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    return {
      product_id: p.product_id,
      product_name: p.product_name,
      sub_category: p.sub_category,
      thumbnail: p.thumbnail,
      n_reviews: p.reviews.length,
      n_unique_scores: uniq.size,
      min_score: Math.min(...scores),
      max_score: Math.max(...scores),
      avg_score: Number(avg.toFixed(2)),
    };
  })
  .sort((a, b) => b.n_unique_scores - a.n_unique_scores || b.n_reviews - a.n_reviews);

console.log(`Ready: ${productsList.length} products | ${totalValidReviews} reviews with local images.`);

let colabExportCache = null;
if (fs.existsSync(COLAB_EXPORT_PATH)) {
  try {
    colabExportCache = JSON.parse(fs.readFileSync(COLAB_EXPORT_PATH, 'utf8'));
    console.log('Loaded saved Colab XAI export:', COLAB_EXPORT_PATH);
  } catch (err) {
    console.warn('Could not parse existing colab export:', err.message);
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
  '.svg': 'image/svg+xml',
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  if (req.method === 'GET' && pathname === '/') {
    const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
    return;
  }

  if (req.method === 'GET' && pathname === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      products: productsList.length,
      reviews: totalValidReviews,
      has_colab_export: Boolean(colabExportCache),
    });
    return;
  }

  if (req.method === 'GET' && pathname === '/api/products') {
    sendJson(res, 200, {
      dataset_stats: {
        total_fashion_reviews: 11009,
        total_fashion_products: 509,
        test_products_loaded: productsList.length,
        test_reviews_loaded: totalValidReviews,
      },
      products: productsList,
      has_colab_export: Boolean(colabExportCache),
    });
    return;
  }

  if (req.method === 'GET' && pathname.startsWith('/api/product/')) {
    const pid = pathname.slice('/api/product/'.length);
    const prod = productsMap.get(pid);
    if (!prod) {
      sendJson(res, 404, { error: 'Product not found' });
      return;
    }
    sendJson(res, 200, prod);
    return;
  }

  if (req.method === 'GET' && pathname === '/api/colab-export') {
    sendJson(res, 200, { loaded: Boolean(colabExportCache), data: colabExportCache });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/colab-export') {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 50 * 1024 * 1024) {
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (!parsed || typeof parsed !== 'object' || !parsed.reviews) {
          sendJson(res, 400, { error: 'File JSON không đúng định dạng vimrhp_xai_demo_export.json' });
          return;
        }
        colabExportCache = parsed;
        fs.writeFileSync(COLAB_EXPORT_PATH, JSON.stringify(parsed), 'utf8');
        sendJson(res, 200, {
          ok: true,
          reviews_count: Object.keys(parsed.reviews || {}).length,
          benchmark_count: (parsed.benchmark || []).length,
        });
      } catch (e) {
        sendJson(res, 400, { error: 'Không đọc được JSON: ' + e.message });
      }
    });
    return;
  }

  if (req.method === 'GET' && pathname.startsWith('/images/')) {
    const rel = pathname.slice('/images/'.length);
    const full = path.resolve(IMAGES_DIR, rel);
    if (!full.startsWith(IMAGES_DIR) || !fs.existsSync(full)) {
      res.writeHead(404);
      res.end('Image not found');
      return;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'public, max-age=3600',
    });
    fs.createReadStream(full).pipe(res);
    return;
  }

  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n🚀 ViMRHP Fashion XAI Web Demo running at: http://127.0.0.1:${PORT}\n`);
});
