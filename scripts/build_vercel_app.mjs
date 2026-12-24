import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const PROC_DIR = path.join(ROOT, 'data', 'processed');
const IMG_SRC = path.join(ROOT, 'data', 'images');
const APP_DIR = path.join(ROOT, 'vercel_review_app');
const APP_DATA = path.join(APP_DIR, 'data');
const APP_IMG = path.join(APP_DIR, 'images');

fs.mkdirSync(APP_DATA, { recursive: true });
fs.mkdirSync(APP_IMG, { recursive: true });

// Same deterministic PRNG as local server so the 150 train audit samples match 100%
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

const rows = fs
  .readFileSync(path.join(PROC_DIR, 'fashion_enriched_labeled.jsonl'), 'utf8')
  .split(/\r?\n/)
  .filter((l) => l.trim())
  .map((l) => JSON.parse(l));

const geminiMap = new Map();
const ckptPath = path.join(PROC_DIR, 'step3_gemini_labels.jsonl');
if (fs.existsSync(ckptPath)) {
  for (const line of fs.readFileSync(ckptPath, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue;
    const obj = JSON.parse(line);
    geminiMap.set(String(obj.review_id), obj);
  }
}

for (const r of rows) {
  const g = geminiMap.get(String(r.review_id));
  if (g) {
    r.ai_vis = g.visual_inconsistency;
    r.ai_txt = g.textual_inconsistency;
    r.ai_ov = g.overall_inconsistency;
    r.ai_asp = Array.isArray(g.inconsistency_aspects) ? g.inconsistency_aspects : [];
    r.ai_reason = g.ai_reason || '';
    r.has_ai = true;
  } else {
    r.ai_vis = 0;
    r.ai_txt = 0;
    r.ai_ov = 0;
    r.ai_asp = [];
    r.ai_reason = '';
    r.has_ai = false;
  }
}

const rand = mulberry32(2026);
const shuffle = (arr) => {
  const c = arr.slice();
  for (let i = c.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [c[i], c[j]] = [c[j], c[i]];
  }
  return c;
};

const testRows = rows.filter((r) => r.split_by_shop === 'test');
const trainLabeled = rows.filter((r) => r.split_by_shop === 'train' && r.has_ai);
const auditRows = shuffle([
  ...shuffle(trainLabeled.filter((r) => r.ai_ov === 1)).slice(0, 50),
  ...shuffle(trainLabeled.filter((r) => r.ai_ov === 0)).slice(0, 100),
]);

const compactItem = (r, group, order) => ({
  idx: order,
  group, // 'test' | 'train_audit'
  review_id: String(r.review_id),
  product_id: String(r.product_id),
  shop_id: String(r.shop_id),
  sub_category: r.sub_category || '',
  product_name: r.product_name || '',
  variant: r.purchased_variant_primary || '',
  ocr: r.ocr_ad_text || '',
  caption: r.ad_visual_caption || '',
  rating: r.rating,
  pq_rating: r.product_quality_rating,
  del_rating: r.delivery_rating,
  tags: r.structured_tags || {},
  review_text: r.clean_review_text_norm || r.clean_review_text || '',
  ad_img: r.matched_ad_image,
  all_ad_imgs: Array.isArray(r.product_images_paths) && r.product_images_paths.length ? r.product_images_paths : [r.matched_ad_image],
  rev_img: r.primary_review_image,
  has_ai: r.has_ai,
  ai_vis: r.ai_vis,
  ai_txt: r.ai_txt,
  ai_ov: r.ai_ov,
  ai_asp: r.ai_asp,
  ai_reason: r.ai_reason,
});

const packedItems = [
  ...testRows.map((r, i) => compactItem(r, 'test', i + 1)),
  ...auditRows.map((r, i) => compactItem(r, 'train_audit', i + 1)),
];

fs.writeFileSync(path.join(APP_DATA, 'items.json'), JSON.stringify(packedItems), 'utf8');
console.log(`Wrote items.json: ${packedItems.length} items (${testRows.length} test + ${auditRows.length} train_audit)`);

// Gather ALL product ad images + primary review image for the 655 samples
const needed = new Set();
for (const it of packedItems) {
  if (it.ad_img) needed.add(it.ad_img);
  for (const p of (it.all_ad_imgs || [])) needed.add(p);
  if (it.rev_img) needed.add(it.rev_img);
}

const listFile = path.join(APP_DIR, '_img_list.txt');
fs.writeFileSync(listFile, [...needed].sort().join('\n'), 'utf8');

// Compress & resize images to max 480px JPEG quality 76 using Windows .NET System.Drawing (fast, zero deps)
const psScript = `
Add-Type -AssemblyName System.Drawing
$srcRoot = (Resolve-Path 'data\\images').Path
$dstRoot = (Resolve-Path 'vercel_review_app\\images').Path
$listPath = (Resolve-Path 'vercel_review_app\\_img_list.txt').Path
$maxSide = 480
$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' } | Select-Object -First 1
$encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [int64]76)

$ok = 0; $fail = 0; $totalBytes = [int64]0
foreach ($rel in Get-Content -Path $listPath -Encoding UTF8) {
  $rel = $rel.Trim()
  if (-not $rel) { continue }
  $src = Join-Path $srcRoot ($rel.Replace('/', '\\'))
  $dst = Join-Path $dstRoot ($rel.Replace('/', '\\'))
  $dir = Split-Path -Parent $dst
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }
  if (-not (Test-Path $src)) { $fail++; continue }
  if ((Test-Path $dst) -and ((Get-Item $dst).Length -gt 0)) {
    $totalBytes += (Get-Item $dst).Length
    $ok++
    continue
  }
  try {
    $img = [System.Drawing.Image]::FromFile($src)
    $w = $img.Width; $h = $img.Height
    if ($w -gt $maxSide -or $h -gt $maxSide) {
      if ($w -ge $h) { $nw = $maxSide; $nh = [int][math]::Max(1, [math]::Round($h * $maxSide / $w)) }
      else { $nh = $maxSide; $nw = [int][math]::Max(1, [math]::Round($w * $maxSide / $h)) }
    } else { $nw = $w; $nh = $h }
    $bmp = New-Object System.Drawing.Bitmap($nw, $nh)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($img, 0, 0, $nw, $nh)
    $bmp.Save($dst, $jpegCodec, $encParams)
    $g.Dispose(); $bmp.Dispose(); $img.Dispose()
    $totalBytes += (Get-Item $dst).Length
    $ok++
  } catch {
    Copy-Item -Path $src -Destination $dst -Force
    $totalBytes += (Get-Item $dst).Length
    $ok++
  }
}
Write-Host "Compressed images: $ok ok, $fail missing | Total size: $([math]::Round($totalBytes / 1MB, 2)) MB"
`;

const psFile = path.join(APP_DIR, '_compress.ps1');
fs.writeFileSync(psFile, '\uFEFF' + psScript, 'utf8');
execSync(`powershell -NoProfile -ExecutionPolicy Bypass -File "${psFile}"`, { stdio: 'inherit' });
fs.unlinkSync(psFile);
fs.unlinkSync(listFile);
