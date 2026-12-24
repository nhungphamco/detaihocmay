import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve('data/vimrhp_fashion');
const splits = ['Fashion-train.json', 'Fashion-dev.json', 'Fashion-test.json'];

let allRows = [];
const splitCounts = {};

for (const file of splits) {
  const fullPath = path.join(DIR, file);
  const raw = fs.readFileSync(fullPath, 'utf8').replace(/^\uFEFF/, '');
  const data = JSON.parse(raw);
  splitCounts[file] = data.length;
  allRows = allRows.concat(data);
}

console.log('=== 1. TỔNG QUAN SỐ LƯỢNG ===');
console.log('Theo từng split:', splitCounts);
console.log('Tổng số review (Fashion):', allRows.length);

const products = new Set();
const shops = new Set();
const subcats = {};
const ratings = {};
const prodQualityRatings = {};

let hasCommentText = 0;
let commentLenGe10 = 0;
let hasReviewImg = 0;
let hasProductImg = 0;
let hasBothTextAndImgs = 0;
let hasShopeeTemplate = 0;
let hasNhanXu = 0;
let prodNameLengths = [];

const templateRegex = /(Màu sắc|Chất liệu|Đúng với mô tả|Tính năng nổi bật)\s*:/i;
const nhanXuRegex = /(nhận xu|mang tính chất|chỉ mang tính)/i;

const keys = new Set();

for (const row of allRows) {
  for (const k of Object.keys(row)) keys.add(k);

  if (row.ProductId != null) products.add(String(row.ProductId));
  if (row.ShopId != null) shops.add(String(row.ShopId));

  const sc = row.SubCategory || '(trống)';
  subcats[sc] = (subcats[sc] || 0) + 1;

  const r = String(row.Rating ?? 'null');
  ratings[r] = (ratings[r] || 0) + 1;

  if (typeof row.DetailRating === 'string') {
    const m = row.DetailRating.match(/product_quality:\s*(\d+)/);
    if (m) prodQualityRatings[m[1]] = (prodQualityRatings[m[1]] || 0) + 1;
  }

  const cmt = (row.Comment || '').trim();
  const words = cmt ? cmt.split(/\s+/).length : 0;
  if (cmt.length > 0) hasCommentText++;
  if (words >= 10) commentLenGe10++;
  if (templateRegex.test(cmt)) hasShopeeTemplate++;
  if (nhanXuRegex.test(cmt)) hasNhanXu++;

  const revImgs = Array.isArray(row.CommentImagesPath) ? row.CommentImagesPath.filter(Boolean) : [];
  const prodImgs = Array.isArray(row.ProductImagesPath) ? row.ProductImagesPath.filter(Boolean) : [];
  if (revImgs.length > 0) hasReviewImg++;
  if (prodImgs.length > 0) hasProductImg++;
  if (words >= 10 && revImgs.length > 0 && prodImgs.length > 0) hasBothTextAndImgs++;

  if (row.ProductName) prodNameLengths.push(row.ProductName.trim().split(/\s+/).length);
}

console.log('Số sản phẩm duy nhất (ProductId):', products.size);
console.log('Số shop duy nhất (ShopId):', shops.size);
console.log('Trung bình review / sản phẩm:', (allRows.length / products.size).toFixed(2));
console.log('Trung bình sản phẩm / shop:', (products.size / shops.size).toFixed(2));
console.log('Độ dài TB của ProductName (số từ):', (prodNameLengths.reduce((a, b) => a + b, 0) / prodNameLengths.length).toFixed(1));

console.log('\n=== 2. DANH SÁCH TẤT CẢ CÁC CỘT THỰC TẾ (' + keys.size + ' cột) ===');
console.log([...keys].join(', '));

console.log('\n=== 3. PHÂN BỐ SỐ SAO (Rating) ===');
for (const k of Object.keys(ratings).sort()) {
  const pct = ((ratings[k] / allRows.length) * 100).toFixed(2);
  console.log(`  ${k} sao: ${ratings[k]} (${pct}%)`);
}

console.log('\n=== 4. PHÂN BỐ CHẤT LƯỢNG SẢN PHẨM (DetailRating -> product_quality) ===');
for (const k of Object.keys(prodQualityRatings).sort()) {
  const pct = ((prodQualityRatings[k] / allRows.length) * 100).toFixed(2);
  console.log(`  product_quality = ${k}: ${prodQualityRatings[k]} (${pct}%)`);
}

console.log('\n=== 5. CHẤT LƯỢNG ĐA PHƯƠNG THỨC (TEXT + ẢNH) ===');
console.log(`  Có văn bản Comment (>0 ký tự):     ${hasCommentText} (${((hasCommentText / allRows.length) * 100).toFixed(1)}%)`);
console.log(`  Comment dài >= 10 từ:              ${commentLenGe10} (${((commentLenGe10 / allRows.length) * 100).toFixed(1)}%)`);
console.log(`  Có ảnh Review (CommentImagesPath): ${hasReviewImg} (${((hasReviewImg / allRows.length) * 100).toFixed(1)}%)`);
console.log(`  Có ảnh SP (ProductImagesPath):     ${hasProductImg} (${((hasProductImg / allRows.length) * 100).toFixed(1)}%)`);
console.log(`  Đủ cả Comment>=10 từ + Ảnh SP + Ảnh Review: ${hasBothTextAndImgs} (${((hasBothTextAndImgs / allRows.length) * 100).toFixed(1)}%)`);
console.log(`  Có template Shopee (Màu sắc/Chất liệu...):  ${hasShopeeTemplate} (${((hasShopeeTemplate / allRows.length) * 100).toFixed(1)}%)`);
console.log(`  Có chứa từ khóa "nhận xu":                  ${hasNhanXu} (${((hasNhanXu / allRows.length) * 100).toFixed(1)}%)`);

console.log('\n=== 6. TOP 15 SUB-CATEGORIES ===');
Object.entries(subcats)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 15)
  .forEach(([k, v]) => console.log(`  ${k}: ${v}`));

console.log('\n=== 7. VÍ DỤ 2 MẪU THỰC TẾ (1 MẪU 1-2 SAO, 1 MẪU 5 SAO) ===');
const lowSample = allRows.find((r) => r.Rating <= 2 && r.Comment && r.Comment.length > 40);
const highSample = allRows.find((r) => r.Rating === 5 && r.Comment && r.Comment.length > 40);
for (const [label, s] of [['MẪU 1-2 SAO', lowSample], ['MẪU 5 SAO', highSample]]) {
  if (!s) continue;
  console.log(`\n--- ${label} ---`);
  console.log({
    ProductId: s.ProductId,
    ShopId: s.ShopId,
    SubCategory: s.SubCategory,
    ProductName: s.ProductName,
    BoughtProducts: s.BoughtProducts,
    Rating: s.Rating,
    DetailRating: s.DetailRating,
    Comment: s.Comment,
    ProductImagesCount: s.ProductImagesPath?.length || 0,
    CommentImagesCount: s.CommentImagesPath?.length || 0,
    SampleProductImgPath: s.ProductImagesPath?.[0],
    SampleCommentImgPath: s.CommentImagesPath?.[0],
  });
}
