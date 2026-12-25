/* ==================== CONSTANTS & DOMAIN DICTIONARIES ==================== */
const ASPECT_META = {
  color: { icon: '🎨', label: 'Màu sắc' },
  material: { icon: '🧵', label: 'Chất liệu' },
  size_fit: { icon: '📏', label: 'Kích cỡ / Form' },
  design: { icon: '👗', label: 'Kiểu dáng / Mẫu mã' },
  defect: { icon: '🔧', label: 'Lỗi gia công / Hỏng' },
};

const MOD_ACTIONS = {
  warn_shop: { label: '⚠️ Gửi cảnh báo Shop', cls: 'sel-warn', badgeBg: '#fef3c7', badgeCol: '#92400e' },
  request_edit: { label: '🖼️ Yêu cầu sửa ảnh/mô tả', cls: 'sel-edit', badgeBg: '#dbeafe', badgeCol: '#1e40af' },
  hide_product: { label: '🚫 Tạm ẩn sản phẩm', cls: 'sel-hide', badgeBg: '#fee2e2', badgeCol: '#991b1b' },
  dismiss_delivery: { label: '✅ Hợp lệ / Lỗi vận chuyển', cls: 'sel-ok', badgeBg: '#dcfce7', badgeCol: '#166534' },
};

const AD_CLAIM_CUES = [
  'dày dặn', 'cotton', '100%', 'co giãn 4 chiều', 'co giãn', 'cao cấp', 'mềm mại', 'mềm mịn', 'siêu mát', 'siêu nhẹ',
  'chống trơn trượt', 'chống trơn', 'chống trượt', 'chống nắng', 'chống nước', 'chống thấm', 'không nhăn', 'không xù',
  'nhựa siêu nhẹ', 'nhựa dẻo', 'nhựa', 'cao su non', 'đế êm', 'đế mềm', 'đế cao', 'êm chân', 'thoáng khí',
  'linen', 'nỉ bông', 'vải dù', 'kaki', 'lụa', 'voan', 'jean', 'len', 'da pu', 'da bò', 'da mềm', '2 lớp', 'chính hãng',
  'form rộng', 'dáng rộng', 'dáng dài', 'ôm dáng', 'tôn dáng', 'chuẩn form', 'đứng form', 'unisex', 'oversize',
  'cổ tim', 'cổ cao', 'cổ tròn', 'tay dài', 'tay ngắn', 'ống rộng', 'lưng cao',
  'hình cá', 'thêu họa tiết', 'họa tiết', 'logo in nổi', 'in nổi', 'logo', 'thêu', 'trơn', 'có nón',
  'dép', 'giày', 'cao gót', 'quai ngang', 'đế', 'sneaker', 'sandal', 'hoodie', 'bomber',
  'áo khoác', 'áo thun', 'áo sơ mi', 'áo polo', 'quần jean', 'quần tây', 'váy', 'đầm', 'túi xách', 'balo',
  'màu kem', 'màu đen', 'màu trắng', 'màu nâu', 'màu xanh', 'màu be', 'màu xám', 'màu hồng', 'đen', 'trắng', 'kem', 'nâu',
];

const REV_BAD_CUES = [
  'quá mỏng', 'mỏng tang', 'mỏng dính', 'hơi mỏng', 'mỏng', 'nóng bí', 'nóng', 'ngắn ngủng', 'ngắn cũn', 'tay áo ngắn',
  'tay ngắn', 'ngắn', 'chật ních', 'chật', 'rộng quá', 'cổ áo to', 'cổ to', 'khác ảnh', 'khác hình', 'khác hoàn toàn',
  'khác xa', 'không giống', 'ko giống', 'sai mẫu', 'sai màu', 'gửi áo kia', 'giao nhầm', 'giao sai', 'vỡ', 'rách',
  'bung chỉ', 'lộ chỉ', 'tuột chỉ', 'sứt chỉ', 'rút chỉ', 'chỉ thừa', 'đường may cẩu thả', 'lem keo', 'keo lem',
  'bong tróc', 'nhăn nhúm', 'thô cứng', 'cứng đơ', 'lỗi', 'bị hỏng', 'hư hỏng', 'hỏng khóa', 'hỏng đế', 'hỏng rồi', 'hỏng mất',
  'khác nhau', 'lệch nhau', 'cọc cạch', 'không đều', 'không khớp', 'sần sùi', 'nùi giẻ', 'kém chất lượng',
  'thất vọng', 'chả ra sao', 'không ra gì', 'tệ', 'không co giãn', 'bạc màu', 'phai màu', 'xù lông',
  'không đúng', 'ko đúng', 'nhạt hơn', 'đậm hơn', 'khác màu', 'xuyên thấu', 'xuyên nắng', 'bé', 'nhỏ hơn', 'form nhỏ', 'hơi nhỏ',
  'đau chân', 'trơn trượt', 'mùi hắc', 'mờ nhạt', 'chán ghê', 'kỳ cục', 'lệch', 'bị bẩn', 'dơ', 'ố vàng',
];

const REV_OK_CUES = [
  'đúng mô tả', 'đúng màu', 'đúng size', 'chuẩn size', 'đúng mẫu', 'đúng ảnh', 'hài lòng', 'đẹp xỉu', 'rất đẹp', 'đẹp',
  'cute', 'dễ thương', 'xinh xắn', 'xinh', 'xịn sò', 'xịn', 'ưng ý', 'ưng lắm', 'ưng', 'mềm mại', 'mềm mịn',
  'dày dặn', 'mát mịn', 'mát', 'siêu nhẹ', 'nhẹ', 'êm chân', 'êm', 'chất lượng tốt', 'chất lượng', 'vừa chân', 'vừa in',
  'đáng mua', 'đáng tiền', 'giống ảnh', 'giống hình', 'y hình', 'tuyệt vời', 'vừa vặn', 'thoải mái', 'chuẩn form',
  'chắc chắn', 'cẩn thận', 'tạm ổn', 'ok',
];

const CONFLICT_PAIRS = [
  { ad: ['dày dặn', 'nỉ bông', 'cao cấp', 'cotton', '2 lớp', 'vải dù'], rev: ['mỏng tang', 'mỏng dính', 'quá mỏng', 'hơi mỏng', 'mỏng', 'sần sùi', 'nùi giẻ', 'xù lông', 'kém chất lượng', 'xuyên thấu', 'xuyên nắng'], aspect: 'Chất liệu', key: 'material' },
  { ad: ['siêu mát', 'mát', 'thoáng', 'cotton', 'mềm mịn', 'lụa'], rev: ['nóng bí', 'nóng', 'bí', 'thô cứng', 'nhăn nhúm'], aspect: 'Chất liệu', key: 'material' },
  { ad: ['form rộng', 'dáng rộng', 'chuẩn form', 'oversize', 'đứng form', 'size l', 'size xl'], rev: ['ngắn ngủng', 'ngắn cũn', 'tay áo ngắn', 'ngắn', 'chật ních', 'chật', 'bé', 'nhỏ hơn', 'hơi nhỏ', 'form nhỏ', 'cổ áo to', 'cổ to'], aspect: 'Kích cỡ / Form', key: 'size_fit' },
  { ad: ['cổ tim', 'logo', 'thêu', 'in nổi', 'chính hãng', 'cao cấp'], rev: ['sai mẫu', 'gửi áo kia', 'giao sai', 'giao nhầm', 'khác ảnh', 'khác hình', 'không giống', 'ko giống', 'bong tróc', 'mờ nhạt'], aspect: 'Kiểu dáng / Mẫu mã', key: 'design' },
  { ad: ['màu kem', 'màu đen', 'màu trắng', 'màu nâu', 'màu xanh', 'màu be', 'đen', 'trắng', 'kem', 'nâu'], rev: ['sai màu', 'khác màu', 'nhạt hơn', 'đậm hơn', 'phai màu', 'bạc màu'], aspect: 'Màu sắc', key: 'color' },
  { ad: ['cao cấp', 'thêu', 'dày dặn', 'chính hãng', 'hoodie', 'áo khoác', 'giày', 'dép'], rev: ['bung chỉ', 'lộ chỉ', 'tuột chỉ', 'sứt chỉ', 'chỉ thừa', 'rách', 'vỡ', 'lem keo', 'lỗi', 'hỏng', 'bị bẩn'], aspect: 'Lỗi gia công / Hỏng', key: 'defect' },
];

const AD_NOISE_WORDS = new Set([
  '|', '-', '/', ':', ';', '.', ',', '(', ')', '[', ']', '!', '?',
  'phân', 'loại', 'khách', 'chọn', 'mô', 'tả', 'ảnh', 'sp', 'chữ', 'trên',
  'từ', 'của', 'cho', 'với', 'và', 'là', 'có', 'được', 'giao', 'hàng',
  'hỏa', 'tốc', 'gửi', 'chụp', 'thật', 'ngày', 'trả', 'mua', 'bán', 'shop',
  'các', 'những', 'cái', 'chiếc', 'này', 'kia', 'đó', 'thì', 'mà', 'ở', 'trong',
]);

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

const FASHION_DOMAIN_CUES = [
  'áo', 'quần', 'váy', 'đầm', 'giày', 'dép', 'túi', 'mũ', 'nón', 'khăn', 'tất', 'vớ', 'kính', 'thắt lưng', 'đồng hồ',
  'hoodie', 'sweater', 'jacket', 'bomber', 'jean', 'kaki', 'sơ mi', 'polo', 'croptop', 'cardigan', 'blazer', 'sneaker',
  'vải', 'chất', 'chất liệu', 'cotton', 'nỉ', 'dù', 'lụa', 'voan', 'len', 'da', 'nhựa', 'đế', 'keo',
  'màu', 'đen', 'trắng', 'xanh', 'đỏ', 'vàng', 'nâu', 'kem', 'be', 'xám', 'hồng', 'tím', 'nhạt', 'đậm',
  'size', 'sz', 'form', 'phom', 'dáng', 'rộng', 'chật', 'ngắn', 'dài', 'bé', 'nhỏ', 'to', 'vừa', 'mặc', 'đi', 'đeo', 'mang',
  'mỏng', 'dày', 'mát', 'nóng', 'bí', 'mềm', 'mịn', 'cứng', 'thô', 'co giãn', 'nhăn', 'xù', 'phai', 'bạc', 'mùi',
  'chỉ', 'đường may', 'may', 'khóa', 'cúc', 'nút', 'cổ', 'tay', 'ống', 'thêu', 'in', 'hình', 'logo', 'họa tiết',
  'rách', 'vỡ', 'lỗi', 'hỏng', 'bung', 'lộ', 'tuột', 'sứt', 'lệch', 'bong', 'mờ',
  'đẹp', 'xấu', 'tệ', 'ổn', 'ok', 'tốt', 'ưng', 'hài lòng', 'thất vọng', 'chán', 'đáng', 'chả ra sao', 'không ra gì',
  'mô tả', 'quảng cáo', 'giống ảnh', 'khác ảnh', 'khác hình', 'sai mẫu', 'đúng mẫu', 'giao', 'gửi', 'đóng gói',
  'shop', 'hàng', 'sản phẩm', 'sp', 'mua', 'đặt', 'tiền', 'giá', 'rẻ', 'đắt', 'chính hãng', 'sao', 'chất lượng', 'ship',
];

const PUNCT_ONLY_JS = /^[\W_]+$/u;
const TEMPLATE_TOKEN_JS = /^\[?[A-Za-z]*(ThoiTrang|GiayDep|PhuKien|DongHo)[A-Za-z]*\]?$/i;

/* ==================== APPLICATION STATE ==================== */
const state = {
  role: localStorage.getItem('inconsistency_ui_role') || 'buyer',
  expertSubtab: 'inspector',

  samples: [],
  filtered: [],
  filter: 'all',
  query: '',
  inspectorLimit: 60,
  currentId: null,
  currentDetail: null,
  selectedAdImg: '',

  opacity: 0.48,
  showBBox: true,
  enableLoupe: true,
  zoomFactor: 2.5,
  visualLayerMode: 'hybrid', // 'model' | 'hybrid' | 'pixel'

  colab: null,
  liveApiUrl: localStorage.getItem('inconsistency_live_api_url') || '',
  liveApiInfo: null,

  // Buyer (Role 1)
  products: [],
  buyerFilter: 'all',
  buyerQuery: '',
  currentBuyerProdKey: null,
  buyerVariant: 'ALL',

  // Moderator (Role 2)
  shops: [],
  moderation: { decisions: {}, audit_log: [] },
  modView: 'shops', // 'shops' | 'products'
  modFilter: 'all',
  modQuery: '',
  currentModKey: null,
  modDraftAction: 'warn_shop',

  // Sandbox (Role 3)
  sbMode: 'single', // 'single' | 'batch'
  sbAdDataUrl: '',
  sbRevDataUrl: '',
  lastPasteTarget: 'rev',
  lastSandboxResult: null,
  sbBatch: [],
};

/* ==================== CORE UTILITIES ==================== */
function toast(msg, ms = 4200) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(el._t);
  el._t = setTimeout(() => (el.style.display = 'none'), ms);
}

function sanitizePythonJson(raw) {
  return String(raw || '')
    .replace(/^\uFEFF/, '')
    .replace(/:\s*-?Infinity\b/g, ': 0')
    .replace(/:\s*NaN\b/g, ': 0')
    .replace(/([\[,]\s*)-?Infinity\b/g, '$10')
    .replace(/([\[,]\s*)NaN\b/g, '$10');
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pctStr(v) {
  return `${(Number(v || 0) * 100).toFixed(1)}%`;
}

function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso).slice(0, 10);
  return d.toLocaleDateString('vi-VN');
}

function getThresholds() {
  const th = state.colab?.meta?.thresholds || {};
  return {
    overall: Number(th.overall ?? 0.5),
    textual: Number(th.textual ?? 0.5),
    visual: Number(th.visual ?? 0.5),
  };
}

function escRegex(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchWholePhrase(text, phrase) {
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escRegex(phrase)}(?=$|[^\\p{L}\\p{N}])`, 'iu');
  return re.test(String(text || ''));
}

function findAllWholePhraseRanges(text, phrase) {
  const ranges = [];
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])(${escRegex(phrase)})(?=$|[^\\p{L}\\p{N}])`, 'giu');
  let m;
  while ((m = re.exec(text)) !== null) {
    const start = m.index + m[1].length;
    ranges.push([start, start + m[2].length]);
  }
  return ranges;
}

function findConflictPairs(adText, revText) {
  const pairs = [];
  for (const rule of CONFLICT_PAIRS) {
    const hitAd = rule.ad.find((k) => matchWholePhrase(adText, k));
    const hitRev = rule.rev.find((k) => matchWholePhrase(revText, k));
    if (hitAd && hitRev) pairs.push({ aspect: rule.aspect, key: rule.key, ad: hitAd, rev: hitRev });
  }
  return pairs;
}

function assessReviewQuality(adText, rvText) {
  const raw = String(rvText || '').trim();
  if (!raw) return { isSpam: true, alphaTxt: 0, tag: 'Trống', reason: 'Chưa nhập bình luận khách hàng.' };
  for (const re of SPAM_COIN_PATTERNS) {
    if (re.test(raw)) {
      return {
        isSpam: true,
        alphaTxt: 0,
        tag: 'Spam / Nhận xu',
        reason: 'Phát hiện mẫu câu nhận xu, kinh kệ hoặc chuỗi ký tự vô nghĩa không phản ánh chất lượng sản phẩm.',
      };
    }
  }
  const words = raw.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w));
  if (words.length < 2 && !FASHION_DOMAIN_CUES.some((k) => matchWholePhrase(raw, k))) {
    return { isSpam: true, alphaTxt: 0, tag: 'Quá ngắn', reason: 'Bình luận quá ngắn và không chứa thông tin đánh giá sản phẩm.' };
  }
  const uniq = new Set(words.map((w) => w.toLowerCase()));
  if (words.length >= 6 && uniq.size / words.length < 0.32) {
    return { isSpam: true, alphaTxt: 0, tag: 'Spam lặp từ', reason: 'Bình luận lặp lại cùng một cụm từ bất thường.' };
  }
  const hasDomainCue =
    FASHION_DOMAIN_CUES.some((k) => matchWholePhrase(raw, k)) ||
    REV_BAD_CUES.some((k) => matchWholePhrase(raw, k)) ||
    REV_OK_CUES.some((k) => matchWholePhrase(raw, k));
  const adWords = String(adText || '')
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 3 && !AD_NOISE_WORDS.has(w));
  const sharesAdTerm = adWords.some((w) => matchWholePhrase(raw, w));
  if (!hasDomainCue && !sharesAdTerm) {
    return { isSpam: true, alphaTxt: 0, tag: 'Ngoài lề', reason: 'Bình luận không nhắc đến đặc điểm hay trải nghiệm sản phẩm.' };
  }
  return { isSpam: false, alphaTxt: 1, tag: 'Hợp lệ', reason: '' };
}

/* ==================== KNOWLEDGE GRAPH SVG (FASHION KG) ==================== */
function buildKnowledgeGraphSvg({ shopId, productName, adClaims, observedAttrs, aspects, isBad, isDeliveryOnly, reviewLabel }) {
  const shortProd = String(productName || 'Sản phẩm').slice(0, 34) + (String(productName || '').length > 34 ? '…' : '');
  const claims = (adClaims && adClaims.length ? adClaims : ['Cam kết tên & ảnh mẫu']).slice(0, 3);
  const obs = (observedAttrs && observedAttrs.length ? observedAttrs : [isBad ? 'Phản ánh không khớp' : 'Phản hồi khớp mô tả']).slice(0, 3);
  const aspList = (aspects && aspects.length ? aspects : []).slice(0, 4);

  const relColor = isDeliveryOnly ? '#0284c7' : isBad ? '#dc2626' : '#16a34a';
  const relText = isDeliveryOnly ? 'DELIVERY_ONLY' : isBad ? 'CONTRADICTS' : 'CONFIRMS';

  const claimNodes = claims
    .map((c, i) => {
      const y = 44 + i * 54;
      const txt = String(c).slice(0, 24);
      return `
        <line x1="252" y1="98" x2="314" y2="${y + 18}" stroke="#ea580c" stroke-width="1.8" marker-end="url(#arr-orange)" />
        <text x="278" y="${y + 12}" font-size="9.5" font-weight="700" fill="#c2410c">CLAIMS</text>
        <rect x="316" y="${y}" width="146" height="36" rx="9" fill="#ffedd5" stroke="#fb923c" stroke-width="1.5" />
        <text x="389" y="${y + 22}" text-anchor="middle" font-size="11.2" font-weight="700" fill="#9a3412">${esc(txt)}</text>
      `;
    })
    .join('');

  const obsNodes = obs
    .map((o, i) => {
      const y = 44 + i * 54;
      const txt = String(o).slice(0, 24);
      const fill = isDeliveryOnly ? '#e0f2fe' : isBad ? '#fee2e2' : '#dcfce7';
      const stroke = isDeliveryOnly ? '#38bdf8' : isBad ? '#f87171' : '#4ade80';
      const col = isDeliveryOnly ? '#0369a1' : isBad ? '#991b1b' : '#166534';
      const targetClaimY = 44 + Math.min(i, claims.length - 1) * 54 + 18;
      return `
        <line x1="566" y1="${y + 18}" x2="466" y2="${targetClaimY}" stroke="${relColor}" stroke-width="2" stroke-dasharray="${isBad ? '5,3' : ''}" marker-end="url(#arr-rel)" />
        ${i === 0 ? `<text x="515" y="${Math.min(y, targetClaimY) + 6}" text-anchor="middle" font-size="9.5" font-weight="800" fill="${relColor}">${relText}</text>` : ''}
        <rect x="568" y="${y}" width="152" height="36" rx="9" fill="${fill}" stroke="${stroke}" stroke-width="1.5" />
        <text x="644" y="${y + 22}" text-anchor="middle" font-size="11.2" font-weight="700" fill="${col}">${esc(txt)}</text>
        <line x1="774" y1="98" x2="722" y2="${y + 18}" stroke="#64748b" stroke-width="1.5" marker-end="url(#arr-gray)" />
      `;
    })
    .join('');

  const aspRow = aspList.length
    ? aspList
        .map((a, idx) => {
          const meta = ASPECT_META[a] || { icon: '🏷️', label: a };
          const x = 180 + idx * 145;
          return `
            <rect x="${x}" y="216" width="132" height="30" rx="15" fill="${isBad ? '#fef2f2' : '#f1f5f9'}" stroke="${isBad ? '#fca5a5' : '#cbd5e1'}" stroke-width="1.4" />
            <text x="${x + 66}" y="235" text-anchor="middle" font-size="11" font-weight="700" fill="${isBad ? '#b91c1c' : '#334155'}">${meta.icon} ${esc(meta.label)}</text>
            <line x1="644" y1="190" x2="${x + 66}" y2="215" stroke="#94a3b8" stroke-width="1.2" stroke-dasharray="3,3" />
          `;
        })
        .join('')
    : `<rect x="350" y="216" width="210" height="30" rx="15" fill="#f0fdf4" stroke="#86efac" stroke-width="1.4" />
       <text x="455" y="235" text-anchor="middle" font-size="11" font-weight="700" fill="#15803d">✅ Không ghi nhận khía cạnh sai lệch</text>`;

  return `
    <div class="kg-wrap">
      <svg viewBox="0 0 910 258" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <marker id="arr-blue" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L10,5 L0,9 z" fill="#2563eb"/></marker>
          <marker id="arr-orange" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L10,5 L0,9 z" fill="#ea580c"/></marker>
          <marker id="arr-rel" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L10,5 L0,9 z" fill="${relColor}"/></marker>
          <marker id="arr-gray" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,1 L10,5 L0,9 z" fill="#64748b"/></marker>
        </defs>
        <!-- Shop -->
        <rect x="10" y="76" width="96" height="44" rx="10" fill="#eff6ff" stroke="#3b82f6" stroke-width="1.6" />
        <text x="58" y="95" text-anchor="middle" font-size="10" font-weight="800" fill="#1d4ed8">🏪 SHOP</text>
        <text x="58" y="111" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1e293b">#${esc(String(shopId || 'N/A').slice(-7))}</text>
        <line x1="106" y1="98" x2="138" y2="98" stroke="#2563eb" stroke-width="1.8" marker-end="url(#arr-blue)" />
        <text x="122" y="90" text-anchor="middle" font-size="8.8" font-weight="700" fill="#2563eb">SELLS</text>

        <!-- Product -->
        <rect x="140" y="70" width="112" height="56" rx="10" fill="#dbeafe" stroke="#2563eb" stroke-width="1.8" />
        <text x="196" y="90" text-anchor="middle" font-size="10" font-weight="800" fill="#1e40af">📦 PRODUCT</text>
        <text x="196" y="106" text-anchor="middle" font-size="10" font-weight="600" fill="#0f172a">${esc(shortProd.slice(0, 17))}</text>
        <text x="196" y="119" text-anchor="middle" font-size="9.5" fill="#334155">${esc(shortProd.slice(17))}</text>

        ${claimNodes}
        ${obsNodes}

        <!-- Review Node -->
        <rect x="774" y="72" width="124" height="52" rx="10" fill="#f8fafc" stroke="#475569" stroke-width="1.6" />
        <text x="836" y="93" text-anchor="middle" font-size="10" font-weight="800" fill="#334155">💬 REVIEW</text>
        <text x="836" y="110" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a">${esc(reviewLabel || 'Phản hồi khách')}</text>

        <text x="14" y="236" font-size="10.5" font-weight="800" fill="#475569">5 KHÍA CẠNH (ASPECT):</text>
        ${aspRow}
      </svg>
    </div>
  `;
}

/* ==================== TEXT XAI HELPERS ==================== */
function highlightCues(text, cues, cls, extraContextText = '') {
  const str = String(text || '');
  const toks = str.split(/(\s+|[,.;:!?/()]+)/);
  const flags = new Array(toks.length).fill(false);
  const allCues = [...cues];
  if (extraContextText) {
    const ctxWords = String(extraContextText)
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter(
        (w) =>
          w.length >= 2 &&
          !AD_NOISE_WORDS.has(w) &&
          !/^(mình|bạn|em|anh|chị|như|vậy|thế|rất|quá|lắm|cũng|nên|xem|clip|đặt|vãi|luôn|hơi|còn|nhưng|khi|về)$/i.test(w)
      );
    for (const w of new Set(ctxWords)) {
      if (matchWholePhrase(str, w)) allCues.push(w);
    }
  }
  for (const ph of allCues) {
    for (const [s, e] of findAllWholePhraseRanges(str, ph)) {
      let pos = 0;
      for (let i = 0; i < toks.length; i++) {
        const len = toks[i].length;
        if (toks[i].trim() && !PUNCT_ONLY_JS.test(toks[i]) && pos < e && pos + len > s) flags[i] = true;
        pos += len;
      }
    }
  }
  let html = '';
  for (let i = 0; i < toks.length; i++) {
    if (!flags[i]) {
      html += esc(toks[i]);
      continue;
    }
    let j = i;
    let grp = toks[i];
    while (j + 2 < toks.length && /^\s+$/.test(toks[j + 1]) && flags[j + 2]) {
      grp += toks[j + 1] + toks[j + 2];
      j += 2;
    }
    html += `<span class="tok ${cls}">${esc(grp)}</span>`;
    i = j;
  }
  return html;
}

function highlightReviewPreview(text) {
  const str = String(text || '');
  const toks = str.split(/(\s+|[,.;:!?/()]+)/);
  const clsArr = new Array(toks.length).fill('');
  function mark(cues, cls) {
    for (const ph of cues) {
      for (const [s, e] of findAllWholePhraseRanges(str, ph)) {
        let pos = 0;
        for (let i = 0; i < toks.length; i++) {
          const len = toks[i].length;
          if (toks[i].trim() && !PUNCT_ONLY_JS.test(toks[i]) && pos < e && pos + len > s) clsArr[i] = cls;
          pos += len;
        }
      }
    }
  }
  mark(REV_OK_CUES, 'tok-ok');
  mark(REV_BAD_CUES, 'tok-bad');
  let html = '';
  for (let i = 0; i < toks.length; i++) {
    if (!clsArr[i]) {
      html += esc(toks[i]);
      continue;
    }
    const curCls = clsArr[i];
    let j = i;
    let grp = toks[i];
    while (j + 2 < toks.length && /^\s+$/.test(toks[j + 1]) && clsArr[j + 2] === curCls) {
      grp += toks[j + 1] + toks[j + 2];
      j += 2;
    }
    html += `<span class="tok ${curCls}">${esc(grp)}</span>`;
    i = j;
  }
  return html;
}

function isNoiseToken(word, isAdSide) {
  const raw = String(word || '').trim();
  if (!raw) return true;
  if (PUNCT_ONLY_JS.test(raw) || TEMPLATE_TOKEN_JS.test(raw)) return true;
  if (isAdSide) {
    const clean = raw.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    if (!clean || AD_NOISE_WORDS.has(clean)) return true;
  }
  return false;
}

function renderCleanIgSide(words, side) {
  if (!Array.isArray(words) || !words.length) return '';
  const isAd = side === 'ad';
  const items = words.map((w) => {
    const rawVal = typeof w.score === 'number' && Number.isFinite(w.score) ? w.score : Number(w.norm_score) || 0;
    const noise = isNoiseToken(w.word, isAd);
    return { word: String(w.word || ''), raw: noise ? 0 : rawVal, noise };
  });
  const maxAbs = Math.max(...items.filter((x) => !x.noise).map((x) => Math.abs(x.raw)), 1e-6);
  const norms = items.map((x) => (x.noise ? 0 : x.raw / maxAbs));
  const smoothed = norms.map((v, i) => {
    if (items[i].noise) return 0;
    let acc = v;
    if (i > 0 && !items[i - 1].noise && Math.sign(norms[i - 1]) === Math.sign(v) && Math.abs(norms[i - 1]) >= 0.35) {
      acc = Math.sign(v) * Math.max(Math.abs(acc), Math.abs(norms[i - 1]) * 0.55);
    }
    if (i + 1 < norms.length && !items[i + 1].noise && Math.sign(norms[i + 1]) === Math.sign(v) && Math.abs(norms[i + 1]) >= 0.35) {
      acc = Math.sign(v) * Math.max(Math.abs(acc), Math.abs(norms[i + 1]) * 0.55);
    }
    return Math.max(-1, Math.min(1, acc));
  });

  const thr = isAd ? 0.3 : 0.24;
  const tags = smoothed.map((v) => {
    if (isAd) return v >= thr ? 'ad' : '';
    if (v >= thr) return 'bad';
    if (v <= -thr) return 'ok';
    return '';
  });

  const out = [];
  for (let i = 0; i < items.length; i++) {
    const tag = tags[i];
    if (!tag) {
      out.push(esc(items[i].word));
      continue;
    }
    let j = i;
    const phraseWords = [items[i].word];
    let peak = Math.abs(smoothed[i]);
    let signedPeak = smoothed[i];
    while (j + 1 < items.length && tags[j + 1] === tag) {
      j++;
      phraseWords.push(items[j].word);
      if (Math.abs(smoothed[j]) > peak) {
        peak = Math.abs(smoothed[j]);
        signedPeak = smoothed[j];
      }
    }
    const alpha = (0.16 + 0.44 * Math.min(1, peak)).toFixed(2);
    let style = '';
    let cls = '';
    if (tag === 'ad') {
      cls = 'tok tok-ad';
      style = `background:rgba(251,146,60,${alpha});border-bottom-color:rgba(234,88,12,${Math.min(1, 0.45 + peak * 0.55).toFixed(2)})`;
    } else if (tag === 'bad') {
      cls = 'tok tok-bad';
      style = `background:rgba(239,68,68,${alpha});border-bottom-color:rgba(220,38,38,${Math.min(1, 0.45 + peak * 0.55).toFixed(2)})`;
    } else {
      cls = 'tok tok-ok';
      style = `background:rgba(34,197,94,${alpha});border-bottom-color:rgba(22,163,74,${Math.min(1, 0.45 + peak * 0.55).toFixed(2)})`;
    }
    const tip = isAd
      ? `Trọng tâm cam kết (IG: +${peak.toFixed(2)})`
      : `Đóng góp ngữ nghĩa (IG: ${signedPeak >= 0 ? '+' : ''}${signedPeak.toFixed(2)})`;
    out.push(`<span class="${cls}" style="${style}" title="${tip}">${esc(phraseWords.join(' '))}</span>`);
    i = j;
  }
  return out.join(' ');
}

function synthesizeClausesFromWords(revWords) {
  if (!Array.isArray(revWords) || !revWords.length) return [];
  const breakRe = /^(nhưng|mà|tuy|nên|cơ)$/i;
  const clauses = [];
  let curWords = [];
  let curScore = 0;
  const flush = () => {
    const txt = curWords.join(' ').replace(/\s+([,.;!?])/g, '$1').trim();
    if (txt) clauses.push({ clause: txt, raw: curScore });
    curWords = [];
    curScore = 0;
  };
  for (const w of revWords) {
    const wd = String(w.word || '').trim();
    if (!wd) continue;
    if (curWords.length >= 2 && breakRe.test(wd)) flush();
    curWords.push(wd);
    curScore += typeof w.score === 'number' ? w.score : Number(w.norm_score) || 0;
    if (/[,.;!?]$/.test(wd) || curWords.length >= 8) flush();
  }
  flush();
  const mx = Math.max(...clauses.map((c) => Math.abs(c.raw)), 1e-6);
  return clauses.map((c) => ({
    clause: c.clause,
    delta_prob: Number(((c.raw / mx) * 0.45).toFixed(4)),
    _approx: true,
  }));
}

function renderClauseXaiHtml(clauseList, revWordsFallback) {
  const list = Array.isArray(clauseList) && clauseList.length ? clauseList : synthesizeClausesFromWords(revWordsFallback);
  if (!list.length) return '';
  const isRealOcclusion = !list[0]._approx;
  return `
    <div class="clause-box">
      <div class="clause-box-h">
        <span>🧠 Phân tích Ngữ nghĩa theo Mệnh đề (${
          isRealOcclusion ? '✅ Clause Occlusion ΔP thật từ PhoBERT-v2' : '🧪 Gom mệnh đề từ điểm IG của mô hình'
        })</span>
        <span style="font-size:11px;font-weight:600;color:var(--muted)">+ΔP = Đẩy về Không nhất quán | −ΔP = Kéo về Nhất quán</span>
      </div>
      <div class="clause-list">
        ${list
          .map((c) => {
            const d = Number(c.delta_prob || 0);
            const cls = d >= 0.04 ? 'bad' : d <= -0.04 ? 'ok' : '';
            const bCls = d >= 0.04 ? 'bad' : d <= -0.04 ? 'ok' : 'neu';
            const label = isRealOcclusion
              ? `${d >= 0 ? '+' : ''}${(d * 100).toFixed(1)}%`
              : d >= 0.04
              ? 'Đẩy lệch'
              : d <= -0.04
              ? 'Kéo khớp'
              : 'Trung tính';
            return `<div class="clause-pill ${cls}"><span>“${esc(c.clause)}”</span><span class="clause-delta ${bCls}">${label}</span></div>`;
          })
          .join('')}
      </div>
    </div>
  `;
}

/* ==================== VISUAL XAI 14x14 (TRANSPARENT LAYER MODE: MODEL vs HYBRID vs PIXEL) ==================== */
function jet(v) {
  const x = Math.max(0, Math.min(1, v));
  return [
    Math.round(Math.max(0, Math.min(1, 1.5 - Math.abs(4 * x - 3))) * 255),
    Math.round(Math.max(0, Math.min(1, 1.5 - Math.abs(4 * x - 2))) * 255),
    Math.round(Math.max(0, Math.min(1, 1.5 - Math.abs(4 * x - 1))) * 255),
  ];
}

function sampleGrid(g, u, v) {
  const H = g.length;
  const W = g[0].length;
  const gx = Math.max(0, Math.min(W - 1.0001, u * (W - 1)));
  const gy = Math.max(0, Math.min(H - 1.0001, v * (H - 1)));
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const x1 = Math.min(W - 1, x0 + 1);
  const y1 = Math.min(H - 1, y0 + 1);
  const dx = gx - x0;
  const dy = gy - y0;
  return (g[y0][x0] * (1 - dx) + g[y0][x1] * dx) * (1 - dy) + (g[y1][x0] * (1 - dx) + g[y1][x1] * dx) * dy;
}

function rgbToLab(r, g, b) {
  let R = r / 255;
  let G = g / 255;
  let B = b / 255;
  R = R > 0.04045 ? Math.pow((R + 0.055) / 1.055, 2.4) : R / 12.92;
  G = G > 0.04045 ? Math.pow((G + 0.055) / 1.055, 2.4) : G / 12.92;
  B = B > 0.04045 ? Math.pow((B + 0.055) / 1.055, 2.4) : B / 12.92;
  let X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  let Y = (R * 0.2126 + G * 0.7152 + B * 0.0722) / 1.0;
  let Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  X = f(X);
  Y = f(Y);
  Z = f(Z);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}

function deltaE(lab1, lab2) {
  return Math.hypot(lab1[0] - lab2[0], lab1[1] - lab2[1], lab1[2] - lab2[2]);
}

function isSkinRgb(r, g, b) {
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return r > 80 && g > 38 && b > 22 && r > g && r > b && r - Math.min(g, b) > 14 && cb >= 74 && cb <= 129 && cr >= 133 && cr <= 176;
}

function extractPatchFeatures14(imgEl) {
  const G = 14;
  const S = 112;
  const cell = S / G;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  ctx.drawImage(imgEl, 0, 0, S, S);
  const d = ctx.getImageData(0, 0, S, S).data;

  const gray = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) {
    gray[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  }
  const edge = new Float32Array(S * S);
  for (let y = 1; y < S - 1; y++) {
    for (let x = 1; x < S - 1; x++) {
      const gx =
        -gray[(y - 1) * S + (x - 1)] +
        gray[(y - 1) * S + (x + 1)] -
        2 * gray[y * S + (x - 1)] +
        2 * gray[y * S + (x + 1)] -
        gray[(y + 1) * S + (x - 1)] +
        gray[(y + 1) * S + (x + 1)];
      const gy =
        -gray[(y - 1) * S + (x - 1)] -
        2 * gray[(y - 1) * S + x] -
        gray[(y - 1) * S + (x + 1)] +
        gray[(y + 1) * S + (x - 1)] +
        2 * gray[(y + 1) * S + x] +
        gray[(y + 1) * S + (x + 1)];
      edge[y * S + x] = Math.hypot(gx, gy) / 1020.0;
    }
  }

  const borderSamples = [];
  const bCoords = [
    [0, 0],
    [0, S - 10],
    [S - 10, 0],
    [S - 10, S - 10],
    [0, S / 2 - 5],
    [S - 10, S / 2 - 5],
    [S / 2 - 5, 0],
    [S / 2 - 5, S - 10],
  ];
  for (const [cy, cx] of bCoords) {
    let sr = 0,
      sg = 0,
      sb = 0,
      cnt = 0;
    for (let y = cy; y < cy + 10; y++) {
      for (let x = cx; x < cx + 10; x++) {
        const k = (y * S + x) * 4;
        sr += d[k];
        sg += d[k + 1];
        sb += d[k + 2];
        cnt++;
      }
    }
    borderSamples.push(rgbToLab(sr / cnt, sg / cnt, sb / cnt));
  }

  const patches = [];
  for (let gy = 0; gy < G; gy++) {
    for (let gx = 0; gx < G; gx++) {
      let sr = 0,
        sg = 0,
        sb = 0,
        se = 0,
        cnt = 0;
      for (let y = gy * cell; y < (gy + 1) * cell; y++) {
        for (let x = gx * cell; x < (gx + 1) * cell; x++) {
          const idx = y * S + x;
          sr += d[idx * 4];
          sg += d[idx * 4 + 1];
          sb += d[idx * 4 + 2];
          se += edge[idx];
          cnt++;
        }
      }
      const rgb = [Math.round(sr / cnt), Math.round(sg / cnt), Math.round(sb / cnt)];
      const lab = rgbToLab(rgb[0], rgb[1], rgb[2]);
      const eVal = se / cnt;
      const distCenter = Math.hypot((gx + 0.5) / G - 0.5, (gy + 0.5) / G - 0.5);
      const minBgDe = Math.min(...borderSamples.map((cLab) => deltaE(lab, cLab)));
      const isOuterRing = gx <= 1 || gy <= 1 || gx >= G - 2 || gy >= G - 2;
      let fg = 1.0;
      if (gx === 0 || gy === 0 || gx === G - 1 || gy === G - 1) fg = 0.05;
      else if (isOuterRing && minBgDe < 16) fg = 0.14;
      else if (distCenter > 0.42 && minBgDe < 12 && eVal < 0.09) fg = 0.28;
      else if (distCenter > 0.52) fg = 0.4;
      patches.push({ gx, gy, rgb, lab, edge: eVal, fg, isSkin: isSkinRgb(rgb[0], rgb[1], rgb[2]) });
    }
  }
  return patches;
}

function analyzeVisualPair14x14(adImgEl, revImgEl, serverGrid, layerMode = 'hybrid') {
  const G = 14;
  const adP = extractPatchFeatures14(adImgEl);
  const rvP = extractPatchFeatures14(revImgEl);
  const adFg = adP.filter((p) => p.fg >= 0.45);
  const adPool = adFg.length >= 16 ? adFg : adP;
  const adMeanEdge = adPool.reduce((s, p) => s + p.edge, 0) / adPool.length;

  const adSkinRatio = adPool.filter((p) => p.isSkin).length / Math.max(1, adPool.length);
  if (adSkinRatio < 0.14) {
    for (const rp of rvP) {
      if (rp.isSkin) rp.fg = Math.min(rp.fg, 0.06);
    }
  }

  const labDiffGrid = Array.from({ length: G }, () => new Array(G).fill(0));
  const edgeDiffGrid = Array.from({ length: G }, () => new Array(G).fill(0));
  const bestAdIdxGrid = Array.from({ length: G }, () => new Array(G).fill(0));
  const rawDeGrid = Array.from({ length: G }, () => new Array(G).fill(0));

  let sumDeFg = 0;
  let cntFg = 0;
  for (const rp of rvP) {
    let minDe = 999;
    let bestAd = adPool[0];
    for (const ap of adPool) {
      const de = deltaE(rp.lab, ap.lab);
      if (de < minDe) {
        minDe = de;
        bestAd = ap;
      }
    }
    rawDeGrid[rp.gy][rp.gx] = minDe;
    bestAdIdxGrid[rp.gy][rp.gx] = bestAd.gy * G + bestAd.gx;
    labDiffGrid[rp.gy][rp.gx] = Math.min(1, minDe / 38.0) * rp.fg;
    const eDiff = Math.abs(rp.edge - bestAd.edge) + Math.max(0, rp.edge - adMeanEdge * 1.45);
    edgeDiffGrid[rp.gy][rp.gx] = Math.min(1, eDiff * 3.8) * rp.fg;
    if (rp.fg >= 0.5) {
      sumDeFg += minDe;
      cntFg++;
    }
  }

  const norm2D = (arr) => {
    const vals = [];
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (rvP[y * G + x].fg >= 0.45) vals.push(arr[y][x]);
    vals.sort((a, b) => a - b);
    const lo = vals.length ? vals[Math.floor(vals.length * 0.25)] : 0;
    const hi = vals.length ? vals[Math.floor(vals.length * 0.98)] : 1;
    const span = Math.max(hi - lo, 0.06);
    return arr.map((row, y) => row.map((v, x) => Math.max(0, Math.min(1, (v - lo) / span)) * rvP[y * G + x].fg));
  };

  const nLab = norm2D(labDiffGrid);
  const nEdg = norm2D(edgeDiffGrid);
  const pixelMap = Array.from({ length: G }, (_, y) => Array.from({ length: G }, (_, x) => 0.65 * nLab[y][x] + 0.35 * nEdg[y][x]));

  const hasModelGrid = Array.isArray(serverGrid) && serverGrid.length >= 4;
  const modelMap = hasModelGrid
    ? Array.from({ length: G }, (_, y) =>
        Array.from({ length: G }, (_, x) => sampleGrid(serverGrid, (x + 0.5) / G, (y + 0.5) / G))
      )
    : null;

  let chosen = pixelMap;
  if (layerMode === 'model' && modelMap) {
    chosen = modelMap; // Pure model heatmap without pixel-level mixing!
  } else if (layerMode === 'hybrid' && modelMap) {
    const wModel = serverGrid.length >= 12 ? 0.75 : 0.5;
    chosen = Array.from({ length: G }, (_, y) =>
      Array.from({ length: G }, (_, x) => (wModel * modelMap[y][x] + (1 - wModel) * pixelMap[y][x]) * rvP[y * G + x].fg)
    );
  }

  const smooth = Array.from({ length: G }, () => new Array(G).fill(0));
  let mx = 1e-6;
  for (let y = 0; y < G; y++) {
    for (let x = 0; x < G; x++) {
      let s = 0,
        w = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const ny = y + dy;
          const nx = x + dx;
          if (ny >= 0 && ny < G && nx >= 0 && nx < G) {
            const kw = dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1;
            s += chosen[ny][nx] * kw;
            w += kw;
          }
        }
      smooth[y][x] = layerMode === 'model' && modelMap ? s / w : (s / w) * rvP[y * G + x].fg;
      if (smooth[y][x] > mx) mx = smooth[y][x];
    }
  }

  let maxAbsLab = 0;
  let maxAbsEdg = 0;
  for (let y = 0; y < G; y++)
    for (let x = 0; x < G; x++) {
      if (rvP[y * G + x].fg >= 0.45) {
        if (labDiffGrid[y][x] > maxAbsLab) maxAbsLab = labDiffGrid[y][x];
        if (edgeDiffGrid[y][x] > maxAbsEdg) maxAbsEdg = edgeDiffGrid[y][x];
      }
    }
  const absSeverity = Math.max(maxAbsLab, maxAbsEdg * 0.85);
  const severityScale = hasModelGrid && layerMode !== 'pixel' ? 1.0 : Math.max(0.22, Math.min(1.0, absSeverity / 0.52));

  for (let y = 0; y < G; y++) {
    for (let x = 0; x < G; x++) {
      smooth[y][x] = Number(((smooth[y][x] / mx) * severityScale).toFixed(4));
    }
  }

  const work = smooth.map((r) => r.slice());
  const rois = [];
  for (let k = 0; k < 2; k++) {
    let py = -1,
      px = -1,
      pv = -1;
    for (let y = 1; y < G - 1; y++) {
      for (let x = 1; x < G - 1; x++) {
        const allowFg = layerMode === 'model' && modelMap ? true : rvP[y * G + x].fg >= 0.45;
        if (work[y][x] > pv && allowFg) {
          pv = work[y][x];
          py = y;
          px = x;
        }
      }
    }
    if (py < 0 || (k === 1 && pv < 0.68)) break;

    let x0 = Math.max(1, px - 1),
      y0 = Math.max(1, py - 1);
    let x1 = Math.min(G - 2, px + 1),
      y1 = Math.min(G - 2, py + 1);
    for (let y = Math.max(1, py - 2); y <= Math.min(G - 2, py + 2); y++) {
      for (let x = Math.max(1, px - 2); x <= Math.min(G - 2, px + 2); x++) {
        if (work[y][x] >= pv * 0.65) {
          x0 = Math.min(x0, x);
          y0 = Math.min(y0, y);
          x1 = Math.max(x1, x);
          y1 = Math.max(y1, y);
        }
      }
    }

    let sumDe = 0,
      sumEdg = 0,
      sr = 0,
      sg = 0,
      sb = 0,
      cnt = 0;
    let ar = 0,
      ag = 0,
      ab = 0,
      axSum = 0,
      aySum = 0;
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const rp = rvP[y * G + x];
        const ap = adP[bestAdIdxGrid[y][x]];
        sumDe += rawDeGrid[y][x];
        sumEdg += edgeDiffGrid[y][x];
        sr += rp.rgb[0];
        sg += rp.rgb[1];
        sb += rp.rgb[2];
        ar += ap.rgb[0];
        ag += ap.rgb[1];
        ab += ap.rgb[2];
        axSum += ap.gx;
        aySum += ap.gy;
        cnt++;
      }
    }
    const avgDe = sumDe / cnt;
    const avgEdg = sumEdg / cnt;
    const isDefectRegion = avgDe >= 18.0 || avgEdg >= 0.36 || (layerMode === 'model' && modelMap && pv >= 0.6);
    const revRgb = [Math.round(sr / cnt), Math.round(sg / cnt), Math.round(sb / cnt)];
    const adRgb = [Math.round(ar / cnt), Math.round(ag / cnt), Math.round(ab / cnt)];
    const acx = (axSum / cnt + 0.5) / G;
    const acy = (aySum / cnt + 0.5) / G;
    const bw = (x1 - x0 + 1) / G;
    const bh = (y1 - y0 + 1) / G;

    let reason = '';
    if (layerMode === 'model' && modelMap) {
      reason = `Vùng được mạng ViT/SigLIP chú ý mạnh nhất (điểm kích hoạt ${(pv * 100).toFixed(0)}%, CIELAB ΔE=${avgDe.toFixed(1)}).`;
    } else if (avgDe >= 22 && avgEdg >= 0.35) {
      reason = `Lệch mạnh cả tông màu (ΔE=${avgDe.toFixed(1)}) lẫn chi tiết/bề mặt tại vùng này.`;
    } else if (avgDe >= 18) {
      reason = `Lệch tông màu rõ rệt (CIELAB ΔE=${avgDe.toFixed(1)}) so với màu sản phẩm quảng cáo.`;
    } else if (avgEdg >= 0.36) {
      reason = `Khác biệt rõ về kết cấu bề mặt / họa tiết / đường may (chỉ thừa, nhăn hoặc khác chi tiết).`;
    } else if (avgDe >= 11) {
      reason = `Chênh lệch sắc độ nhẹ (ΔE=${avgDe.toFixed(1)}) — chủ yếu do góc sáng/ánh đèn thực tế.`;
    } else {
      reason = `✅ Khớp tốt với ảnh quảng cáo (ΔE=${avgDe.toFixed(1)}) — không phát hiện lỗi màu hay họa tiết rõ rệt.`;
    }

    if (k === 1 && !isDefectRegion) break;

    rois.push({
      id: k + 1,
      isDefect: isDefectRegion,
      label: isDefectRegion ? `Vùng chú ý #${k + 1}` : 'Vùng khớp đối chiếu',
      peak: pv,
      cx: (x0 + x1 + 1) / 2 / G,
      cy: (y0 + y1 + 1) / 2 / G,
      box: [x0 / G, y0 / G, (x1 + 1) / G, (y1 + 1) / G],
      adCx: Math.max(0.15, Math.min(0.85, acx)),
      adCy: Math.max(0.15, Math.min(0.85, acy)),
      adBox: [Math.max(0, acx - bw / 2), Math.max(0, acy - bh / 2), Math.min(1, acx + bw / 2), Math.min(1, acy + bh / 2)],
      deltaE: avgDe,
      edgeScore: Math.min(1, avgEdg),
      revRgb,
      adRgb,
      reason,
    });

    for (let y = Math.max(0, y0 - 1); y <= Math.min(G - 1, y1 + 1); y++) {
      for (let x = Math.max(0, x0 - 1); x <= Math.min(G - 1, x1 + 1); x++) work[y][x] = 0;
    }
  }

  return {
    grid: smooth,
    rois,
    hasModelGrid,
    avgDeAll: sumDeFg / Math.max(1, cntFg),
    adP,
    rvP,
    rawDeGrid,
    edgeDiffGrid,
    bestAdIdxGrid,
  };
}

function buildManualRoi(analysis, u, v) {
  const G = 14;
  const gx = Math.max(0, Math.min(G - 1, Math.floor(u * G)));
  const gy = Math.max(0, Math.min(G - 1, Math.floor(v * G)));
  const x0 = Math.max(0, gx - 1),
    y0 = Math.max(0, gy - 1);
  const x1 = Math.min(G - 1, gx + 1),
    y1 = Math.min(G - 1, gy + 1);
  let sumDe = 0,
    sumEdg = 0,
    sr = 0,
    sg = 0,
    sb = 0,
    ar = 0,
    ag = 0,
    ab = 0,
    axSum = 0,
    aySum = 0,
    cnt = 0;
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const rp = analysis.rvP[y * G + x];
      const ap = analysis.adP[analysis.bestAdIdxGrid[y][x]];
      sumDe += analysis.rawDeGrid[y][x];
      sumEdg += analysis.edgeDiffGrid[y][x];
      sr += rp.rgb[0];
      sg += rp.rgb[1];
      sb += rp.rgb[2];
      ar += ap.rgb[0];
      ag += ap.rgb[1];
      ab += ap.rgb[2];
      axSum += ap.gx;
      aySum += ap.gy;
      cnt++;
    }
  const avgDe = sumDe / cnt;
  const avgEdg = Math.min(1, sumEdg / cnt);
  const acx = (axSum / cnt + 0.5) / G;
  const acy = (aySum / cnt + 0.5) / G;
  return {
    id: 'manual',
    isDefect: avgDe >= 18 || avgEdg >= 0.35,
    label: '🎯 Vùng bạn chọn soi',
    peak: analysis.grid[gy][gx],
    cx: u,
    cy: v,
    box: [Math.max(0, u - 0.14), Math.max(0, v - 0.14), Math.min(1, u + 0.14), Math.min(1, v + 0.14)],
    adCx: Math.max(0.15, Math.min(0.85, acx)),
    adCy: Math.max(0.15, Math.min(0.85, acy)),
    adBox: [Math.max(0, acx - 0.14), Math.max(0, acy - 0.14), Math.min(1, acx + 0.14), Math.min(1, acy + 0.14)],
    deltaE: avgDe,
    edgeScore: avgEdg,
    revRgb: [Math.round(sr / cnt), Math.round(sg / cnt), Math.round(sb / cnt)],
    adRgb: [Math.round(ar / cnt), Math.round(ag / cnt), Math.round(ab / cnt)],
    reason:
      avgDe >= 20
        ? `Tại vị trí bạn chọn: lệch màu rõ (CIELAB ΔE=${avgDe.toFixed(1)}) so với vùng tương ứng trên ảnh quảng cáo.`
        : avgEdg >= 0.3
        ? `Tại vị trí bạn chọn: có sai khác chi tiết/bề mặt hoặc đường may (ΔE=${avgDe.toFixed(1)}).`
        : `Tại vị trí bạn chọn: màu sắc & chi tiết khá khớp ảnh quảng cáo (ΔE=${avgDe.toFixed(1)}).`,
  };
}

function drawCover(ctx, img, W, H) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const scale = Math.max(W / iw, H / ih);
  const sw = W / scale;
  const sh = H / scale;
  ctx.drawImage(img, (iw - sw) / 2, (ih - sh) / 2, sw, sh, 0, 0, W, H);
}

function drawZoomCrop(canvas, img, cx, cy, zoomFactor, strokeColor, crosshair) {
  if (!canvas || !img) return;
  const W = 260,
    H = 260;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const side = Math.min(iw, ih);
  const offX = (iw - side) / 2;
  const offY = (ih - side) / 2;
  const cropSide = side / Math.max(1.2, zoomFactor);
  let sx = offX + cx * side - cropSide / 2;
  let sy = offY + cy * side - cropSide / 2;
  sx = Math.max(0, Math.min(iw - cropSide, sx));
  sy = Math.max(0, Math.min(ih - cropSide, sy));

  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, W, H);

  if (crosshair) {
    const px = ((offX + cx * side - sx) / cropSide) * W;
    const py = ((offY + cy * side - sy) / cropSide) * H;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(px - 42, py - 42, 84, 84);
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fillStyle = strokeColor;
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(15,23,42,0.78)';
  ctx.fillRect(8, 8, 66, 22);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11.5px Segoe UI, sans-serif';
  ctx.fillText(`🔍 ${zoomFactor.toFixed(1)}×`, 16, 23);
}

const visualRegistry = {};

function buildVisualXaiHtml(prefix, title, badgeHtml, hasModelGrid, adStripHtml = '') {
  const activeMode = hasModelGrid ? state.visualLayerMode : 'pixel';
  return `
    <div class="card pillar">
      <div class="pillar-h">
        <span>🖼️ ${title}</span>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          ${badgeHtml || ''}
          <div class="layer-switch" id="${prefix}_layerSwitch" title="Tách bạch lớp Heatmap mô hình AI thuần với lớp bổ trợ CIELAB">
            <button class="layer-btn ${activeMode === 'model' ? 'active' : ''}" data-lmode="model" ${hasModelGrid ? '' : 'disabled style="opacity:0.45;cursor:not-allowed"'}>🔥 Mô hình thuần</button>
            <button class="layer-btn ${activeMode === 'hybrid' ? 'active' : ''}" data-lmode="hybrid" ${hasModelGrid ? '' : 'disabled style="opacity:0.45;cursor:not-allowed"'}>🔀 Kết hợp</button>
            <button class="layer-btn ${activeMode === 'pixel' ? 'active' : ''}" data-lmode="pixel">🎨 Chỉ CIELAB/Edge</button>
          </div>
          <button class="btn" id="${prefix}_fullBtn" style="padding:5px 10px;font-size:12px">⛶ Toàn màn hình</button>
        </div>
      </div>
      ${
        !hasModelGrid
          ? `<div style="margin-bottom:10px;padding:8px 12px;border-radius:9px;background:#fffbeb;border:1px solid #fde68a;font-size:12px;color:#92400e">
              ℹ️ <b>Minh bạch nguồn XAI:</b> Mẫu này chưa có bản đồ nhiệt từ mô hình trong file JSON hiện tại, nên đang hiển thị lớp <b>Phân tích bổ trợ CIELAB ΔE + Kết cấu biên (Pixel)</b>. Nạp bản export đầy đủ từ Notebook 05 để bật lớp <b>Mô hình thuần</b>.
             </div>`
          : ''
      }
      <div class="vis-3">
        <div class="vis-box">
          <div class="vis-stage"><canvas id="${prefix}_canAd"></canvas></div>
          <div class="vis-cap">1. Ảnh Quảng cáo <span style="color:#2563eb">(Khung xanh = đối chiếu)</span></div>
          ${adStripHtml}
        </div>
        <div class="vis-box">
          <div class="vis-stage" id="${prefix}_revStage">
            <canvas id="${prefix}_canRev"></canvas>
            <div class="vis-loupe" id="${prefix}_revLoupe"><canvas width="124" height="124"></canvas></div>
          </div>
          <div class="vis-cap">2. Ảnh thật khách chụp <span style="color:var(--muted);font-weight:600">(Click soi điểm bất kỳ)</span></div>
        </div>
        <div class="vis-box">
          <div class="vis-stage" id="${prefix}_heatStage">
            <canvas id="${prefix}_canHeat"></canvas>
            <div class="vis-loupe" id="${prefix}_heatLoupe"><canvas width="124" height="124"></canvas></div>
          </div>
          <div class="vis-cap" style="color:#b91c1c" id="${prefix}_heatCap">3. Bản đồ nhiệt XAI</div>
        </div>
      </div>

      <div class="controls-row">
        <label>Độ đậm Heatmap: <input type="range" id="${prefix}_rngOp" min="0" max="85" value="${Math.round(state.opacity * 100)}" /> <b id="${prefix}_lblOp">${Math.round(state.opacity * 100)}%</b></label>
        <label style="cursor:pointer"><input type="checkbox" id="${prefix}_chkBox" ${state.showBBox ? 'checked' : ''} /> Hiện khung khoanh vùng</label>
        <label style="cursor:pointer"><input type="checkbox" id="${prefix}_chkLoupe" ${state.enableLoupe ? 'checked' : ''} /> 🔍 Kính lúp 3×</label>
      </div>

      <div class="roi-zoom-panel" id="${prefix}_zoomPanel">
        <div class="roi-zoom-head">
          <div class="roi-tabs" id="${prefix}_roiTabs"></div>
          <label style="font-size:12px;color:var(--muted);font-weight:700">
            Độ phóng to: <input type="range" id="${prefix}_rngZoom" min="15" max="40" value="${Math.round(state.zoomFactor * 10)}" />
            <b id="${prefix}_lblZoom">${state.zoomFactor.toFixed(1)}×</b>
          </label>
        </div>
        <div class="roi-zoom-grid">
          <div class="zoom-crop-card ref">
            <canvas id="${prefix}_cropAd"></canvas>
            <div class="vis-cap" style="color:#1d4ed8">Cận cảnh Ảnh Quảng cáo</div>
          </div>
          <div class="zoom-crop-card bad">
            <canvas id="${prefix}_cropRev"></canvas>
            <div class="vis-cap" style="color:#b91c1c">Cận cảnh Vùng Chú ý (Ảnh thật)</div>
          </div>
          <div class="zoom-diag" id="${prefix}_diagBox">Đang phân tích hình ảnh...</div>
        </div>
      </div>
    </div>
  `;
}

function openVisFullscreenModal(ctxObj) {
  if (!ctxObj || !ctxObj.adImg || !ctxObj.revImg || !ctxObj.activeRoi) return;
  const modal = document.getElementById('visZoomModal');
  const r = ctxObj.activeRoi;
  document.getElementById('visModalSub').textContent = `${r.label} — ${r.reason}`;
  modal.classList.add('open');
  const drawMain = (id, srcCan) => {
    const dst = document.getElementById(id);
    dst.width = 420;
    dst.height = 420;
    dst.getContext('2d').drawImage(srcCan, 0, 0, 420, 420);
  };
  drawMain('mCanAd', document.getElementById(`${ctxObj.prefix}_canAd`));
  drawMain('mCanRev', document.getElementById(`${ctxObj.prefix}_canRev`));
  drawMain('mCanHeat', document.getElementById(`${ctxObj.prefix}_canHeat`));
  drawZoomCrop(document.getElementById('mCanZoom'), ctxObj.revImg, r.cx, r.cy, Math.max(2.6, state.zoomFactor), '#dc2626', true);
}

function mountVisualXaiWidget(prefix, adSrc, revSrc, serverGrid, isBad) {
  const canAd = document.getElementById(`${prefix}_canAd`);
  const canRev = document.getElementById(`${prefix}_canRev`);
  const canHeat = document.getElementById(`${prefix}_canHeat`);
  if (!canAd || !canRev || !canHeat) return;

  const adImg = new Image();
  adImg.crossOrigin = 'anonymous';
  const revImg = new Image();
  revImg.crossOrigin = 'anonymous';
  let loaded = 0;

  const onBothLoaded = () => {
    const hasModel = Array.isArray(serverGrid) && serverGrid.length >= 4;
    let curLayerMode = hasModel ? state.visualLayerMode : 'pixel';
    let analysis = analyzeVisualPair14x14(adImg, revImg, serverGrid, curLayerMode);

    const ctxObj = {
      prefix,
      adImg,
      revImg,
      analysis,
      serverGrid,
      isBad,
      activeRoi: analysis.rois[0] || buildManualRoi(analysis, 0.5, 0.5),
      manualRoi: null,
    };
    visualRegistry[prefix] = ctxObj;

    const redrawAll = () => {
      const W = 320,
        H = 320;
      const active = ctxObj.activeRoi;
      const capEl = document.getElementById(`${prefix}_heatCap`);
      if (capEl) {
        capEl.textContent =
          curLayerMode === 'model' && hasModel
            ? `3. Bản đồ nhiệt Mô hình thuần (${serverGrid.length}×${serverGrid.length})`
            : curLayerMode === 'hybrid' && hasModel
            ? `3. Bản đồ nhiệt Kết hợp (Model ${serverGrid.length}×${serverGrid.length} + CIELAB)`
            : '3. Phân tích bổ trợ CIELAB ΔE + Biên (Pixel)';
      }

      canAd.width = W;
      canAd.height = H;
      const gAd = canAd.getContext('2d');
      drawCover(gAd, adImg, W, H);
      if (state.showBBox && active?.adBox) {
        const [ax0, ay0, ax1, ay1] = active.adBox;
        gAd.strokeStyle = '#2563eb';
        gAd.lineWidth = 3;
        gAd.strokeRect(ax0 * W, ay0 * H, (ax1 - ax0) * W, (ay1 - ay0) * H);
      }

      canRev.width = W;
      canRev.height = H;
      const gRev = canRev.getContext('2d');
      drawCover(gRev, revImg, W, H);
      if (state.showBBox && active?.box) {
        const [x0, y0, x1, y1] = active.box;
        const isDef = active.isDefect !== false && active.id !== 'manual';
        const boxCol = active.id === 'manual' ? '#7c3aed' : isDef ? '#dc2626' : '#16a34a';
        gRev.strokeStyle = boxCol;
        gRev.lineWidth = 3;
        gRev.strokeRect(x0 * W, y0 * H, (x1 - x0) * W, (y1 - y0) * H);
      }

      canHeat.width = W;
      canHeat.height = H;
      const gH = canHeat.getContext('2d');
      drawCover(gH, revImg, W, H);
      if (state.opacity > 0.01) {
        const ov = gH.createImageData(W, H);
        const od = ov.data;
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const v = sampleGrid(ctxObj.analysis.grid, x / (W - 1), y / (H - 1));
            const [r, g, b] = jet(v);
            const idx = (y * W + x) * 4;
            od[idx] = r;
            od[idx + 1] = g;
            od[idx + 2] = b;
            const alphaBoost = v < 0.2 ? v * 0.35 : Math.min(1, v * 1.15);
            od[idx + 3] = Math.round(state.opacity * 255 * alphaBoost);
          }
        }
        const t = document.createElement('canvas');
        t.width = W;
        t.height = H;
        t.getContext('2d').putImageData(ov, 0, 0);
        gH.drawImage(t, 0, 0);
      }

      if (state.showBBox) {
        ctxObj.analysis.rois.forEach((roi, idx) => {
          const [x0, y0, x1, y1] = roi.box;
          const isSel = active.id === roi.id;
          const col = roi.isDefect ? (idx === 0 ? '#dc2626' : '#ea580c') : '#16a34a';
          gH.strokeStyle = col;
          gH.lineWidth = isSel ? 3.2 : 2;
          if (!isSel) gH.setLineDash([5, 4]);
          gH.strokeRect(x0 * W, y0 * H, (x1 - x0) * W, (y1 - y0) * H);
          gH.setLineDash([]);
        });
      }

      const activeStroke = active.id === 'manual' ? '#7c3aed' : active.isDefect === false ? '#16a34a' : '#dc2626';
      drawZoomCrop(document.getElementById(`${prefix}_cropAd`), adImg, active.adCx, active.adCy, state.zoomFactor, '#2563eb', true);
      drawZoomCrop(document.getElementById(`${prefix}_cropRev`), revImg, active.cx, active.cy, state.zoomFactor, activeStroke, true);

      const tabsEl = document.getElementById(`${prefix}_roiTabs`);
      const allRois = [...ctxObj.analysis.rois, ...(ctxObj.manualRoi ? [ctxObj.manualRoi] : [])];
      tabsEl.innerHTML = allRois
        .map(
          (roi) => `
          <button class="roi-tab ${active.id === roi.id ? 'active' : ''}" data-rid="${roi.id}" ${
            active.id === roi.id && roi.isDefect === false ? 'style="background:#16a34a;border-color:#16a34a"' : ''
          }>
            ${roi.id === 'manual' ? '🎯' : roi.isDefect ? (roi.id === 1 ? '🔴' : '🟠') : '✅'} ${esc(roi.label)} (ΔE ${roi.deltaE.toFixed(0)})
          </button>`
        )
        .join('');
      tabsEl.querySelectorAll('.roi-tab').forEach((btn) => {
        btn.onclick = () => {
          ctxObj.activeRoi = allRois.find((x) => String(x.id) === btn.dataset.rid) || active;
          redrawAll();
        };
      });

      const dePct = Math.min(100, Math.round((active.deltaE / 42) * 100));
      const edgPct = Math.min(100, Math.round(active.edgeScore * 100));
      const deColor = active.deltaE >= 20 ? '#dc2626' : active.deltaE >= 12 ? '#ea580c' : '#16a34a';
      const edgColor = active.edgeScore >= 0.35 ? '#dc2626' : active.edgeScore >= 0.2 ? '#ea580c' : '#16a34a';

      document.getElementById(`${prefix}_diagBox`).innerHTML = `
        <div style="font-weight:800;font-size:13.3px;margin-bottom:4px">🔎 Chẩn đoán tại ${esc(active.label)}</div>
        <div style="color:#334155;margin-bottom:8px">${esc(active.reason)}</div>
        <div class="swatch-row">
          <span class="swatch-chip"><span class="swatch-dot" style="background:rgb(${active.adRgb.join(',')})"></span> Màu Quảng cáo</span>
          <span style="font-weight:800;color:var(--muted)">↔</span>
          <span class="swatch-chip"><span class="swatch-dot" style="background:rgb(${active.revRgb.join(',')})"></span> Màu Thực tế</span>
        </div>
        <div style="margin-bottom:8px">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:3px">
            <span>🎨 Độ lệch màu CIELAB (ΔE)</span>
            <span style="color:${deColor}">${active.deltaE.toFixed(1)}</span>
          </div>
          <div class="prog-track"><div class="prog-fill" style="width:${dePct}%;background:${deColor}"></div></div>
        </div>
        <div style="margin-bottom:8px">
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:3px">
            <span>🧵 Khác biệt Chi tiết / Đường may</span>
            <span style="color:${edgColor}">${edgPct}%</span>
          </div>
          <div class="prog-track"><div class="prog-fill" style="width:${edgPct}%;background:${edgColor}"></div></div>
        </div>
        <div style="font-size:11.5px;color:var(--muted)">💡 Rê chuột để bật <b>kính lúp 3×</b> hoặc <b>click trực tiếp vào Ảnh thật</b> để soi vùng bất kỳ.</div>
      `;
    };

    const bindStageInteract = (stageId, loupeId, srcCanvas) => {
      const stage = document.getElementById(stageId);
      const loupe = document.getElementById(loupeId);
      if (!stage || !loupe) return;
      const lCtx = loupe.querySelector('canvas').getContext('2d');
      stage.onmousemove = (ev) => {
        if (!state.enableLoupe) {
          loupe.style.display = 'none';
          return;
        }
        const rect = srcCanvas.getBoundingClientRect();
        const u = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
        const v = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
        loupe.style.display = 'block';
        loupe.style.left = `${Math.max(4, Math.min(rect.width - 128, ev.clientX - rect.left - 62))}px`;
        loupe.style.top = `${Math.max(4, Math.min(rect.height - 128, ev.clientY - rect.top - 62))}px`;
        const iw = revImg.naturalWidth || revImg.width;
        const ih = revImg.naturalHeight || revImg.height;
        const side = Math.min(iw, ih);
        const offX = (iw - side) / 2;
        const offY = (ih - side) / 2;
        const crop = side / 3.0;
        const sx = Math.max(0, Math.min(iw - crop, offX + u * side - crop / 2));
        const sy = Math.max(0, Math.min(ih - crop, offY + v * side - crop / 2));
        lCtx.clearRect(0, 0, 124, 124);
        lCtx.drawImage(revImg, sx, sy, crop, crop, 0, 0, 124, 124);
        lCtx.strokeStyle = 'rgba(220,38,38,0.85)';
        lCtx.lineWidth = 1.2;
        lCtx.beginPath();
        lCtx.moveTo(62, 48);
        lCtx.lineTo(62, 76);
        lCtx.moveTo(48, 62);
        lCtx.lineTo(76, 62);
        lCtx.stroke();
      };
      stage.onmouseleave = () => (loupe.style.display = 'none');
      stage.onclick = (ev) => {
        const rect = srcCanvas.getBoundingClientRect();
        const u = Math.max(0.05, Math.min(0.95, (ev.clientX - rect.left) / rect.width));
        const v = Math.max(0.05, Math.min(0.95, (ev.clientY - rect.top) / rect.height));
        ctxObj.manualRoi = buildManualRoi(ctxObj.analysis, u, v);
        ctxObj.activeRoi = ctxObj.manualRoi;
        redrawAll();
      };
    };

    bindStageInteract(`${prefix}_revStage`, `${prefix}_revLoupe`, canRev);
    bindStageInteract(`${prefix}_heatStage`, `${prefix}_heatLoupe`, canHeat);

    document.querySelectorAll(`#${prefix}_layerSwitch .layer-btn`).forEach((btn) => {
      btn.onclick = () => {
        if (btn.disabled) return;
        curLayerMode = btn.dataset.lmode;
        state.visualLayerMode = curLayerMode;
        document.querySelectorAll(`#${prefix}_layerSwitch .layer-btn`).forEach((x) => x.classList.toggle('active', x === btn));
        ctxObj.analysis = analyzeVisualPair14x14(adImg, revImg, serverGrid, curLayerMode);
        ctxObj.activeRoi = ctxObj.analysis.rois[0] || buildManualRoi(ctxObj.analysis, 0.5, 0.5);
        redrawAll();
      };
    });

    document.getElementById(`${prefix}_rngOp`).oninput = (e) => {
      state.opacity = Number(e.target.value) / 100;
      document.getElementById(`${prefix}_lblOp`).textContent = `${e.target.value}%`;
      redrawAll();
    };
    document.getElementById(`${prefix}_chkBox`).onchange = (e) => {
      state.showBBox = e.target.checked;
      redrawAll();
    };
    document.getElementById(`${prefix}_chkLoupe`).onchange = (e) => {
      state.enableLoupe = e.target.checked;
    };
    document.getElementById(`${prefix}_rngZoom`).oninput = (e) => {
      state.zoomFactor = Number(e.target.value) / 10;
      document.getElementById(`${prefix}_lblZoom`).textContent = `${state.zoomFactor.toFixed(1)}×`;
      redrawAll();
    };
    document.getElementById(`${prefix}_fullBtn`).onclick = () => openVisFullscreenModal(ctxObj);

    redrawAll();
  };

  const checkDone = () => {
    loaded++;
    if (loaded === 2) onBothLoaded();
  };
  adImg.onload = checkDone;
  revImg.onload = checkDone;
  adImg.onerror = () => {
    const diag = document.getElementById(`${prefix}_diagBox`);
    if (diag) diag.textContent = 'Không tải được tệp ảnh cục bộ (hãy kiểm tra liên kết thư mục data/images).';
  };
  revImg.onerror = adImg.onerror;
  adImg.src = adSrc;
  revImg.src = revSrc;
}

function computeTwoImgDiffGrid(adImgEl, revImgEl) {
  const res = analyzeVisualPair14x14(adImgEl, revImgEl, null, 'pixel');
  return { grid: res.grid, avgDiff: Math.min(1, res.avgDeAll / 35.0) };
}

/* ==================== AGGREGATION: PRODUCTS (71) & SHOPS (56) ==================== */
function aggregateProductAdvisory(productMeta, reviews) {
  const total = reviews.length;
  const spamRevs = reviews.filter((r) => r.isSpam);
  const delivOnlyRevs = reviews.filter((r) => !r.isSpam && r.only_delivery_issue);
  const validRevs = reviews.filter((r) => !r.isSpam);
  const validN = validRevs.length;

  const avgRating = total
    ? Number((reviews.reduce((s, r) => s + Number(r.rating || 5), 0) / total).toFixed(1))
    : 5.0;

  if (!validN) {
    return {
      ...productMeta,
      total,
      validN: 0,
      spamCount: spamRevs.length,
      deliveryOnlyCount: 0,
      hidden45Count: 0,
      badCount: 0,
      okCount: 0,
      visBadCount: 0,
      txtBadCount: 0,
      avgRating,
      trustScore: 50,
      badRate: 0,
      tier: 'warn',
      sampleConfidence: 'low',
      verdictLabel: '⚪ CHƯA ĐỦ ĐÁNH GIÁ HỢP LỆ',
      summary: 'Các đánh giá hiện có đều thuộc nhóm nhận xu/ngoài lề, chưa đủ căn cứ kết luận.',
      aspectStats: Object.keys(ASPECT_META).map((k) => ({ key: k, count: 0, pct: 0, hitRevs: [] })),
      advices: [{ level: 'warn', icon: '🛡️', title: 'Cần thêm đánh giá thực tế', detail: 'Hãy xem thêm ảnh thật khách chụp trước khi đặt mua.' }],
      strengths: [],
      reviews,
      variants: [],
    };
  }

  const badRevs = validRevs.filter((r) => r.isBad);
  const okRevs = validRevs.filter((r) => !r.isBad);
  const hidden45Revs = badRevs.filter((r) => Number(r.rating || 5) >= 4);
  const badCount = badRevs.length;
  const okCount = okRevs.length;
  const visBadCount = validRevs.filter((r) => r.isVisBad).length;
  const txtBadCount = validRevs.filter((r) => r.isTxtBad).length;
  const badRate = badCount / validN;
  const avgProbBad = validRevs.reduce((s, r) => s + Number(r.prob_overall || 0), 0) / validN;

  const riskScore = 0.55 * avgProbBad + 0.45 * badRate;
  const trustScore = Math.max(5, Math.min(99, Math.round((1 - riskScore) * 100)));

  let tier = 'ok';
  let verdictLabel = '🟢 NÊN MUA — KHỚP QUẢNG CÁO';
  if (trustScore < 55 || badRate >= 0.4) {
    tier = 'bad';
    verdictLabel = '🔴 RỦI RO CAO — DỄ LỆCH QUẢNG CÁO';
  } else if (trustScore < 78 || badRate >= 0.18) {
    tier = 'warn';
    verdictLabel = '🟡 CÂN NHẮC — XEM KỸ LƯU Ý TRƯỚC KHI ĐẶT';
  }

  const sampleConfidence = validN >= 5 ? 'high' : validN >= 3 ? 'medium' : 'low';

  const aspectStats = Object.keys(ASPECT_META)
    .map((k) => {
      const hitRevs = validRevs.filter((r) => Array.isArray(r.aspects) && r.aspects.includes(k));
      return { key: k, count: hitRevs.length, pct: hitRevs.length / validN, hitRevs };
    })
    .sort((a, b) => b.count - a.count);

  const advices = [];
  const strengths = [];
  const aspMap = Object.fromEntries(aspectStats.map((x) => [x.key, x]));

  if (aspMap.size_fit.count > 0) {
    const txtAll = aspMap.size_fit.hitRevs.map((r) => String(r.comment || '').toLowerCase()).join(' ');
    const tooSmall = /bé|nhỏ|chật|ngắn|size\s*xl|tăng\s*size|form\s*nhỏ/.test(txtAll);
    const tooBig = /rộng\s*quá|quá\s*to|bị\s*rộng/.test(txtAll);
    const tip =
      tooSmall && !tooBig
        ? 'Nhiều khách báo form thực tế nhỏ/ngắn hơn mô tả. <b>Mẹo mua hàng: Nên đặt tăng 1 size</b> hoặc nhắn shop hỏi chiều dài thực tế.'
        : tooBig && !tooSmall
        ? 'Có phản ánh sản phẩm rộng hơn ảnh mẫu. <b>Mẹo mua hàng: Cân nhắc lùi 1 size</b> nếu thích mặc gọn.'
        : 'Có phản ánh về form/size chưa chuẩn bảng size. <b>Nên nhắn chiều cao & cân nặng để shop tư vấn</b> trước khi đặt.';
    advices.push({
      level: aspMap.size_fit.pct >= 0.25 ? 'bad' : 'warn',
      icon: '📏',
      title: `Lưu ý Form / Kích cỡ (${aspMap.size_fit.count}/${validN} khách — ${Math.round(aspMap.size_fit.pct * 100)}%)`,
      detail: tip,
    });
  } else {
    strengths.push('📏 Kích cỡ & form dáng ổn định');
  }

  if (aspMap.material.count > 0) {
    const txtAll = aspMap.material.hitRevs.map((r) => String(r.comment || '').toLowerCase()).join(' ');
    const detail = /mỏng|xuyên thấu|xuyên nắng|nóng|bí/.test(txtAll)
      ? 'Khách phản ánh chất vải thực tế <b>mỏng hoặc nóng hơn mô tả quảng cáo</b>. Nếu bạn ưu tiên vải dày dặn, nên cân nhắc kỹ.'
      : 'Có phản ánh chất liệu thực tế chưa tương xứng mô tả (dễ nhăn, hơi thô hoặc kém co giãn).';
    advices.push({
      level: aspMap.material.pct >= 0.25 ? 'bad' : 'warn',
      icon: '🧵',
      title: `Cảnh báo Chất liệu (${aspMap.material.count}/${validN} khách — ${Math.round(aspMap.material.pct * 100)}%)`,
      detail,
    });
  } else {
    strengths.push('🧵 Chất liệu phù hợp mô tả');
  }

  if (aspMap.color.count > 0 || visBadCount >= 2) {
    advices.push({
      level: aspMap.color.pct >= 0.25 || visBadCount / validN >= 0.3 ? 'bad' : 'warn',
      icon: '🎨',
      title: `Lưu ý Màu sắc & Ảnh thật (${aspMap.color.count} phản ánh màu • ${visBadCount}/${validN} ảnh bị báo lệch)`,
      detail: 'Màu ngoài thực tế có sai lệch so với ảnh mẫu. <b>Hãy xem kỹ Thư viện Ảnh Thật bên dưới</b> theo đúng màu bạn định đặt.',
    });
  } else {
    strengths.push('🎨 Màu sắc & diện mạo khớp ảnh shop');
  }

  if (aspMap.design.count > 0) {
    advices.push({
      level: aspMap.design.pct >= 0.2 ? 'bad' : 'warn',
      icon: '👗',
      title: `Cảnh báo Kiểu dáng / Giao sai mẫu (${aspMap.design.count}/${validN} khách — ${Math.round(aspMap.design.pct * 100)}%)`,
      detail: 'Ghi nhận phản ánh khác mẫu hoặc giao nhầm phân loại. <b>Nhớ quay video khi mở gói hàng</b> để dễ đổi trả nếu cần.',
    });
  } else {
    strengths.push('👗 Kiểu dáng & mẫu mã đúng hình');
  }

  if (aspMap.defect.count > 0) {
    advices.push({
      level: aspMap.defect.pct >= 0.2 ? 'bad' : 'warn',
      icon: '🔧',
      title: `Lưu ý Đường may / Hoàn thiện (${aspMap.defect.count}/${validN} khách — ${Math.round(aspMap.defect.pct * 100)}%)`,
      detail: 'Có phản ánh chỉ thừa, bung chỉ hoặc lỗi hoàn thiện nhỏ. <b>Kiểm tra kỹ sản phẩm trước khi bấm Đã nhận hàng</b>.',
    });
  } else {
    strengths.push('🔧 Hoàn thiện & đường may tốt');
  }

  if (hidden45Revs.length > 0) {
    advices.push({
      level: 'warn',
      icon: '⭐',
      title: `Cảnh giác "Điểm mù đánh giá sao": ${hidden45Revs.length} khách vẫn chấm 4–5★ nhưng chê ngầm`,
      detail: `Sản phẩm có điểm trung bình <b>${avgRating}★</b> trông rất cao, nhưng thực tế ${hidden45Revs.length} người chấm 4–5★ vẫn phản ánh hàng có điểm chưa khớp quảng cáo.`,
    });
  }

  if (delivOnlyRevs.length > 0) {
    advices.push({
      level: 'ok',
      icon: '🚚',
      title: `Đã tách riêng ${delivOnlyRevs.length} phản ánh chỉ về giao hàng chậm`,
      detail: 'Lỗi do đơn vị vận chuyển giao chậm không bị tính oan vào độ khớp quảng cáo của sản phẩm.',
    });
  }

  if (spamRevs.length > 0) {
    advices.push({
      level: 'ok',
      icon: '🛡️',
      title: `Đã tự động loại bỏ ${spamRevs.length} bình luận Spam / Nhận xu`,
      detail: 'Các đánh giá viết cho đủ chữ/nhận xu không làm sai lệch điểm tin cậy sản phẩm.',
    });
  }

  const variantMap = new Map();
  for (const r of reviews) {
    const v = String(r.variant || 'Mặc định').trim() || 'Mặc định';
    variantMap.set(v, (variantMap.get(v) || 0) + 1);
  }
  const variants = Array.from(variantMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const summary =
    tier === 'ok'
      ? `Trong <b>${validN} đánh giá thực tế</b>, có <b>${okCount}/${validN} khách xác nhận khớp quảng cáo</b> (Độ tin cậy <b>${trustScore}/100</b>). Bạn có thể yên tâm cân nhắc đặt mua.`
      : tier === 'warn'
      ? `Dù điểm sao hiển thị là <b>${avgRating}★</b>, có <b>${badCount}/${validN} đánh giá (${Math.round(badRate * 100)}%)</b> cho thấy sản phẩm có điểm chưa khớp quảng cáo. Hãy đọc kỹ lưu ý bên dưới trước khi chốt đơn.`
      : `Cảnh báo: <b>${badCount}/${validN} đánh giá (${Math.round(badRate * 100)}%)</b> phản ánh sản phẩm lệch rõ so với quảng cáo (Độ tin cậy chỉ <b>${trustScore}/100</b> dù điểm sao là <b>${avgRating}★</b>).`;

  return {
    ...productMeta,
    total,
    validN,
    spamCount: spamRevs.length,
    deliveryOnlyCount: delivOnlyRevs.length,
    hidden45Count: hidden45Revs.length,
    badCount,
    okCount,
    visBadCount,
    txtBadCount,
    avgRating,
    trustScore,
    badRate,
    tier,
    sampleConfidence,
    verdictLabel,
    summary,
    aspectStats,
    advices,
    strengths,
    reviews,
    variants,
  };
}

function buildProductAndShopCatalog() {
  const th = getThresholds();
  const prodMap = new Map();

  for (const s of state.samples) {
    const key = String(s.product_id || s.product_name);
    if (!prodMap.has(key)) {
      prodMap.set(key, {
        key,
        product_id: s.product_id || '',
        shop_id: s.shop_id || 'unknown',
        product_name: s.product_name,
        sub_category: s.sub_category,
        thumb: s.matched_ad_image,
        ad_images: new Set(s.product_images || (s.matched_ad_image ? [s.matched_ad_image] : [])),
        rawReviews: [],
      });
    } else {
      for (const im of s.product_images || []) prodMap.get(key).ad_images.add(im);
    }

    const pr = state.colab?.samples?.[s.review_id];
    const isLive = Boolean(pr);
    const qCheck = assessReviewQuality(`${s.product_name} ${s.variant}`, s.comment);
    const isBad = isLive ? pr.pred_label === 1 : s.gold_overall === 1;
    const pOv = isLive ? pr.prob_overall : s.gold_overall === 1 ? 0.85 : 0.1;
    const isVisBad = isLive ? pr.prob_visual >= th.visual : s.gold_visual === 1;
    const isTxtBad = isLive ? pr.prob_textual >= th.textual : s.gold_textual === 1;
    const aspects = isLive ? pr.pred_aspects || [] : s.gold_aspects || [];

    prodMap.get(key).rawReviews.push({
      review_id: s.review_id,
      product_id: s.product_id,
      shop_id: s.shop_id,
      variant: s.variant,
      rating: s.rating,
      product_quality_rating: s.product_quality_rating,
      delivery_rating: s.delivery_rating,
      only_delivery_issue: s.only_delivery_issue,
      comment_date: s.comment_date,
      comment: s.comment,
      matched_ad_image: s.matched_ad_image,
      primary_review_image: s.primary_review_image,
      review_images: s.review_images && s.review_images.length ? s.review_images : s.primary_review_image ? [s.primary_review_image] : [],
      isBad,
      isSpam: qCheck.isSpam && !isBad && !isVisBad,
      spamTag: qCheck.tag,
      prob_overall: pOv,
      isVisBad,
      isTxtBad,
      aspects,
      gold_overall: s.gold_overall,
    });
  }

  const prodList = Array.from(prodMap.values()).map((p) =>
    aggregateProductAdvisory(
      {
        key: p.key,
        product_id: p.product_id,
        shop_id: p.shop_id,
        product_name: p.product_name,
        sub_category: p.sub_category,
        thumb: p.thumb,
        ad_images: Array.from(p.ad_images).slice(0, 8),
      },
      p.rawReviews
    )
  );

  prodList.sort(
    (a, b) =>
      (b.hidden45Count > 0 ? 1 : 0) - (a.hidden45Count > 0 ? 1 : 0) ||
      (b.badCount > 0 ? 1 : 0) - (a.badCount > 0 ? 1 : 0) ||
      a.trustScore - b.trustScore ||
      b.total - a.total
  );
  state.products = prodList;

  // Build Shop-level Risk Catalog (56 Shops for Role 2 Moderator)
  const shopMap = new Map();
  for (const p of prodList) {
    const sid = String(p.shop_id || 'unknown');
    if (!shopMap.has(sid)) {
      shopMap.set(sid, {
        shop_id: sid,
        products: [],
        reviews: [],
      });
    }
    shopMap.get(sid).products.push(p);
    shopMap.get(sid).reviews.push(...p.reviews);
  }

  const shopList = Array.from(shopMap.values()).map((sh) => {
    const valid = sh.reviews.filter((r) => !r.isSpam);
    const bad = valid.filter((r) => r.isBad);
    const hidden45 = bad.filter((r) => Number(r.rating || 5) >= 4);
    const delivOnly = valid.filter((r) => r.only_delivery_issue);
    const riskyProducts = sh.products.filter((p) => p.tier === 'bad' || p.badCount >= 2);
    const avgTrust = Math.round(sh.products.reduce((s, p) => s + p.trustScore, 0) / Math.max(1, sh.products.length));
    const avgStar = Number((sh.reviews.reduce((s, r) => s + Number(r.rating || 5), 0) / Math.max(1, sh.reviews.length)).toFixed(1));
    const badRate = bad.length / Math.max(1, valid.length);
    const isRepeat = riskyProducts.length >= 2 || bad.length >= 3;
    const priorityScore = Math.round(badRate * 55 + Math.min(30, bad.length * 6) + (isRepeat ? 15 : 0));

    let riskTier = 'ok';
    if (priorityScore >= 45 || avgTrust < 58 || bad.length >= 3) riskTier = 'bad';
    else if (priorityScore >= 20 || avgTrust < 80 || bad.length >= 1) riskTier = 'warn';

    const aspectCounts = Object.keys(ASPECT_META)
      .map((k) => ({
        key: k,
        count: valid.filter((r) => (r.aspects || []).includes(k)).length,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      key: `shop:${sh.shop_id}`,
      shop_id: sh.shop_id,
      products: sh.products,
      reviews: sh.reviews,
      productCount: sh.products.length,
      riskyProductCount: riskyProducts.length,
      totalReviews: sh.reviews.length,
      validReviews: valid.length,
      badCount: bad.length,
      hidden45Count: hidden45.length,
      deliveryOnlyCount: delivOnly.length,
      avgTrust,
      avgStar,
      badRate,
      isRepeat,
      priorityScore,
      riskTier,
      aspectCounts,
      thumb: sh.products[0]?.thumb || '',
      sub_category: sh.products[0]?.sub_category || 'Fashion',
    };
  });

  shopList.sort((a, b) => b.priorityScore - a.priorityScore || b.badCount - a.badCount || a.avgTrust - b.avgTrust);
  state.shops = shopList;

  if (!state.currentBuyerProdKey || !prodList.some((x) => x.key === state.currentBuyerProdKey)) {
    state.currentBuyerProdKey = prodList[0]?.key || null;
    state.buyerVariant = 'ALL';
  }
  if (!state.currentModKey) {
    state.currentModKey = shopList[0]?.key || null;
  }

  // Update buyer tab counts
  const allChip = document.querySelector('#buyerFilterChips .chip[data-bfilter="all"]');
  if (allChip) allChip.textContent = `Tất cả (${prodList.length})`;

  renderBuyerProductList();
  renderBuyerDetail();
  renderModKpi();
  renderModQueue();
  renderModDetail();
}

/* ==================== ROLE 1: BUYER VIEW (ZERO AI JARGON) ==================== */
function openPhotoCompareModal(adSrc, revSrc, title, sub, metaHtml) {
  document.getElementById('pcTitle').textContent = title || '📸 So sánh Ảnh Shop ↔ Ảnh Thật Khách Chụp';
  document.getElementById('pcSub').textContent = sub || '';
  document.getElementById('pcAdImg').src = adSrc;
  document.getElementById('pcRevImg').src = revSrc;
  document.getElementById('pcMeta').innerHTML = metaHtml || '';
  document.getElementById('photoCompareModal').classList.add('open');
}

function renderBuyerProductList() {
  const wrap = document.getElementById('buyerProductList');
  if (!wrap) return;
  const q = state.buyerQuery.toLowerCase();
  const filtered = state.products.filter((p) => {
    if (state.buyerFilter === 'hidden') {
      if (p.hidden45Count <= 0) return false;
    } else if (state.buyerFilter !== 'all' && p.tier !== state.buyerFilter) {
      return false;
    }
    if (q && !`${p.product_name} ${p.sub_category} ${p.product_id}`.toLowerCase().includes(q)) return false;
    return true;
  });

  if (!filtered.length) {
    wrap.innerHTML = '<div style="padding:18px;text-align:center;color:var(--muted)">Không tìm thấy sản phẩm phù hợp.</div>';
    return;
  }

  wrap.innerHTML = filtered
    .map((p) => {
      const tierTxt = p.tier === 'bad' ? '🔴 Rủi ro cao' : p.tier === 'warn' ? '🟡 Cân nhắc' : '🟢 Nên mua';
      return `
        <div class="sample-item ${p.key === state.currentBuyerProdKey ? 'active' : ''}" data-pkey="${esc(p.key)}">
          <div class="sample-top">
            <span class="verdict-mini ${p.tier}">${tierTxt} • ${p.trustScore}/100</span>
            <span style="font-size:11.5px;font-weight:700;color:#b45309">⭐ ${p.avgRating}★</span>
          </div>
          <div class="sample-mid">
            <div class="pair-thumbs">
              <img src="/images/${encodeURI(p.thumb)}" loading="lazy" alt="Ảnh SP" />
            </div>
            <div class="sample-txt"><b>${esc(p.product_name)}</b></div>
          </div>
          <div class="tag-row">
            <span class="mini-tag">${p.validN} đánh giá thật</span>
            ${p.badCount ? `<span class="mini-tag" style="background:#fee2e2;color:#b91c1c">⚠️ ${p.badCount} báo lệch</span>` : '<span class="mini-tag" style="background:#dcfce7;color:#166534">✅ 100% khớp</span>'}
            ${p.hidden45Count ? `<span class="mini-tag" style="background:#fef3c7;color:#92400e">⭐ ${p.hidden45Count} ca 4–5★ chê ngầm</span>` : ''}
          </div>
        </div>
      `;
    })
    .join('');

  wrap.querySelectorAll('.sample-item').forEach((el) => {
    el.onclick = () => {
      state.currentBuyerProdKey = el.dataset.pkey;
      state.buyerVariant = 'ALL';
      renderBuyerProductList();
      renderBuyerDetail();
    };
  });
}

function renderBuyerDetail() {
  const area = document.getElementById('buyerDetailArea');
  if (!area) return;
  const prod = state.products.find((p) => p.key === state.currentBuyerProdKey);
  if (!prod) {
    area.innerHTML = '<div class="card" style="padding:28px;color:var(--muted)">Chọn một sản phẩm bên trái để xem tư vấn mua hàng nhanh.</div>';
    return;
  }

  const selVar = state.buyerVariant;
  const shownReviews =
    selVar === 'ALL'
      ? prod.reviews
      : prod.reviews.filter((r) => (String(r.variant || 'Mặc định').trim() || 'Mặc định') === selVar);

  const confBadge =
    prod.sampleConfidence === 'high'
      ? `<span class="mini-tag" style="background:#dcfce7;color:#166534">🟢 Đủ dữ liệu (${prod.validN} đánh giá thật)</span>`
      : prod.sampleConfidence === 'medium'
      ? `<span class="mini-tag" style="background:#fef3c7;color:#92400e">🟡 Dữ liệu trung bình (${prod.validN} đánh giá)</span>`
      : `<span class="mini-tag" style="background:#f1f5f9;color:#475569">⚪ Ít dữ liệu (${prod.validN} đánh giá — tham khảo thêm)</span>`;

  // Build flat gallery of customer real photos for selected variant
  const realPhotoTiles = [];
  for (const rv of shownReviews) {
    const imgs = rv.review_images && rv.review_images.length ? rv.review_images : rv.primary_review_image ? [rv.primary_review_image] : [];
    for (const imgPath of imgs) {
      realPhotoTiles.push({
        imgPath,
        adPath: rv.matched_ad_image || prod.thumb,
        variant: rv.variant || 'Mặc định',
        rating: rv.rating,
        isBad: rv.isBad,
        isSpam: rv.isSpam,
        comment: rv.comment,
        review_id: rv.review_id,
      });
    }
  }

  const gapAlert =
    prod.avgRating >= 4.4 && prod.trustScore < 72
      ? `<div style="margin-top:8px;padding:8px 11px;border-radius:9px;background:#fef3c7;border:1px solid #fcd34d;font-size:12.4px;color:#92400e">
          ⚠️ <b>Cảnh giác điểm mù đánh giá sao:</b> Trên sàn hiển thị <b>${prod.avgRating}★</b>, nhưng phân tích nội dung & ảnh thật chỉ đạt <b>${prod.trustScore}/100</b> độ khớp quảng cáo!
        </div>`
      : '';

  area.innerHTML = `
    <!-- 3-SECOND DECISION HERO -->
    <div class="verdict-hero ${prod.tier}">
      <div>
        <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
          <span class="verdict-label ${prod.tier}">${prod.verdictLabel}</span>
          ${confBadge}
          ${prod.spamCount ? `<span class="mini-tag">🛡️ Đã lọc ${prod.spamCount} nhận xu</span>` : ''}
        </div>
        <h2 style="margin:0 0 8px;font-size:17.5px">${esc(prod.product_name)}</h2>
        <div class="nl-xai">${prod.summary}</div>
        ${gapAlert}
        <div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn" href="/shop-preview/${encodeURIComponent(prod.product_id)}" target="_blank">🛒 Mở trang mô phỏng Shopee (Test Extension 1-Click)</a>
          <button class="btn" id="buyerJumpModBtn">🛡️ Xem dưới góc độ Kiểm duyệt Sàn</button>
        </div>
      </div>

      <div class="star-vs-trust">
        <div class="svt-col">
          <div class="svt-lbl">Điểm sao trên sàn</div>
          <div class="svt-num" style="color:#d97706">⭐ ${prod.avgRating}</div>
          <div class="svt-sub">thang 5.0 sao</div>
        </div>
        <div style="font-weight:900;color:#94a3b8;font-size:16px">↔</div>
        <div class="svt-col" style="background:${prod.tier === 'bad' ? '#fef2f2' : prod.tier === 'warn' ? '#fffbeb' : '#f0fdf4'}">
          <div class="svt-lbl">Độ khớp quảng cáo</div>
          <div class="svt-num" style="color:${prod.tier === 'bad' ? '#b91c1c' : prod.tier === 'warn' ? '#b45309' : '#15803d'}">${prod.trustScore}<span style="font-size:14px">/100</span></div>
          <div class="svt-sub">${prod.okCount}/${prod.validN} khớp ảnh & mô tả</div>
        </div>
      </div>
    </div>

    <!-- ACTIONABLE TIPS FOR BUYER -->
    <div class="card pillar">
      <div class="pillar-h">
        <span>💡 Cần lưu ý gì trước khi đặt mua?</span>
        <span style="font-size:12px;color:var(--muted)">Tóm tắt ngắn gọn từ phản hồi của người đã mua</span>
      </div>
      <div class="advice-list">
        ${prod.advices
          .map(
            (a) => `
          <div class="advice-item ${a.level}">
            <span style="font-size:18px;line-height:1.2">${a.icon}</span>
            <div>
              <div style="font-weight:800;margin-bottom:2px">${esc(a.title)}</div>
              <div style="color:#334155">${a.detail}</div>
            </div>
          </div>`
          )
          .join('')}
        ${
          prod.strengths.length
            ? `<div class="advice-item ok">
                <span style="font-size:18px;line-height:1.2">✅</span>
                <div>
                  <div style="font-weight:800;margin-bottom:4px">Điểm cộng được khách mua trước xác nhận</div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap">${prod.strengths
                    .map((s) => `<span class="mini-tag" style="background:#dcfce7;color:#166534">${esc(s)}</span>`)
                    .join('')}</div>
                </div>
              </div>`
            : ''
        }
      </div>
    </div>

    <!-- VARIANT FILTER + PHOTO GALLERY (AD VS REAL CUSTOMER PHOTOS) -->
    <div class="card pillar">
      <div class="pillar-h">
        <span>📸 So sánh nhanh: Ảnh Shop đăng ↔ Ảnh Thật Khách chụp (${realPhotoTiles.length} ảnh thật)</span>
        <span style="font-size:12px;color:var(--muted)">Bấm vào bất kỳ ảnh thật nào để phóng to so sánh cạnh ảnh Shop</span>
      </div>
      ${
        prod.variants.length > 1
          ? `<div class="variant-bar" id="buyerVariantBar">
              <button class="chip ${selVar === 'ALL' ? 'active' : ''}" data-var="ALL">Tất cả phân loại (${prod.reviews.length})</button>
              ${prod.variants
                .map(
                  (v) =>
                    `<button class="chip ${selVar === v.name ? 'active' : ''}" data-var="${esc(v.name)}">${esc(v.name)} (${v.count})</button>`
                )
                .join('')}
            </div>`
          : ''
      }
      <div class="gallery-compare">
        <div class="gallery-panel">
          <div style="font-size:12.2px;font-weight:800;color:#1e40af">📢 Ảnh Shop đăng bán (${prod.ad_images.length})</div>
          <div class="gallery-grid" style="grid-template-columns:repeat(2,1fr)">
            ${prod.ad_images
              .slice(0, 6)
              .map(
                (p) => `
                <div class="photo-tile" data-ad-zoom="/images/${encodeURI(p)}">
                  <img src="/images/${encodeURI(p)}" loading="lazy" alt="Ảnh shop" />
                </div>`
              )
              .join('')}
          </div>
        </div>
        <div class="gallery-panel">
          <div style="font-size:12.2px;font-weight:800;color:#0f172a">📷 Ảnh thật khách chụp ${selVar !== 'ALL' ? `(Phân loại: ${esc(selVar)})` : '(Tất cả phân loại)'}</div>
          <div class="gallery-grid" id="buyerRealGallery">
            ${
              realPhotoTiles.length
                ? realPhotoTiles
                    .slice(0, 18)
                    .map(
                      (t, idx) => `
                    <div class="photo-tile ${t.isBad ? 'bad' : 'ok'}" data-pidx="${idx}" title="Bấm để phóng to so sánh với ảnh shop">
                      <img src="/images/${encodeURI(t.imgPath)}" loading="lazy" alt="Ảnh khách chụp" />
                      <div class="photo-tile-badge" style="${t.isBad ? 'background:rgba(185,28,28,0.88)' : ''}">
                        ${t.isBad ? '⚠️ Lệch' : '✅ Khớp'} • ${t.rating}★ • ${esc(t.variant.slice(0, 14))}
                      </div>
                    </div>`
                    )
                    .join('')
                : '<div style="font-size:12.5px;color:var(--muted);padding:12px">Chưa có ảnh thật cho phân loại này.</div>'
            }
          </div>
        </div>
      </div>
    </div>

    <!-- 5 CONSUMER CRITERIA -->
    <div class="card pillar">
      <div class="pillar-h">
        <span>📊 Mức độ phàn nàn theo 5 tiêu chí Thời trang</span>
      </div>
      <div class="aspect-grid">
        ${prod.aspectStats
          .map((as) => {
            const meta = ASPECT_META[as.key];
            const pct = Math.round(as.pct * 100);
            const hit = as.count > 0;
            return `
            <div class="asp-card ${as.pct >= 0.2 ? 'hit' : ''}">
              <div class="asp-head">
                <span>${meta.icon} ${meta.label}</span>
                <span style="color:${hit ? '#b91c1c' : '#15803d'}">${as.count}/${prod.validN} (${pct}%)</span>
              </div>
              <div class="prog-track"><div class="prog-fill" style="width:${pct}%;background:${as.pct >= 0.25 ? '#dc2626' : hit ? '#ea580c' : '#16a34a'}"></div></div>
            </div>`;
          })
          .join('')}
      </div>
    </div>

    <!-- CUSTOMER REVIEWS -->
    <div class="card pillar">
      <div class="pillar-h">
        <span>💬 Đánh giá từ người đã mua (${shownReviews.length} bình luận${selVar !== 'ALL' ? ` — ${esc(selVar)}` : ''})</span>
        <span style="font-size:12px;color:var(--muted)">Ưu tiên đưa các góp ý quan trọng lên trước</span>
      </div>
      <div class="prod-rev-list">
        ${[...shownReviews]
          .sort((a, b) => Number(b.isBad) - Number(a.isBad) || Number(b.prob_overall) - Number(a.prob_overall))
          .map(
            (rv) => `
          <div class="prod-rev-row ${rv.isSpam ? 'spam' : rv.only_delivery_issue ? 'delivery' : rv.isBad ? 'bad' : ''}">
            <img src="/images/${encodeURI(rv.primary_review_image)}" loading="lazy" class="buyer-rev-img" data-ad="/images/${encodeURI(rv.matched_ad_image || prod.thumb)}" data-rev="/images/${encodeURI(rv.primary_review_image)}" data-var="${esc(rv.variant)}" data-txt="${esc(rv.comment)}" data-star="${rv.rating}" />
            <div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px">
                <span style="font-size:12px;font-weight:800;color:#d97706">${'★'.repeat(Math.max(1, Math.min(5, rv.rating)))} (${rv.rating}★)</span>
                <span class="verdict-mini ${rv.isSpam ? 'neu' : rv.isBad ? 'bad' : 'ok'}">
                  ${rv.isSpam ? `🚫 Đã lọc nhận xu` : rv.isBad ? '⚠️ Không khớp quảng cáo' : '✅ Khớp quảng cáo'}
                </span>
                ${rv.isBad && rv.rating >= 4 ? '<span class="mini-tag" style="background:#fef3c7;color:#92400e">⭐ 4–5★ nhưng chê ngầm</span>' : ''}
                ${rv.only_delivery_issue ? '<span class="mini-tag" style="background:#e0f2fe;color:#0369a1">🚚 Chỉ phàn nàn giao hàng</span>' : ''}
                ${rv.variant ? `<span class="mini-tag">${esc(rv.variant)}</span>` : ''}
                ${rv.comment_date ? `<span style="font-size:11px;color:var(--muted)">${fmtDate(rv.comment_date)}</span>` : ''}
              </div>
              <div style="font-size:13.2px;color:#1e293b">${esc(rv.comment)}</div>
              ${
                (rv.aspects || []).length
                  ? `<div class="tag-row">${rv.aspects
                      .map((a) => `<span class="mini-tag" style="background:#fee2e2;color:#b91c1c">${ASPECT_META[a]?.icon || ''} ${ASPECT_META[a]?.label || a}</span>`)
                      .join('')}</div>`
                  : ''
              }
            </div>
            <div>
              <button class="btn buyer-jump-xai" data-rid="${esc(rv.review_id)}" style="font-size:11.8px;white-space:nowrap">🔬 Xem giải thích AI</button>
            </div>
          </div>`
          )
          .join('')}
      </div>
    </div>
  `;

  area.querySelectorAll('#buyerVariantBar .chip').forEach((btn) => {
    btn.onclick = () => {
      state.buyerVariant = btn.dataset.var;
      renderBuyerDetail();
    };
  });

  area.querySelectorAll('#buyerRealGallery .photo-tile').forEach((el) => {
    el.onclick = () => {
      const t = realPhotoTiles[Number(el.dataset.pidx)];
      if (!t) return;
      openPhotoCompareModal(
        `/images/${encodeURI(t.adPath)}`,
        `/images/${encodeURI(t.imgPath)}`,
        `📸 So sánh Ảnh Shop ↔ Ảnh Thật (${t.variant})`,
        `Khách chấm ${t.rating}★ • ${t.isBad ? '⚠️ Phản ánh có điểm chưa khớp quảng cáo' : '✅ Khớp quảng cáo'}`,
        `<b>Bình luận của khách:</b> “${esc(t.comment)}”`
      );
    };
  });

  area.querySelectorAll('.buyer-rev-img').forEach((im) => {
    im.onclick = () => {
      openPhotoCompareModal(
        im.dataset.ad,
        im.dataset.rev,
        `📸 So sánh Ảnh Shop ↔ Ảnh Thật (${im.dataset.var || 'Mặc định'})`,
        `Khách chấm ${im.dataset.star}★`,
        `<b>Bình luận:</b> “${esc(im.dataset.txt)}”`
      );
    };
  });

  area.querySelectorAll('.buyer-jump-xai').forEach((btn) => {
    btn.onclick = () => jumpToExpertSample(btn.dataset.rid);
  });

  const jumpMod = document.getElementById('buyerJumpModBtn');
  if (jumpMod) {
    jumpMod.onclick = () => {
      state.modView = 'products';
      state.currentModKey = `product:${prod.product_id}`;
      switchRole('moderator');
      renderModQueue();
      renderModDetail();
    };
  }
}

/* ==================== ROLE 2: PLATFORM MODERATOR (TRUST & SAFETY) ==================== */
function renderModKpi() {
  const wrap = document.getElementById('modKpiStrip');
  if (!wrap) return;
  const highShops = state.shops.filter((s) => s.riskTier === 'bad').length;
  const repeatShops = state.shops.filter((s) => s.isRepeat).length;
  const delivCases = state.samples.filter((s) => s.only_delivery_issue).length;
  const handled = Object.keys(state.moderation.decisions || {}).length;

  wrap.innerHTML = `
    <div class="m-card">
      <div class="m-title">🏪 Gian hàng / Sản phẩm giám sát</div>
      <div class="m-val" style="color:#1e40af">${state.shops.length} Shop <span style="font-size:14px;color:var(--muted)">/ ${state.products.length} SP</span></div>
      <div style="font-size:11.5px;color:var(--muted)">100% gian hàng độc lập (Test Gold)</div>
    </div>
    <div class="m-card">
      <div class="m-title">🚨 Gian hàng Rủi ro cao / Tái phạm</div>
      <div class="m-val" style="color:#b91c1c">${highShops} <span style="font-size:13px;color:#9a3412">(${repeatShops} shop tái phạm)</span></div>
      <div style="font-size:11.5px;color:var(--muted)">Ưu tiên xử lý đầu hàng đợi</div>
    </div>
    <div class="m-card">
      <div class="m-title">🚚 Ca lỗi giao hàng (Miễn phạt Shop)</div>
      <div class="m-val" style="color:#0369a1">${delivCases} ca</div>
      <div style="font-size:11.5px;color:var(--muted)">Chỉ phàn nàn shipper/giao chậm, SP khớp QC</div>
    </div>
    <div class="m-card">
      <div class="m-title">✅ Đã ra quyết định kiểm duyệt</div>
      <div class="m-val" style="color:#15803d">${handled} mục</div>
      <div style="font-size:11.5px;color:var(--muted)">Lưu bền vững + Xuất biên bản CSV</div>
    </div>
  `;
}

function renderModQueue() {
  const listEl = document.getElementById('modQueueList');
  if (!listEl) return;
  const q = state.modQuery.toLowerCase();
  const decs = state.moderation.decisions || {};

  document.querySelectorAll('#modViewToggle .layer-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.mview === state.modView);
  });

  if (state.modView === 'shops') {
    const filtered = state.shops.filter((sh) => {
      const dec = decs[sh.key];
      if (state.modFilter === 'high' && sh.riskTier !== 'bad') return false;
      if (state.modFilter === 'repeat' && !sh.isRepeat) return false;
      if (state.modFilter === 'delivery' && sh.deliveryOnlyCount <= 0) return false;
      if (state.modFilter === 'done' && !dec) return false;
      if (q) {
        const hay = `${sh.shop_id} ${sh.sub_category} ${sh.products.map((p) => p.product_name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      listEl.innerHTML = '<div style="padding:18px;text-align:center;color:var(--muted)">Không có gian hàng nào khớp bộ lọc.</div>';
      return;
    }

    listEl.innerHTML = filtered
      .map((sh) => {
        const dec = decs[sh.key];
        const act = dec ? MOD_ACTIONS[dec.action] : null;
        return `
          <div class="sample-item ${sh.key === state.currentModKey ? 'active' : ''}" data-mkey="${esc(sh.key)}">
            <div class="sample-top">
              <span class="verdict-mini ${sh.riskTier}">${sh.riskTier === 'bad' ? '🔴 Rủi ro cao' : sh.riskTier === 'warn' ? '🟡 Theo dõi' : '🟢 Ổn định'} • Điểm ${sh.priorityScore}</span>
              <span style="font-size:11px;font-weight:700;color:var(--muted)">Shop #${esc(sh.shop_id.slice(-6))}</span>
            </div>
            <div class="sample-mid">
              <div class="pair-thumbs"><img src="/images/${encodeURI(sh.thumb)}" loading="lazy" /></div>
              <div class="sample-txt">
                <b>Gian hàng #${esc(sh.shop_id)}</b><br/>
                ${sh.productCount} SP • ${sh.badCount}/${sh.validReviews} vi phạm • Tin cậy TB ${sh.avgTrust}/100
              </div>
            </div>
            <div class="tag-row">
              ${sh.isRepeat ? '<span class="mini-tag" style="background:#fee2e2;color:#991b1b">🔁 Tái phạm</span>' : ''}
              ${sh.deliveryOnlyCount ? `<span class="mini-tag" style="background:#e0f2fe;color:#0369a1">🚚 ${sh.deliveryOnlyCount} lỗi ship</span>` : ''}
              ${act ? `<span class="mini-tag" style="background:${act.badgeBg};color:${act.badgeCol}">${act.label}</span>` : ''}
            </div>
          </div>
        `;
      })
      .join('');
  } else {
    const filtered = state.products.filter((p) => {
      const mkey = `product:${p.product_id}`;
      const dec = decs[mkey];
      if (state.modFilter === 'high' && p.tier !== 'bad') return false;
      if (state.modFilter === 'repeat' && p.badCount < 2) return false;
      if (state.modFilter === 'delivery' && p.deliveryOnlyCount <= 0) return false;
      if (state.modFilter === 'done' && !dec) return false;
      if (q && !`${p.product_name} ${p.product_id} ${p.shop_id}`.toLowerCase().includes(q)) return false;
      return true;
    });

    if (!filtered.length) {
      listEl.innerHTML = '<div style="padding:18px;text-align:center;color:var(--muted)">Không có sản phẩm nào khớp bộ lọc.</div>';
      return;
    }

    listEl.innerHTML = filtered
      .map((p) => {
        const mkey = `product:${p.product_id}`;
        const dec = decs[mkey];
        const act = dec ? MOD_ACTIONS[dec.action] : null;
        return `
          <div class="sample-item ${mkey === state.currentModKey ? 'active' : ''}" data-mkey="${esc(mkey)}">
            <div class="sample-top">
              <span class="verdict-mini ${p.tier}">${p.tier === 'bad' ? '🔴 Vi phạm cao' : p.tier === 'warn' ? '🟡 Cần soi' : '🟢 An toàn'} • ${p.trustScore}/100</span>
              <span style="font-size:11px;color:var(--muted)">Shop #${esc(p.shop_id.slice(-5))}</span>
            </div>
            <div class="sample-mid">
              <div class="pair-thumbs"><img src="/images/${encodeURI(p.thumb)}" loading="lazy" /></div>
              <div class="sample-txt"><b>${esc(p.product_name)}</b></div>
            </div>
            <div class="tag-row">
              <span class="mini-tag" style="background:#fee2e2;color:#b91c1c">⚠️ ${p.badCount}/${p.validN} lệch</span>
              ${p.deliveryOnlyCount ? `<span class="mini-tag" style="background:#e0f2fe;color:#0369a1">🚚 ${p.deliveryOnlyCount} lỗi ship</span>` : ''}
              ${act ? `<span class="mini-tag" style="background:${act.badgeBg};color:${act.badgeCol}">${act.label}</span>` : ''}
            </div>
          </div>
        `;
      })
      .join('');
  }

  listEl.querySelectorAll('.sample-item').forEach((el) => {
    el.onclick = () => {
      state.currentModKey = el.dataset.mkey;
      renderModQueue();
      renderModDetail();
    };
  });
}

function renderModDetail() {
  const area = document.getElementById('modDetailArea');
  if (!area) return;

  const isShop = String(state.currentModKey || '').startsWith('shop:');
  let target = null;
  if (isShop) {
    target = state.shops.find((s) => s.key === state.currentModKey) || state.shops[0];
    if (target) state.currentModKey = target.key;
  } else {
    const pid = String(state.currentModKey || '').replace(/^product:/, '');
    target = state.products.find((p) => p.product_id === pid) || state.products[0];
    if (target) state.currentModKey = `product:${target.product_id}`;
  }
  if (!target) {
    area.innerHTML = '<div class="card" style="padding:28px;color:var(--muted)">Chọn một gian hàng hoặc sản phẩm để mở hồ sơ bằng chứng.</div>';
    return;
  }

  const mkey = isShop ? target.key : `product:${target.product_id}`;
  const existingDec = state.moderation.decisions?.[mkey] || null;
  state.modDraftAction = existingDec ? existingDec.action : (isShop ? target.riskTier === 'bad' : target.tier === 'bad') ? 'warn_shop' : 'dismiss_delivery';

  const reviews = target.reviews || [];
  const violRevs = reviews.filter((r) => !r.isSpam && r.isBad);
  const delivRevs = reviews.filter((r) => !r.isSpam && r.only_delivery_issue);
  const targetTitle = isShop ? `Gian hàng #${target.shop_id} (${target.productCount} sản phẩm)` : target.product_name;
  const shopId = target.shop_id;
  const trustScore = isShop ? target.avgTrust : target.trustScore;
  const avgStar = isShop ? target.avgStar : target.avgRating;
  const tier = isShop ? target.riskTier : target.tier;

  // Prepare Knowledge Graph summary for this Shop/Product
  const topAsps = isShop
    ? target.aspectCounts.filter((a) => a.count > 0).map((a) => a.key)
    : target.aspectStats.filter((a) => a.count > 0).map((a) => a.key);
  const adClaims = isShop
    ? target.products.slice(0, 3).map((p) => p.product_name.slice(0, 24))
    : AD_CLAIM_CUES.filter((c) => matchWholePhrase(target.product_name, c)).slice(0, 3);
  const obsAttrs = violRevs.length
    ? topAsps.map((k) => `${ASPECT_META[k]?.label || k} bị tố cáo`)
    : delivRevs.length
    ? ['Chỉ phàn nàn shipper giao chậm']
    : ['Khách xác nhận đúng quảng cáo'];

  const kgSvg = buildKnowledgeGraphSvg({
    shopId,
    productName: isShop ? `${target.productCount} SP thuộc Shop` : target.product_name,
    adClaims: adClaims.length ? adClaims : ['Mô tả & ảnh mẫu gian hàng'],
    observedAttrs: obsAttrs,
    aspects: topAsps,
    isBad: violRevs.length > 0,
    isDeliveryOnly: violRevs.length === 0 && delivRevs.length > 0,
    reviewLabel: `${violRevs.length} ca lệch / ${reviews.length} mẫu`,
  });

  area.innerHTML = `
    <!-- EVIDENCE DOSSIER HERO -->
    <div class="verdict-hero ${tier}">
      <div>
        <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
          <span class="verdict-label ${tier}">${tier === 'bad' ? '🚨 ƯU TIÊN XỬ LÝ CAO' : tier === 'warn' ? '🟡 CẦN THEO DÕI' : '🟢 GIAN HÀNG AN TOÀN'}</span>
          <span class="mini-tag">Shop #${esc(shopId)}</span>
          ${isShop && target.isRepeat ? '<span class="mini-tag" style="background:#fee2e2;color:#991b1b">🔁 Cảnh báo tái phạm</span>' : ''}
          ${
            existingDec
              ? `<span class="mini-tag" style="background:${MOD_ACTIONS[existingDec.action]?.badgeBg || '#e2e8f0'};color:${MOD_ACTIONS[existingDec.action]?.badgeCol || '#0f172a'}">Đã duyệt: ${MOD_ACTIONS[existingDec.action]?.label || existingDec.action}</span>`
              : '<span class="mini-tag" style="background:#f1f5f9;color:#475569">⏳ Chờ kiểm duyệt</span>'
          }
        </div>
        <h2 style="margin:0 0 6px;font-size:17px">${esc(targetTitle)}</h2>
        <div class="nl-xai">
          Phát hiện <b>${violRevs.length}/${reviews.length} đánh giá vi phạm nhất quán</b> (gồm <b>${isShop ? target.hidden45Count : target.hidden45Count} ca 4–5★ chê ngầm</b>).
          ${
            delivRevs.length
              ? `<br/>🚚 <b>Lưu ý chống phạt oan:</b> Có <b>${delivRevs.length} phản ánh chỉ về vận chuyển/shipper</b> đã được tách riêng khỏi chỉ số vi phạm sản phẩm.`
              : ''
          }
        </div>
      </div>

      <div class="star-vs-trust">
        <div class="svt-col">
          <div class="svt-lbl">Sao hiển thị</div>
          <div class="svt-num" style="color:#d97706">⭐ ${avgStar}</div>
          <div class="svt-sub">${reviews.length} mẫu kiểm tra</div>
        </div>
        <div style="font-weight:900;color:#94a3b8">↔</div>
        <div class="svt-col">
          <div class="svt-lbl">Trust Score</div>
          <div class="svt-num" style="color:${tier === 'bad' ? '#b91c1c' : tier === 'warn' ? '#b45309' : '#15803d'}">${trustScore}/100</div>
          <div class="svt-sub">${violRevs.length} bằng chứng lệch</div>
        </div>
      </div>
    </div>

    <!-- MODERATION ACTION WORKFLOW -->
    <div class="card pillar">
      <div class="pillar-h">
        <span>⚖️ Ra Quyết định Kiểm duyệt & Lưu Hồ sơ (Audit Log)</span>
        <span style="font-size:12px;color:var(--muted)">Lưu trực tiếp vào <code>data/processed/moderation_decisions.json</code></span>
      </div>
      <div class="mod-action-panel">
        <div style="font-size:12.5px;font-weight:700;color:#334155">Chọn biện pháp xử lý:</div>
        <div class="mod-btn-row" id="modActionChoices">
          ${Object.entries(MOD_ACTIONS)
            .map(
              ([k, meta]) => `
              <button class="mod-choice ${state.modDraftAction === k ? meta.cls : ''}" data-act="${k}">${meta.label}</button>`
            )
            .join('')}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">
          <input id="modNoteInput" type="text" placeholder="Ghi chú biên bản xử lý (VD: Yêu cầu Shop chụp lại ảnh thật không chỉnh màu quá mức)..." value="${esc(existingDec?.note || '')}" style="flex:1;min-width:240px;padding:8px 11px;border-radius:9px;border:1px solid var(--border);font-size:13px" />
          <button id="modSaveBtn" class="btn btn-primary">💾 Lưu Quyết định</button>
          ${existingDec ? '<button id="modResetBtn" class="btn">↩️ Gỡ quyết định</button>' : ''}
        </div>
      </div>
    </div>

    <!-- KNOWLEDGE GRAPH -->
    <div class="card pillar">
      <div class="pillar-h">
        <span>🕸️ Đồ thị Tri thức Truy vết Mâu thuẫn (Fashion Knowledge Graph)</span>
        <span style="font-size:12px;color:var(--muted)">Đường đi bằng chứng: Shop → Product → Claims ↔ Reviews → Aspects</span>
      </div>
      ${kgSvg}
    </div>

    <!-- EVIDENCE & DELIVERY-ONLY SEPARATION -->
    <div class="card pillar">
      <div class="pillar-h">
        <span>🗂️ Hồ sơ Bằng chứng theo Thời gian (${reviews.length} đánh giá)</span>
        <span style="font-size:12px;color:var(--muted)">Sắp xếp vi phạm & ngày mới nhất lên đầu</span>
      </div>
      <div class="prod-rev-list">
        ${[...reviews]
          .sort((a, b) => Number(b.isBad) - Number(a.isBad) || String(b.comment_date || '').localeCompare(String(a.comment_date || '')))
          .map(
            (rv) => `
          <div class="prod-rev-row ${rv.only_delivery_issue ? 'delivery' : rv.isBad ? 'bad' : ''}">
            <img src="/images/${encodeURI(rv.primary_review_image)}" loading="lazy" />
            <div>
              <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:4px">
                <span class="verdict-mini ${rv.isBad ? 'bad' : rv.only_delivery_issue ? 'neu' : 'ok'}">
                  ${rv.isBad ? `⚠️ Vi phạm (${pctStr(rv.prob_overall)})` : rv.only_delivery_issue ? '🚚 Lỗi giao hàng (Miễn phạt)' : '✅ Khớp'}
                </span>
                <span class="mini-tag">SP: ${rv.product_quality_rating}★ | Ship: ${rv.delivery_rating}★</span>
                ${rv.variant ? `<span class="mini-tag">${esc(rv.variant)}</span>` : ''}
                ${rv.comment_date ? `<span style="font-size:11px;color:var(--muted)">📅 ${fmtDate(rv.comment_date)}</span>` : ''}
              </div>
              <div style="font-size:13px;color:#1e293b">${esc(rv.comment)}</div>
            </div>
            <div>
              <button class="btn mod-jump-xai" data-rid="${esc(rv.review_id)}" style="font-size:11.8px;white-space:nowrap">🔬 Soi XAI</button>
            </div>
          </div>`
          )
          .join('')}
      </div>
    </div>

    <!-- AUDIT LOG -->
    <div class="card pillar">
      <div class="pillar-h">
        <span>📜 Nhật ký Kiểm duyệt gần đây (${(state.moderation.audit_log || []).length} lượt)</span>
        <a class="btn" href="/api/moderation/export.csv" style="font-size:12px">📥 Xuất Biên bản CSV</a>
      </div>
      ${
        (state.moderation.audit_log || []).length
          ? `<table class="bench">
              <thead><tr><th>Thời gian</th><th>Đối tượng</th><th>Biện pháp xử lý</th><th>Ghi chú</th></tr></thead>
              <tbody>
                ${state.moderation.audit_log
                  .slice(0, 10)
                  .map(
                    (lg) => `
                  <tr>
                    <td style="white-space:nowrap;font-size:12px">${new Date(lg.updated_at).toLocaleString('vi-VN')}</td>
                    <td><b>${lg.target_type === 'shop' ? '🏪 Shop' : '📦 SP'} #${esc(lg.target_id.slice(-7))}</b><br/><span style="font-size:11.5px;color:var(--muted)">${esc(lg.target_name.slice(0, 48))}</span></td>
                    <td><span class="mini-tag" style="background:${MOD_ACTIONS[lg.action]?.badgeBg || '#e2e8f0'};color:${MOD_ACTIONS[lg.action]?.badgeCol || '#0f172a'}">${esc(lg.action_label)}</span></td>
                    <td style="font-size:12.5px">${esc(lg.note || '—')}</td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>`
          : '<div style="font-size:13px;color:var(--muted)">Chưa có quyết định kiểm duyệt nào được lưu. Chọn biện pháp xử lý ở trên và bấm <b>Lưu Quyết định</b>.</div>'
      }
    </div>
  `;

  area.querySelectorAll('#modActionChoices .mod-choice').forEach((btn) => {
    btn.onclick = () => {
      state.modDraftAction = btn.dataset.act;
      area.querySelectorAll('#modActionChoices .mod-choice').forEach((x) => {
        const k = x.dataset.act;
        x.className = 'mod-choice' + (k === state.modDraftAction ? ' ' + MOD_ACTIONS[k].cls : '');
      });
    };
  });

  const saveBtn = document.getElementById('modSaveBtn');
  if (saveBtn) {
    saveBtn.onclick = async () => {
      const note = document.getElementById('modNoteInput').value.trim();
      const payload = {
        target_type: isShop ? 'shop' : 'product',
        target_id: isShop ? target.shop_id : target.product_id,
        target_name: targetTitle,
        shop_id: shopId,
        action: state.modDraftAction,
        action_label: MOD_ACTIONS[state.modDraftAction]?.label || state.modDraftAction,
        note,
        trust_score: trustScore,
        bad_count: violRevs.length,
      };
      const r = await fetch('/api/moderation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const j = await r.json();
      if (r.ok && j.store) {
        state.moderation = j.store;
        renderModKpi();
        renderModQueue();
        renderModDetail();
        toast(`✅ Đã lưu quyết định kiểm duyệt: ${payload.action_label}`);
      } else {
        toast('❌ ' + (j.error || 'Lỗi lưu kiểm duyệt'));
      }
    };
  }

  const resetBtn = document.getElementById('modResetBtn');
  if (resetBtn) {
    resetBtn.onclick = async () => {
      const r = await fetch(`/api/moderation/${encodeURIComponent(mkey)}`, { method: 'DELETE' });
      const j = await r.json();
      if (r.ok && j.store) {
        state.moderation = j.store;
        renderModKpi();
        renderModQueue();
        renderModDetail();
        toast('↩️ Đã gỡ quyết định kiểm duyệt.');
      }
    };
  }

  area.querySelectorAll('.mod-jump-xai').forEach((btn) => {
    btn.onclick = () => jumpToExpertSample(btn.dataset.rid);
  });
}

/* ==================== ROLE 3.1: EXPERT INSPECTOR (470 TEST GOLD) ==================== */
function applyFilter(resetLimit = true) {
  if (resetLimit) state.inspectorLimit = 60;
  const q = state.query.toLowerCase();
  state.filtered = state.samples.filter((s) => {
    const pred = state.colab?.samples?.[s.review_id];
    const isBad = pred ? pred.pred_label === 1 : s.gold_overall === 1;
    const isVis = s.gold_visual === 1;
    const isTxt = s.gold_textual === 1;
    const isHidden45 = s.gold_overall === 1 && Number(s.rating || 5) >= 4;
    const isError = pred ? pred.pred_label !== s.gold_overall : false;

    if (state.filter === 'bad' && !isBad) return false;
    if (state.filter === 'ok' && isBad) return false;
    if (state.filter === 'vis' && !isVis) return false;
    if (state.filter === 'txt' && !isTxt) return false;
    if (state.filter === 'hidden45' && !isHidden45) return false;
    if (state.filter === 'delivery' && !s.only_delivery_issue) return false;
    if (state.filter === 'errors' && !isError) return false;

    if (q) {
      const hay = `${s.review_id} ${s.product_id} ${s.shop_id} ${s.product_name} ${s.comment} ${s.variant}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  // Update dynamic counts on special chips
  const hiddenCnt = state.samples.filter((s) => s.gold_overall === 1 && Number(s.rating || 5) >= 4).length;
  const delivCnt = state.samples.filter((s) => s.only_delivery_issue).length;
  const errCnt = state.colab ? state.samples.filter((s) => state.colab.samples?.[s.review_id] && state.colab.samples[s.review_id].pred_label !== s.gold_overall).length : 0;
  const cH = document.querySelector('#filterChips .chip[data-filter="hidden45"]');
  const cD = document.querySelector('#filterChips .chip[data-filter="delivery"]');
  const cE = document.querySelector('#filterChips .chip[data-filter="errors"]');
  if (cH) cH.textContent = `⭐ 4–5★ chê ngầm (${hiddenCnt})`;
  if (cD) cD.textContent = `🚚 Lỗi giao hàng (${delivCnt})`;
  if (cE) cE.textContent = `❌ Đoán sai (${errCnt})`;

  renderSampleList();
}

function renderSampleList() {
  const list = document.getElementById('sampleList');
  if (!list) return;
  if (!state.filtered.length) {
    list.innerHTML = '<div style="padding:18px;text-align:center;color:var(--muted)">Không tìm thấy mẫu phù hợp.</div>';
    return;
  }

  const visible = state.filtered.slice(0, state.inspectorLimit);
  const remaining = state.filtered.length - visible.length;

  list.innerHTML =
    visible
      .map((s) => {
        const pr = state.colab?.samples?.[s.review_id];
        const bad = pr ? pr.pred_label === 1 : s.gold_overall === 1;
        const mismatch = pr && pr.pred_label !== s.gold_overall;
        const badgeText = pr
          ? bad
            ? `⚠️ KHÔNG NHẤT QUÁN (${pctStr(pr.prob_overall)})`
            : `✅ NHẤT QUÁN (${pctStr(1 - pr.prob_overall)})`
          : bad
          ? '⚠️ KHÔNG NHẤT QUÁN (Gold)'
          : '✅ NHẤT QUÁN (Gold)';

        return `
        <div class="sample-item ${s.review_id === state.currentId ? 'active' : ''}" data-id="${s.review_id}">
          <div class="sample-top">
            <span class="verdict-mini ${bad ? 'bad' : 'ok'}">${badgeText}</span>
            <span style="font-size:11px;font-weight:700;color:#d97706">⭐${s.rating}★</span>
          </div>
          <div class="sample-mid">
            <div class="pair-thumbs">
              <img src="/images/${encodeURI(s.matched_ad_image)}" loading="lazy" />
              <img src="/images/${encodeURI(s.primary_review_image)}" loading="lazy" />
            </div>
            <div class="sample-txt"><b>${esc(s.product_name.slice(0, 48))}</b><br/>${esc(s.comment)}</div>
          </div>
          <div class="tag-row">
            ${s.gold_overall === 1 && s.rating >= 4 ? '<span class="mini-tag" style="background:#fef3c7;color:#92400e">4–5★ chê ngầm</span>' : ''}
            ${mismatch ? '<span class="mini-tag" style="background:#f3e8ff;color:#6b21a8">❌ FP/FN</span>' : ''}
            ${s.only_delivery_issue ? '<span class="mini-tag" style="background:#e0f2fe;color:#0369a1">🚚 Lỗi ship</span>' : ''}
            ${pr?.has_xai ? '<span class="mini-tag" style="background:#dcfce7;color:#166534">Model XAI</span>' : ''}
          </div>
        </div>`;
      })
      .join('') +
    (remaining > 0
      ? `<div style="display:flex;gap:6px;padding:6px 2px">
          <button id="btnLoadMoreSamples" class="btn" style="flex:1;justify-content:center">⬇️ Xem thêm (+60 / còn ${remaining})</button>
          <button id="btnLoadAllSamples" class="btn" style="font-size:11.5px">Hiện tất cả</button>
        </div>`
      : '');

  list.querySelectorAll('.sample-item').forEach((el) => {
    el.onclick = () => loadSampleDetail(el.dataset.id);
  });
  const btnMore = document.getElementById('btnLoadMoreSamples');
  if (btnMore) btnMore.onclick = () => { state.inspectorLimit += 60; renderSampleList(); };
  const btnAll = document.getElementById('btnLoadAllSamples');
  if (btnAll) btnAll.onclick = () => { state.inspectorLimit = state.filtered.length; renderSampleList(); };
}

async function loadSampleDetail(id) {
  state.currentId = id;
  const res = await fetch(`/api/sample/${encodeURIComponent(id)}`);
  const item = await res.json();
  state.currentDetail = item;
  state.selectedAdImg = item.matched_ad_image;
  renderSampleList();
  renderDetail(item);
}

function renderDetail(item) {
  const area = document.getElementById('detailArea');
  if (!area) return;
  const pred = state.colab?.samples?.[item.review_id] || null;
  const isLive = Boolean(pred);
  const th = getThresholds();

  const isBad = isLive ? pred.pred_label === 1 : item.gold_overall === 1;
  const pOv = isLive ? pred.prob_overall : item.gold_overall === 1 ? 0.88 : 0.08;
  const pVi = isLive ? pred.prob_visual : item.gold_visual === 1 ? 0.82 : item.gold_visual === -1 ? 0.1 : 0.12;
  const pTx = isLive ? pred.prob_textual : item.gold_textual === 1 ? 0.86 : 0.09;
  const alpha = isLive ? pred.alpha_vis : item.gold_visual === -1 ? 0.15 : 0.92;
  const activeAspects = isLive ? pred.pred_aspects || [] : item.gold_aspects || [];
  const displayConfidence = isBad ? pOv : 1 - pOv;

  const hasModelTextXai = Boolean(isLive && pred.has_xai && pred.ad_xai_words?.length);
  let adHtml = '';
  let revHtml = '';
  let clauseHtml = '';
  if (hasModelTextXai) {
    adHtml = renderCleanIgSide(pred.ad_xai_words, 'ad');
    revHtml = renderCleanIgSide(pred.review_xai_words, 'review');
    clauseHtml = renderClauseXaiHtml(pred.review_clause_xai, pred.review_xai_words);
  } else {
    adHtml = highlightCues(`${item.product_name}\nPhân loại: ${item.variant}`, AD_CLAIM_CUES, 'tok-ad', item.comment);
    revHtml = highlightReviewPreview(item.comment);
  }

  const conflicts = findConflictPairs(`${item.product_name} ${item.variant} ${item.ad_text}`, item.comment);
  const isMismatch = isLive && pred.pred_label !== item.gold_overall;
  const errType = isMismatch ? (pred.pred_label === 1 ? 'False Positive (Báo nhầm lệch)' : 'False Negative (Bỏ sót lệch)') : '';

  const kgSvg = buildKnowledgeGraphSvg({
    shopId: item.shop_id,
    productName: item.product_name,
    adClaims: conflicts.length
      ? conflicts.map((c) => c.ad)
      : AD_CLAIM_CUES.filter((k) => matchWholePhrase(`${item.product_name} ${item.variant}`, k)).slice(0, 3),
    observedAttrs: conflicts.length
      ? conflicts.map((c) => c.rev)
      : isBad
      ? REV_BAD_CUES.filter((k) => matchWholePhrase(item.comment, k)).slice(0, 3)
      : REV_OK_CUES.filter((k) => matchWholePhrase(item.comment, k)).slice(0, 3),
    aspects: activeAspects.length ? activeAspects : item.gold_aspects,
    isBad,
    isDeliveryOnly: item.only_delivery_issue,
    reviewLabel: `#${item.review_id.slice(-6)} (${item.rating}★)`,
  });

  const realGrid = isLive && pred.has_xai ? pred.visual_heatmap_14x14 || pred.visual_heatmap_7x7 || null : null;
  const hasModelVisXai = Boolean(Array.isArray(realGrid) && realGrid.length >= 4);

  area.innerHTML = `
    <!-- VERDICT HERO -->
    <div class="verdict-hero ${isBad ? 'bad' : 'ok'}">
      <div>
        <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
          <span class="verdict-label ${isBad ? 'bad' : 'ok'}">${isBad ? '⚠️ KHÔNG NHẤT QUÁN' : '✅ NHẤT QUÁN'}</span>
          <span class="mini-tag" style="background:#fef3c7;color:#92400e">⭐ Khách chấm: ${item.rating}★ (SP ${item.product_quality_rating}★ | Ship ${item.delivery_rating}★)</span>
          <span class="mini-tag">Shop #${esc(item.shop_id.slice(-6))}</span>
          <span class="mini-tag">Review #${esc(item.review_id)}</span>
          ${
            isMismatch
              ? `<span class="mini-tag" style="background:#f3e8ff;color:#6b21a8">❌ Error Analysis: ${errType}</span>`
              : isLive
              ? `<span class="mini-tag" style="background:#dcfce7;color:#166534">✓ Khớp nhãn Gold (${item.gold_overall === 1 ? 'Không nhất quán' : 'Nhất quán'})</span>`
              : ''
          }
        </div>
        <h2 style="margin:0 0 6px;font-size:17px">${esc(item.product_name)}</h2>
        <div style="font-size:12.8px;color:var(--muted);margin-bottom:8px">
          Phân loại: <b>${esc(item.variant || 'Không ghi rõ')}</b> • Ngày: ${fmtDate(item.comment_date) || '—'}
          ${item.gold_overall === 1 && item.rating >= 4 ? ' • <b style="color:#b45309">⭐ Ca khó 4–5★ chê ngầm</b>' : ''}
        </div>
        <div class="nl-xai">
          ${
            isBad
              ? `⚠️ Phát hiện <b>KHÔNG NHẤT QUÁN (${pctStr(pOv)})</b> — Ngưỡng Val: <b>${pctStr(th.overall)}</b>. Nhánh chữ: <b>${pctStr(pTx)}</b> (ngưỡng ${pctStr(th.textual)}), Nhánh ảnh: <b>${pctStr(pVi)}</b> (ngưỡng ${pctStr(th.visual)}).`
              : `✅ Kết luận <b>NHẤT QUÁN (${pctStr(1 - pOv)})</b> — Xác suất lệch <b>${pctStr(pOv)}</b> thấp hơn ngưỡng quyết định <b>${pctStr(th.overall)}</b>.`
          }
        </div>
      </div>

      <div class="big-pct-box">
        <div style="font-size:11.5px;font-weight:700;color:var(--muted)">
          ${isLive ? (isBad ? 'XÁC SUẤT KHÔNG NHẤT QUÁN' : 'XÁC SUẤT NHẤT QUÁN') : 'NHÃN TEST GOLD'}
        </div>
        <div class="big-pct ${isBad ? 'bad' : 'ok'}">${isLive ? pctStr(displayConfidence) : isBad ? 'Gold = 1' : 'Gold = 0'}</div>
        <div class="big-pct-sub">
          ${isLive ? `Ngưỡng quyết định (Val): ${pctStr(th.overall)}` : 'Nạp JSON Colab để hiện % thật'}
        </div>
      </div>
    </div>

    <!-- 4 METRIC GAUGES (THRESHOLD-ACCURATE COLORING!) -->
    <div class="metrics-4">
      <div class="m-card">
        <div class="m-title">🎯 Lệch Tổng (Ngưỡng ${pctStr(th.overall)})</div>
        <div class="m-val" style="color:${pOv >= th.overall ? '#b91c1c' : '#15803d'}">${isLive ? pctStr(pOv) : item.gold_overall ? 'Lệch' : 'Khớp'}</div>
        <div class="prog-track"><div class="prog-fill" style="width:${Math.round(pOv * 100)}%;background:${pOv >= th.overall ? '#dc2626' : '#16a34a'}"></div></div>
      </div>
      <div class="m-card">
        <div class="m-title">📝 Nhánh Văn bản (Ngưỡng ${pctStr(th.textual)})</div>
        <div class="m-val" style="color:${pTx >= th.textual ? '#c2410c' : '#15803d'}">${isLive ? pctStr(pTx) : item.gold_textual ? 'Lệch chữ' : 'Khớp'}</div>
        <div class="prog-track"><div class="prog-fill" style="width:${Math.round(pTx * 100)}%;background:${pTx >= th.textual ? '#ea580c' : '#16a34a'}"></div></div>
      </div>
      <div class="m-card">
        <div class="m-title">🖼️ Nhánh Hình ảnh (Ngưỡng ${pctStr(th.visual)})</div>
        <div class="m-val" style="color:${pVi >= th.visual ? '#7c3aed' : '#15803d'}">${isLive ? pctStr(pVi) : item.gold_visual === 1 ? 'Lệch ảnh' : 'Khớp'}</div>
        <div class="prog-track"><div class="prog-fill" style="width:${Math.round(pVi * 100)}%;background:${pVi >= th.visual ? '#7c3aed' : '#16a34a'}"></div></div>
      </div>
      <div class="m-card">
        <div class="m-title">🛡️ Cổng Tin cậy Ảnh (α_vis)</div>
        <div class="m-val" style="color:#2563eb">${pctStr(alpha)}</div>
        <div class="prog-track"><div class="prog-fill" style="width:${Math.round(alpha * 100)}%;background:#2563eb"></div></div>
      </div>
    </div>

    <!-- 5 ASPECTS -->
    <div class="card pillar">
      <div class="pillar-h">
        <span>🏷️ Phân rã 5 Khía cạnh Không nhất quán</span>
        <span style="font-size:12px;color:var(--muted)">Nhãn duyệt tay Gold: <b>${item.gold_aspects.length ? item.gold_aspects.map((a) => ASPECT_META[a]?.label || a).join(', ') : 'Không có lỗi'}</b></span>
      </div>
      <div class="aspect-grid">
        ${Object.entries(ASPECT_META)
          .map(([k, meta]) => {
            const prob = isLive ? pred.prob_aspects?.[k] ?? 0 : item.gold_aspects.includes(k) ? 0.85 : 0.08;
            const hit = activeAspects.includes(k);
            return `
            <div class="asp-card ${hit ? 'hit' : ''}">
              <div class="asp-head">
                <span>${meta.icon} ${meta.label}</span>
                <span style="color:${hit ? '#b91c1c' : '#64748b'}">${isLive ? pctStr(prob) : hit ? 'Có lỗi' : 'Ổn'}</span>
              </div>
              <div class="prog-track"><div class="prog-fill" style="width:${Math.round(prob * 100)}%;background:${hit ? '#dc2626' : '#94a3b8'}"></div></div>
            </div>`;
          })
          .join('')}
      </div>
    </div>

    <!-- DUAL-SIDE TEXT XAI (WITH TRANSPARENT SOURCE BADGE) -->
    <div class="card pillar">
      <div class="pillar-h">
        <span>📝 Trụ cột XAI 1 — Giải thích Văn bản 2 Chiều</span>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <span class="mini-tag" style="${hasModelTextXai ? 'background:#dcfce7;color:#166534' : 'background:#fef3c7;color:#92400e'}">
            ${hasModelTextXai ? '✅ Nguồn: Model XAI (Captum Integrated Gradients)' : '🧪 Nguồn: Bổ trợ Heuristic từ khóa (mẫu này chưa xuất IG)'}
          </span>
          <span style="font-size:11.5px;color:var(--muted)">
            <span class="tok tok-ad">Cam = Shop cam kết</span> &nbsp;
            <span class="tok tok-bad">Đỏ = Đẩy lệch</span> &nbsp;
            <span class="tok tok-ok">Xanh = Kéo khớp</span>
          </span>
        </div>
      </div>
      <div class="dual-text-grid">
        <div class="side-box"><h4>📢 Vế Quảng cáo (Shop đăng)</h4><div class="hl-text">${adHtml}</div></div>
        <div class="side-box"><h4>💬 Vế Thực tế (Khách bình luận)</h4><div class="hl-text">${revHtml}</div></div>
      </div>
      ${clauseHtml}
      ${
        conflicts.length
          ? `<div class="conflict-strip"><b>⚡ Bắt cặp mâu thuẫn ngữ nghĩa:</b> ${conflicts
              .map((c) => `<div style="margin-top:4px">• <b>[${c.aspect}]</b> Shop cam kết <span class="tok tok-ad">${esc(c.ad)}</span> ↔ Khách phản hồi <span class="tok tok-bad">${esc(c.rev)}</span></div>`)
              .join('')}</div>`
          : ''
      }
      ${item.ai_reason ? `<div style="margin-top:10px;font-size:12.4px;color:var(--muted)"><b>Ghi chú đối chứng dữ liệu:</b> ${esc(item.ai_reason)}</div>` : ''}
    </div>

    <!-- KNOWLEDGE GRAPH SVG -->
    <div class="card pillar">
      <div class="pillar-h">
        <span>🕸️ Trụ cột XAI 2 — Đồ thị Tri thức Mâu thuẫn (Knowledge-Guided XAI)</span>
        <span style="font-size:12px;color:var(--muted)">Shop → Product → AdClaim ↔ ObservedAttr ← Review → Aspect</span>
      </div>
      ${kgSvg}
    </div>

    <!-- VISUAL XAI WITH MODEL-ONLY vs HYBRID vs PIXEL SWITCH -->
    ${buildVisualXaiHtml(
      't1vis',
      'Trụ cột XAI 3 — Giải thích Hình ảnh & Soi Cận cảnh Vùng Lỗi',
      item.clip_match_score != null ? `<span class="mini-tag">SigLIP Sim: ${item.clip_match_score.toFixed(3)}</span>` : '',
      hasModelVisXai,
      item.product_images.length > 1
        ? `<div class="ad-strip">${item.product_images
            .map((p) => `<img src="/images/${encodeURI(p)}" class="${p === state.selectedAdImg ? 'sel' : ''}" data-ad="${p}" />`)
            .join('')}</div>`
        : ''
    )}
  `;

  const adUrl = `/images/${encodeURI(state.selectedAdImg || item.matched_ad_image)}`;
  const revUrl = `/images/${encodeURI(item.primary_review_image)}`;
  mountVisualXaiWidget('t1vis', adUrl, revUrl, realGrid, isBad);

  area.querySelectorAll('.ad-strip img').forEach((im) => {
    im.onclick = () => {
      state.selectedAdImg = im.dataset.ad;
      renderDetail(item);
    };
  });
}

/* ==================== ROLE 3.2: BENCHMARK, RATING BIAS & FAITHFULNESS ==================== */
function renderBenchmark() {
  const m5 = state.colab?.meta?.metrics_test_gold;
  const wrap = document.getElementById('benchTableWrap');
  if (wrap) {
    wrap.innerHTML = `
      <table class="bench">
        <thead>
          <tr>
            <th>Phiên bản Mô hình</th>
            <th>Overall Macro-F1 ↑</th>
            <th>Overall ROC-AUC ↑</th>
            <th>Overall PR-AUC ↑</th>
            <th>Textual Macro-F1 ↑</th>
            <th>Visual ROC-AUC ↑</th>
            <th>Aspect Micro-F1 ↑</th>
          </tr>
        </thead>
        <tbody>
          <tr><td>1. Text-Only Baseline (XLM-RoBERTa)</td><td>0.7617</td><td>0.8273</td><td>0.6959</td><td>0.8247</td><td>0.4643</td><td>0.2971</td></tr>
          <tr><td>2. Image-Only Baseline (Siamese SigLIP ViT)</td><td>0.5864</td><td>0.6161</td><td>0.4055</td><td>0.4854</td><td>0.7261</td><td>0.2585</td></tr>
          <tr><td>3. Basic Concat Fusion (XLM-R + ViT)</td><td>0.6370</td><td>0.7122</td><td>0.4885</td><td>0.6791</td><td>0.6456</td><td>0.2980</td></tr>
          <tr class="best-row"><td>4. Model 4 v2 (Cross-Encoder + Noisy-OR Gate)</td><td><i>(bản v2)</i></td><td><b>0.8720</b></td><td><b>0.7650</b></td><td>—</td><td>—</td><td>—</td></tr>
          <tr class="new-row">
            <td>5. <b>${esc(state.colab?.meta?.model_name || 'MCR-SANCL-ViT (Notebook 05)')}</b></td>
            <td>${m5 ? `<b>${m5.overall.macro_f1}</b>` : '<i>Chờ nạp JSON</i>'}</td>
            <td>${m5 ? `<b>${m5.overall.roc_auc}</b>` : '—'}</td>
            <td>${m5 ? `<b>${m5.overall.pr_auc}</b>` : '—'}</td>
            <td>${m5 ? m5.textual.macro_f1 : '—'}</td>
            <td>${m5 ? m5.visual.roc_auc : '—'}</td>
            <td>${m5 ? m5.aspect_micro_f1 : '—'}</td>
          </tr>
        </tbody>
      </table>
    `;
  }

  // Deep Evaluation: Confusion Matrix + 4-5★ Hidden Criticism + Delivery-Only Separation
  const deepWrap = document.getElementById('deepEvalWrap');
  if (deepWrap && state.samples.length) {
    let tp = 0,
      fp = 0,
      tn = 0,
      fn = 0;
    let h45Total = 0,
      h45Caught = 0;
    let delivTotal = 0,
      delivCorrectOk = 0;

    for (const s of state.samples) {
      const pr = state.colab?.samples?.[s.review_id];
      const pred = pr ? pr.pred_label : s.gold_overall;
      const g = s.gold_overall;
      if (pred === 1 && g === 1) tp++;
      else if (pred === 1 && g === 0) fp++;
      else if (pred === 0 && g === 0) tn++;
      else fn++;

      if (g === 1 && Number(s.rating || 5) >= 4) {
        h45Total++;
        if (pred === 1) h45Caught++;
      }
      if (s.only_delivery_issue && g === 0) {
        delivTotal++;
        if (pred === 0) delivCorrectOk++;
      }
    }

    const h45Recall = h45Total ? ((h45Caught / h45Total) * 100).toFixed(1) : '0.0';
    const delivSafePct = delivTotal ? ((delivCorrectOk / delivTotal) * 100).toFixed(1) : '100.0';
    const hasXaiCount = state.colab ? Object.values(state.colab.samples || {}).filter((x) => x.has_xai).length : 0;

    deepWrap.innerHTML = `
      <div class="dual-text-grid">
        <div class="card pillar">
          <div class="pillar-h">
            <span>🎯 2. Phân tích Nhóm khó "4–5★ Chê ngầm" & Tách lỗi Shipper</span>
          </div>
          <div class="advice-list">
            <div class="advice-item warn">
              <span style="font-size:20px">⭐</span>
              <div style="flex:1">
                <div style="font-weight:800">Nhóm 4–5★ chê ngầm: Bắt trúng ${h45Caught} / ${h45Total} ca (${h45Recall}% Recall)</div>
                <div style="font-size:12.6px;color:#334155;margin-top:2px">
                  Trong 124 ca Không nhất quán trên Test Gold, có tới <b>${h45Total} ca (80.6%)</b> khách vẫn bấm 4–5★. Nếu chỉ lọc theo sao thấp (1–3★) sẽ bỏ sót toàn bộ nhóm này!
                </div>
                <button class="btn" id="jumpHidden45Btn" style="margin-top:8px;font-size:12px">🔍 Xem ngay ${h45Total} ca 4–5★ chê ngầm</button>
              </div>
            </div>
            <div class="advice-item ok">
              <span style="font-size:20px">🚚</span>
              <div style="flex:1">
                <div style="font-weight:800">Tách lỗi giao hàng (Chống phạt oan Shop): Đúng ${delivCorrectOk} / ${delivTotal} ca (${delivSafePct}%)</div>
                <div style="font-size:12.6px;color:#334155;margin-top:2px">
                  Kiểm chứng trên các ca khách chỉ phàn nàn shipper giao chậm (không lỗi sản phẩm): mô hình không kết luận nhầm là gian hàng quảng cáo sai.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card pillar">
          <div class="pillar-h">
            <span>🧩 3. Ma trận Nhầm lẫn (Error Analysis — ${state.samples.length} Test Gold)</span>
            <button class="btn" id="jumpErrorsBtn" style="font-size:12px">❌ Soi ${fp + fn} ca đoán sai (FP/FN)</button>
          </div>
          <div class="cm-grid">
            <div class="cm-cell" style="background:#dcfce7;border-color:#86efac">
              <div style="font-size:11.5px;font-weight:700;color:#166534">True Positive (Bắt đúng lệch)</div>
              <div style="font-size:26px;font-weight:900;color:#15803d">${tp}</div>
            </div>
            <div class="cm-cell" style="background:#fef3c7;border-color:#fcd34d">
              <div style="font-size:11.5px;font-weight:700;color:#92400e">False Positive (Báo nhầm lệch)</div>
              <div style="font-size:26px;font-weight:900;color:#b45309">${fp}</div>
            </div>
            <div class="cm-cell" style="background:#fee2e2;border-color:#fca5a5">
              <div style="font-size:11.5px;font-weight:700;color:#991b1b">False Negative (Bỏ sót lệch)</div>
              <div style="font-size:26px;font-weight:900;color:#b91c1c">${fn}</div>
            </div>
            <div class="cm-cell" style="background:#eff6ff;border-color:#93c5fd">
              <div style="font-size:11.5px;font-weight:700;color:#1e40af">True Negative (Đúng nhất quán)</div>
              <div style="font-size:26px;font-weight:900;color:#1d4ed8">${tn}</div>
            </div>
          </div>
          <div style="margin-top:8px;font-size:12px;color:var(--muted)">
            Độ phủ Model XAI trong file JSON hiện tại: <b>${hasXaiCount} / ${state.samples.length} mẫu</b>.
          </div>
        </div>
      </div>
    `;

    document.getElementById('jumpHidden45Btn').onclick = () => {
      switchExpertSubtab('inspector');
      setInspectorFilter('hidden45');
    };
    document.getElementById('jumpErrorsBtn').onclick = () => {
      switchExpertSubtab('inspector');
      setInspectorFilter('errors');
    };
  }

  // XAI Faithfulness Panel
  const faithWrap = document.getElementById('faithfulnessWrap');
  if (faithWrap) {
    const f = state.colab?.meta?.xai_faithfulness;
    if (f) {
      faithWrap.innerHTML = `
        <div class="card pillar">
          <div class="pillar-h">
            <span>📐 4. Kiểm chứng Định lượng Độ Trung thực XAI (Faithfulness trên ${f.n_samples || 'Test Gold'} mẫu)</span>
            <span class="mini-tag" style="background:#dcfce7;color:#166534">✅ Số liệu thật từ Colab Notebook 05</span>
          </div>
          <table class="bench">
            <thead>
              <tr>
                <th>Phương pháp XAI</th>
                <th>Ảnh: Deletion AUC (↓ thấp hơn tốt hơn)</th>
                <th>Ảnh: Insertion AUC (↑ cao hơn tốt hơn)</th>
                <th>Chữ: Comprehensiveness@20% (↑ cao hơn tốt hơn)</th>
                <th>Chữ: Sufficiency@20% (↓ thấp hơn tốt hơn)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Random Baseline (Che / xóa ngẫu nhiên)</td>
                <td>${f.visual?.random_deletion_auc ?? '—'}</td>
                <td>${f.visual?.random_insertion_auc ?? '—'}</td>
                <td>${f.textual?.random_comp_20 ?? '—'}</td>
                <td>${f.textual?.random_suff_20 ?? '—'}</td>
              </tr>
              <tr class="new-row">
                <td><b>XAI Đề xuất (Dense SigLIP + Layer IG)</b></td>
                <td><b>${f.visual?.xai_deletion_auc ?? '—'}</b></td>
                <td><b>${f.visual?.xai_insertion_auc ?? '—'}</b></td>
                <td><b>${f.textual?.xai_comp_20 ?? '—'}</b></td>
                <td><b>${f.textual?.xai_suff_20 ?? '—'}</b></td>
              </tr>
            </tbody>
          </table>
        </div>
      `;
    } else {
      faithWrap.innerHTML = `
        <div class="card pillar">
          <div class="pillar-h">
            <span>📐 4. Kiểm chứng Định lượng Độ Trung thực XAI (Faithfulness)</span>
            <span class="mini-tag" style="background:#fef3c7;color:#92400e">Chờ nạp JSON bản mới từ Notebook 05</span>
          </div>
          <p style="font-size:13px;color:#334155;margin:0 0 10px">
            File <code>inconsistency_xai_demo_export.json</code> hiện đang nạp thuộc bản cũ chưa có trường <code>meta.xai_faithfulness</code>.
            Notebook 05 đã được nâng cấp thêm bước tự động đo <b>Deletion/Insertion AUC (nhánh ảnh)</b> và <b>Comprehensiveness/Sufficiency@20% (nhánh văn bản)</b> so sánh với Random Baseline — ngay khi bạn chạy lại Notebook 05 và bấm <b>📥 Nạp JSON Colab</b>, bảng số liệu Faithfulness thật sẽ tự động điền vào đây.
          </p>
          <table class="bench">
            <thead>
              <tr><th>Phương pháp XAI</th><th>Deletion AUC ↓</th><th>Insertion AUC ↑</th><th>Comp@20% ↑</th><th>Suff@20% ↓</th></tr>
            </thead>
            <tbody>
              <tr><td>Random Baseline</td><td><i>Chờ chạy Notebook 05</i></td><td>—</td><td>—</td><td>—</td></tr>
              <tr class="new-row"><td><b>XAI Đề xuất (Dense SigLIP 14×14 + PhoBERT Layer IG)</b></td><td><i>Tự cập nhật từ JSON</i></td><td>—</td><td>—</td><td>—</td></tr>
            </tbody>
          </table>
        </div>
      `;
    }
  }
}

/* ==================== ROLE 3.3: SANDBOX (BUG FIXED + CTRL+V + BATCH PASTE) ==================== */
const SB_PRESETS = {
  bad_test: {
    ad: 'BLOOMRIDGE Áo Hoodie Cổ Cao Dáng Rộng Thêu Họa Tiết Phong Cách hip hop Thời Trang Thu Đông Cho Nam',
    vr: 'Đen, L',
    rv: 'Áo size L nhưng bé như mình Có hơi bung chỉ ở phần túi, à không lộ chỉ ở phần túi Nên ai mua thì nên đặt to size xl hợp lí nhất Size L cổ áo to mà tay áo ngắn ngủng',
  },
  bad_mat: {
    ad: 'Áo hoodie nỉ bông dày dặn 100% cotton co giãn 4 chiều form rộng unisex màu kem sáng',
    vr: 'Màu Kem, Size L',
    rv: 'Vải quá mỏng không như quảng cáo, mặc nóng mà ngắn nữa, đường may nhiều chỉ thừa, quá thất vọng!',
  },
  bad_design: {
    ad: 'Áo thun Nam Nữ Cổ Tim Essentials Logo In Nổi màu nâu form rộng cao cấp',
    vr: 'Áo Thun Nâu, M',
    rv: 'Mua áo này gửi áo kia, shop 4,9/5 sao mà làm ăn chả ra sao :)',
  },
  delivery: {
    ad: 'Áo khoác gió unisex form rộng chống nắng vải dù 2 lớp màu đen',
    vr: 'Màu Đen, Size XL',
    rv: 'Shipper giao hàng quá lâu đợi cả tuần mới tới, bên vận chuyển làm ăn chán quá',
  },
  ok: {
    ad: 'Áo khoác gió unisex form rộng chống nắng vải dù 2 lớp màu đen',
    vr: 'Màu Đen, Size XL',
    rv: 'Nhận hàng đúng mô tả, đúng màu đen, vải dày dặn mát, form rộng mặc rất vừa vặn và hài lòng!',
  },
  spam: {
    ad: 'BLOOMRIDGE Áo Hoodie Cổ Cao Dáng Rộng Thêu Họa Tiết Phong Cách hip hop Thời Trang Thu Đông Cho Nam',
    vr: 'Đen, L',
    rv: 'Nam mô a di đà phật, hình ảnh chỉ mang tính chất nhận xu thôi ạ',
  },
};

function updateLiveApiUi() {
  const st = document.getElementById('liveApiStatus');
  const inp = document.getElementById('liveApiInput');
  if (inp && inp.value !== state.liveApiUrl) inp.value = state.liveApiUrl;
  if (state.liveApiInfo && state.liveApiUrl) {
    st.style.background = '#dcfce7';
    st.style.color = '#166534';
    st.textContent = '🟢 Live AI GPU (PhoBERT-v2)';
  } else {
    st.style.background = '#fef3c7';
    st.style.color = '#92400e';
    st.textContent = '🟡 Offline (Phân tích nhanh)';
  }
}

async function connectLiveApi(urlStr, silent = false) {
  const clean = String(urlStr || '').trim().replace(/\/+$/, '');
  if (!clean) {
    state.liveApiUrl = '';
    state.liveApiInfo = null;
    localStorage.removeItem('inconsistency_live_api_url');
    updateLiveApiUi();
    return;
  }
  if (!/^https?:\/\//i.test(clean)) {
    if (!silent) toast('❌ Link API phải bắt đầu bằng https:// (vd: https://xxxx.trycloudflare.com)', 6000);
    return;
  }
  try {
    let j = null;
    try {
      const rDirect = await fetch(`${clean}/health`);
      if (rDirect.ok) j = await rDirect.json();
    } catch (_) {
      const rProxy = await fetch('/api/live-health', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ api_url: clean }),
      });
      const jp = await rProxy.json().catch(() => ({}));
      if (!rProxy.ok) throw new Error(jp.error || `HTTP ${rProxy.status}`);
      j = jp;
    }
    if (!j || !j.ok) throw new Error('Live API không phản hồi /health hợp lệ');
    state.liveApiUrl = clean;
    state.liveApiInfo = j;
    localStorage.setItem('inconsistency_live_api_url', clean);
    updateLiveApiUi();
    if (!silent) toast(`✅ Đã kết nối Live AI GPU: ${j.model_name || 'PhoBERT-v2'}!`);
  } catch (err) {
    state.liveApiInfo = null;
    updateLiveApiUi();
    if (!silent) toast(`❌ Không nối được Live API (${err.message}).`, 7000);
  }
}

function setSandboxImage(slot, dataUrl) {
  if (slot === 'ad') {
    state.sbAdDataUrl = dataUrl;
    const im = document.getElementById('sbAdThumb');
    im.src = dataUrl;
    im.style.display = dataUrl ? 'block' : 'none';
  } else {
    state.sbRevDataUrl = dataUrl;
    const im = document.getElementById('sbRevThumb');
    im.src = dataUrl;
    im.style.display = dataUrl ? 'block' : 'none';
  }
  runSandbox();
}

function renderSandboxLiveResult(data, ad, vr, rv) {
  const isBad = data.pred_label === 1;
  const pOv = Number(data.prob_overall || 0);
  const pTx = Number(data.prob_textual || 0);
  const pVi = Number(data.prob_visual || 0);
  const alpha = Number(data.alpha_vis || 0);
  const asps = Array.isArray(data.pred_aspects) ? data.pred_aspects : [];
  const adHtml = renderCleanIgSide(data.ad_xai_words || [], 'ad') || esc(`${ad}\nPhân loại: ${vr}`);
  const revHtml = renderCleanIgSide(data.review_xai_words || [], 'review') || esc(rv);
  const clauseHtml = renderClauseXaiHtml(data.review_clause_xai, data.review_xai_words);
  const conflicts = findConflictPairs(`${ad} ${vr}`, rv);

  state.lastSandboxResult = {
    ad_text: ad,
    variant: vr,
    comment: rv,
    rating: 5,
    isBad,
    isSpam: false,
    only_delivery_issue: false,
    prob_overall: pOv,
    prob_textual: pTx,
    prob_visual: pVi,
    isVisBad: Boolean(data.has_imgs && pVi >= 0.48),
    isTxtBad: pTx >= 0.5,
    aspects: asps,
    source: 'Live GPU',
  };

  const out = document.getElementById('sbOut');
  const liveGrid = data.visual_heatmap_14x14 || data.visual_heatmap_7x7 || null;
  out.innerHTML = `
    <div class="verdict-hero ${isBad ? 'bad' : 'ok'}">
      <div>
        <span class="verdict-label ${isBad ? 'bad' : 'ok'}">${isBad ? '⚠️ KHÔNG NHẤT QUÁN' : '✅ NHẤT QUÁN'}</span>
        <span class="mini-tag" style="margin-left:6px;background:#dcfce7;color:#166534">🚀 ${esc(data.model_name || 'PhoBERT-v2 Live GPU')}</span>
        <div class="nl-xai" style="margin-top:10px">
          ${
            isBad
              ? `⚠️ Mô hình thật phát hiện <b>KHÔNG NHẤT QUÁN (${pctStr(pOv)})</b> — Văn bản: <b>${pctStr(pTx)}</b>${data.has_imgs ? `, Hình ảnh: <b>${pctStr(pVi)}</b> (α_vis=${pctStr(alpha)})` : ''}.`
              : `✅ Mô hình thật đánh giá <b>NHẤT QUÁN (${pctStr(1 - pOv)})</b> với quảng cáo.`
          }
        </div>
      </div>
      <div class="big-pct-box">
        <div style="font-size:11.5px;font-weight:700;color:var(--muted)">${isBad ? 'XÁC SUẤT KHÔNG NHẤT QUÁN' : 'XÁC SUẤT NHẤT QUÁN'}</div>
        <div class="big-pct ${isBad ? 'bad' : 'ok'}">${pctStr(isBad ? pOv : 1 - pOv)}</div>
        <div class="big-pct-sub">Text: ${pctStr(pTx)} | Vis: ${data.has_imgs ? pctStr(pVi) : 'N/A'}</div>
      </div>
    </div>

    <div class="card pillar">
      <div class="pillar-h"><span>📝 XAI Văn bản 2 Chiều (Live Model IG + Clause Occlusion)</span></div>
      <div class="dual-text-grid">
        <div class="side-box"><h4>📢 Cam kết Quảng cáo</h4><div class="hl-text">${adHtml}</div></div>
        <div class="side-box"><h4>💬 Bình luận Khách hàng</h4><div class="hl-text">${revHtml}</div></div>
      </div>
      ${clauseHtml}
      ${conflicts.length ? `<div class="conflict-strip"><b>⚡ Bắt cặp mâu thuẫn:</b> ${conflicts.map((c) => `<div>• [${c.aspect}] <span class="tok tok-ad">${esc(c.ad)}</span> ↔ <span class="tok tok-bad">${esc(c.rev)}</span></div>`).join('')}</div>` : ''}
    </div>

    ${
      state.sbAdDataUrl && state.sbRevDataUrl
        ? buildVisualXaiHtml('sbLiveVis', 'XAI Hình ảnh (Live GPU + CIELAB)', '<span class="mini-tag" style="background:#dcfce7;color:#166534">Live GPU</span>', Boolean(liveGrid))
        : ''
    }
  `;
  if (state.sbAdDataUrl && state.sbRevDataUrl) {
    mountVisualXaiWidget('sbLiveVis', state.sbAdDataUrl, state.sbRevDataUrl, liveGrid, isBad);
  }
}

function renderSandboxSpamOnly(ad, vr, rv, qInfo) {
  state.lastSandboxResult = {
    ad_text: ad,
    variant: vr,
    comment: rv,
    rating: 5,
    isBad: false,
    isSpam: true,
    spamTag: qInfo.tag,
    only_delivery_issue: false,
    prob_overall: 0,
    isVisBad: false,
    isTxtBad: false,
    aspects: [],
    source: 'Spam Gate',
  };
  document.getElementById('sbOut').innerHTML = `
    <div class="verdict-hero spam">
      <div>
        <span class="verdict-label spam">🚫 KHÔNG ĐỦ CĂN CỨ KIỂM ĐỊNH</span>
        <span class="mini-tag" style="margin-left:6px;background:#e2e8f0;color:#334155">🛡️ Cổng lọc Spam / Nhận xu (α_txt = 0%)</span>
        <div class="nl-xai" style="margin-top:10px;border-left-color:#64748b">
          🚫 <b>Đã chặn kết luận sai (${esc(qInfo.tag)}):</b> ${esc(qInfo.reason)}<br/>
          Hệ thống không gán nhãn "Nhất quán" cho bình luận nhận xu/ngoài lề. Bạn có thể dán thêm <b>Ảnh Quảng cáo + Ảnh thật</b> (<code>Ctrl+V</code>) để kiểm định thuần bằng hình ảnh.
        </div>
      </div>
      <div class="big-pct-box">
        <div style="font-size:11.5px;font-weight:700;color:var(--muted)">TRẠNG THÁI VĂN BẢN</div>
        <div class="big-pct" style="color:#475569;font-size:28px">BỎ QUA</div>
        <div class="big-pct-sub">α_txt = 0.0%</div>
      </div>
    </div>
  `;
}

async function runSandbox() {
  const ad = document.getElementById('sbAd').value.trim();
  const vr = document.getElementById('sbVar').value.trim();
  const rv = document.getElementById('sbRev').value.trim();

  const qInfo = assessReviewQuality(`${ad} ${vr}`, rv);
  const hasBothImgs = Boolean(state.sbAdDataUrl && state.sbRevDataUrl);
  if (qInfo.isSpam && !hasBothImgs) {
    renderSandboxSpamOnly(ad, vr, rv, qInfo);
    return;
  }

  // FIXED: Live API path (no undefined variables referenced before fetch!)
  if (state.liveApiUrl && state.liveApiInfo) {
    const out = document.getElementById('sbOut');
    out.innerHTML = `<div class="card" style="padding:26px;text-align:center;color:var(--primary);font-weight:700">⚡ Đang gửi lên PhoBERT-v2 MCR-SANCL-ViT (Colab GPU) để suy luận & tính XAI 2 tầng...</div>`;
    try {
      const payload = {
        ad_text: ad,
        variant: vr,
        review_text: rv,
        ad_image_b64: state.sbAdDataUrl || '',
        rev_image_b64: state.sbRevDataUrl || '',
      };
      let data = null;
      try {
        const rDirect = await fetch(`${state.liveApiUrl}/predict`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!rDirect.ok) throw new Error(`HTTP ${rDirect.status}`);
        data = await rDirect.json();
      } catch (_) {
        const rProxy = await fetch('/api/live-predict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ api_url: state.liveApiUrl, ...payload }),
        });
        const jp = await rProxy.json().catch(() => ({}));
        if (!rProxy.ok) throw new Error(jp.error || `HTTP ${rProxy.status}`);
        data = jp;
      }
      if (qInfo.isSpam && hasBothImgs) {
        data.prob_textual = 0.0;
        data.prob_overall = Number(data.prob_visual || 0);
        data.pred_label = data.prob_overall >= 0.5 ? 1 : 0;
        data.review_clause_xai = [{ clause: `[Bỏ qua — ${qInfo.tag}] ${rv}`, delta_prob: 0 }];
        data.model_name = `${data.model_name || 'PhoBERT-v2'} • Bỏ qua văn bản spam, chỉ chấm 2 ảnh`;
      }
      renderSandboxLiveResult(data, ad, vr, rv);
      return;
    } catch (err) {
      toast('⚠️ Lỗi gọi Live API (' + err.message + ') — chuyển về chế độ Offline!', 6500);
    }
  }

  // Offline fast analyzer (with clear transparency badge + delivery-only handling)
  const badMatches = qInfo.isSpam ? [] : REV_BAD_CUES.filter((k) => matchWholePhrase(rv, k));
  const okMatches = qInfo.isSpam ? [] : REV_OK_CUES.filter((k) => matchWholePhrase(rv, k));
  const badUnique = badMatches.filter((k) => !badMatches.some((o) => o !== k && o.includes(k)));
  const okUnique = okMatches.filter((k) => !okMatches.some((o) => o !== k && o.includes(k)));
  const conflicts = qInfo.isSpam ? [] : findConflictPairs(`${ad} ${vr}`, rv);
  const isDeliveryOnly = !qInfo.isSpam && DELIVERY_ONLY_PATTERN.test(rv) && badUnique.length === 0;

  const pTx =
    qInfo.isSpam || isDeliveryOnly
      ? 0.06
      : Math.max(0.05, Math.min(0.96, 0.14 + badUnique.length * 0.24 + conflicts.length * 0.08 - okUnique.length * 0.11));

  const finishRender = (pVi) => {
    const alpha = hasBothImgs ? 0.9 : 0.2;
    const pOv = qInfo.isSpam
      ? Math.max(0.04, Math.min(0.97, alpha * pVi))
      : isDeliveryOnly && !hasBothImgs
      ? 0.08
      : Math.max(0.04, Math.min(0.97, 1 - (1 - pTx) * (1 - alpha * pVi)));
    const isBad = pOv >= 0.5;
    const rvLow = rv.toLowerCase();
    const asps = [];
    if (!qInfo.isSpam && !isDeliveryOnly) {
      if (/(màu|nhạt hơn|đậm hơn|khác màu|sai màu)/.test(rvLow)) asps.push('color');
      if (/(vải|mỏng|nóng|co giãn|sần|xù|nhăn|thô cứng|xuyên thấu|xuyên nắng)/.test(rvLow)) asps.push('material');
      if (/(ngắn|chật|rộng quá|bé|nhỏ|size|form|cổ áo to|cổ to|tay áo)/.test(rvLow)) asps.push('size_fit');
      if (/(mẫu|kiểu|khác ảnh|khác hình|khác nhau|lệch nhau|cọc cạch|gửi áo kia|giao sai|giao nhầm|không giống|ko giống)/.test(rvLow))
        asps.push('design');
      if (/(rách|vỡ|lỗi|chỉ thừa|bung chỉ|lộ chỉ|tuột chỉ|sứt chỉ|lem keo|bong tróc|bị hỏng|hư hỏng|hỏng)/.test(rvLow)) asps.push('defect');
    } else if (qInfo.isSpam && pVi >= 0.45) {
      asps.push('color');
    }

    state.lastSandboxResult = {
      ad_text: ad,
      variant: vr,
      comment: rv,
      rating: 5,
      isBad,
      isSpam: Boolean(qInfo.isSpam && !hasBothImgs),
      spamTag: qInfo.isSpam ? qInfo.tag : '',
      only_delivery_issue: isDeliveryOnly,
      prob_overall: pOv,
      prob_textual: pTx,
      prob_visual: pVi,
      isVisBad: Boolean(hasBothImgs && pVi >= 0.48),
      isTxtBad: pTx >= 0.5,
      aspects: asps,
      source: 'Offline',
    };

    document.getElementById('sbOut').innerHTML = `
      <div class="verdict-hero ${isBad ? 'bad' : 'ok'}">
        <div>
          <span class="verdict-label ${isBad ? 'bad' : 'ok'}">${isBad ? '⚠️ KHÔNG NHẤT QUÁN' : isDeliveryOnly ? '🚚 CHỈ LỖI VẬN CHUYỂN' : '✅ NHẤT QUÁN'}</span>
          <span class="mini-tag" style="margin-left:6px;background:#fef3c7;color:#92400e">🧪 Chế độ Offline (Heuristic nhanh — dán link Ô 7 Colab để chạy PhoBERT-v2 thật)</span>
          <div class="nl-xai" style="margin-top:10px">
            ${
              isDeliveryOnly
                ? '🚚 <b>Phát hiện chỉ là phàn nàn về giao hàng/shipper:</b> Không quy kết sản phẩm quảng cáo sai sự thật.'
                : isBad
                ? `⚠️ Phát hiện nguy cơ <b>KHÔNG NHẤT QUÁN (${pctStr(pOv)})</b> — Văn bản: <b>${qInfo.isSpam ? 'Bỏ qua' : pctStr(pTx)}</b>${hasBothImgs ? `, Hình ảnh: <b>${pctStr(pVi)}</b>` : ''}.${asps.length ? ` Khía cạnh: <b>${asps.map((a) => ASPECT_META[a].label).join(', ')}</b>.` : ''}`
                : `✅ Đánh giá cho thấy sản phẩm <b>NHẤT QUÁN (${pctStr(1 - pOv)})</b>.`
            }
          </div>
        </div>
        <div class="big-pct-box">
          <div style="font-size:11.5px;font-weight:700;color:var(--muted)">${isBad ? 'XÁC SUẤT KHÔNG NHẤT QUÁN' : 'XÁC SUẤT NHẤT QUÁN'}</div>
          <div class="big-pct ${isBad ? 'bad' : 'ok'}">${pctStr(isBad ? pOv : 1 - pOv)}</div>
          <div class="big-pct-sub">Text: ${qInfo.isSpam ? 'Bỏ qua' : pctStr(pTx)} | Vis: ${hasBothImgs ? pctStr(pVi) : 'N/A'}</div>
        </div>
      </div>

      <div class="card pillar">
        <div class="pillar-h"><span>📝 Giải thích Văn bản (Chế độ Offline)</span></div>
        <div class="dual-text-grid">
          <div class="side-box"><h4>📢 Cam kết Quảng cáo</h4><div class="hl-text">${highlightCues(`${ad}\nPhân loại: ${vr}`, AD_CLAIM_CUES, 'tok-ad', rv)}</div></div>
          <div class="side-box"><h4>💬 Bình luận Khách hàng</h4><div class="hl-text">${qInfo.isSpam ? esc(rv) : highlightReviewPreview(rv)}</div></div>
        </div>
        ${conflicts.length ? `<div class="conflict-strip"><b>⚡ Bắt cặp mâu thuẫn:</b> ${conflicts.map((c) => `<div>• [${c.aspect}] <span class="tok tok-ad">${esc(c.ad)}</span> ↔ <span class="tok tok-bad">${esc(c.rev)}</span></div>`).join('')}</div>` : ''}
      </div>

      ${hasBothImgs ? buildVisualXaiHtml('sbOffVis', 'Phân tích Hình ảnh CIELAB ΔE + Kết cấu (Offline)', '', false) : ''}
    `;

    if (hasBothImgs) mountVisualXaiWidget('sbOffVis', state.sbAdDataUrl, state.sbRevDataUrl, null, isBad);
  };

  if (hasBothImgs) {
    const im1 = new Image();
    const im2 = new Image();
    im1.onload = () => {
      im2.onload = () => {
        const { avgDiff } = computeTwoImgDiffGrid(im1, im2);
        finishRender(Math.max(0.08, Math.min(0.92, avgDiff * 1.65)));
      };
      im2.src = state.sbRevDataUrl;
    };
    im1.src = state.sbAdDataUrl;
  } else {
    finishRender(0.12);
  }
}

function renderBatchReportCard(rep, engineLabel) {
  return `
    <div class="verdict-hero ${rep.tier}">
      <div>
        <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;margin-bottom:8px">
          <span class="verdict-label ${rep.tier}">${esc(rep.verdict_label)}</span>
          <span class="mini-tag">${esc(engineLabel)}</span>
          <span class="mini-tag">${rep.valid_count} đánh giá hợp lệ${rep.spam_count ? ` • Đã lọc ${rep.spam_count} spam` : ''}</span>
        </div>
        <h2 style="margin:0 0 8px;font-size:17px">${esc(rep.product_name)}</h2>
        <div class="nl-xai">${esc(rep.summary)}</div>
      </div>
      <div class="star-vs-trust">
        <div class="svt-col">
          <div class="svt-lbl">Sao hiển thị</div>
          <div class="svt-num" style="color:#d97706">⭐ ${rep.shop_rating}</div>
          <div class="svt-sub">trên sàn</div>
        </div>
        <div style="font-weight:900;color:#94a3b8">↔</div>
        <div class="svt-col">
          <div class="svt-lbl">Độ khớp QC</div>
          <div class="svt-num" style="color:${rep.tier === 'bad' ? '#b91c1c' : rep.tier === 'warn' ? '#b45309' : '#15803d'}">${rep.trust_score}/100</div>
          <div class="svt-sub">${rep.ok_count}/${rep.valid_count} khớp</div>
        </div>
      </div>
    </div>

    <div class="card pillar">
      <div class="pillar-h"><span>💡 Lời khuyên Mua hàng (Tổng hợp Hàng loạt)</span></div>
      <div class="advice-list">
        ${(rep.advices || [])
          .map(
            (a) => `
          <div class="advice-item ${a.level}">
            <span style="font-size:18px">${a.icon}</span>
            <div><b>${esc(a.title)}</b><div style="color:#334155">${esc(a.detail)}</div></div>
          </div>`
          )
          .join('')}
      </div>
    </div>

    <div class="card pillar">
      <div class="pillar-h"><span>🗂️ Chi tiết ${rep.reviews.length} Bình luận vừa phân tích</span></div>
      <div class="prod-rev-list">
        ${rep.reviews
          .map(
            (rv) => `
          <div class="prod-rev-row ${rv.isSpam ? 'spam' : rv.isDeliveryOnly ? 'delivery' : rv.isBad ? 'bad' : ''}" style="grid-template-columns:1fr auto">
            <div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px">
                <span style="font-size:12px;font-weight:800;color:#d97706">⭐${rv.rating}★</span>
                <span class="verdict-mini ${rv.isSpam ? 'neu' : rv.isBad ? 'bad' : 'ok'}">
                  ${rv.isSpam ? `🚫 ${esc(rv.spamTag)}` : rv.isDeliveryOnly ? '🚚 Chỉ lỗi giao hàng' : rv.isBad ? `⚠️ Không nhất quán (${pctStr(rv.prob_overall)})` : `✅ Nhất quán`}
                </span>
                ${rv.hidden_4_5_star ? '<span class="mini-tag" style="background:#fef3c7;color:#92400e">⭐ 4–5★ chê ngầm</span>' : ''}
                ${rv.variant ? `<span class="mini-tag">${esc(rv.variant)}</span>` : ''}
                ${(rv.aspects || []).map((a) => `<span class="mini-tag" style="background:#fee2e2;color:#b91c1c">${ASPECT_META[a]?.icon || ''} ${ASPECT_META[a]?.label || a}</span>`).join('')}
              </div>
              <div style="font-size:13px">${esc(rv.comment)}</div>
            </div>
            <span class="mini-tag">${esc(rv.source || '')}</span>
          </div>`
          )
          .join('')}
      </div>
    </div>
  `;
}

function parseBatchLines(text) {
  return String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split('|').map((x) => x.trim());
      if (parts.length >= 3) {
        const star = Number((parts[0].match(/[1-5]/) || ['5'])[0]);
        return { rating: star, variant: parts[1], comment: parts.slice(2).join(' | ') };
      }
      if (parts.length === 2) {
        const starMatch = parts[0].match(/^([1-5])\s*[★*sao]*$/i);
        if (starMatch) return { rating: Number(starMatch[1]), variant: '', comment: parts[1] };
        return { rating: 5, variant: parts[0], comment: parts[1] };
      }
      return { rating: 5, variant: '', comment: line };
    });
}

async function runBatchAnalyzeFromText() {
  const prodName = document.getElementById('sbBatchProd').value.trim() || 'Sản phẩm kiểm tra hàng loạt';
  const shopRating = Number(document.getElementById('sbBatchStar').value || 4.9);
  const reviews = parseBatchLines(document.getElementById('sbBatchText').value);
  if (!reviews.length) {
    toast('Hãy dán ít nhất 1 bình luận (hoặc bấm Điền 6 mẫu).', 3500);
    return;
  }
  const out = document.getElementById('sbOut');
  out.innerHTML = `<div class="card" style="padding:26px;text-align:center;color:var(--primary);font-weight:700">⚡ Đang phân tích hàng loạt ${reviews.length} bình luận...</div>`;
  try {
    const r = await fetch('/api/analyze-batch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        product_name: prodName,
        ad_text: prodName,
        shop_rating: shopRating,
        api_url: state.liveApiInfo ? state.liveApiUrl : '',
        reviews,
      }),
    });
    const j = await r.json();
    if (!r.ok || !j.ok) throw new Error(j.error || `HTTP ${r.status}`);
    out.innerHTML = renderBatchReportCard(j.report, j.engine);
    toast(`✅ Đã tổng hợp xong ${reviews.length} bình luận!`);
  } catch (e) {
    out.innerHTML = `<div class="card" style="padding:20px;color:#b91c1c">❌ Lỗi phân tích hàng loạt: ${esc(e.message)}</div>`;
  }
}

function renderSandboxBatchUi() {
  const cntEl = document.getElementById('sbBatchCount');
  const listEl = document.getElementById('sbBatchList');
  const repEl = document.getElementById('sbBatchReport');
  cntEl.textContent = `${state.sbBatch.length} bình luận`;
  if (!state.sbBatch.length) {
    listEl.innerHTML = '';
    repEl.innerHTML = '';
    return;
  }
  listEl.innerHTML = state.sbBatch
    .map(
      (r, idx) => `
      <div class="batch-mini-item">
        <div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
          <b>${r.isSpam ? '🚫' : r.isBad ? '⚠️' : '✅'}</b> ${esc(r.comment.slice(0, 44))}${r.comment.length > 44 ? '…' : ''}
        </div>
        <button class="btn" data-rm="${idx}" style="padding:2px 6px;font-size:11px">✖</button>
      </div>`
    )
    .join('');
  listEl.querySelectorAll('button[data-rm]').forEach((b) => {
    b.onclick = () => {
      state.sbBatch.splice(Number(b.dataset.rm), 1);
      renderSandboxBatchUi();
    };
  });

  const prodName = document.getElementById('sbAd').value.trim() || 'Sản phẩm đang kiểm tra';
  const rep = aggregateProductAdvisory({ product_name: `[Tổng hợp Sản phẩm Mới] ${prodName}`, sub_category: 'Sandbox' }, state.sbBatch);
  repEl.innerHTML = renderBatchReportCard(
    {
      product_name: rep.product_name,
      shop_rating: rep.avgRating,
      valid_count: rep.validN,
      spam_count: rep.spamCount,
      ok_count: rep.okCount,
      trust_score: rep.trustScore,
      tier: rep.tier,
      verdict_label: rep.verdictLabel,
      summary: rep.summary.replace(/<[^>]+>/g, ''),
      advices: rep.advices.map((a) => ({ ...a, detail: a.detail.replace(/<[^>]+>/g, '') })),
      reviews: state.sbBatch,
    },
    'Giỏ Tổng hợp Sandbox'
  );
}

/* ==================== NAVIGATION HELPERS ==================== */
function switchRole(role) {
  state.role = ['buyer', 'moderator', 'expert'].includes(role) ? role : 'buyer';
  localStorage.setItem('inconsistency_ui_role', state.role);
  document.querySelectorAll('.role-btn').forEach((b) => b.classList.toggle('active', b.dataset.role === state.role));
  document.querySelectorAll('.role-panel').forEach((p) => p.classList.toggle('active', p.id === `role-${state.role}`));
  if (state.role === 'expert' && !state.currentDetail && state.filtered.length) {
    loadSampleDetail(state.filtered[0].review_id);
  }
}

function switchExpertSubtab(subtab) {
  state.expertSubtab = subtab;
  document.querySelectorAll('.subtab-btn').forEach((b) => b.classList.toggle('active', b.dataset.subtab === subtab));
  document.querySelectorAll('.subtab-panel').forEach((p) => p.classList.toggle('active', p.id === `subtab-${subtab}`));
}

function setInspectorFilter(flt) {
  state.filter = flt;
  document.querySelectorAll('#filterChips .chip').forEach((x) => x.classList.toggle('active', x.dataset.filter === flt));
  applyFilter(true);
  if (state.filtered.length) loadSampleDetail(state.filtered[0].review_id);
}

function jumpToExpertSample(reviewId) {
  switchRole('expert');
  switchExpertSubtab('inspector');
  loadSampleDetail(reviewId);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateMode() {
  const pill = document.getElementById('modePill');
  if (state.colab) {
    pill.className = 'mode-pill live';
    pill.textContent = `🟢 Đã nạp Model (${Object.keys(state.colab.samples || {}).length} mẫu Test Gold)`;
  } else {
    pill.className = 'mode-pill preview';
    pill.textContent = '🟡 Chế độ Test Gold (Chờ nạp Colab)';
  }
  buildProductAndShopCatalog();
  applyFilter(true);
  renderBenchmark();
  if (state.currentDetail) renderDetail(state.currentDetail);
}

/* ==================== WIRE ALL EVENTS & INIT ==================== */
function bindEvents() {
  // Role Switcher
  document.querySelectorAll('.role-btn').forEach((b) => {
    b.onclick = () => switchRole(b.dataset.role);
  });

  // Expert Subtabs
  document.querySelectorAll('.subtab-btn').forEach((b) => {
    b.onclick = () => switchExpertSubtab(b.dataset.subtab);
  });

  // Role 1: Buyer search & filters
  document.getElementById('buyerSearch').oninput = (e) => {
    state.buyerQuery = e.target.value;
    renderBuyerProductList();
  };
  document.querySelectorAll('#buyerFilterChips .chip').forEach((ch) => {
    ch.onclick = () => {
      document.querySelectorAll('#buyerFilterChips .chip').forEach((x) => x.classList.remove('active'));
      ch.classList.add('active');
      state.buyerFilter = ch.dataset.bfilter;
      renderBuyerProductList();
    };
  });

  // Role 2: Moderator toggle, search & filters
  document.querySelectorAll('#modViewToggle .layer-btn').forEach((b) => {
    b.onclick = () => {
      state.modView = b.dataset.mview;
      state.currentModKey = state.modView === 'shops' ? state.shops[0]?.key : `product:${state.products[0]?.product_id}`;
      renderModQueue();
      renderModDetail();
    };
  });
  document.getElementById('modSearch').oninput = (e) => {
    state.modQuery = e.target.value;
    renderModQueue();
  };
  document.querySelectorAll('#modFilterChips .chip').forEach((ch) => {
    ch.onclick = () => {
      document.querySelectorAll('#modFilterChips .chip').forEach((x) => x.classList.remove('active'));
      ch.classList.add('active');
      state.modFilter = ch.dataset.mfilter;
      renderModQueue();
    };
  });

  // Role 3.1: Inspector search & filters
  document.getElementById('searchInput').oninput = (e) => {
    state.query = e.target.value;
    applyFilter(true);
  };
  document.querySelectorAll('#filterChips .chip').forEach((ch) => {
    ch.onclick = () => setInspectorFilter(ch.dataset.filter);
  });

  // Role 3.3: Sandbox Mode Toggle
  document.getElementById('sbModeSingle').onclick = () => {
    state.sbMode = 'single';
    document.getElementById('sbModeSingle').classList.add('active');
    document.getElementById('sbModeBatch').classList.remove('active');
    document.getElementById('sbSinglePanel').style.display = 'block';
    document.getElementById('sbBatchPanel').style.display = 'none';
    runSandbox();
  };
  document.getElementById('sbModeBatch').onclick = () => {
    state.sbMode = 'batch';
    document.getElementById('sbModeBatch').classList.add('active');
    document.getElementById('sbModeSingle').classList.remove('active');
    document.getElementById('sbSinglePanel').style.display = 'none';
    document.getElementById('sbBatchPanel').style.display = 'block';
  };

  // Sandbox Presets
  document.querySelectorAll('.preset-btn').forEach((b) => {
    b.onclick = () => {
      const p = SB_PRESETS[b.dataset.p];
      document.getElementById('sbAd').value = p.ad;
      document.getElementById('sbVar').value = p.vr;
      document.getElementById('sbRev').value = p.rv;
      runSandbox();
    };
  });

  // Sandbox Dropzones + File Pickers + Ctrl+V Clipboard Paste!
  const bindDropZone = (zoneId, inputId, slot) => {
    const zone = document.getElementById(zoneId);
    const inp = document.getElementById(inputId);
    const readImgFile = (file) => {
      if (!file || !file.type.startsWith('image/')) return;
      const rd = new FileReader();
      rd.onload = () => setSandboxImage(slot, rd.result);
      rd.readAsDataURL(file);
    };
    zone.onclick = () => {
      state.lastPasteTarget = slot;
      inp.click();
    };
    zone.onfocus = () => {
      state.lastPasteTarget = slot;
      zone.classList.add('active-paste');
    };
    zone.onblur = () => zone.classList.remove('active-paste');
    zone.ondragover = (e) => {
      e.preventDefault();
      zone.classList.add('active-paste');
    };
    zone.ondragleave = () => zone.classList.remove('active-paste');
    zone.ondrop = (e) => {
      e.preventDefault();
      zone.classList.remove('active-paste');
      readImgFile(e.dataTransfer.files[0]);
    };
    inp.onchange = (e) => readImgFile(e.target.files[0]);
  };
  bindDropZone('sbAdDrop', 'sbAdImg', 'ad');
  bindDropZone('sbRevDrop', 'sbRevImg', 'rev');

  document.addEventListener('paste', (e) => {
    if (state.role !== 'expert' || state.expertSubtab !== 'sandbox' || state.sbMode !== 'single') return;
    const items = e.clipboardData?.items || [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const f = item.getAsFile();
        if (f) {
          const slot = !state.sbAdDataUrl ? 'ad' : !state.sbRevDataUrl ? 'rev' : state.lastPasteTarget;
          const rd = new FileReader();
          rd.onload = () => {
            setSandboxImage(slot, rd.result);
            toast(`📸 Đã dán ảnh từ Clipboard vào ô ${slot === 'ad' ? 'Ảnh Quảng cáo' : 'Ảnh Thật Khách chụp'}!`);
          };
          rd.readAsDataURL(f);
          e.preventDefault();
          break;
        }
      }
    }
  });

  // Sandbox Batch Paste & File Import
  document.getElementById('sbBatchRunBtn').onclick = runBatchAnalyzeFromText;
  document.getElementById('sbBatchFillDemoBtn').onclick = () => {
    document.getElementById('sbBatchProd').value = 'BLOOMRIDGE Áo Hoodie Nỉ Bông Cổ Cao Dáng Rộng Thêu Họa Tiết Unisex';
    document.getElementById('sbBatchStar').value = '4.9';
    document.getElementById('sbBatchText').value = [
      '5★ | Đen, L | Áo size L nhưng hơi nhỏ và tay ngắn ngủng, có bung chỉ ở phần túi',
      '5★ | Đen, XL | Mình đặt tăng lên size XL mặc mới vừa, chất nỉ hơi mỏng nhưng màu đẹp',
      '4★ | Đen, L | Form nhỏ so với mô tả dáng rộng, đường may còn chỉ thừa',
      '5★ | Đen, XL | Đúng màu đen, hình thêu sắc nét, mặc khá ưng ý!',
      '2★ | Đen, L | Shipper giao hàng quá lâu đợi 6 ngày mới nhận được',
      '5★ | Đen, L | Nam mô a di đà phật, hình ảnh chỉ mang tính chất nhận xu thôi ạ',
    ].join('\n');
    runBatchAnalyzeFromText();
  };
  document.getElementById('sbBatchFile').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const txt = await f.text();
      if (f.name.endsWith('.json')) {
        const arr = JSON.parse(txt);
        const list = Array.isArray(arr) ? arr : arr.reviews || [];
        document.getElementById('sbBatchText').value = list
          .map((x) => `${x.rating || 5}★ | ${x.variant || ''} | ${x.comment || x.text || ''}`)
          .join('\n');
      } else {
        document.getElementById('sbBatchText').value = txt;
      }
      toast(`✅ Đã nạp danh sách bình luận từ ${f.name}`);
    } catch (err) {
      toast('❌ Lỗi đọc file: ' + err.message);
    }
    e.target.value = '';
  };

  // Single Sandbox buttons & Cart
  document.getElementById('sbBtn').onclick = runSandbox;
  document.getElementById('liveApiConnectBtn').onclick = () => connectLiveApi(document.getElementById('liveApiInput').value, false);
  document.getElementById('liveApiClearBtn').onclick = () => {
    connectLiveApi('', true);
    toast('Đã ngắt Live API — chuyển về Offline.');
  };
  document.getElementById('sbAddBatchBtn').onclick = () => {
    if (!state.lastSandboxResult) {
      toast('Hãy bấm Kiểm định trước khi lưu!', 3000);
      return;
    }
    state.sbBatch.push({ ...state.lastSandboxResult });
    renderSandboxBatchUi();
    toast(`✅ Đã thêm vào giỏ tổng hợp (${state.sbBatch.length} bình luận)!`);
  };
  document.getElementById('sbDemoBatchBtn').onclick = () => {
    document.getElementById('sbModeBatch').click();
    document.getElementById('sbBatchFillDemoBtn').click();
  };
  document.getElementById('sbClearBatchBtn').onclick = () => {
    state.sbBatch = [];
    renderSandboxBatchUi();
  };

  // Colab JSON Upload
  document.getElementById('colabFile').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const txt = sanitizePythonJson(await f.text());
      const parsed = JSON.parse(txt);
      if (!parsed || typeof parsed !== 'object' || !parsed.samples) {
        throw new Error(`File "${f.name}" không có trường "samples".`);
      }
      let count = Object.keys(parsed.samples).length;
      try {
        const r = await fetch('/api/colab-export', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: txt,
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
        if (j.count) count = j.count;
        state.colab = parsed;
        updateMode();
        toast(`✅ Đã nạp & lưu thành công kết quả Colab (${count} mẫu)!`, 5000);
      } catch (_) {
        state.colab = parsed;
        updateMode();
        toast(`✅ Đã nạp tạm trên trình duyệt (${count} mẫu).`, 5000);
      }
    } catch (err) {
      toast('❌ ' + err.message, 8000);
    }
    e.target.value = '';
  };

  // Modals close
  document.getElementById('visModalClose').onclick = () => document.getElementById('visZoomModal').classList.remove('open');
  document.getElementById('visZoomModal').onclick = (e) => {
    if (e.target.id === 'visZoomModal') e.target.classList.remove('open');
  };
  document.getElementById('pcClose').onclick = () => document.getElementById('photoCompareModal').classList.remove('open');
  document.getElementById('photoCompareModal').onclick = (e) => {
    if (e.target.id === 'photoCompareModal') e.target.classList.remove('open');
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.getElementById('visZoomModal').classList.remove('open');
      document.getElementById('photoCompareModal').classList.remove('open');
    }
  });
}

async function init() {
  bindEvents();
  switchRole(state.role);
  updateLiveApiUi();
  if (state.liveApiUrl) connectLiveApi(state.liveApiUrl, true);

  try {
    const [sRes, cRes, mRes] = await Promise.all([
      fetch('/api/samples').then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }),
      fetch('/api/colab-export').then((r) => (r.ok ? r.json() : { loaded: false })),
      fetch('/api/moderation').then((r) => (r.ok ? r.json() : { decisions: {}, audit_log: [] })),
    ]);

    state.samples = sRes.samples || [];
    if (cRes.loaded && cRes.data) state.colab = cRes.data;
    if (mRes && typeof mRes === 'object') state.moderation = mRes;

    updateMode();
    if (state.filtered.length) await loadSampleDetail(state.filtered[0].review_id);
  } catch (err) {
    console.error('Init error:', err);
    const warnHtml = `<div class="card" style="padding:22px;border-color:#fca5a5;background:#fef2f2;color:#991b1b">
      <b>⚠️ Không tải được dữ liệu từ máy chủ 127.0.0.1:8770 (${esc(err.message)})</b><br/>
      Hãy chạy <b>MO_WEB_DEMO_NHAT_QUAN_XAI.bat</b> (hoặc <code>node inconsistency_xai_web/server.mjs</code>) và mở đúng địa chỉ <b>http://127.0.0.1:8770</b>.
    </div>`;
    document.getElementById('buyerDetailArea').innerHTML = warnHtml;
    document.getElementById('modDetailArea').innerHTML = warnHtml;
    document.getElementById('detailArea').innerHTML = warnHtml;
  }

  runSandbox();
}

init();
