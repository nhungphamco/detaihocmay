import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const RAW_DIR = path.resolve('data/vimrhp_fashion');
const OUT_DIR = path.resolve('data/processed');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Deterministic PRNG (Mulberry32)
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleSeeded(arr, seed = 42) {
  const rand = mulberry32(seed);
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function hashUserId(uid) {
  return crypto.createHash('sha256').update(String(uid ?? '')).digest('hex').slice(0, 16);
}

function parseDetailRating(str) {
  const res = { product_quality_rating: null, seller_rating: null, delivery_rating: null };
  if (typeof str !== 'string') return res;
  const pq = str.match(/product_quality:\s*(\d+)/i);
  const ss = str.match(/seller_service:\s*(\d+)/i);
  const ds = str.match(/delivery_service:\s*(\d+)/i);
  if (pq) res.product_quality_rating = Number(pq[1]);
  if (ss) res.seller_rating = Number(ss[1]);
  if (ds) res.delivery_rating = Number(ds[1]);
  return res;
}

function extractVariants(boughtProducts, productName) {
  if (!boughtProducts || typeof boughtProducts !== 'string') return [];
  const lines = boughtProducts
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const normName = (productName || '').replace(/^\[[^\]]+\]\s*/, '').trim().toLowerCase();
  const variants = [];

  for (const line of lines) {
    const normLine = line.replace(/^\[[^\]]+\]\s*/, '').trim();
    const parts = normLine.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length <= 1) continue;

    // Try stripping matching prefix of productName
    let variant = '';
    if (normName && normLine.toLowerCase().startsWith(normName.slice(0, Math.min(25, normName.length)))) {
      const idx = normLine.indexOf(',', Math.min(normName.length - 5, normLine.length - 1));
      if (idx !== -1) {
        variant = normLine.slice(idx + 1).trim();
      }
    }
    if (!variant) {
      // Fallback: take last 1-2 short segments (typically Color, Size)
      const last = parts[parts.length - 1];
      const prev = parts.length >= 2 ? parts[parts.length - 2] : '';
      if (prev && prev.length <= 30 && last.length <= 20) {
        variant = `${prev}, ${last}`;
      } else {
        variant = last;
      }
    }
    if (variant && !variants.includes(variant)) variants.push(variant);
  }
  return variants;
}

const TAG_MAP = [
  ['mau_sac', /^màu sắc\s*:\s*(.*)$/i],
  ['chat_lieu', /^chất liệu\s*:\s*(.*)$/i],
  ['dung_voi_mo_ta', /^đúng với mô tả\s*:\s*(.*)$/i],
  ['tinh_nang_noi_bat', /^tính năng nổi bật\s*:\s*(.*)$/i],
  ['do_ben', /^độ bền\s*:\s*(.*)$/i],
  ['phu_hop_voi', /^phù hợp với\s*:\s*(.*)$/i],
];

function splitComment(rawComment) {
  const tags = {};
  const bodyLines = [];
  const lines = String(rawComment || '').split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    let matchedTag = false;
    for (const [key, regex] of TAG_MAP) {
      const m = trimmed.match(regex);
      if (m) {
        tags[key] = m[1].trim();
        matchedTag = true;
        break;
      }
    }
    if (!matchedTag) {
      bodyLines.push(trimmed);
    }
  }

  const cleanText = bodyLines.join(' ').replace(/\s+/g, ' ').trim();
  return { structured_tags: tags, clean_review_text: cleanText };
}

const SPAM_NHAN_XU_RE = /(mang tính chất nhận xu|hình ảnh chỉ mang tính|video chỉ mang tính|lấy xu|kiếm xu|nhận xu)/i;
const NEG_TAG_RE = /(không đúng|ko đúng|k đúng|khác|mỏng|xấu|tệ|kém|tạm|hơi khác|tương đối|hơi mỏng|lệch|sai|nhầm|nóng|bí|rách|lỗi|cứng|nhăn)/i;
const NEG_TEXT_RE = /(không giống|ko giống|k giống|khác ảnh|khác hình|khác mô tả|không như ảnh|ko như ảnh|k như ảnh|không đúng|ko đúng|k đúng|mỏng hơn|hơi mỏng|khá mỏng|quá mỏng|lệch màu|sai màu|nhầm màu|nhầm size|sai mẫu|giao nhầm|giao sai|không ôm|k ôm|hơi chật|hơi rộng|hơi nhỏ|chật quá|rộng quá|không đẹp như|thất vọng|kém chất lượng|vải xấu|chỉ thừa|bị rách|bị lỗi|bung chỉ|tróc|móp|gãy|bẩn|ố vàng|khô cứng|nhăn nhúm|không giống hình|tạm được|tạm ổn|mặc nóng|hơi bí|xuyên qua)/i;

function csvEscape(val) {
  if (val == null) return '';
  const s = typeof val === 'object' ? JSON.stringify(val) : String(val);
  if (/[",\r\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function writeCsvBom(filepath, columns, rows) {
  const lines = [columns.map(csvEscape).join(',')];
  for (const r of rows) {
    lines.push(columns.map((c) => csvEscape(r[c])).join(','));
  }
  fs.writeFileSync(filepath, '\uFEFF' + lines.join('\r\n'), 'utf8');
}

// 1. Load & deduplicate raw Fashion JSONs
const splitFiles = ['Fashion-train.json', 'Fashion-dev.json', 'Fashion-test.json'];
const seenCommentIds = new Set();
const rawRows = [];

for (const file of splitFiles) {
  const data = JSON.parse(fs.readFileSync(path.join(RAW_DIR, file), 'utf8').replace(/^\uFEFF/, ''));
  for (const row of data) {
    const cid = String(row.CommentId);
    if (seenCommentIds.has(cid)) continue;
    seenCommentIds.add(cid);
    rawRows.push(row);
  }
}

// 2. Transform & filter clean dataset
const allClean = [];
let droppedNoImg = 0;
let droppedShortText = 0;
let droppedSpam = 0;

for (const row of rawRows) {
  const prodImgs = Array.isArray(row.ProductImagesPath) ? row.ProductImagesPath.filter(Boolean) : [];
  const revImgs = Array.isArray(row.CommentImagesPath) ? row.CommentImagesPath.filter(Boolean) : [];
  if (prodImgs.length === 0 || revImgs.length === 0) {
    droppedNoImg++;
    continue;
  }

  const { structured_tags, clean_review_text } = splitComment(row.Comment);
  const words = clean_review_text ? clean_review_text.split(/\s+/).length : 0;
  const isSpamNhanXu = SPAM_NHAN_XU_RE.test(clean_review_text);

  if (words < 6) {
    droppedShortText++;
    continue;
  }
  if (isSpamNhanXu && words < 18) {
    droppedSpam++;
    continue;
  }

  const detail = parseDetailRating(row.DetailRating);
  const variants = extractVariants(row.BoughtProducts, row.ProductName);
  const primaryVariant = variants[0] || '';

  const tagValuesStr = Object.values(structured_tags).join(' | ');
  const isLowRating = Number(row.Rating) <= 3 || (detail.product_quality_rating != null && detail.product_quality_rating <= 3);
  const hasNegTag = NEG_TAG_RE.test(tagValuesStr);
  const hasNegText = NEG_TEXT_RE.test(clean_review_text);
  const onlyDeliveryIssue =
    detail.product_quality_rating != null &&
    detail.product_quality_rating >= 4 &&
    detail.delivery_rating != null &&
    detail.delivery_rating <= 2 &&
    !hasNegTag &&
    !hasNegText;

  const candidateReasons = [];
  if (isLowRating && !onlyDeliveryIssue) candidateReasons.push('low_rating');
  if (hasNegTag) candidateReasons.push('negative_tag');
  if (hasNegText) candidateReasons.push('negative_text');

  const isInconsistencyCandidate = candidateReasons.length > 0;

  const adTextBase = [row.SubCategory, row.ProductName, primaryVariant ? `Phân loại: ${primaryVariant}` : '']
    .filter(Boolean)
    .join(' | ');

  allClean.push({
    review_id: String(row.CommentId),
    product_id: String(row.ProductId),
    shop_id: String(row.ShopId),
    user_hash: hashUserId(row.UserId),
    sub_category: row.SubCategory || '',
    product_name: (row.ProductName || '').trim(),
    bought_products_raw: row.BoughtProducts || '',
    purchased_variants: variants,
    purchased_variant_primary: primaryVariant,
    ocr_ad_text: '',
    ad_text: adTextBase,
    rating: Number(row.Rating),
    product_quality_rating: detail.product_quality_rating,
    seller_rating: detail.seller_rating,
    delivery_rating: detail.delivery_rating,
    only_delivery_issue: onlyDeliveryIssue,
    structured_tags,
    clean_review_text,
    raw_comment: row.Comment || '',
    clean_word_count: words,
    comment_date: row.CommentDate || '',
    product_images_paths: prodImgs,
    review_images_paths: revImgs,
    matched_ad_image: prodImgs[0],
    primary_review_image: revImgs[0],
    is_inconsistency_candidate: isInconsistencyCandidate,
    candidate_reasons: candidateReasons,
    // Annotation placeholder columns
    visual_inconsistency: null,
    textual_inconsistency: null,
    overall_inconsistency: null,
    inconsistency_aspects: [],
    label_source: '',
    split_by_shop: '',
  });
}

// 3. Build balanced dataset: keep 100% inconsistency candidates + stratified sample of consistent candidates (~1 : 2 ratio)
const negCandidates = allClean.filter((r) => r.is_inconsistency_candidate);
const posCandidates = allClean.filter((r) => !r.is_inconsistency_candidate);

const targetPosCount = Math.min(posCandidates.length, Math.round(negCandidates.length * 2.0));

// Stratified sampling across SubCategory for positive candidates, capping per product for diversity
const bySubcat = new Map();
for (const r of posCandidates) {
  if (!bySubcat.has(r.sub_category)) bySubcat.set(r.sub_category, []);
  bySubcat.get(r.sub_category).push(r);
}

const subcatKeys = [...bySubcat.keys()].sort();
const sampledPos = [];
const perSubcatQuota = Math.ceil(targetPosCount / subcatKeys.length);

for (const sc of subcatKeys) {
  const pool = shuffleSeeded(bySubcat.get(sc), 42);
  // Round-robin by product_id to maximize product & shop diversity
  const byProd = new Map();
  for (const r of pool) {
    if (!byProd.has(r.product_id)) byProd.set(r.product_id, []);
    byProd.get(r.product_id).push(r);
  }
  const prodQueues = [...byProd.values()];
  let picked = 0;
  let round = 0;
  while (picked < perSubcatQuota) {
    let addedInRound = false;
    for (const q of prodQueues) {
      if (round < q.length && picked < perSubcatQuota) {
        sampledPos.push(q[round]);
        picked++;
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    round++;
  }
}

const balanced = shuffleSeeded([...negCandidates, ...sampledPos.slice(0, targetPosCount)], 42);

// 4. Stratified Group Split by shop_id (70% train / 15% val / 15% test)
const shopGroups = new Map();
for (const r of balanced) {
  if (!shopGroups.has(r.shop_id)) shopGroups.set(r.shop_id, []);
  shopGroups.get(r.shop_id).push(r);
}

// Sort shops descending by number of inconsistency candidates then total size for balanced greedy bin packing
const sortedShops = [...shopGroups.entries()].sort((a, b) => {
  const negA = a[1].filter((x) => x.is_inconsistency_candidate).length;
  const negB = b[1].filter((x) => x.is_inconsistency_candidate).length;
  if (negB !== negA) return negB - negA;
  return b[1].length - a[1].length;
});

const totalN = balanced.length;
const totalNeg = negCandidates.length;
const targets = {
  train: { n: totalN * 0.70, neg: totalNeg * 0.70, curN: 0, curNeg: 0, shops: [] },
  val: { n: totalN * 0.15, neg: totalNeg * 0.15, curN: 0, curNeg: 0, shops: [] },
  test: { n: totalN * 0.15, neg: totalNeg * 0.15, curN: 0, curNeg: 0, shops: [] },
};

const shopToSplit = new Map();
for (const [shopId, rows] of sortedShops) {
  const rowsNeg = rows.filter((x) => x.is_inconsistency_candidate).length;
  // Choose split with highest remaining fractional deficit
  let bestSplit = 'train';
  let bestScore = -Infinity;
  for (const name of ['train', 'val', 'test']) {
    const t = targets[name];
    const deficitN = (t.n - t.curN) / t.n;
    const deficitNeg = (t.neg - t.curNeg) / Math.max(1, t.neg);
    const score = deficitN * 0.5 + deficitNeg * 0.5;
    if (score > bestScore) {
      bestScore = score;
      bestSplit = name;
    }
  }
  shopToSplit.set(shopId, bestSplit);
  targets[bestSplit].curN += rows.length;
  targets[bestSplit].curNeg += rowsNeg;
  targets[bestSplit].shops.push(shopId);
}

for (const r of balanced) {
  r.split_by_shop = shopToSplit.get(r.shop_id);
  r.label_source = r.split_by_shop === 'train' ? 'pending_silver' : 'pending_gold';
}

// Also assign split_by_shop to allClean (unassigned shops go to train)
for (const r of allClean) {
  r.split_by_shop = shopToSplit.get(r.shop_id) || 'train';
}

// 5. Save outputs
fs.writeFileSync(
  path.join(OUT_DIR, 'fashion_all_clean.jsonl'),
  allClean.map((r) => JSON.stringify(r)).join('\n'),
  'utf8'
);

fs.writeFileSync(
  path.join(OUT_DIR, 'fashion_balanced.jsonl'),
  balanced.map((r) => JSON.stringify(r)).join('\n'),
  'utf8'
);

const csvCols = [
  'split_by_shop',
  'review_id',
  'product_id',
  'shop_id',
  'sub_category',
  'product_name',
  'purchased_variant_primary',
  'rating',
  'product_quality_rating',
  'structured_tags',
  'clean_review_text',
  'matched_ad_image',
  'primary_review_image',
  'is_inconsistency_candidate',
  'candidate_reasons',
  'visual_inconsistency',
  'textual_inconsistency',
  'overall_inconsistency',
  'inconsistency_aspects',
  'label_source',
];

writeCsvBom(
  path.join(OUT_DIR, 'annotation_test_gold.csv'),
  csvCols,
  balanced.filter((r) => r.split_by_shop === 'test')
);
writeCsvBom(
  path.join(OUT_DIR, 'annotation_val_gold.csv'),
  csvCols,
  balanced.filter((r) => r.split_by_shop === 'val')
);

// Collect unique image paths needed for the balanced dataset
const neededImages = new Set();
for (const r of balanced) {
  for (const p of r.product_images_paths) neededImages.add(p);
  for (const p of r.review_images_paths) neededImages.add(p);
}
fs.writeFileSync(
  path.join(OUT_DIR, 'needed_image_paths.txt'),
  [...neededImages].sort().join('\n'),
  'utf8'
);

// Summary statistics
const splitStats = {};
for (const name of ['train', 'val', 'test']) {
  const subset = balanced.filter((r) => r.split_by_shop === name);
  const uniqShops = new Set(subset.map((r) => r.shop_id)).size;
  const uniqProds = new Set(subset.map((r) => r.product_id)).size;
  const negCnt = subset.filter((r) => r.is_inconsistency_candidate).length;
  splitStats[name] = {
    samples: subset.length,
    shops: uniqShops,
    products: uniqProds,
    inconsistency_candidates: negCnt,
    candidate_ratio_pct: Number(((negCnt / subset.length) * 100).toFixed(2)),
  };
}

const summary = {
  raw_total: rawRows.length,
  dropped: { no_img: droppedNoImg, short_text: droppedShortText, spam_nhan_xu: droppedSpam },
  all_clean_total: allClean.length,
  balanced_total: balanced.length,
  balanced_unique_products: new Set(balanced.map((r) => r.product_id)).size,
  balanced_unique_shops: new Set(balanced.map((r) => r.shop_id)).size,
  balanced_inconsistency_candidates: negCandidates.length,
  balanced_consistent_candidates: balanced.length - negCandidates.length,
  needed_unique_images: neededImages.size,
  split_by_shop: splitStats,
};

fs.writeFileSync(path.join(OUT_DIR, 'dataset_summary.json'), JSON.stringify(summary, null, 2), 'utf8');
console.log(JSON.stringify(summary, null, 2));
