import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { URL } from 'node:url';

const PORT = Number(process.env.PORT || 3456);
const ROOT = process.cwd();
const PROC_DIR = path.join(ROOT, 'data', 'processed');
const IMG_DIR = path.join(ROOT, 'data', 'images');

const ENRICHED_PATH = path.join(PROC_DIR, 'fashion_enriched_labeled.jsonl');
const GEMINI_CKPT_PATH = path.join(PROC_DIR, 'step3_gemini_labels.jsonl');
const GOLD_STORE_PATH = path.join(PROC_DIR, 'gold_annotations.json');

const VALID_ASPECTS = ['color', 'material', 'size_fit', 'design', 'defect'];

// Deterministic PRNG for fixed 150-sample Train Silver Audit set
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

function loadDataset() {
  const rows = fs
    .readFileSync(ENRICHED_PATH, 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => JSON.parse(l));

  const geminiMap = new Map();
  if (fs.existsSync(GEMINI_CKPT_PATH)) {
    for (const line of fs.readFileSync(GEMINI_CKPT_PATH, 'utf8').split(/\r?\n/)) {
      if (!line.trim()) continue;
      const obj = JSON.parse(line);
      geminiMap.set(String(obj.review_id), obj);
    }
  }

  for (const r of rows) {
    const rid = String(r.review_id);
    const g = geminiMap.get(rid);
    if (g) {
      r.ai_suggested_visual = g.visual_inconsistency;
      r.ai_suggested_textual = g.textual_inconsistency;
      r.ai_suggested_overall = g.overall_inconsistency;
      r.ai_suggested_aspects = Array.isArray(g.inconsistency_aspects) ? g.inconsistency_aspects : [];
      r.ai_reason = g.ai_reason || r.ai_reason || '';
      r.has_ai_label = true;
    } else {
      r.ai_suggested_visual = r.ai_suggested_visual ?? 0;
      r.ai_suggested_textual = r.ai_suggested_textual ?? 0;
      r.ai_suggested_overall = r.ai_suggested_overall ?? 0;
      r.ai_suggested_aspects = Array.isArray(r.ai_suggested_aspects)
        ? r.ai_suggested_aspects
        : typeof r.ai_suggested_aspects === 'string' && r.ai_suggested_aspects
        ? r.ai_suggested_aspects.split(';').filter(Boolean)
        : [];
      r.ai_reason = r.ai_reason || '';
      r.has_ai_label = false;
    }
  }

  // Build deterministic 150-sample train audit subset (stratified: 50 overall=1, 100 overall=0)
  const rand = mulberry32(2026);
  const shuffle = (arr) => {
    const c = arr.slice();
    for (let i = c.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [c[i], c[j]] = [c[j], c[i]];
    }
    return c;
  };
  const trainLabeled = rows.filter((r) => r.split_by_shop === 'train' && r.has_ai_label);
  const trainPos = shuffle(trainLabeled.filter((r) => r.ai_suggested_overall === 1)).slice(0, 50);
  const trainNeg = shuffle(trainLabeled.filter((r) => r.ai_suggested_overall === 0)).slice(0, 100);
  const auditIds = new Set(shuffle([...trainPos, ...trainNeg]).map((r) => String(r.review_id)));

  for (const r of rows) {
    r.in_train_audit = auditIds.has(String(r.review_id));
  }

  return rows;
}

function loadGoldStore() {
  if (!fs.existsSync(GOLD_STORE_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(GOLD_STORE_PATH, 'utf8'));
  } catch {
    return {};
  }
}

function saveGoldStore(store) {
  fs.writeFileSync(GOLD_STORE_PATH, JSON.stringify(store, null, 2), 'utf8');
}

function computeCohenKappa(pairs) {
  // pairs: Array of [humanLabel (0/1), aiLabel (0/1)]
  const n = pairs.length;
  if (n === 0) return { n: 0, agreement_pct: 0, kappa: 0, matrix: { tp: 0, tn: 0, fp: 0, fn: 0 } };
  let tp = 0, tn = 0, fp = 0, fn = 0;
  for (const [h, a] of pairs) {
    if (h === 1 && a === 1) tp++;
    else if (h === 0 && a === 0) tn++;
    else if (h === 0 && a === 1) fp++;
    else fn++;
  }
  const po = (tp + tn) / n;
  const pH1 = (tp + fn) / n;
  const pA1 = (tp + fp) / n;
  const pe = pH1 * pA1 + (1 - pH1) * (1 - pA1);
  const kappa = pe >= 1 ? 1 : (po - pe) / (1 - pe);
  return {
    n,
    agreement_pct: Number((po * 100).toFixed(2)),
    kappa: Number(kappa.toFixed(4)),
    matrix: { tp, tn, fp, fn },
  };
}

function csvEscape(val) {
  if (val == null) return '';
  const s = Array.isArray(val) ? val.join(';') : typeof val === 'object' ? JSON.stringify(val) : String(val);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

const dataset = loadDataset();
const rowById = new Map(dataset.map((r) => [String(r.review_id), r]));
let goldStore = loadGoldStore();

function getMergedItem(r) {
  const saved = goldStore[String(r.review_id)];
  return {
    ...r,
    gold: saved || null,
    is_reviewed: Boolean(saved),
  };
}

function getStats() {
  const calc = (arr) => {
    const reviewed = arr.filter((r) => Boolean(goldStore[String(r.review_id)]));
    const ov1 = reviewed.filter((r) => goldStore[String(r.review_id)].overall_inconsistency === 1).length;
    return { total: arr.length, reviewed: reviewed.length, overall1: ov1 };
  };
  const testArr = dataset.filter((r) => r.split_by_shop === 'test');
  const valArr = dataset.filter((r) => r.split_by_shop === 'val');
  const auditArr = dataset.filter((r) => r.in_train_audit);

  // Kappa on reviewed train audit samples
  const overallPairs = [];
  const visPairs = [];
  const txtPairs = [];
  for (const r of auditArr) {
    const g = goldStore[String(r.review_id)];
    if (!g) continue;
    overallPairs.push([g.overall_inconsistency, r.ai_suggested_overall]);
    txtPairs.push([g.textual_inconsistency, r.ai_suggested_textual]);
    if (g.visual_inconsistency !== -1 && r.ai_suggested_visual !== -1) {
      visPairs.push([g.visual_inconsistency, r.ai_suggested_visual]);
    }
  }

  return {
    test: calc(testArr),
    val: calc(valArr),
    train_audit: calc(auditArr),
    kappa: {
      overall: computeCohenKappa(overallPairs),
      textual: computeCohenKappa(txtPairs),
      visual: computeCohenKappa(visPairs),
    },
  };
}

function exportFinalFiles() {
  const outRows = [];
  for (const r of dataset) {
    const g = goldStore[String(r.review_id)];
    const rec = { ...r };
    if (g) {
      rec.visual_inconsistency = g.visual_inconsistency;
      rec.textual_inconsistency = g.textual_inconsistency;
      rec.overall_inconsistency = g.overall_inconsistency;
      rec.inconsistency_aspects = g.inconsistency_aspects;
      if (g.matched_ad_image) rec.matched_ad_image = g.matched_ad_image;
      if (g.primary_review_image) rec.primary_review_image = g.primary_review_image;
      rec.human_note = g.note || '';
      rec.label_source = r.split_by_shop === 'train' ? 'gold_audit_human' : 'gold_human';
    } else if (r.split_by_shop === 'train' && r.has_ai_label) {
      rec.visual_inconsistency = r.ai_suggested_visual;
      rec.textual_inconsistency = r.ai_suggested_textual;
      rec.overall_inconsistency = r.ai_suggested_overall;
      rec.inconsistency_aspects = r.ai_suggested_aspects;
      rec.label_source = 'silver_gemini';
    } else if (r.has_ai_label) {
      // Unreviewed val/test fallback marked clearly so user knows
      rec.visual_inconsistency = r.ai_suggested_visual;
      rec.textual_inconsistency = r.ai_suggested_textual;
      rec.overall_inconsistency = r.ai_suggested_overall;
      rec.inconsistency_aspects = r.ai_suggested_aspects;
      rec.label_source = 'silver_gemini_unreviewed';
    }
    delete rec.has_ai_label;
    delete rec.in_train_audit;
    outRows.push(rec);
  }

  const finalJsonlPath = path.join(PROC_DIR, 'fashion_final_for_training.jsonl');
  fs.writeFileSync(
    finalJsonlPath,
    outRows.filter((x) => x.overall_inconsistency === 0 || x.overall_inconsistency === 1).map((x) => JSON.stringify(x)).join('\n'),
    'utf8'
  );

  const csvCols = [
    'split_by_shop', 'review_id', 'product_id', 'shop_id', 'sub_category',
    'product_name', 'purchased_variant_primary', 'ad_text', 'rating',
    'clean_review_text_norm', 'matched_ad_image', 'primary_review_image',
    'ai_suggested_visual', 'ai_suggested_textual', 'ai_suggested_overall', 'ai_reason',
    'visual_inconsistency', 'textual_inconsistency', 'overall_inconsistency',
    'inconsistency_aspects', 'label_source', 'human_note',
  ];

  for (const sp of ['test', 'val']) {
    const sub = outRows.filter((x) => x.split_by_shop === sp);
    const lines = [csvCols.map(csvEscape).join(',')];
    for (const r of sub) lines.push(csvCols.map((c) => csvEscape(r[c])).join(','));
    fs.writeFileSync(path.join(PROC_DIR, `annotation_${sp}_gold_final.csv`), '\uFEFF' + lines.join('\r\n'), 'utf8');
  }

  const stats = getStats();
  fs.writeFileSync(
    path.join(PROC_DIR, 'silver_audit_kappa_report.json'),
    JSON.stringify({ exported_at: new Date().toISOString(), ...stats }, null, 2),
    'utf8'
  );

  return {
    exported_training_rows: outRows.filter((x) => x.overall_inconsistency === 0 || x.overall_inconsistency === 1).length,
    files: [
      'data/processed/fashion_final_for_training.jsonl',
      'data/processed/annotation_test_gold_final.csv',
      'data/processed/annotation_val_gold_final.csv',
      'data/processed/silver_audit_kappa_report.json',
    ],
    stats,
  };
}

const HTML_PAGE = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Web Duyệt Nhãn Gold – ViMRHP Fashion</title>
<style>
  :root {
    --bg: #f1f5f9; --card: #ffffff; --ink: #0f172a; --muted: #475569;
    --border: #cbd5e1; --blue: #2563eb; --red: #dc2626; --green: #16a34a; --amber: #d97706;
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Segoe UI", Arial, sans-serif; background: var(--bg); color: var(--ink); }
  header {
    background: linear-gradient(90deg, #0f172a, #1e3a8a); color: #fff;
    padding: 12px 20px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px;
    position: sticky; top: 0; z-index: 20; box-shadow: 0 2px 8px rgba(15,23,42,.18);
  }
  .brand { font-weight: 700; font-size: 16px; }
  .tabs { display: flex; gap: 8px; flex-wrap: wrap; }
  .tab {
    border: 1px solid rgba(255,255,255,.25); background: rgba(255,255,255,.1); color: #fff;
    padding: 7px 13px; border-radius: 8px; cursor: pointer; font-size: 13px; font-weight: 600;
  }
  .tab.active { background: #fff; color: #1e3a8a; }
  .toolbar {
    background: #fff; border-bottom: 1px solid var(--border); padding: 10px 20px;
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
  }
  .progress-wrap { display: flex; align-items: center; gap: 10px; font-size: 13.5px; }
  .bar { width: 180px; height: 10px; background: #e2e8f0; border-radius: 99px; overflow: hidden; }
  .bar > div { height: 100%; background: var(--green); transition: width .2s; }
  .filters { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  select, input[type="text"], button {
    font-family: inherit; font-size: 13px; border-radius: 8px; border: 1px solid var(--border); padding: 6px 10px;
  }
  .btn-export { background: #0f766e; color: #fff; border: none; font-weight: 600; cursor: pointer; padding: 7px 14px; }
  .btn-export:hover { background: #115e59; }
  main { max-width: 1440px; margin: 14px auto; padding: 0 16px 32px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  @media (max-width: 980px) { .grid { grid-template-columns: 1fr; } }
  .card {
    background: var(--card); border: 1px solid var(--border); border-radius: 14px;
    padding: 14px; box-shadow: 0 2px 6px rgba(15,23,42,.04);
  }
  .card h3 { margin: 0 0 10px; font-size: 14.5px; color: #1e3a8a; display: flex; justify-content: space-between; align-items: center; }
  .badge { font-size: 11.5px; padding: 3px 8px; border-radius: 99px; font-weight: 700; }
  .badge-blue { background: #dbeafe; color: #1e40af; }
  .badge-red { background: #fee2e2; color: #b91c1c; }
  .badge-green { background: #dcfce7; color: #15803d; }
  .badge-amber { background: #fef3c7; color: #92400e; }
  .img-stage {
    width: 100%; height: 340px; background: #0f172a0a; border: 1px solid #e2e8f0; border-radius: 10px;
    display: flex; align-items: center; justify-content: center; overflow: hidden; margin-bottom: 8px;
  }
  .img-stage img { max-width: 100%; max-height: 100%; object-fit: contain; cursor: zoom-in; }
  .thumbs { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px; margin-bottom: 10px; }
  .thumbs img {
    width: 54px; height: 54px; object-fit: cover; border-radius: 7px; border: 2px solid transparent; cursor: pointer; flex: 0 0 auto;
  }
  .thumbs img.selected { border-color: var(--blue); box-shadow: 0 0 0 2px #bfdbfe; }
  .meta-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 10px 12px; font-size: 13.5px; line-height: 1.5; }
  .meta-row { margin-bottom: 6px; }
  .meta-label { font-weight: 700; color: var(--muted); }
  .review-text { font-size: 15px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 10px 12px; margin-top: 8px; line-height: 1.55; }
  .ai-panel {
    margin-top: 14px; background: #eff6ff; border: 1.5px solid #93c5fd; border-radius: 12px; padding: 12px 14px;
    display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px;
  }
  .control-panel {
    margin-top: 14px; background: #fff; border: 2px solid #1e3a8a; border-radius: 14px; padding: 14px 16px;
  }
  .ctrl-grid { display: grid; grid-template-columns: 1fr 1fr 1.2fr; gap: 14px; align-items: start; }
  @media (max-width: 980px) { .ctrl-grid { grid-template-columns: 1fr; } }
  .ctrl-title { font-size: 13px; font-weight: 700; color: var(--muted); margin-bottom: 8px; }
  .pill-group { display: flex; gap: 8px; flex-wrap: wrap; }
  .pill {
    padding: 8px 13px; border-radius: 10px; border: 1.5px solid var(--border); background: #f8fafc;
    font-weight: 700; font-size: 13px; cursor: pointer; transition: all .12s;
  }
  .pill.active-0 { background: #dcfce7; border-color: #16a34a; color: #166534; }
  .pill.active-1 { background: #fee2e2; border-color: #dc2626; color: #991b1b; }
  .pill.active--1 { background: #e2e8f0; border-color: #475569; color: #1e293b; }
  .pill.active-asp { background: #dbeafe; border-color: #2563eb; color: #1e40af; }
  .actions {
    margin-top: 14px; padding-top: 12px; border-top: 1px solid #e2e8f0;
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
  }
  .btn-nav { background: #f1f5f9; border: 1px solid var(--border); padding: 9px 16px; font-weight: 600; cursor: pointer; }
  .btn-save { background: #16a34a; color: #fff; border: none; padding: 10px 22px; font-size: 14.5px; font-weight: 700; cursor: pointer; border-radius: 10px; }
  .btn-save:hover { background: #15803d; }
  .btn-accept-ai { background: #2563eb; color: #fff; border: none; padding: 10px 18px; font-size: 14px; font-weight: 700; cursor: pointer; border-radius: 10px; }
  .btn-accept-ai:hover { background: #1d4ed8; }
  .kbd { background: #e2e8f0; border-radius: 4px; padding: 1px 5px; font-size: 11px; font-family: Consolas, monospace; color: #0f172a; }
  .kappa-banner {
    margin-top: 10px; background: #f0fdf4; border: 1px solid #86efac; border-radius: 10px; padding: 10px 14px;
    font-size: 13px; display: none; justify-content: space-between; flex-wrap: wrap; gap: 10px;
  }
  .toast {
    position: fixed; bottom: 20px; right: 20px; background: #0f172a; color: #fff;
    padding: 10px 16px; border-radius: 10px; font-size: 13.5px; display: none; z-index: 50;
  }
  .modal {
    position: fixed; inset: 0; background: rgba(15,23,42,.85); display: none;
    align-items: center; justify-content: center; z-index: 100; cursor: zoom-out;
  }
  .modal img { max-width: 92vw; max-height: 92vh; border-radius: 8px; }
</style>
</head>
<body>
<header>
  <div class="brand">🏷️ Web Duyệt Nhãn Gold — ViMRHP Fashion (Học sâu Đa phương thức & XAI)</div>
  <div class="tabs">
    <button class="tab active" data-split="test" onclick="switchSplit('test')">Test Gold (<span id="st-test">0/505</span>)</button>
    <button class="tab" data-split="val" onclick="switchSplit('val')">Val Gold (<span id="st-val">0/540</span>)</button>
    <button class="tab" data-split="train_audit" onclick="switchSplit('train_audit')">Kiểm tra chéo Train 150 (<span id="st-audit">0/150</span>)</button>
  </div>
</header>

<div class="toolbar">
  <div class="progress-wrap">
    <strong id="pos-label">Mẫu 0 / 0</strong>
    <div class="bar"><div id="prog-bar" style="width:0%"></div></div>
    <span id="prog-pct">0%</span>
  </div>
  <div class="filters">
    <select id="filter-mode" onchange="applyFilter()">
      <option value="unreviewed">Chỉ xem mẫu CHƯA duyệt</option>
      <option value="all">Xem TẤT CẢ mẫu</option>
      <option value="ai_pos">Chỉ xem mẫu AI báo Không nhất quán (1)</option>
      <option value="reviewed">Chỉ xem mẫu ĐÃ duyệt</option>
    </select>
    <input id="jump-input" type="text" placeholder="Tìm review_id / STT..." style="width:155px" onkeydown="if(event.key==='Enter') jumpTo()" />
    <button class="btn-export" onclick="exportFinal()">💾 Xuất File Huấn luyện & CSV Gold</button>
  </div>
</div>

<main>
  <div id="kappa-banner" class="kappa-banner">
    <div><strong>📊 Báo cáo Kiểm tra chéo Train Silver vs Người duyệt (Cohen's Kappa):</strong></div>
    <div id="kappa-text">Chưa có mẫu nào được kiểm tra chéo.</div>
  </div>

  <div id="empty-state" class="card" style="display:none; text-align:center; padding:40px; margin-top:14px;">
    <h2>🎉 Đã duyệt xong tất cả mẫu trong bộ lọc hiện tại!</h2>
    <p>Bạn có thể chuyển sang tab khác ở thanh trên cùng hoặc bấm nút <strong>Xuất File Huấn luyện & CSV Gold</strong>.</p>
  </div>

  <div id="workspace" style="margin-top:12px;">
    <div class="grid">
      <!-- LEFT: AD SIDE -->
      <div class="card">
        <h3>
          <span>📢 PHÍA QUẢNG CÁO (SHOP)</span>
          <span id="ad-subcat" class="badge badge-blue"></span>
        </h3>
        <div class="img-stage"><img id="ad-main-img" src="" onclick="zoomImg(this.src)" /></div>
        <div class="ctrl-title">Chọn lại ảnh quảng cáo đúng màu nếu SigLIP chọn nhầm (click để đổi):</div>
        <div id="ad-thumbs" class="thumbs"></div>
        <div class="meta-box">
          <div class="meta-row"><span class="meta-label">Tên sản phẩm:</span> <span id="ad-name"></span></div>
          <div class="meta-row"><span class="meta-label">Khách mua phân loại:</span> <span id="ad-variant" class="badge badge-amber"></span></div>
          <div class="meta-row"><span class="meta-label">Chữ OCR ảnh QC:</span> <span id="ad-ocr"></span></div>
          <div class="meta-row"><span class="meta-label">Mô tả ảnh QC (AI):</span> <span id="ad-caption"></span></div>
        </div>
      </div>

      <!-- RIGHT: REVIEW SIDE -->
      <div class="card">
        <h3>
          <span>💬 PHÍA PHẢN HỒI KHÁCH HÀNG (THỰC TẾ)</span>
          <span>
            <span id="rev-rating" class="badge badge-amber"></span>
            <span id="rev-quality" class="badge badge-blue"></span>
            <span id="rev-status" class="badge badge-green"></span>
          </span>
        </h3>
        <div class="img-stage"><img id="rev-main-img" src="" onclick="zoomImg(this.src)" /></div>
        <div class="ctrl-title">Các ảnh thật khách chụp (click để xem & chọn làm ảnh chính):</div>
        <div id="rev-thumbs" class="thumbs"></div>
        <div class="meta-box">
          <div class="meta-row"><span class="meta-label">ID:</span> <span id="rev-ids"></span></div>
          <div class="meta-row"><span class="meta-label">Thẻ Shopee (structured_tags):</span> <span id="rev-tags"></span></div>
          <div class="review-text"><strong>Bình luận:</strong> <span id="rev-text"></span></div>
        </div>
      </div>
    </div>

    <!-- AI SUGGESTION -->
    <div class="ai-panel">
      <div>
        <strong>🤖 Gợi ý từ Gemini 3.5 Flash Lite:</strong>
        <span id="ai-badges" style="margin-left:8px;"></span>
        <div style="margin-top:4px; font-size:13.5px; color:#1e3a8a;" id="ai-reason"></div>
      </div>
      <button class="btn-accept-ai" onclick="acceptAiAndNext()">⚡ Đồng ý gợi ý AI & Sang tiếp (<span class="kbd">Enter</span>)</button>
    </div>

    <!-- HUMAN ANNOTATION CONTROLS -->
    <div class="control-panel">
      <div class="ctrl-grid">
        <div>
          <div class="ctrl-title">1. Sai lệch Hình ảnh (<code>visual_inconsistency</code>) — phím <span class="kbd">V</span></div>
          <div class="pill-group" id="vis-group">
            <button class="pill" data-v="0" onclick="setVis(0)">0: Khớp ảnh</button>
            <button class="pill" data-v="1" onclick="setVis(1)">1: Lệch ảnh</button>
            <button class="pill" data-v="-1" onclick="setVis(-1)">-1: Ảnh mờ/ẩn</button>
          </div>
        </div>
        <div>
          <div class="ctrl-title">2. Sai lệch Mô tả (<code>textual_inconsistency</code>) — phím <span class="kbd">T</span></div>
          <div class="pill-group" id="txt-group">
            <button class="pill" data-t="0" onclick="setTxt(0)">0: Khớp mô tả</button>
            <button class="pill" data-t="1" onclick="setTxt(1)">1: Lệch mô tả</button>
          </div>
          <div style="margin-top:8px; font-size:13px;">
            ⇒ Tổng thể (<code>overall</code>): <strong id="overall-preview"></strong>
          </div>
        </div>
        <div>
          <div class="ctrl-title">3. Khía cạnh sai lệch (phím <span class="kbd">1</span>–<span class="kbd">5</span>)</div>
          <div class="pill-group" id="asp-group">
            <button class="pill" data-a="color" onclick="toggleAsp('color')">1. Màu sắc</button>
            <button class="pill" data-a="material" onclick="toggleAsp('material')">2. Chất liệu</button>
            <button class="pill" data-a="size_fit" onclick="toggleAsp('size_fit')">3. Form/Size</button>
            <button class="pill" data-a="design" onclick="toggleAsp('design')">4. Kiểu dáng</button>
            <button class="pill" data-a="defect" onclick="toggleAsp('defect')">5. Lỗi hỏng</button>
          </div>
        </div>
      </div>

      <div class="actions">
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          <button class="btn-nav" onclick="step(-1)">⬅ Trước (<span class="kbd">←</span>)</button>
          <button class="btn-nav" onclick="step(1)">Bỏ qua ➡ (<span class="kbd">→</span>)</button>
          <input id="human-note" type="text" placeholder="Ghi chú ngắn (tùy chọn)..." style="width:240px" />
        </div>
        <button class="btn-save" onclick="saveCurrentAndNext()">✅ Lưu nhãn Gold & Sang tiếp (<span class="kbd">Space</span> / <span class="kbd">Enter</span>)</button>
      </div>
    </div>
  </div>
</main>

<div id="toast" class="toast"></div>
<div id="modal" class="modal" onclick="this.style.display='none'"><img id="modal-img" src="" /></div>

<script>
let currentSplit = 'test';
let allItems = [];
let filteredItems = [];
let curIdx = 0;

let formState = { vis: 0, txt: 0, aspects: [], adImg: '', revImg: '' };

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.style.display = 'block';
  clearTimeout(window._tt);
  window._tt = setTimeout(() => { el.style.display = 'none'; }, 2400);
}

function zoomImg(src) {
  document.getElementById('modal-img').src = src;
  document.getElementById('modal').style.display = 'flex';
}

async function refreshStats() {
  const s = await (await fetch('/api/stats')).json();
  document.getElementById('st-test').textContent = s.test.reviewed + '/' + s.test.total;
  document.getElementById('st-val').textContent = s.val.reviewed + '/' + s.val.total;
  document.getElementById('st-audit').textContent = s.train_audit.reviewed + '/' + s.train_audit.total;

  const kb = document.getElementById('kappa-banner');
  if (currentSplit === 'train_audit') {
    kb.style.display = 'flex';
    const ko = s.kappa.overall;
    const kt = s.kappa.textual;
    const kv = s.kappa.visual;
    document.getElementById('kappa-text').innerHTML =
      'Đã kiểm tra <strong>' + ko.n + '/150</strong> mẫu | ' +
      'Overall: <strong>' + ko.agreement_pct + '%</strong> (κ = <strong>' + ko.kappa + '</strong>) | ' +
      'Textual: <strong>' + kt.agreement_pct + '%</strong> (κ = <strong>' + kt.kappa + '</strong>) | ' +
      'Visual: <strong>' + kv.agreement_pct + '%</strong> (κ = <strong>' + kv.kappa + '</strong>)';
  } else {
    kb.style.display = 'none';
  }
}

async function switchSplit(sp) {
  currentSplit = sp;
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.split === sp));
  allItems = await (await fetch('/api/items?split=' + sp)).json();
  await refreshStats();
  applyFilter(true);
}

function applyFilter(resetIdx = true) {
  const mode = document.getElementById('filter-mode').value;
  if (mode === 'unreviewed') filteredItems = allItems.filter((x) => !x.is_reviewed);
  else if (mode === 'reviewed') filteredItems = allItems.filter((x) => x.is_reviewed);
  else if (mode === 'ai_pos') filteredItems = allItems.filter((x) => x.ai_suggested_overall === 1);
  else filteredItems = allItems.slice();

  if (resetIdx) curIdx = 0;
  if (curIdx >= filteredItems.length) curIdx = Math.max(0, filteredItems.length - 1);
  renderCurrent();
}

function renderPills() {
  document.querySelectorAll('#vis-group .pill').forEach((b) => {
    const v = Number(b.dataset.v);
    b.className = 'pill' + (formState.vis === v ? ' active-' + v : '');
  });
  document.querySelectorAll('#txt-group .pill').forEach((b) => {
    const t = Number(b.dataset.t);
    b.className = 'pill' + (formState.txt === t ? ' active-' + t : '');
  });
  const ov = (formState.vis === 1 || formState.txt === 1) ? 1 : 0;
  if (ov === 0) formState.aspects = [];
  document.getElementById('overall-preview').innerHTML =
    ov === 1
      ? '<span class="badge badge-red">1 – KHÔNG NHẤT QUÁN</span>'
      : '<span class="badge badge-green">0 – NHẤT QUÁN</span>';

  document.querySelectorAll('#asp-group .pill').forEach((b) => {
    b.className = 'pill' + (formState.aspects.includes(b.dataset.a) ? ' active-asp' : '');
  });
}

function setVis(v) { formState.vis = v; renderPills(); }
function setTxt(t) { formState.txt = t; renderPills(); }
function toggleAsp(a) {
  if (formState.vis !== 1 && formState.txt !== 1) formState.txt = 1;
  const i = formState.aspects.indexOf(a);
  if (i >= 0) formState.aspects.splice(i, 1);
  else formState.aspects.push(a);
  renderPills();
}

function renderCurrent() {
  const reviewedTotal = allItems.filter((x) => x.is_reviewed).length;
  const pct = allItems.length ? Math.round((reviewedTotal / allItems.length) * 100) : 0;
  document.getElementById('prog-bar').style.width = pct + '%';
  document.getElementById('prog-pct').textContent = reviewedTotal + '/' + allItems.length + ' (' + pct + '%)';

  if (filteredItems.length === 0) {
    document.getElementById('workspace').style.display = 'none';
    document.getElementById('empty-state').style.display = 'block';
    document.getElementById('pos-label').textContent = 'Mẫu 0 / 0';
    return;
  }
  document.getElementById('workspace').style.display = 'block';
  document.getElementById('empty-state').style.display = 'none';
  document.getElementById('pos-label').textContent = 'Đang xem: ' + (curIdx + 1) + ' / ' + filteredItems.length;

  const item = filteredItems[curIdx];
  const src = item.gold || {
    visual_inconsistency: item.ai_suggested_visual ?? 0,
    textual_inconsistency: item.ai_suggested_textual ?? 0,
    inconsistency_aspects: item.ai_suggested_aspects || [],
    matched_ad_image: item.matched_ad_image,
    primary_review_image: item.primary_review_image,
    note: '',
  };

  formState = {
    vis: Number(src.visual_inconsistency ?? 0),
    txt: Number(src.textual_inconsistency ?? 0),
    aspects: Array.isArray(src.inconsistency_aspects) ? src.inconsistency_aspects.slice() : [],
    adImg: src.matched_ad_image || item.matched_ad_image,
    revImg: src.primary_review_image || item.primary_review_image,
  };

  // Ad side
  document.getElementById('ad-subcat').textContent = item.sub_category;
  document.getElementById('ad-name').textContent = item.product_name;
  document.getElementById('ad-variant').textContent = item.purchased_variant_primary || '(không rõ)';
  document.getElementById('ad-ocr').textContent = item.ocr_ad_text || '(không có chữ trên ảnh)';
  document.getElementById('ad-caption').textContent = item.ad_visual_caption || '(trống)';
  document.getElementById('ad-main-img').src = '/images/' + formState.adImg;

  const adThumbs = document.getElementById('ad-thumbs');
  adThumbs.innerHTML = '';
  (item.product_images_paths || []).forEach((p) => {
    const im = document.createElement('img');
    im.src = '/images/' + p;
    if (p === formState.adImg) im.className = 'selected';
    im.onclick = () => {
      formState.adImg = p;
      document.getElementById('ad-main-img').src = '/images/' + p;
      adThumbs.querySelectorAll('img').forEach((x) => x.classList.remove('selected'));
      im.classList.add('selected');
    };
    adThumbs.appendChild(im);
  });

  // Review side
  document.getElementById('rev-rating').textContent = item.rating + '★';
  document.getElementById('rev-quality').textContent = 'Chất lượng: ' + (item.product_quality_rating ?? '?') + '★ | Giao: ' + (item.delivery_rating ?? '?') + '★';
  const stEl = document.getElementById('rev-status');
  stEl.textContent = item.is_reviewed ? 'ĐÃ DUYỆT GOLD' : 'CHƯA DUYỆT';
  stEl.className = 'badge ' + (item.is_reviewed ? 'badge-green' : 'badge-amber');
  document.getElementById('rev-ids').textContent = 'review_id=' + item.review_id + ' | product_id=' + item.product_id + ' | shop_id=' + item.shop_id;
  document.getElementById('rev-tags').textContent = JSON.stringify(item.structured_tags || {});
  document.getElementById('rev-text').textContent = item.clean_review_text_norm || item.clean_review_text;
  document.getElementById('rev-main-img').src = '/images/' + formState.revImg;

  const revThumbs = document.getElementById('rev-thumbs');
  revThumbs.innerHTML = '';
  (item.review_images_paths || []).forEach((p) => {
    const im = document.createElement('img');
    im.src = '/images/' + p;
    if (p === formState.revImg) im.className = 'selected';
    im.onclick = () => {
      formState.revImg = p;
      document.getElementById('rev-main-img').src = '/images/' + p;
      revThumbs.querySelectorAll('img').forEach((x) => x.classList.remove('selected'));
      im.classList.add('selected');
    };
    revThumbs.appendChild(im);
  });

  // AI suggestion box
  document.getElementById('ai-badges').innerHTML =
    (item.has_ai_label
      ? '<span class="badge ' + (item.ai_suggested_overall === 1 ? 'badge-red' : 'badge-green') + '">Overall=' + item.ai_suggested_overall + '</span> ' +
        '<span class="badge badge-blue">Visual=' + item.ai_suggested_visual + '</span> ' +
        '<span class="badge badge-blue">Textual=' + item.ai_suggested_textual + '</span> ' +
        (item.ai_suggested_aspects.length ? '<span class="badge badge-amber">' + item.ai_suggested_aspects.join(', ') + '</span>' : '')
      : '<span class="badge badge-amber">Chưa có gợi ý AI (bạn tự chọn)</span>');
  document.getElementById('ai-reason').textContent = item.ai_reason ? 'Lý do AI: "' + item.ai_reason + '"' : '';
  document.getElementById('human-note').value = src.note || '';

  renderPills();
}

async function savePayload(payload) {
  const item = filteredItems[curIdx];
  const res = await fetch('/api/save', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ review_id: item.review_id, ...payload }),
  });
  if (!res.ok) { showToast('Lỗi khi lưu!'); return; }
  item.gold = payload;
  item.is_reviewed = true;
  const rawRef = allItems.find((x) => x.review_id === item.review_id);
  if (rawRef) { rawRef.gold = payload; rawRef.is_reviewed = true; }
  await refreshStats();

  const mode = document.getElementById('filter-mode').value;
  if (mode === 'unreviewed') {
    filteredItems.splice(curIdx, 1);
    if (curIdx >= filteredItems.length) curIdx = Math.max(0, filteredItems.length - 1);
  } else {
    if (curIdx < filteredItems.length - 1) curIdx++;
  }
  showToast('✅ Đã lưu Gold cho mẫu ' + item.review_id);
  renderCurrent();
}

function saveCurrentAndNext() {
  if (!filteredItems.length) return;
  const ov = (formState.vis === 1 || formState.txt === 1) ? 1 : 0;
  savePayload({
    visual_inconsistency: formState.vis,
    textual_inconsistency: formState.txt,
    overall_inconsistency: ov,
    inconsistency_aspects: ov === 1 ? formState.aspects : [],
    matched_ad_image: formState.adImg,
    primary_review_image: formState.revImg,
    note: document.getElementById('human-note').value.trim(),
  });
}

function acceptAiAndNext() {
  if (!filteredItems.length) return;
  const item = filteredItems[curIdx];
  const ov = (item.ai_suggested_visual === 1 || item.ai_suggested_textual === 1) ? 1 : 0;
  savePayload({
    visual_inconsistency: Number(item.ai_suggested_visual ?? 0),
    textual_inconsistency: Number(item.ai_suggested_textual ?? 0),
    overall_inconsistency: ov,
    inconsistency_aspects: ov === 1 ? (item.ai_suggested_aspects || []) : [],
    matched_ad_image: formState.adImg,
    primary_review_image: formState.revImg,
    note: document.getElementById('human-note').value.trim(),
  });
}

function step(delta) {
  if (!filteredItems.length) return;
  curIdx = Math.max(0, Math.min(filteredItems.length - 1, curIdx + delta));
  renderCurrent();
}

function jumpTo() {
  const q = document.getElementById('jump-input').value.trim();
  if (!q) return;
  const n = Number(q);
  if (!Number.isNaN(n) && n >= 1 && n <= filteredItems.length) {
    curIdx = n - 1;
    renderCurrent();
    return;
  }
  const idx = filteredItems.findIndex((x) => String(x.review_id).includes(q));
  if (idx >= 0) { curIdx = idx; renderCurrent(); }
  else showToast('Không tìm thấy ' + q);
}

async function exportFinal() {
  const r = await (await fetch('/api/export', { method: 'POST' })).json();
  alert(
    'XUẤT FILE THÀNH CÔNG!\\n\\n' +
    '• Tổng mẫu sẵn sàng huấn luyện: ' + r.exported_training_rows + '\\n' +
    '• Test đã duyệt tay Gold: ' + r.stats.test.reviewed + '/' + r.stats.test.total + '\\n' +
    '• Val đã duyệt tay Gold: ' + r.stats.val.reviewed + '/' + r.stats.val.total + '\\n' +
    '• Train Audit Kappa (Overall): ' + r.stats.kappa.overall.kappa + ' (' + r.stats.kappa.overall.agreement_pct + '%)\\n\\n' +
    'Các file đã lưu vào data/processed/:\\n- ' + r.files.join('\\n- ')
  );
}

document.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); saveCurrentAndNext(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
  else if (e.key.toLowerCase() === 'v') {
    const order = [0, 1, -1];
    setVis(order[(order.indexOf(formState.vis) + 1) % order.length]);
  }
  else if (e.key.toLowerCase() === 't') { setTxt(formState.txt === 1 ? 0 : 1); }
  else if (['1','2','3','4','5'].includes(e.key)) {
    const map = { '1':'color', '2':'material', '3':'size_fit', '4':'design', '5':'defect' };
    toggleAsp(map[e.key]);
  }
});

switchSplit('test');
</script>
</body>
</html>`;

const MIME = {
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.gif': 'image/gif',
};

const server = http.createServer((req, res) => {
  const u = new URL(req.url, `http://localhost:${PORT}`);

  if (req.method === 'GET' && u.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(HTML_PAGE);
  }

  if (req.method === 'GET' && u.pathname.startsWith('/images/')) {
    const rel = decodeURIComponent(u.pathname.slice('/images/'.length)).replace(/\.\./g, '');
    const full = path.join(IMG_DIR, rel);
    if (!full.startsWith(IMG_DIR) || !fs.existsSync(full)) {
      res.writeHead(404);
      return res.end('Image not found');
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'public, max-age=86400' });
    return fs.createReadStream(full).pipe(res);
  }

  if (req.method === 'GET' && u.pathname === '/api/stats') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify(getStats()));
  }

  if (req.method === 'GET' && u.pathname === '/api/items') {
    const sp = u.searchParams.get('split') || 'test';
    let arr;
    if (sp === 'train_audit') arr = dataset.filter((r) => r.in_train_audit);
    else arr = dataset.filter((r) => r.split_by_shop === sp);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify(arr.map(getMergedItem)));
  }

  if (req.method === 'POST' && u.pathname === '/api/save') {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const rid = String(data.review_id);
        if (!rowById.has(rid)) {
          res.writeHead(404);
          return res.end('Unknown review_id');
        }
        const vis = [-1, 0, 1].includes(Number(data.visual_inconsistency)) ? Number(data.visual_inconsistency) : 0;
        const txt = [0, 1].includes(Number(data.textual_inconsistency)) ? Number(data.textual_inconsistency) : 0;
        const ov = vis === 1 || txt === 1 ? 1 : 0;
        const asp = Array.isArray(data.inconsistency_aspects)
          ? data.inconsistency_aspects.filter((a) => VALID_ASPECTS.includes(a))
          : [];
        goldStore[rid] = {
          visual_inconsistency: vis,
          textual_inconsistency: txt,
          overall_inconsistency: ov,
          inconsistency_aspects: ov === 1 ? asp : [],
          matched_ad_image: data.matched_ad_image || rowById.get(rid).matched_ad_image,
          primary_review_image: data.primary_review_image || rowById.get(rid).primary_review_image,
          note: String(data.note || '').slice(0, 300),
          updated_at: new Date().toISOString(),
        };
        saveGoldStore(goldStore);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
      } catch (e) {
        res.writeHead(400);
        res.end(String(e));
      }
    });
    return;
  }

  if (req.method === 'POST' && u.pathname === '/api/export') {
    const result = exportFinalFiles();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(JSON.stringify(result));
  }

  res.writeHead(404);
  res.end('Not Found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Web Duyệt Nhãn Gold đang chạy tại: http://localhost:${PORT}`);
  console.log(`Đã nạp ${dataset.length} mẫu (Test: ${dataset.filter((x) => x.split_by_shop === 'test').length} | Val: ${dataset.filter((x) => x.split_by_shop === 'val').length} | Train Audit: ${dataset.filter((x) => x.in_train_audit).length})`);
});
