import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PROC_DIR = path.join(ROOT, 'data', 'processed');
const SUB_DIR = path.join(PROC_DIR, 'team_submissions');
const GOLD_STORE_PATH = path.join(PROC_DIR, 'gold_annotations.json');
const ENRICHED_PATH = path.join(PROC_DIR, 'fashion_enriched_labeled.jsonl');
const GEMINI_CKPT_PATH = path.join(PROC_DIR, 'step3_gemini_labels.jsonl');

fs.mkdirSync(SUB_DIR, { recursive: true });

// 1. Merge existing gold_annotations.json + all .json files in data/processed/team_submissions/
let merged = {};
if (fs.existsSync(GOLD_STORE_PATH)) {
  merged = JSON.parse(fs.readFileSync(GOLD_STORE_PATH, 'utf8'));
}

const subFiles = fs.readdirSync(SUB_DIR).filter((f) => f.endsWith('.json'));
for (const file of subFiles) {
  const obj = JSON.parse(fs.readFileSync(path.join(SUB_DIR, file), 'utf8'));
  for (const [rid, val] of Object.entries(obj)) {
    if (!merged[rid] || (val.updated_at || '') >= (merged[rid].updated_at || '')) {
      merged[rid] = val;
    }
  }
  console.log(`Merged ${file}: ${Object.keys(obj).length} entries`);
}

fs.writeFileSync(GOLD_STORE_PATH, JSON.stringify(merged, null, 2), 'utf8');

// 2. Merge with fashion_enriched_labeled.jsonl + step3_gemini_labels.jsonl -> fashion_final_for_training.jsonl
const rows = fs
  .readFileSync(ENRICHED_PATH, 'utf8')
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l));

const geminiMap = new Map();
if (fs.existsSync(GEMINI_CKPT_PATH)) {
  for (const l of fs.readFileSync(GEMINI_CKPT_PATH, 'utf8').split(/\r?\n/)) {
    if (!l.trim()) continue;
    const o = JSON.parse(l);
    geminiMap.set(String(o.review_id), o);
  }
}

const finalRows = [];
const auditOverallPairs = [];
const auditTxtPairs = [];
const auditVisPairs = [];
let spamDropped = 0;
let adImgCorrectedCount = 0;
let reviewedCount = 0;

for (const r of rows) {
  const rid = String(r.review_id);
  const g = merged[rid];
  const ai = geminiMap.get(rid);

  if (g) {
    const noteLow = String(g.note || '').toLowerCase();
    if (noteLow.includes('spam')) {
      spamDropped++;
      continue; // Auto-drop spam/nhan-xu samples flagged by human reviewers
    }
    reviewedCount++;
    if (g.matched_ad_image && g.matched_ad_image !== r.matched_ad_image) {
      r.siglip_ad_image = r.matched_ad_image;
      r.matched_ad_image = g.matched_ad_image;
      r.ad_img_corrected = true;
      adImgCorrectedCount++;
    } else {
      r.ad_img_corrected = Boolean(g.ad_img_corrected);
      if (r.ad_img_corrected) adImgCorrectedCount++;
    }
    r.visual_inconsistency = g.visual_inconsistency;
    r.textual_inconsistency = g.textual_inconsistency;
    r.overall_inconsistency = g.overall_inconsistency;
    r.inconsistency_aspects = g.inconsistency_aspects || [];
    r.human_note = g.note || '';
    r.annotator = g.annotator || 'human';
    r.label_source = r.split_by_shop === 'train' ? 'gold_audit_human' : 'gold_human';
    if (r.split_by_shop === 'train' && ai) {
      auditOverallPairs.push([g.overall_inconsistency, ai.overall_inconsistency]);
      auditTxtPairs.push([g.textual_inconsistency, ai.textual_inconsistency]);
      if (g.visual_inconsistency !== -1 && ai.visual_inconsistency !== -1) {
        auditVisPairs.push([g.visual_inconsistency, ai.visual_inconsistency]);
      }
    }
    finalRows.push(r);
  } else if (ai) {
    r.visual_inconsistency = ai.visual_inconsistency;
    r.textual_inconsistency = ai.textual_inconsistency;
    r.overall_inconsistency = ai.overall_inconsistency;
    r.inconsistency_aspects = ai.inconsistency_aspects || [];
    r.ai_reason = ai.ai_reason || r.ai_reason || '';
    r.label_source = r.split_by_shop === 'train' ? 'silver_gemini' : 'silver_gemini_unreviewed';
    finalRows.push(r);
  }
}

function kappa(pairs) {
  const n = pairs.length;
  if (!n) return { n: 0, agreement_pct: 0, kappa: 0 };
  let tp = 0, tn = 0, fp = 0, fn = 0;
  for (const [h, a] of pairs) {
    if (h === 1 && a === 1) tp++;
    else if (h === 0 && a === 0) tn++;
    else if (h === 0 && a === 1) fp++;
    else fn++;
  }
  const po = (tp + tn) / n;
  const pe = ((tp + fn) / n) * ((tp + fp) / n) + ((tn + fp) / n) * ((tn + fn) / n);
  return { n, agreement_pct: Number((po * 100).toFixed(2)), kappa: Number((pe >= 1 ? 1 : (po - pe) / (1 - pe)).toFixed(4)) };
}

const outPath = path.join(PROC_DIR, 'fashion_final_for_training.jsonl');
fs.writeFileSync(outPath, finalRows.map((x) => JSON.stringify(x)).join('\n'), 'utf8');

const report = {
  total_ready_for_training: finalRows.length,
  by_split: {
    train: finalRows.filter((x) => x.split_by_shop === 'train').length,
    val: finalRows.filter((x) => x.split_by_shop === 'val').length,
    test: finalRows.filter((x) => x.split_by_shop === 'test').length,
  },
  gold_human_reviewed: {
    test: finalRows.filter((x) => x.split_by_shop === 'test' && x.label_source === 'gold_human').length,
    val: finalRows.filter((x) => x.split_by_shop === 'val' && x.label_source === 'gold_human').length,
    train_audit: auditOverallPairs.length,
    spam_dropped_by_human: spamDropped,
    siglip_ad_img_corrected: adImgCorrectedCount,
    siglip_match_accuracy_pct: reviewedCount ? Number((((reviewedCount - adImgCorrectedCount) / reviewedCount) * 100).toFixed(2)) : 0,
  },
  silver_audit_kappa: {
    overall: kappa(auditOverallPairs),
    textual: kappa(auditTxtPairs),
    visual: kappa(auditVisPairs),
  },
};

fs.writeFileSync(path.join(PROC_DIR, 'silver_audit_kappa_report.json'), JSON.stringify(report, null, 2), 'utf8');
console.log('\n=== MERGE SUMMARY ===');
console.log(JSON.stringify(report, null, 2));
