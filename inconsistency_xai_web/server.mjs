import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_JSONL = path.join(ROOT_DIR, 'data', 'processed', 'fashion_final_for_training.jsonl');
const IMAGES_DIR = path.join(ROOT_DIR, 'data', 'images');
const COLAB_EXPORT_PATH = path.join(__dirname, 'inconsistency_xai_demo_export.json');
const MODERATION_PATH = path.join(ROOT_DIR, 'data', 'processed', 'moderation_decisions.json');

const PORT = Number(process.env.PORT || 8770);

// ==================== LOAD TEST GOLD DATASET ====================
console.log('Loading fashion_final_for_training.jsonl (Test Gold)...');
const allRows = fs
  .readFileSync(DATA_JSONL, 'utf8')
  .trim()
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l));

const testRowsRaw = allRows.filter((r) => r.split_by_shop === 'test');
const sampleProbeImg = testRowsRaw.find((r) => r.matched_ad_image)?.matched_ad_image || '';
const canStatLocalImages = Boolean(
  sampleProbeImg && fs.existsSync(path.join(IMAGES_DIR, String(sampleProbeImg).replace(/\\/g, '/')))
);

function normalizeImageList(arr, preferredFirst, limit = 8) {
  const seen = new Set();
  const out = [];
  const pushIfOk = (raw) => {
    const p = String(raw || '').trim().replace(/\\/g, '/');
    if (!p || seen.has(p)) return;
    if (canStatLocalImages && !fs.existsSync(path.join(IMAGES_DIR, p))) return;
    seen.add(p);
    out.push(p);
  };
  if (preferredFirst) pushIfOk(preferredFirst);
  if (Array.isArray(arr)) {
    for (const item of arr) {
      if (out.length >= limit) break;
      pushIfOk(item);
    }
  }
  return out.slice(0, limit);
}

const DELIVERY_COMPLAINT_RE =
  /(shipper|giao\s*hàng\s*(hơi\s*|quá\s*)?(chậm|lâu|trễ)|vận\s*chuyển\s*(hơi\s*|quá\s*)?(chậm|lâu)|đợi\s*(quá\s*)?lâu|ship\s*(hơi\s*|quá\s*)?(chậm|lâu)|bưu\s*tá|đơn\s*vị\s*vận\s*chuyển)/iu;

const testGold = testRowsRaw.map((r) => {
  const matchedAd = String(r.matched_ad_image || '').replace(/\\/g, '/');
  const revImg = String(r.primary_review_image || '').replace(/\\/g, '/');
  const adImgs = normalizeImageList(r.product_images_paths, matchedAd, 8);
  const revImgs = normalizeImageList(r.review_images_paths, revImg, 6);
  const rating = r.rating != null ? Number(r.rating) : 5;
  const prodQual = r.product_quality_rating != null ? Number(r.product_quality_rating) : rating;
  const sellerRat = r.seller_rating != null ? Number(r.seller_rating) : rating;
  const delivRat = r.delivery_rating != null ? Number(r.delivery_rating) : rating;
  const revTextRaw = r.clean_review_text || r.raw_comment || '';
  const hasDeliveryComplaint = DELIVERY_COMPLAINT_RE.test(revTextRaw);
  const onlyDelivery =
    Boolean(r.only_delivery_issue) ||
    (r.delivery_rating != null && delivRat <= 2 && prodQual >= 4) ||
    (hasDeliveryComplaint && Number(r.overall_inconsistency || 0) === 0);

  return {
    review_id: String(r.review_id),
    product_id: String(r.product_id),
    shop_id: String(r.shop_id || 'unknown'),
    sub_category: r.sub_category || 'Fashion',
    product_name: r.product_name || '',
    variant: r.purchased_variant_primary || '',
    ad_text: r.ad_text || '',
    ocr_ad_text: r.ocr_ad_text || '',
    ad_visual_caption: r.ad_visual_caption || '',
    comment: r.clean_review_text || r.raw_comment || '',
    comment_norm: r.clean_review_text_norm || '',
    comment_date: r.comment_date || '',
    rating,
    product_quality_rating: prodQual,
    seller_rating: sellerRat,
    delivery_rating: delivRat,
    only_delivery_issue: onlyDelivery,
    structured_tags: r.structured_tags && typeof r.structured_tags === 'object' ? r.structured_tags : {},
    matched_ad_image: matchedAd,
    product_images: adImgs,
    primary_review_image: revImg,
    review_images: revImgs,
    review_img_low_quality: Boolean(r.review_img_low_quality),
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

// Sort so rich inconsistent cases appear first for quick inspection
testGold.sort((a, b) => {
  const scoreA =
    (a.gold_overall === 1 ? 4 : 0) +
    (a.gold_visual === 1 ? 3 : 0) +
    (a.gold_textual === 1 ? 2 : 0) +
    (a.gold_overall === 1 && a.rating >= 4 ? 1 : 0) +
    a.gold_aspects.length;
  const scoreB =
    (b.gold_overall === 1 ? 4 : 0) +
    (b.gold_visual === 1 ? 3 : 0) +
    (b.gold_textual === 1 ? 2 : 0) +
    (b.gold_overall === 1 && b.rating >= 4 ? 1 : 0) +
    b.gold_aspects.length;
  return scoreB - scoreA;
});

const byId = new Map(testGold.map((r) => [r.review_id, r]));
const uniqueProducts = new Set(testGold.map((r) => r.product_id));
const uniqueShops = new Set(testGold.map((r) => r.shop_id));
const hidden45Count = testGold.filter((r) => r.gold_overall === 1 && r.rating >= 4).length;
const deliveryOnlyCount = testGold.filter((r) => r.only_delivery_issue).length;

console.log(
  `Loaded ${testGold.length} Test Gold samples | ${uniqueProducts.size} products | ${uniqueShops.size} shops | ` +
    `${testGold.filter((x) => x.gold_overall === 1).length} inconsistent (${hidden45Count} are 4-5★ hidden criticism).`
);

let colabExport = null;
if (fs.existsSync(COLAB_EXPORT_PATH)) {
  try {
    colabExport = JSON.parse(fs.readFileSync(COLAB_EXPORT_PATH, 'utf8'));
    console.log('Loaded saved Colab export:', COLAB_EXPORT_PATH);
  } catch (e) {
    console.warn('Could not load saved Colab export:', e.message);
  }
}

// ==================== MODERATION STORE (TRUST & SAFETY) ====================
function loadModerationStore() {
  if (!fs.existsSync(MODERATION_PATH)) {
    return { decisions: {}, audit_log: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(MODERATION_PATH, 'utf8'));
    return {
      decisions: parsed.decisions && typeof parsed.decisions === 'object' ? parsed.decisions : {},
      audit_log: Array.isArray(parsed.audit_log) ? parsed.audit_log : [],
    };
  } catch {
    return { decisions: {}, audit_log: [] };
  }
}

function saveModerationStore(store) {
  fs.writeFileSync(MODERATION_PATH, JSON.stringify(store, null, 2), 'utf8');
}

let moderationStore = loadModerationStore();

// ==================== SHARED ANALYZER FOR EXTENSION & BATCH API ====================
const ASPECT_LABELS = {
  color: 'Màu sắc',
  material: 'Chất liệu',
  size_fit: 'Kích cỡ / Form',
  design: 'Kiểu dáng / Mẫu mã',
  defect: 'Lỗi gia công / Hỏng',
};

const SPAM_COIN_PATTERNS = [
  /nhận\s*xu|lấy\s*xu|kiếm\s*xu|cày\s*xu|xin\s*xu|đổi\s*xu/iu,
  /(hình\s*ảnh|video|clip|ảnh)\s*(chỉ\s*)?(mang\s*tính\s*chất|để)\s*(minh\s*họa|nhận\s*xu|lấy\s*xu|tượng\s*trưng)/iu,
  /đánh\s*giá\s*(để\s*)?(nhận|lấy)\s*xu|viết\s*cho\s*đủ|cho\s*đủ\s*(ký\s*tự|chữ|từ)/iu,
  /nam\s*mô|a\s*di\s*đà\s*phật|mô\s*phật|công\s*đức\s*vô\s*lượng|thí\s*chủ|bồ\s*tát/iu,
  /mượn\s*ảnh|ảnh\s*không\s*liên\s*quan|video\s*không\s*liên\s*quan/iu,
  /^(.)\1{4,}$/iu,
  /^[\d\s\W_]+$/u,
];

const DELIVERY_ONLY_PATTERN =
  /(shipper|giao\s*hàng\s*(quá\s*)?(chậm|lâu|trễ)|vận\s*chuyển\s*(chậm|lâu)|đợi\s*(quá\s*)?lâu|ship\s*(chậm|lâu)|bưu\s*tá|đơn\s*vị\s*vận\s*chuyển)/iu;

const REV_BAD_CUES = [
  'quá mỏng', 'mỏng tang', 'mỏng dính', 'hơi mỏng', 'mỏng', 'nóng bí', 'nóng', 'ngắn ngủng', 'ngắn cũn',
  'tay áo ngắn', 'tay ngắn', 'ngắn', 'chật ních', 'chật', 'rộng quá', 'cổ áo to', 'cổ to', 'khác ảnh',
  'khác hình', 'khác hoàn toàn', 'khác xa', 'không giống', 'ko giống', 'sai mẫu', 'sai màu', 'gửi áo kia',
  'giao nhầm', 'giao sai', 'vỡ', 'rách', 'bung chỉ', 'lộ chỉ', 'tuột chỉ', 'sứt chỉ', 'rút chỉ', 'chỉ thừa',
  'đường may cẩu thả', 'lem keo', 'keo lem', 'bong tróc', 'nhăn nhúm', 'thô cứng', 'cứng đơ', 'lỗi',
  'bị hỏng', 'hư hỏng', 'hỏng khóa', 'hỏng đế', 'hỏng rồi', 'hỏng mất', 'khác nhau', 'lệch nhau',
  'cọc cạch', 'không đều', 'không khớp', 'sần sùi', 'nùi giẻ', 'kém chất lượng', 'thất vọng', 'chả ra sao',
  'không ra gì', 'tệ', 'không co giãn', 'bạc màu', 'phai màu', 'xù lông', 'không đúng', 'ko đúng',
  'nhạt hơn', 'đậm hơn', 'khác màu', 'xuyên thấu', 'xuyên nắng', 'bé', 'nhỏ hơn', 'form nhỏ', 'hơi nhỏ',
  'đau chân', 'trơn trượt', 'mùi hắc', 'mờ nhạt', 'chán ghê', 'kỳ cục', 'lệch', 'bị bẩn', 'dơ', 'ố vàng',
];

const REV_OK_CUES = [
  'đúng mô tả', 'đúng màu', 'đúng size', 'chuẩn size', 'đúng mẫu', 'đúng ảnh', 'hài lòng', 'đẹp xỉu',
  'rất đẹp', 'đẹp', 'cute', 'dễ thương', 'xinh xắn', 'xinh', 'xịn sò', 'xịn', 'ưng ý', 'ưng lắm', 'ưng',
  'mềm mại', 'mềm mịn', 'dày dặn', 'mát mịn', 'mát', 'siêu nhẹ', 'nhẹ', 'êm chân', 'êm', 'chất lượng tốt',
  'chất lượng', 'vừa chân', 'vừa in', 'đáng mua', 'đáng tiền', 'giống ảnh', 'giống hình', 'y hình',
  'tuyệt vời', 'vừa vặn', 'thoải mái', 'chuẩn form', 'chắc chắn', 'cẩn thận', 'tạm ổn', 'ok',
];

const DOMAIN_CUES = [
  'áo', 'quần', 'váy', 'đầm', 'giày', 'dép', 'túi', 'mũ', 'nón', 'khăn', 'tất', 'vớ', 'kính', 'đồng hồ',
  'hoodie', 'sweater', 'jacket', 'bomber', 'jean', 'kaki', 'sơ mi', 'polo', 'croptop', 'sneaker', 'sandal',
  'vải', 'chất', 'chất liệu', 'cotton', 'nỉ', 'dù', 'lụa', 'voan', 'len', 'da', 'nhựa', 'đế', 'keo',
  'màu', 'đen', 'trắng', 'xanh', 'đỏ', 'vàng', 'nâu', 'kem', 'be', 'xám', 'hồng', 'tím', 'size', 'sz',
  'form', 'phom', 'dáng', 'rộng', 'chật', 'ngắn', 'dài', 'mặc', 'đi', 'đeo', 'mang', 'chỉ', 'đường may',
  'mô tả', 'quảng cáo', 'shop', 'hàng', 'sản phẩm', 'sp', 'mua', 'đặt', 'tiền', 'giá', 'giao', 'ship',
];

function escRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchWholePhrase(text, phrase) {
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escRegex(phrase)}(?=$|[^\\p{L}\\p{N}])`, 'iu');
  return re.test(String(text || ''));
}

function assessSpamServer(adText, rvText) {
  const raw = String(rvText || '').trim();
  if (!raw) return { isSpam: true, tag: 'Trống', reason: 'Bình luận trống.' };
  for (const re of SPAM_COIN_PATTERNS) {
    if (re.test(raw)) {
      return { isSpam: true, tag: 'Spam / Nhận xu', reason: 'Phát hiện mẫu câu nhận xu, kinh kệ hoặc chuỗi vô nghĩa.' };
    }
  }
  const words = raw.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  if (words.length < 2 && !DOMAIN_CUES.some((k) => matchWholePhrase(raw, k))) {
    return { isSpam: true, tag: 'Quá ngắn', reason: 'Bình luận quá ngắn và không chứa đánh giá sản phẩm.' };
  }
  const uniq = new Set(words.map((w) => w.toLowerCase()));
  if (words.length >= 6 && uniq.size / words.length < 0.32) {
    return { isSpam: true, tag: 'Spam lặp từ', reason: 'Lặp từ bất thường (nghi ngờ spam nhận xu).' };
  }
  const hasCue =
    DOMAIN_CUES.some((k) => matchWholePhrase(raw, k)) ||
    REV_BAD_CUES.some((k) => matchWholePhrase(raw, k)) ||
    REV_OK_CUES.some((k) => matchWholePhrase(raw, k));
  if (!hasCue && !String(adText || '').toLowerCase().split(/[^\p{L}\p{N}]+/u).some((w) => w.length >= 3 && matchWholePhrase(raw, w))) {
    return { isSpam: true, tag: 'Ngoài lề', reason: 'Không đề cập đặc điểm hay trải nghiệm sản phẩm.' };
  }
  return { isSpam: false, tag: 'Hợp lệ', reason: '' };
}

function analyzeReviewHeuristic(adText, rv) {
  const comment = String(rv.comment || '').trim();
  const variant = String(rv.variant || '').trim();
  const rating = rv.rating != null && !Number.isNaN(Number(rv.rating)) ? Number(rv.rating) : 5;
  const spam = assessSpamServer(`${adText} ${variant}`, comment);
  if (spam.isSpam) {
    return {
      comment,
      variant,
      rating,
      review_image_url: rv.review_image_url || '',
      isSpam: true,
      spamTag: spam.tag,
      isDeliveryOnly: false,
      isBad: false,
      prob_overall: 0,
      prob_textual: 0,
      prob_visual: 0,
      aspects: [],
      bad_cues: [],
      ok_cues: [],
      source: 'Spam Gate',
    };
  }

  const badMatches = REV_BAD_CUES.filter((k) => matchWholePhrase(comment, k));
  const okMatches = REV_OK_CUES.filter((k) => matchWholePhrase(comment, k));
  const badUnique = badMatches.filter((k) => !badMatches.some((o) => o !== k && o.includes(k)));
  const okUnique = okMatches.filter((k) => !okMatches.some((o) => o !== k && o.includes(k)));

  const hasDeliveryComplaint = DELIVERY_ONLY_PATTERN.test(comment);
  const isDeliveryOnly = hasDeliveryComplaint && badUnique.length === 0;

  let pTx = isDeliveryOnly
    ? 0.08
    : Math.max(0.05, Math.min(0.96, 0.14 + badUnique.length * 0.24 - okUnique.length * 0.11));

  const low = comment.toLowerCase();
  const aspects = [];
  if (!isDeliveryOnly && pTx >= 0.42) {
    if (/(màu|nhạt hơn|đậm hơn|khác màu|sai màu|phai màu|bạc màu)/.test(low)) aspects.push('color');
    if (/(vải|mỏng|nóng|co giãn|sần|xù|nhăn|thô cứng|xuyên thấu|xuyên nắng)/.test(low)) aspects.push('material');
    if (/(ngắn|chật|rộng quá|bé|nhỏ hơn|hơi nhỏ|form nhỏ|size|form|cổ áo to|cổ to|tay áo)/.test(low)) aspects.push('size_fit');
    if (/(mẫu|kiểu|khác ảnh|khác hình|khác nhau|lệch nhau|cọc cạch|gửi áo kia|giao sai|giao nhầm|không giống|ko giống)/.test(low))
      aspects.push('design');
    if (/(rách|vỡ|lỗi|chỉ thừa|bung chỉ|lộ chỉ|tuột chỉ|sứt chỉ|lem keo|bong tróc|bị hỏng|hư hỏng|hỏng|bẩn|dơ|ố vàng)/.test(low))
      aspects.push('defect');
  }

  const isBad = pTx >= 0.5;
  return {
    comment,
    variant,
    rating,
    review_image_url: rv.review_image_url || '',
    isSpam: false,
    spamTag: '',
    isDeliveryOnly,
    isBad,
    prob_overall: Number(pTx.toFixed(4)),
    prob_textual: Number(pTx.toFixed(4)),
    prob_visual: 0,
    aspects,
    bad_cues: badUnique,
    ok_cues: okUnique,
    hidden_4_5_star: isBad && rating >= 4,
    source: 'Local Fast Analyzer',
  };
}

function aggregateBatchAdvisory(productName, shopRating, analyzedList) {
  const total = analyzedList.length;
  const spamRevs = analyzedList.filter((r) => r.isSpam);
  const delivRevs = analyzedList.filter((r) => !r.isSpam && r.isDeliveryOnly);
  const validRevs = analyzedList.filter((r) => !r.isSpam);
  const validN = validRevs.length;

  const avgStar =
    shopRating != null && !Number.isNaN(Number(shopRating))
      ? Number(shopRating)
      : validN
      ? Number((validRevs.reduce((s, r) => s + (Number(r.rating) || 5), 0) / validN).toFixed(1))
      : 5.0;

  if (!validN) {
    return {
      product_name: productName,
      shop_rating: avgStar,
      total,
      valid_count: 0,
      spam_count: spamRevs.length,
      delivery_only_count: 0,
      bad_count: 0,
      ok_count: 0,
      hidden_4_5_star_count: 0,
      trust_score: 50,
      tier: 'warn',
      verdict_label: 'CHƯA ĐỦ ĐÁNH GIÁ HỢP LỆ',
      sample_confidence: 'low',
      summary: 'Chưa có bình luận hợp lệ (các bình luận đã đọc đều là spam/nhận xu hoặc trống).',
      aspect_stats: Object.keys(ASPECT_LABELS).map((k) => ({ key: k, label: ASPECT_LABELS[k], count: 0, pct: 0 })),
      advices: [
        {
          level: 'warn',
          icon: '🛡️',
          title: 'Cần thêm đánh giá thực tế',
          detail: 'Hãy cuộn xuống mục Đánh giá (hoặc lọc đánh giá có hình ảnh) rồi bấm kiểm định lại.',
        },
      ],
      reviews: analyzedList,
    };
  }

  const badRevs = validRevs.filter((r) => r.isBad);
  const okRevs = validRevs.filter((r) => !r.isBad);
  const hiddenRevs = badRevs.filter((r) => (Number(r.rating) || 5) >= 4);
  const badRate = badRevs.length / validN;
  const avgProbBad = validRevs.reduce((s, r) => s + Number(r.prob_overall || 0), 0) / validN;
  const riskScore = 0.55 * avgProbBad + 0.45 * badRate;
  const trustScore = Math.max(5, Math.min(99, Math.round((1 - riskScore) * 100)));

  let tier = 'ok';
  let verdictLabel = 'NÊN MUA — KHỚP QUẢNG CÁO';
  if (trustScore < 55 || badRate >= 0.4) {
    tier = 'bad';
    verdictLabel = 'RỦI RO CAO — CÂN NHẮC KỸ';
  } else if (trustScore < 78 || badRate >= 0.18) {
    tier = 'warn';
    verdictLabel = 'CÂN NHẮC — CÓ LƯU Ý CẦN ĐỌC';
  }

  const aspectStats = Object.keys(ASPECT_LABELS)
    .map((k) => {
      const hitRevs = validRevs.filter((r) => Array.isArray(r.aspects) && r.aspects.includes(k));
      return { key: k, label: ASPECT_LABELS[k], count: hitRevs.length, pct: Number((hitRevs.length / validN).toFixed(3)) };
    })
    .sort((a, b) => b.count - a.count);

  const advices = [];
  const byKey = Object.fromEntries(aspectStats.map((x) => [x.key, x]));

  if (byKey.size_fit.count > 0) {
    const txt = validRevs.filter((r) => r.aspects.includes('size_fit')).map((r) => r.comment.toLowerCase()).join(' ');
    const small = /bé|nhỏ|chật|ngắn|form nhỏ|tăng size|xl/.test(txt);
    advices.push({
      level: byKey.size_fit.pct >= 0.25 ? 'bad' : 'warn',
      icon: '📏',
      title: `Lưu ý Form/Size (${byKey.size_fit.count}/${validN} khách)`,
      detail: small
        ? 'Nhiều khách phản ánh form nhỏ/ngắn hơn mô tả. Nên đặt tăng 1 size hoặc hỏi shop số đo thực tế.'
        : 'Có phản ánh form/size chưa chuẩn bảng size. Nên nhắn chiều cao/cân nặng nhờ shop tư vấn.',
    });
  }
  if (byKey.material.count > 0) {
    advices.push({
      level: byKey.material.pct >= 0.25 ? 'bad' : 'warn',
      icon: '🧵',
      title: `Cảnh báo Chất liệu (${byKey.material.count}/${validN} khách)`,
      detail: 'Khách phản ánh vải thực tế mỏng/nóng hoặc kém hơn cam kết quảng cáo.',
    });
  }
  if (byKey.color.count > 0) {
    advices.push({
      level: byKey.color.pct >= 0.25 ? 'bad' : 'warn',
      icon: '🎨',
      title: `Lưu ý Màu sắc (${byKey.color.count}/${validN} khách)`,
      detail: 'Màu ngoài thực tế có độ lệch so với ảnh mẫu. Hãy xem kỹ ảnh khách chụp trước khi chọn màu.',
    });
  }
  if (byKey.design.count > 0) {
    advices.push({
      level: byKey.design.pct >= 0.2 ? 'bad' : 'warn',
      icon: '👗',
      title: `Cảnh báo Kiểu dáng / Giao sai mẫu (${byKey.design.count}/${validN} khách)`,
      detail: 'Có trường hợp khác mẫu hoặc giao nhầm phân loại. Nên quay video khi mở kiện hàng.',
    });
  }
  if (byKey.defect.count > 0) {
    advices.push({
      level: byKey.defect.pct >= 0.2 ? 'bad' : 'warn',
      icon: '🔧',
      title: `Lưu ý Lỗi đường may/gia công (${byKey.defect.count}/${validN} khách)`,
      detail: 'Ghi nhận chỉ thừa/bung chỉ hoặc lỗi hoàn thiện. Kiểm tra kỹ trước khi bấm Đã nhận hàng.',
    });
  }
  if (hiddenRevs.length > 0) {
    advices.push({
      level: 'warn',
      icon: '⭐',
      title: `Phát hiện ${hiddenRevs.length} đánh giá 4–5★ nhưng chê ngầm`,
      detail: `Điểm sao hiển thị (${avgStar}★) cao hơn thực tế vì một số khách vẫn chấm 4–5 sao nhưng phản ánh hàng lệch mô tả.`,
    });
  }
  if (delivRevs.length > 0) {
    advices.push({
      level: 'ok',
      icon: '🚚',
      title: `Đã tách riêng ${delivRevs.length} phàn nàn chỉ về vận chuyển`,
      detail: 'Không tính lỗi shipper giao chậm vào lỗi quảng cáo sai của sản phẩm.',
    });
  }
  if (spamRevs.length > 0) {
    advices.push({
      level: 'ok',
      icon: '🛡️',
      title: `Đã tự động loại ${spamRevs.length} bình luận Spam / Nhận xu`,
      detail: 'Giúp điểm tin cậy phản ánh đúng phản hồi thật của người mua.',
    });
  }

  const sampleConfidence = validN >= 5 ? 'high' : validN >= 3 ? 'medium' : 'low';
  const summary =
    tier === 'ok'
      ? `Trong ${validN} đánh giá hợp lệ, có ${okRevs.length}/${validN} khớp quảng cáo (Độ tin cậy ${trustScore}/100). Có thể yên tâm cân nhắc đặt mua.`
      : tier === 'warn'
      ? `Có ${badRevs.length}/${validN} đánh giá (${Math.round(badRate * 100)}%) phản ánh lệch quảng cáo dù điểm sao là ${avgStar}★. Nên đọc kỹ lưu ý trước khi chốt đơn.`
      : `Cảnh báo: ${badRevs.length}/${validN} đánh giá (${Math.round(badRate * 100)}%) phản ánh sản phẩm không nhất quán với quảng cáo (Độ tin cậy chỉ ${trustScore}/100).`;

  return {
    product_name: productName,
    shop_rating: avgStar,
    total,
    valid_count: validN,
    spam_count: spamRevs.length,
    delivery_only_count: delivRevs.length,
    bad_count: badRevs.length,
    ok_count: okRevs.length,
    hidden_4_5_star_count: hiddenRevs.length,
    trust_score: trustScore,
    tier,
    verdict_label: verdictLabel,
    sample_confidence: sampleConfidence,
    summary,
    aspect_stats: aspectStats,
    advices,
    reviews: analyzedList,
  };
}

// ==================== HTTP UTILITIES ====================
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

function corsHeaders(extra = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    ...extra,
  };
}

function sendJson(res, status, obj) {
  res.writeHead(
    status,
    corsHeaders({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  );
  res.end(JSON.stringify(obj));
}

function readBody(req, maxBytes = 25 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > maxBytes) {
        req.destroy();
        reject(new Error('Payload quá lớn'));
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function csvEscape(val) {
  const s = val == null ? '' : String(val);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// ==================== HTTP SERVER ====================
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const p = decodeURIComponent(u.pathname);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }

  // Main Web App & Static Frontend Assets
  if (req.method === 'GET' && p === '/') {
    const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
    return;
  }

  if (req.method === 'GET' && (p === '/styles.css' || p === '/app.js')) {
    const filePath = path.join(__dirname, p.slice(1));
    if (!fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(filePath, 'utf8'));
    return;
  }

  // Local E-Commerce Product Page Simulator (for 100%-reliable Chrome Extension 1-Click Demo)
  if (req.method === 'GET' && (p === '/shop-preview' || p.startsWith('/shop-preview/'))) {
    const simPath = path.join(__dirname, 'shop_preview.html');
    if (!fs.existsSync(simPath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('shop_preview.html not found');
      return;
    }
    const html = fs.readFileSync(simPath, 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);
    return;
  }

  if (req.method === 'GET' && p === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      test_gold: testGold.length,
      products: uniqueProducts.size,
      shops: uniqueShops.size,
      inconsistent: testGold.filter((x) => x.gold_overall === 1).length,
      hidden_4_5_star: hidden45Count,
      delivery_only: deliveryOnlyCount,
      has_colab_export: Boolean(colabExport),
      model_name: colabExport?.meta?.model_name || null,
      has_images_dir: fs.existsSync(IMAGES_DIR),
    });
    return;
  }

  if (req.method === 'GET' && p === '/api/samples') {
    sendJson(res, 200, {
      samples: testGold,
      stats: {
        total: testGold.length,
        products: uniqueProducts.size,
        shops: uniqueShops.size,
        inconsistent: testGold.filter((x) => x.gold_overall === 1).length,
        hidden_4_5_star: hidden45Count,
        delivery_only: deliveryOnlyCount,
      },
      has_colab_export: Boolean(colabExport),
    });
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
    try {
      const raw = (await readBody(req, 60 * 1024 * 1024))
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
    return;
  }

  // ==================== MODERATION ENDPOINTS ====================
  if (req.method === 'GET' && p === '/api/moderation') {
    sendJson(res, 200, moderationStore);
    return;
  }

  if (req.method === 'POST' && p === '/api/moderation') {
    try {
      const body = JSON.parse(await readBody(req, 2 * 1024 * 1024));
      const targetType = body.target_type === 'shop' ? 'shop' : 'product';
      const targetId = String(body.target_id || '').trim();
      const action = String(body.action || '').trim();
      if (!targetId || !action) {
        return sendJson(res, 400, { error: 'Thiếu target_id hoặc action' });
      }
      const key = `${targetType}:${targetId}`;
      const record = {
        key,
        target_type: targetType,
        target_id: targetId,
        target_name: String(body.target_name || ''),
        shop_id: String(body.shop_id || ''),
        action,
        action_label: String(body.action_label || action),
        note: String(body.note || '').trim(),
        moderator: String(body.moderator || 'Kiểm duyệt viên #01'),
        trust_score: body.trust_score != null ? Number(body.trust_score) : null,
        bad_count: body.bad_count != null ? Number(body.bad_count) : null,
        updated_at: new Date().toISOString(),
      };
      moderationStore.decisions[key] = record;
      moderationStore.audit_log.unshift(record);
      moderationStore.audit_log = moderationStore.audit_log.slice(0, 300);
      saveModerationStore(moderationStore);
      sendJson(res, 200, { ok: true, record, store: moderationStore });
    } catch (e) {
      sendJson(res, 400, { error: 'Lỗi lưu quyết định kiểm duyệt: ' + e.message });
    }
    return;
  }

  if (req.method === 'DELETE' && p.startsWith('/api/moderation/')) {
    const key = p.slice('/api/moderation/'.length);
    if (moderationStore.decisions[key]) {
      delete moderationStore.decisions[key];
      saveModerationStore(moderationStore);
    }
    sendJson(res, 200, { ok: true, store: moderationStore });
    return;
  }

  if (req.method === 'GET' && p === '/api/moderation/export.csv') {
    const cols = ['updated_at', 'target_type', 'target_id', 'shop_id', 'target_name', 'action', 'action_label', 'trust_score', 'bad_count', 'moderator', 'note'];
    const rows = Object.values(moderationStore.decisions);
    const lines = [cols.join(',')];
    for (const r of rows) {
      lines.push(cols.map((c) => csvEscape(r[c])).join(','));
    }
    res.writeHead(
      200,
      corsHeaders({
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="bien_ban_kiem_duyet_xai.csv"',
        'Cache-Control': 'no-store',
      })
    );
    res.end('\uFEFF' + lines.join('\r\n'));
    return;
  }

  // ==================== LIVE COLAB GPU PROXY ====================
  if (req.method === 'POST' && p === '/api/live-health') {
    try {
      const { api_url } = JSON.parse(await readBody(req, 1024 * 1024));
      const base = String(api_url || '').trim().replace(/\/+$/, '');
      if (!/^https?:\/\//i.test(base)) return sendJson(res, 400, { error: 'URL API phải bắt đầu bằng http:// hoặc https://' });
      const r = await fetch(`${base}/health`, { signal: AbortSignal.timeout(10000) });
      const j = await r.json();
      sendJson(res, r.ok ? 200 : r.status, j);
    } catch (e) {
      sendJson(res, 502, { error: 'Không kết nối được Live API: ' + e.message });
    }
    return;
  }

  if (req.method === 'POST' && p === '/api/live-predict') {
    try {
      const body = JSON.parse(await readBody(req, 25 * 1024 * 1024));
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
      res.writeHead(r.status, corsHeaders({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }));
      res.end(txt);
    } catch (e) {
      sendJson(res, 502, { error: 'Lỗi gọi Live API: ' + e.message });
    }
    return;
  }

  // ==================== BATCH ANALYZE (FOR CHROME EXTENSION & BATCH SANDBOX) ====================
  if (req.method === 'POST' && p === '/api/analyze-batch') {
    try {
      const body = JSON.parse(await readBody(req, 25 * 1024 * 1024));
      const productName = String(body.product_name || body.ad_text || 'Sản phẩm đang kiểm định').trim();
      const adText = String(body.ad_text || productName).trim();
      const shopRating = body.shop_rating != null ? Number(body.shop_rating) : null;
      const liveBase = String(body.api_url || '').trim().replace(/\/+$/, '');
      const rawReviews = Array.isArray(body.reviews) ? body.reviews.slice(0, 60) : [];

      const analyzed = [];
      let usedLiveGpu = 0;

      for (const rv of rawReviews) {
        const baseRes = analyzeReviewHeuristic(adText, rv);
        // Optional Live GPU upgrade for valid reviews (capped to 10 reviews for fast response)
        if (liveBase && /^https?:\/\//i.test(liveBase) && !baseRes.isSpam && !baseRes.isDeliveryOnly && usedLiveGpu < 10) {
          try {
            const r = await fetch(`${liveBase}/predict`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                ad_text: adText,
                variant: baseRes.variant,
                review_text: baseRes.comment,
                ad_image_b64: rv.ad_image_b64 || '',
                rev_image_b64: rv.rev_image_b64 || '',
              }),
              signal: AbortSignal.timeout(18000),
            });
            if (r.ok) {
              const pred = await r.json();
              baseRes.isBad = pred.pred_label === 1;
              baseRes.prob_overall = Number(pred.prob_overall || baseRes.prob_overall);
              baseRes.prob_textual = Number(pred.prob_textual || baseRes.prob_textual);
              baseRes.prob_visual = Number(pred.prob_visual || 0);
              baseRes.aspects = Array.isArray(pred.pred_aspects) ? pred.pred_aspects : baseRes.aspects;
              baseRes.hidden_4_5_star = baseRes.isBad && baseRes.rating >= 4;
              baseRes.source = pred.model_name || 'Live GPU';
              usedLiveGpu++;
            }
          } catch {
            // Gracefully keep local fast analyzer result
          }
        }
        analyzed.push(baseRes);
      }

      const report = aggregateBatchAdvisory(productName, shopRating, analyzed);
      sendJson(res, 200, {
        ok: true,
        engine: usedLiveGpu > 0 ? `Live GPU (${usedLiveGpu} mẫu) + Local Gate` : 'Local Fast Analyzer (Spam Gate + Vietnamese Domain)',
        report,
      });
    } catch (e) {
      sendJson(res, 400, { error: 'Lỗi phân tích hàng loạt: ' + e.message });
    }
    return;
  }

  // ==================== STATIC IMAGES ====================
  if (req.method === 'GET' && p.startsWith('/images/')) {
    const rel = p.slice('/images/'.length);
    const full = path.resolve(IMAGES_DIR, rel);
    if (!full.startsWith(IMAGES_DIR) || !fs.existsSync(full)) {
      res.writeHead(404, corsHeaders());
      res.end('Image not found');
      return;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(
      200,
      corsHeaders({
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'public, max-age=3600',
      })
    );
    fs.createReadStream(full).pipe(res);
    return;
  }

  res.writeHead(404, corsHeaders());
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n🚀 Hệ thống Kiểm định Nhất quán & XAI running at: http://127.0.0.1:${PORT}`);
  console.log(`🛍️ Trang mô phỏng TMĐT cho Chrome Extension:      http://127.0.0.1:${PORT}/shop-preview\n`);
});
