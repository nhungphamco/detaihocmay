import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

function md(lines) {
  return {
    cell_type: 'markdown',
    metadata: {},
    source: lines.map((l, i) => (i === lines.length - 1 ? l : l + '\n')),
  };
}

function code(src) {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  return {
    cell_type: 'code',
    execution_count: null,
    metadata: {},
    outputs: [],
    source: lines.map((l, i) => (i === lines.length - 1 ? l : l + '\n')),
  };
}

const cells = [
  md([
    '# 🚀 Mô hình Cải tiến MCR-SANCL-ViT (PhoBERT-v2) — Phát hiện Nhất quán / Không nhất quán & XAI Ngữ nghĩa (ViMRHP Fashion)',
    '',
    '**Đầu ra giữ nguyên 100% theo đề tài của bạn:**',
    '- Phân loại **NHẤT QUÁN (0)** vs **KHÔNG NHẤT QUÁN (1)** kèm **% xác suất đã hiệu chuẩn (Calibrated Probability)**.',
    '- Dự đoán chi tiết: **Lệch Hình ảnh (`Visual %`)**, **Lệch Văn bản (`Textual %`)**, **Độ tin cậy ảnh (`α_vis`)**, và **5 Khía cạnh lỗi** (`color`, `material`, `size_fit`, `design`, `defect`).',
    '',
    '### Các nâng cấp cốt lõi bản v5 (PhoBERT-v2 + Semantic Clause XAI + Live API):',
    '1. **Chuyển backbone văn bản sang `vinai/phobert-base-v2` + tách từ ghép tiếng Việt (`pyvi`):** Nắm ngữ nghĩa, phủ định, từ lóng/mỉa mai Shopee vượt trội XLM-R, giữ trọn cụm từ ghép (`chống_nắng`, `cao_cấp`, `chỉ_thừa`, `bung_chỉ`).',
    '2. **Làm sạch input Quảng cáo + Hard-case Semantic Augmentation (chỉ tập Train):** Bỏ các nhãn khung gây nhiễu XAI (`|`, `[ThoiTrang...]`), giữ 100% bình luận khách hàng (`truncation="only_first"`), và bổ sung mẫu câu mỉa mai/phủ định (với `vis_mask=0` để không nhiễu nhánh ảnh).',
    '3. **MCR 3-Perspective Coherence + SANCL Selective Patch Attention & SupCon + SegFormer Garment Masking + LAB Color Delta.**',
    '4. **XAI Văn bản 2 tầng:** (a) *PhoBERT Compound-Word Integrated Gradients* + (b) *Clause-level Semantic Occlusion XAI* (đo độ ảnh hưởng $\\Delta P$ của từng mệnh đề/ý nghĩa trong bình luận).',
    '5. **Ô 7 — Live Inference API miễn phí qua Cloudflare Tunnel:** Cho phép Tab 3 (*Kiểm tra Mẫu Mới trực tiếp*) trên Web Demo gọi thẳng vào mô hình thật trên Colab T4!',
    '',
    '### Yêu cầu trước khi chạy:',
    '- Bật **T4 GPU** (`Runtime` → `Change runtime type` → `T4 GPU`).',
    '- Đảm bảo file `fashion_final_for_training.jsonl` đã có trong `MyDrive/vimrhp_project`.',
  ]),

  // ==================== CELL 1 ====================
  md(['## Ô 1: Mount Google Drive, Kiểm tra T4 GPU & Giải nén Đúng Ảnh Cần Dùng']),
  code(`# ============================================================
# CELL 1: MOUNT DRIVE, CHECK GPU & EXTRACT NEEDED IMAGES
# ============================================================
import os, json, zipfile, subprocess, torch
from google.colab import drive

drive.mount('/content/drive')

MYDRIVE = '/content/drive/MyDrive'
DRIVE_DIR = None
for name in os.listdir(MYDRIVE):
    if name.strip().lower() == 'vimrhp_project':
        cand = os.path.join(MYDRIVE, name)
        if os.path.exists(os.path.join(cand, 'fashion_final_for_training.jsonl')):
            DRIVE_DIR = cand
            break
if DRIVE_DIR is None:
    DRIVE_DIR = os.path.join(MYDRIVE, 'vimrhp_project')

DATA_JSONL = os.path.join(DRIVE_DIR, 'fashion_final_for_training.jsonl')
assert os.path.exists(DATA_JSONL), f"Không tìm thấy {DATA_JSONL}! Hãy upload fashion_final_for_training.jsonl vào MyDrive/vimrhp_project."

MODEL_DIR  = os.path.join(DRIVE_DIR, 'models_v4_mcr_sancl')
RESULT_DIR = os.path.join(DRIVE_DIR, 'results_v4_mcr_sancl')
IMG_DIR    = '/content/images'
MASK_DIR   = '/content/images_garment_masked'
for d in [MODEL_DIR, RESULT_DIR, IMG_DIR, MASK_DIR]:
    os.makedirs(d, exist_ok=True)

print("DRIVE_DIR :", repr(DRIVE_DIR))
print("GPU:", torch.cuda.get_device_name(0) if torch.cuda.is_available() else "CPU")
if not torch.cuda.is_available():
    raise RuntimeError("Vui lòng bật T4 GPU trong Runtime -> Change runtime type!")

rows_all = []
needed_imgs = set()
with open(DATA_JSONL, 'r', encoding='utf-8') as f:
    for line in f:
        if not line.strip():
            continue
        r = json.loads(line)
        rows_all.append(r)
        if r.get('matched_ad_image'):
            needed_imgs.add(r['matched_ad_image'].replace('\\\\', '/'))
        if r.get('primary_review_image'):
            needed_imgs.add(r['primary_review_image'].replace('\\\\', '/'))

print(f"Tổng mẫu: {len(rows_all)} | train={sum(r['split_by_shop']=='train' for r in rows_all)} | "
      f"val={sum(r['split_by_shop']=='val' for r in rows_all)} | test_gold={sum(r['split_by_shop']=='test' for r in rows_all)}")

existing = sum(1 for p in needed_imgs if os.path.exists(os.path.join(IMG_DIR, p)))
print(f"Ảnh cần dùng: {len(needed_imgs)} | Đã có trên Colab: {existing}")

if existing < len(needed_imgs):
    ZIP_PATH = '/content/Fashion.zip'
    if not os.path.exists(ZIP_PATH) or os.path.getsize(ZIP_PATH) < 6_000_000_000:
        url = 'https://huggingface.co/datasets/trucmtnguyen/ViMRHP/resolve/main/Fashion.zip'
        subprocess.run(['wget', '-q', '--show-progress', '-c', '-O', ZIP_PATH, url], check=True)
    with zipfile.ZipFile(ZIP_PATH, 'r') as zf:
        for info in zf.infolist():
            if info.is_dir():
                continue
            norm = info.filename.replace('\\\\', '/')
            rel = norm[len('Fashion/'):] if norm.startswith('Fashion/') else norm
            if rel in needed_imgs:
                out_p = os.path.join(IMG_DIR, rel)
                if not os.path.exists(out_p):
                    os.makedirs(os.path.dirname(out_p), exist_ok=True)
                    with zf.open(info) as src, open(out_p, 'wb') as dst:
                        dst.write(src.read())
    print("Giải nén hoàn tất!")
`),

  // ==================== CELL 2 ====================
  md(['## Ô 2: Cài Thư viện & Tách Nền Thời Trang bằng `SegFormer-B2-Clothes` (Xóa Móc Áo / Tường / Sàn)']),
  code(`# ============================================================
# CELL 2: INSTALL PACKAGES & SEGFORMER GARMENT MASKING
# ============================================================
!pip -q install -U transformers captum pyvi scikit-learn scipy opencv-python-headless pandas matplotlib tqdm

import re, random, math, time, gc, warnings, importlib.util
import cv2
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
from tqdm.auto import tqdm
from PIL import Image, ImageFile
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import Dataset, DataLoader
from torchvision import transforms
from sklearn.metrics import f1_score, precision_score, recall_score, roc_auc_score, average_precision_score
from transformers import (
    AutoTokenizer, AutoModel, SiglipVisionModel,
    SegformerImageProcessor, SegformerForSemanticSegmentation
)

ImageFile.LOAD_TRUNCATED_IMAGES = True
warnings.filterwarnings('ignore')

SEED = 42
def seed_everything(seed=42):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)

seed_everything(SEED)
DEVICE = torch.device('cuda')

# Các lớp vật thể thời trang trong SegFormer-B2-Clothes (bỏ Background=0, Hair=2, Face=11, Skin=12-15)
FASHION_CLASSES = {1, 3, 4, 5, 6, 7, 8, 9, 10, 16, 17}  # Hat, Sunglasses, Upper, Skirt, Pants, Dress, Belt, Shoes, Bag, Scarf

seg_proc = SegformerImageProcessor.from_pretrained('mattmdjaga/segformer_b2_clothes')
seg_model = SegformerForSemanticSegmentation.from_pretrained('mattmdjaga/segformer_b2_clothes').to(DEVICE).eval()

def extract_garment_mask_and_image(src_path, dst_img_path, dst_mask_path):
    if os.path.exists(dst_img_path) and os.path.exists(dst_mask_path):
        return
    os.makedirs(os.path.dirname(dst_img_path), exist_ok=True)
    img_pil = Image.open(src_path).convert('RGB').resize((256, 256), Image.BILINEAR)
    img_np = np.array(img_pil)

    inputs = seg_proc(images=img_pil, return_tensors='pt').to(DEVICE)
    with torch.no_grad():
        logits = seg_model(**inputs).logits
    up = F.interpolate(logits, size=(256, 256), mode='bilinear', align_corners=False)
    pred_cls = up.argmax(dim=1)[0].cpu().numpy()

    mask = np.isin(pred_cls, list(FASHION_CLASSES)).astype(np.uint8)
    ratio = float(mask.mean())

    # Fallback GrabCut trung tâm cho phụ kiện (đồng hồ, trang sức, khẩu trang...) mà SegFormer-Clothes chưa gán lớp
    if ratio < 0.06:
        try:
            gc_mask = np.zeros((256, 256), np.uint8)
            bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
            cv2.grabCut(img_np, gc_mask, (20, 20, 216, 216), bgd, fgd, 3, cv2.GC_INIT_WITH_RECT)
            fb = np.where((gc_mask == 1) | (gc_mask == 3), 1, 0).astype(np.uint8)
            if 0.08 <= fb.mean() <= 0.92:
                mask = fb
            else:
                mask = np.ones((256, 256), np.uint8)
        except Exception:
            mask = np.ones((256, 256), np.uint8)

    # Làm mềm viền mặt nạ nhẹ để không cắt răng cưa vào họa tiết
    mask_dil = cv2.dilate(mask, np.ones((7, 7), np.uint8), iterations=1)
    bg_gray = np.full_like(img_np, 128)
    masked_rgb = np.where(mask_dil[:, :, None] > 0, img_np, bg_gray)

    Image.fromarray(masked_rgb).save(dst_img_path, quality=92)
    Image.fromarray((mask_dil * 255).astype(np.uint8)).save(dst_mask_path)

print("Đang tách nền thời trang bằng SegFormer-B2-Clothes (chỉ chạy 1 lần, ~2–3 phút trên T4)...")
for rel in tqdm(sorted(list(needed_imgs)), desc="SegFormer Masking"):
    src = os.path.join(IMG_DIR, rel)
    if not os.path.exists(src):
        continue
    dst_i = os.path.join(MASK_DIR, rel)
    dst_m = os.path.join(MASK_DIR, rel + '.mask.png')
    try:
        extract_garment_mask_and_image(src, dst_i, dst_m)
    except Exception:
        pass

del seg_model, seg_proc
gc.collect(); torch.cuda.empty_cache()
print("✅ Hoàn tất tách nền thời trang!")
`),

  // ==================== CELL 3 ====================
  md(['## Ô 3: Dataset PhoBERT-v2 (Tách từ ghép + Làm sạch input + Tăng cường Ca khó Ngữ nghĩa + LAB Color Delta)']),
  code(`# ============================================================
# CELL 3: PHOBERT-V2 LEAK-FREE DATASET + HARD SEMANTIC AUG + LAB DELTA
# ============================================================
TEXT_MODEL_NAME   = 'bkai-foundation-models/vietnamese-bi-encoder'  # Nền PhoBERT-base-v2 (BKAI-HUST), public 100% không bị gated & tối ưu so khớp ngữ nghĩa tiếng Việt!
VISION_MODEL_NAME = 'google/siglip-base-patch16-224'
ASPECTS = ['color', 'material', 'size_fit', 'design', 'defect']
MAX_LEN = 256  # Giới hạn tối đa của PhoBERT-v2
IMG_SIZE = 224

try:
    from pyvi import ViTokenizer
    HAS_PYVI = True
except Exception:
    HAS_PYVI = False
print("PhoBERT Word Segmenter (pyvi):", "OK" if HAS_PYVI else "Fallback không tách từ")

tokenizer = AutoTokenizer.from_pretrained(TEXT_MODEL_NAME)

# Chuẩn hóa nhẹ từ viết tắt phổ biến trên Shopee (khớp theo ranh giới từ)
SLANG_PATTERNS = [
    # Từ 'hỏng' phương ngữ miền Nam đi trước động từ ('hỏng hiểu', 'hỏng giống' = 'không ...', tránh nhầm với 'hư hỏng')
    (re.compile(r'\\bhỏng\\s+(hiểu|biết|có|được|dc|đc|phải|sao|ai|thấy|thích|ưng|vừa|giống|đúng|chắc|cần|nên)\\b', re.IGNORECASE), r'không \\1'),
    (re.compile(r'\\b(ko|k0|kh|khg|hk|hong|hông)\\b', re.IGNORECASE), 'không'),
    (re.compile(r'\\b(đc|dc|dk)\\b', re.IGNORECASE), 'được'),
    (re.compile(r'\\b(sp)\\b', re.IGNORECASE), 'sản phẩm'),
    (re.compile(r'\\b(sz)\\b', re.IGNORECASE), 'size'),
    (re.compile(r'\\b(mn|mng)\\b', re.IGNORECASE), 'mọi người'),
    (re.compile(r'\\b(ntn)\\b', re.IGNORECASE), 'như thế này'),
    (re.compile(r'\\b(vs)\\b', re.IGNORECASE), 'với'),
    (re.compile(r'\\b(cx)\\b', re.IGNORECASE), 'cũng'),
    (re.compile(r'\\b(r)\\b', re.IGNORECASE), 'rồi'),
    (re.compile(r'\\b(mik|mk)\\b', re.IGNORECASE), 'mình'),
    (re.compile(r'\\b(đẹp\\s*lắm|đẹp\\s*xỉu)\\b', re.IGNORECASE), 'rất đẹp'),
]

def normalize_vi_slang(text):
    s = re.sub(r'\\s+', ' ', str(text or '').strip())
    for pat, rep in SLANG_PATTERNS:
        s = pat.sub(rep, s)
    return s

def vi_segment(text):
    s = re.sub(r'\\s+', ' ', str(text or '').strip())
    if not s:
        return ''
    if HAS_PYVI:
        try:
            return ViTokenizer.tokenize(s)
        except Exception:
            return s
    return s

def encode_ad_review_pair(ad_txt, rv_txt):
    ad_seg = vi_segment(ad_txt)
    rv_seg = vi_segment(normalize_vi_slang(rv_txt))
    # Ưu tiên giữ 100% bình luận khách hàng; nếu bình luận đơn lẻ dài > MAX_LEN thì tự cắt chuẩn về đúng MAX_LEN
    try:
        enc = tokenizer(ad_seg, rv_seg, truncation='only_first', max_length=MAX_LEN, padding='max_length', return_tensors='pt')
    except Exception:
        enc = tokenizer(ad_seg, rv_seg, truncation=True, max_length=MAX_LEN, padding='max_length', return_tensors='pt')
    if enc['input_ids'].shape[1] != MAX_LEN:
        enc = tokenizer(ad_seg, rv_seg, truncation=True, max_length=MAX_LEN, padding='max_length', return_tensors='pt')
    if enc['input_ids'].shape[1] > MAX_LEN:
        enc['input_ids'] = enc['input_ids'][:, :MAX_LEN]
        enc['attention_mask'] = enc['attention_mask'][:, :MAX_LEN]
        enc['input_ids'][:, -1] = tokenizer.sep_token_id
    return enc

# Không dùng ColorJitter để bảo toàn màu sắc thời trang
tf_train = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.RandomHorizontalFlip(p=0.3),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5]),
])
tf_eval = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5]),
])

def compute_lab_color_delta_from_pil(img1_pil, img2_pil, m1=None, m2=None):
    try:
        img1 = cv2.cvtColor(np.array(img1_pil.convert('RGB').resize((128, 128))), cv2.COLOR_RGB2LAB).astype(np.float32)
        img2 = cv2.cvtColor(np.array(img2_pil.convert('RGB').resize((128, 128))), cv2.COLOR_RGB2LAB).astype(np.float32)
        if m1 is None or m1.sum() < 50: m1 = np.ones((128, 128), bool)
        if m2 is None or m2.sum() < 50: m2 = np.ones((128, 128), bool)
        p1, p2 = img1[m1], img2[m2]
        mu1, mu2 = p1.mean(axis=0), p2.mean(axis=0)
        sd1, sd2 = p1.std(axis=0), p2.std(axis=0)
        delta_mu = np.abs(mu1 - mu2) / 100.0
        delta_sd = np.abs(sd1 - sd2) / 50.0
        delta_e = float(np.linalg.norm(mu1 - mu2) / 100.0)
        h1 = cv2.calcHist([img1.astype(np.uint8)], [1, 2], m1.astype(np.uint8), [12, 12], [0, 256, 0, 256])
        h2 = cv2.calcHist([img2.astype(np.uint8)], [1, 2], m2.astype(np.uint8), [12, 12], [0, 256, 0, 256])
        cv2.normalize(h1, h1); cv2.normalize(h2, h2)
        bhat = float(cv2.compareHist(h1, h2, cv2.HISTCMP_BHATTACHARYYA)) if (h1.sum() > 0 and h2.sum() > 0) else 0.5
        arr = np.array([delta_mu[0], delta_mu[1], delta_mu[2], delta_sd[0], delta_sd[1], delta_sd[2], delta_e, bhat], dtype=np.float32)
        return np.clip(np.nan_to_num(arr, nan=0.0, posinf=1.0, neginf=0.0), 0.0, 5.0)
    except Exception:
        return np.zeros(8, dtype=np.float32)

def compute_lab_color_delta(ad_path, rev_path, ad_mask_path, rev_mask_path):
    """Tính 8 đặc trưng chênh lệch màu sắc & độ sáng trong không gian LAB chỉ trên vùng vật thể thời trang."""
    try:
        m1 = (np.array(Image.open(ad_mask_path).convert('L').resize((128, 128))) > 127) if os.path.exists(ad_mask_path) else None
        m2 = (np.array(Image.open(rev_mask_path).convert('L').resize((128, 128))) > 127) if os.path.exists(rev_mask_path) else None
        return compute_lab_color_delta_from_pil(Image.open(ad_path), Image.open(rev_path), m1, m2)
    except Exception:
        return np.zeros(8, dtype=np.float32)

def build_ad_side(r):
    """Làm sạch mô tả quảng cáo — bỏ các ký tự khung template ('|', '[ThoiTrangNu]', nhãn lặp) để XAI tập trung đúng thuộc tính SP."""
    parts = []
    if r.get('product_name'):
        parts.append(str(r['product_name']).strip())
    if r.get('purchased_variant_primary'):
        parts.append(f"Phân loại {str(r['purchased_variant_primary']).strip()}")
    if r.get('ad_visual_caption'):
        parts.append(str(r['ad_visual_caption']).strip()[:140])
    return '. '.join([p for p in parts if p])

def build_review_side(r):
    # Tuyệt đối KHÔNG đưa rating, product_quality_rating, delivery_rating hay ai_reason vào input!
    return (r.get('clean_review_text') or r.get('raw_comment') or '').strip()

# Tăng cường 28 mẫu ngữ nghĩa khó (mỉa mai, khen 1 vế chê 1 vế, lỗi đường may/form thực tế Shopee) CHỈ cho tập Train
# Đặt visual_inconsistency = -1 (vis_mask = 0) để chỉ dạy nhánh Văn bản + Tổng thể, KHÔNG làm nhiễu nhánh Hình ảnh!
HARD_SEMANTIC_TRAIN_AUG = [
    ("Áo thun nam nữ cổ tim logo in nổi form rộng cao cấp", "Nâu, M", "Mua áo này gửi áo kia, shop 4,9/5 sao mà làm ăn chả ra sao :)", 1, ['design']),
    ("Áo hoodie nỉ bông cổ cao dáng rộng thêu họa tiết", "Đen, L", "Áo size L nhưng bé, hơi bung chỉ và lộ chỉ ở phần túi, cổ áo to mà tay áo ngắn ngủng", 1, ['size_fit', 'defect']),
    ("Áo khoác dù 2 lớp chống nắng cao cấp form rộng", "Đen, L", "Shop uy tín 5 sao mà giao hàng vải mỏng tang, đường may bung chỉ quá thất vọng :)", 1, ['material', 'defect']),
    ("Quần jean ống rộng lưng cao tôn dáng vải dày dặn", "Xanh nhạt, M", "Quảng cáo form rộng mà mặc chật ních, ống ngắn cũn cỡn luôn, chán ghê :)", 1, ['size_fit']),
    ("Áo sơ mi lụa cao cấp mềm mịn không nhăn", "Trắng, S", "Giao hàng nhanh nhưng vải thô cứng nóng lắm, mặc một lúc nhăn nhúm hết", 1, ['material']),
    ("Đầm maxi voan hoa nhí dáng dài thanh lịch", "Kem, M", "Đặt màu kem mà shop giao màu vàng đậm, form cũng khác hẳn ảnh mẫu mặc", 1, ['color', 'design']),
    ("Áo thun cotton 100% co giãn 4 chiều mát mịn", "Trắng, XL", "Hơi mỏng, mặc bị nóng bí, vải pha nilon chứ không phải cotton như mô tả", 1, ['material']),
    ("Áo khoác bomber kaki dày dặn 2 lớp", "Xanh rêu, L", "Đường may cẩu thả, chỉ thừa tua tủa, khóa kéo bị kẹt mới mặc đã bung chỉ", 1, ['defect']),
    ("Áo polo nam vải cá sấu cao cấp đứng form", "Xanh than, XL", "5 sao cho thái độ nhưng áo giao sai mẫu, cổ áo lệch hẳn một bên", 1, ['design', 'defect']),
    ("Giày sneaker đế êm nhẹ chống trơn trượt", "Trắng, 39", "Nhìn ảnh đẹp lắm mà nhận hàng keo lem nhem, đế cứng đau chân không đi nổi", 1, ['defect', 'material']),
    ("Túi xách da PU cao cấp mềm mịn sang trọng", "Đen", "Trời ơi đặt túi da mềm mà giao cái túi nhựa cứng đơ, mùi hắc kinh khủng :)", 1, ['material', 'design']),
    ("Áo len cardigan mềm mịn dày dặn thu đông", "Be, Freesize", "Vải mỏng như tờ giấy, xù lông ngay lần đầu, khác xa hình shop đăng", 1, ['material']),
    ("Quần tây nam công sở chuẩn form không xù", "Đen, 31", "Mặc chật bụng mà ống lại quá rộng, form kỳ cục không giống hình chút nào", 1, ['size_fit', 'design']),
    ("Áo croptop nữ ôm dáng tôn eo co giãn tốt", "Hồng pastel, S", "Màu ngoài sến và đậm hơn ảnh rất nhiều, vải không co giãn mặc rất chật", 1, ['color', 'material', 'size_fit']),
    ("Áo khoác gió unisex chống nước 2 lớp", "Xám, L", "Quảng cáo 2 lớp mà nhận được áo 1 lớp mỏng dính, lộ chỉ ở nách", 1, ['material', 'defect']),
    ("Váy babydoll tiểu thư chất thô mát", "Trắng, M", "Tuy đóng gói kỹ nhưng váy quá ngắn, vải mỏng nhìn xuyên thấu luôn", 1, ['size_fit', 'material']),
    ("Áo sơ mi nam form rộng phong cách Hàn Quốc", "Xanh dương, L", "Đặt size L mà nhỏ như size S, tay ngắn ngủng không mặc vừa được", 1, ['size_fit']),
    ("Áo thun unisex in hình sắc nét không bong tróc", "Đen, XL", "Hình in mờ nhạt, giặt tay mới 1 lần đã bong tróc loang lổ hết rồi", 1, ['defect', 'design']),
    # Nhóm mẫu NHẤT QUÁN có từ nối 'nhưng' / góp ý nhẹ để tránh over-trigger
    ("Áo khoác dù 2 lớp chống nắng form rộng", "Đen, L", "Giao hàng hơi lâu chút nhưng áo rất đẹp, vải dày dặn đúng mô tả ưng lắm", 0, []),
    ("Áo hoodie nỉ bông cổ cao dáng rộng", "Xám, L", "Mình đặt size L mặc rộng rãi thoải mái, vải mềm mịn không có chỉ thừa, rất hài lòng", 0, []),
    ("Áo thun cotton 100% co giãn 4 chiều", "Trắng, M", "Áo giống hình 100%, chất cotton mát mịn, đường may chắc chắn đáng tiền :)", 0, []),
    ("Quần jean ống rộng lưng cao", "Xanh, M", "Lúc đầu sợ chật nhưng nhận về mặc vừa y form, màu xanh đẹp đúng ảnh shop đăng", 0, []),
    ("Đầm hoa nhí dáng dài thanh lịch", "Kem, S", "Váy đẹp xỉu, đúng màu kem nhẹ nhàng, đường may cẩn thận không lỗi gì hết", 0, []),
    ("Giày thể thao nữ đế êm", "Trắng, 37", "Giày đi êm chân, chuẩn size 37, không bị lem keo, shop đóng gói cẩn thận 5 sao", 0, []),
    ("Áo sơ mi lụa mềm mịn công sở", "Be, M", "Chất lụa mềm mát đúng quảng cáo, màu đẹp sang, giao đúng mẫu mình chọn", 0, []),
    ("Áo polo nam đứng form cao cấp", "Xanh than, L", "Áo chuẩn form, cổ áo đẹp, chồng mình mặc rất vừa vặn và ưng ý, sẽ ủng hộ tiếp", 0, []),
    ("Túi xách nữ da mềm đeo chéo", "Nâu", "Túi đẹp y hình, da mềm mịn không có mùi, khóa kéo trơn tru rất ok", 0, []),
    ("Áo khoác gió unisex 2 lớp chống nắng", "Đen, XL", "Áo dày dặn đủ 2 lớp như shop nói, form rộng mặc thoải mái, giao đúng màu đen", 0, []),
]

class InconsistencyFashionDataset(Dataset):
    def __init__(self, rows, is_train=False):
        self.rows = rows
        self.tf = tf_train if is_train else tf_eval
        self.color_deltas = []
        for r in rows:
            if r.get('_is_text_aug'):
                self.color_deltas.append(np.zeros(8, dtype=np.float32))
                continue
            ad_rel = (r.get('matched_ad_image') or '').replace('\\\\', '/')
            rv_rel = (r.get('primary_review_image') or '').replace('\\\\', '/')
            ad_p = os.path.join(MASK_DIR, ad_rel) if os.path.exists(os.path.join(MASK_DIR, ad_rel)) else os.path.join(IMG_DIR, ad_rel)
            rv_p = os.path.join(MASK_DIR, rv_rel) if os.path.exists(os.path.join(MASK_DIR, rv_rel)) else os.path.join(IMG_DIR, rv_rel)
            self.color_deltas.append(compute_lab_color_delta(ad_p, rv_p, os.path.join(MASK_DIR, ad_rel + '.mask.png'), os.path.join(MASK_DIR, rv_rel + '.mask.png')))

    def __len__(self):
        return len(self.rows)

    def _load_img(self, rel):
        if not rel:
            return torch.zeros(3, IMG_SIZE, IMG_SIZE)
        rel = rel.replace('\\\\', '/')
        mp = os.path.join(MASK_DIR, rel)
        sp = os.path.join(IMG_DIR, rel)
        p = mp if os.path.exists(mp) else sp
        try:
            return self.tf(Image.open(p).convert('RGB'))
        except Exception:
            return torch.zeros(3, IMG_SIZE, IMG_SIZE)

    def __getitem__(self, idx):
        r = self.rows[idx]
        ad_txt = build_ad_side(r)
        rv_txt = build_review_side(r)

        enc = encode_ad_review_pair(ad_txt, rv_txt)
        vis_y = int(r.get('visual_inconsistency', 0))
        vis_mask = 0.0 if vis_y == -1 else 1.0
        vis_target = 0.0 if vis_y == -1 else float(vis_y)

        asp_set = set(r.get('inconsistency_aspects') or [])
        asp_vec = torch.tensor([1.0 if a in asp_set else 0.0 for a in ASPECTS], dtype=torch.float32)

        clarity = float(r.get('review_img_clarity_score') or 200.0)
        if not np.isfinite(clarity):
            clarity = 200.0
        clarity_norm = math.log1p(max(0.0, clarity)) / 8.0

        return {
            'input_ids': enc['input_ids'].squeeze(0),
            'attention_mask': enc['attention_mask'].squeeze(0),
            'ad_img': self._load_img(r.get('matched_ad_image')),
            'rev_img': self._load_img(r.get('primary_review_image')),
            'color_delta': torch.tensor(self.color_deltas[idx], dtype=torch.float32),
            'clarity_norm': torch.tensor(clarity_norm, dtype=torch.float32),
            'y_overall': torch.tensor(float(r['overall_inconsistency']), dtype=torch.float32),
            'y_textual': torch.tensor(float(r['textual_inconsistency']), dtype=torch.float32),
            'y_visual': torch.tensor(vis_target, dtype=torch.float32),
            'vis_mask': torch.tensor(vis_mask, dtype=torch.float32),
            'y_aspects': asp_vec,
        }

train_rows_orig = [r for r in rows_all if r['split_by_shop'] == 'train']
val_rows   = [r for r in rows_all if r['split_by_shop'] == 'val']
test_rows  = [r for r in rows_all if r['split_by_shop'] == 'test']

# Gắn thêm các mẫu tăng cường ngữ nghĩa khó (lặp x2 nhẹ để tạo tín hiệu học mỉa mai/phủ định rõ nét)
aug_rows = []
for rep in range(2):
    for p_name, var_txt, rev_txt, lbl, asps in HARD_SEMANTIC_TRAIN_AUG:
        aug_rows.append({
            '_is_text_aug': True,
            'product_name': p_name,
            'purchased_variant_primary': var_txt,
            'clean_review_text': rev_txt,
            'matched_ad_image': '',
            'primary_review_image': '',
            'overall_inconsistency': lbl,
            'textual_inconsistency': lbl,
            'visual_inconsistency': -1,  # vis_mask=0 -> không làm nhiễu nhánh ảnh
            'inconsistency_aspects': asps,
            'review_img_clarity_score': 50.0,
        })

train_rows = train_rows_orig + aug_rows
train_ds = InconsistencyFashionDataset(train_rows, is_train=True)
val_ds   = InconsistencyFashionDataset(val_rows,   is_train=False)
test_ds  = InconsistencyFashionDataset(test_rows,  is_train=False)

# Tính pos_weight tự động từ tập Train
pos_ov  = sum(r['overall_inconsistency'] for r in train_rows)
pos_tx  = sum(r['textual_inconsistency'] for r in train_rows)
vis_ok  = [r for r in train_rows if r['visual_inconsistency'] != -1]
pos_vi  = sum(r['visual_inconsistency'] for r in vis_ok)

PW_OV = min(3.0, (len(train_rows) - pos_ov) / max(1, pos_ov))
PW_TX = min(3.5, (len(train_rows) - pos_tx) / max(1, pos_tx))
PW_VI = min(4.5, (len(vis_ok) - pos_vi) / max(1, pos_vi))
PW_ASP = []
for a in ASPECTS:
    pa = sum(1 for r in train_rows if a in (r.get('inconsistency_aspects') or []))
    PW_ASP.append(min(6.0, (len(train_rows) - pa) / max(1, pa)))
PW_ASP_T = torch.tensor(PW_ASP, dtype=torch.float32, device=DEVICE)

print(f"Dataset ready (PhoBERT-v2)! train={len(train_rows)} (gồm +{len(aug_rows)} mẫu ngữ nghĩa khó), val={len(val_rows)}, test={len(test_rows)}")
print(f"pos_weights: overall={PW_OV:.2f}, textual={PW_TX:.2f}, visual={PW_VI:.2f}, aspects={[round(x,2) for x in PW_ASP]}")
`),

  // ==================== CELL 4 ====================
  md([
    '## Ô 4: Kiến trúc `MCR-SANCL-ViT` (Kế thừa MCR + SANCL từ ViMRHP + Multi-Sample Dropout + Supervised Contrastive Loss)',
    '- **MCR 3 góc nhìn:** `Text↔Text` (Cross-Encoder XLM-R) + `Image↔Image` (Siamese SigLIP ViT + Patch Cross-Attention + LAB Color Delta) + **`Cross-Modal Text↔Image`** (Review/Ad text chú ý lên 196 patch ảnh thật).',
    '- **SANCL Selective Patch Attention:** Học trọng số chọn lọc cho từng patch ảnh (dìm nền/nhiễu) + **Supervised Contrastive Loss (`SupCon`)** tách biệt rõ cụm Nhất quán / Không nhất quán.',
    '- **Noisy-OR + Bounded Cross-Modal Residual + Multi-Sample Dropout (5 nhánh):** Đầu ra mượt, ít overfit, xác suất tin cậy.',
  ]),
  code(`# ============================================================
# CELL 4: MCR-SANCL-VIT ARCHITECTURE + SUPCON LOSS
# ============================================================
def get_vit_root(vit):
    return vit.vision_model if hasattr(vit, 'vision_model') else vit

def masked_mean_pool(seq, mask):
    m = mask.unsqueeze(-1).float()
    return (seq * m).sum(dim=1) / m.sum(dim=1).clamp(min=1e-6)

class MultiSampleDropoutHead(nn.Module):
    def __init__(self, in_dim, out_dim, rates=(0.1, 0.2, 0.3, 0.4, 0.5)):
        super().__init__()
        self.drops = nn.ModuleList([nn.Dropout(r) for r in rates])
        self.fc = nn.Linear(in_dim, out_dim)

    def forward(self, x):
        return torch.stack([self.fc(d(x)) for d in self.drops], dim=0).mean(dim=0)

class MCRSANCLInconsistencyNet(nn.Module):
    def __init__(self, text_name=TEXT_MODEL_NAME, vision_name=VISION_MODEL_NAME, d_model=256):
        super().__init__()
        self.text_enc = AutoModel.from_pretrained(text_name)
        self.vit_enc  = SiglipVisionModel.from_pretrained(vision_name)
        h_txt = self.text_enc.config.hidden_size
        h_vis = self.vit_enc.config.hidden_size

        self.txt_proj = nn.Sequential(nn.Linear(h_txt, d_model), nn.LayerNorm(d_model))
        self.vis_proj = nn.Sequential(nn.Linear(h_vis, d_model), nn.LayerNorm(d_model))

        # SANCL: Selective Patch Attention (chọn lọc các patch sản phẩm rõ nét, dìm nền/nhiễu)
        self.patch_selector = nn.Sequential(
            nn.Linear(d_model, 64),
            nn.Tanh(),
            nn.Linear(64, 1),
        )

        # MCR Perspective 2: Image <-> Image Patch Cross-Attention
        self.ii_attn = nn.MultiheadAttention(d_model, num_heads=4, dropout=0.1, batch_first=True)
        # MCR Perspective 3: Cross-Modal Text <-> Review Image Patch Attention
        self.cm_t2i_attn = nn.MultiheadAttention(d_model, num_heads=4, dropout=0.1, batch_first=True)
        self.cm_i2t_attn = nn.MultiheadAttention(d_model, num_heads=4, dropout=0.1, batch_first=True)

        # Nhánh 1: Text Discrepancy (CLS + Mean + Max pooling -> 3*d)
        self.txt_mlp = nn.Sequential(
            nn.LayerNorm(d_model * 3),
            nn.Dropout(0.2),
            nn.Linear(d_model * 3, d_model),
            nn.GELU(),
        )
        self.head_txt = MultiSampleDropoutHead(d_model, 1)

        # Nhánh 2: Visual Discrepancy (SANCL-pooled rev, |rev - ad_aligned|, rev * ad_aligned, ad_vec, cos_sim + 8 LAB color deltas)
        self.vis_mlp = nn.Sequential(
            nn.LayerNorm(d_model * 4 + 9),
            nn.Dropout(0.25),
            nn.Linear(d_model * 4 + 9, d_model),
            nn.GELU(),
        )
        self.head_vis = MultiSampleDropoutHead(d_model, 1)

        # Cổng tin cậy ảnh α_vis (học có giám sát bằng vis_mask + clarity_norm)
        self.vis_gate = nn.Sequential(
            nn.LayerNorm(d_model * 2 + 2),
            nn.Linear(d_model * 2 + 2, 64),
            nn.GELU(),
            nn.Linear(64, 1),
        )

        # Nhánh 3: MCR Cross-Modal Discrepancy Residual (Text <-> Image)
        self.cm_mlp = nn.Sequential(
            nn.LayerNorm(d_model * 4),
            nn.Dropout(0.25),
            nn.Linear(d_model * 4, d_model),
            nn.GELU(),
        )
        self.cm_res_head = MultiSampleDropoutHead(d_model, 1)

        # Projection cho SANCL Supervised Contrastive Loss (128-d L2 normalized)
        self.supcon_proj = nn.Sequential(
            nn.Linear(d_model * 3, d_model),
            nn.GELU(),
            nn.Linear(d_model, 128),
        )

        # Head dự đoán 5 Khía cạnh lỗi (color, material, size_fit, design, defect)
        self.head_asp = nn.Sequential(
            nn.LayerNorm(d_model * 3 + 8),
            nn.Dropout(0.25),
            nn.Linear(d_model * 3 + 8, d_model),
            nn.GELU(),
            MultiSampleDropoutHead(d_model, len(ASPECTS)),
        )

        # Tham số hiệu chuẩn Noisy-OR Fusion (học trực tiếp)
        self.or_scale = nn.Parameter(torch.tensor(4.0))
        self.ov_bias  = nn.Parameter(torch.tensor(0.0))
        self.res_scale = nn.Parameter(torch.tensor(0.5))

    def freeze_backbone(self, unfreeze_txt=0, unfreeze_vis=0):
        for p in self.text_enc.parameters(): p.requires_grad = False
        for p in self.vit_enc.parameters():  p.requires_grad = False
        if unfreeze_txt > 0:
            for layer in self.text_enc.encoder.layer[-unfreeze_txt:]:
                for p in layer.parameters(): p.requires_grad = True
        if unfreeze_vis > 0:
            vit_root = get_vit_root(self.vit_enc)
            for layer in vit_root.encoder.layers[-unfreeze_vis:]:
                for p in layer.parameters(): p.requires_grad = True

    def forward_from_inputs(self, input_ids, attention_mask, ad_img, rev_img, color_delta, clarity_norm):
        color_delta = torch.nan_to_num(color_delta.float(), nan=0.0, posinf=1.0, neginf=0.0).clamp(0.0, 5.0)
        clarity_norm = torch.nan_to_num(clarity_norm.float(), nan=0.5, posinf=1.0, neginf=0.0).clamp(0.0, 2.0)

        # 1. Text Cross-Encoder (MCR Perspective 1: Text <-> Text)
        t_out = self.text_enc(input_ids=input_ids, attention_mask=attention_mask)
        t_seq = self.txt_proj(t_out.last_hidden_state.float())  # (B, L, d) — luôn FP32 cho phần fusion/attention
        t_cls = t_seq[:, 0]
        t_mean = masked_mean_pool(t_seq, attention_mask)
        t_max = t_seq.masked_fill(attention_mask.unsqueeze(-1) == 0, -1e4).max(dim=1).values
        h_txt = self.txt_mlp(torch.cat([t_cls, t_mean, t_max], dim=-1))
        logit_txt = self.head_txt(h_txt).squeeze(-1)

        # 2. Siamese SigLIP ViT + SANCL Selective Patch Attention (MCR Perspective 2: Image <-> Image)
        va_seq = self.vis_proj(self.vit_enc(pixel_values=ad_img).last_hidden_state.float())   # (B, 196, d)
        vr_seq = self.vis_proj(self.vit_enc(pixel_values=rev_img).last_hidden_state.float())  # (B, 196, d)

        # Các tầng Attention, Noisy-OR và Contrastive luôn chạy FP32 tuyệt đối để chống tràn số NaN trên T4
        with torch.amp.autocast('cuda', enabled=False):
            # SANCL Selective weights trên 196 patch của ảnh khách chụp
            sel_w = F.softmax(self.patch_selector(vr_seq).squeeze(-1), dim=-1)  # (B, 196)
            vr_sel = torch.bmm(sel_w.unsqueeze(1), vr_seq).squeeze(1)           # (B, d)
            va_mean = va_seq.mean(dim=1)

            ii_ctx, _ = self.ii_attn(vr_seq, va_seq, va_seq)
            ii_sel = torch.bmm(sel_w.unsqueeze(1), ii_ctx).squeeze(1)

            cos_sim = F.cosine_similarity(vr_sel, va_mean, dim=-1, eps=1e-6).unsqueeze(-1)
            vis_in = torch.cat([vr_sel, torch.abs(vr_sel - ii_sel), vr_sel * ii_sel, va_mean, cos_sim, color_delta], dim=-1)
            h_vis = self.vis_mlp(vis_in)
            logit_vis = self.head_vis(h_vis).squeeze(-1)

            # 3. MCR Perspective 3: Bidirectional Cross-Modal Coherence (Text <-> Review Image)
            cm_t2i, _ = self.cm_t2i_attn(t_seq, vr_seq, vr_seq)
            cm_t2i_vec = masked_mean_pool(cm_t2i, attention_mask)
            t_kpm = (attention_mask == 0)
            cm_i2t, _ = self.cm_i2t_attn(vr_seq, t_seq, t_seq, key_padding_mask=t_kpm)
            cm_i2t_vec = torch.bmm(sel_w.unsqueeze(1), cm_i2t).squeeze(1)

            h_cm = self.cm_mlp(torch.cat([cm_t2i_vec, cm_i2t_vec, torch.abs(h_txt - h_vis), h_txt * h_vis], dim=-1))
            cm_res = torch.tanh(self.cm_res_head(h_cm).squeeze(-1))

            # 4. Supervised Visual Reliability Gate (α_vis)
            gate_in = torch.cat([h_vis, vr_sel, cos_sim, clarity_norm.unsqueeze(-1)], dim=-1)
            logit_gate = self.vis_gate(gate_in).squeeze(-1)
            alpha_vis = torch.sigmoid(logit_gate)

            # 5. Noisy-OR + Cross-Modal Residual Fusion (FP32 clamp + torch.logit tránh NaN của FP16)
            p_txt = torch.sigmoid(logit_txt.float())
            p_vis = torch.sigmoid(logit_vis.float())
            p_or  = (1.0 - (1.0 - p_txt) * (1.0 - alpha_vis * p_vis)).clamp(1e-5, 1.0 - 1e-5)
            logit_or = torch.logit(p_or)
            logit_ov = (self.or_scale / 4.0) * logit_or + self.res_scale * cm_res + self.ov_bias

            # 6. Multi-label Aspects & SANCL Contrastive Embedding
            fused_all = torch.cat([h_txt, h_vis, h_cm], dim=-1)
            z_supcon = F.normalize(self.supcon_proj(fused_all), dim=-1, eps=1e-6)
            logit_asp = self.head_asp(torch.cat([fused_all, color_delta], dim=-1))

        return {
            'logit_ov': logit_ov,
            'logit_txt': logit_txt,
            'logit_vis': logit_vis,
            'logit_gate': logit_gate,
            'alpha_vis': alpha_vis,
            'logit_asp': logit_asp,
            'z_supcon': z_supcon,
            'cos_sim': cos_sim.squeeze(-1),
            'sel_weights': sel_w,
        }

    def forward(self, b):
        return self.forward_from_inputs(
            b['input_ids'], b['attention_mask'], b['ad_img'], b['rev_img'], b['color_delta'], b['clarity_norm']
        )

# SANCL Supervised Contrastive Loss (tách cụm Nhất quán vs Không nhất quán — FP32 ổn định số)
def supcon_loss(z, labels, temp=0.15):
    z = z.float()
    B = z.shape[0]
    if B < 2:
        return z.new_tensor(0.0)
    sim = torch.matmul(z, z.T) / temp
    eye = torch.eye(B, device=z.device, dtype=torch.bool)
    sim = sim.masked_fill(eye, -1e9)
    sim = sim - sim.max(dim=1, keepdim=True).values.detach()
    pos_mask = (labels.unsqueeze(0) == labels.unsqueeze(1)) & (~eye)
    valid = pos_mask.any(dim=1)
    if valid.sum() == 0:
        return z.new_tensor(0.0)
    log_prob = sim - torch.logsumexp(sim, dim=1, keepdim=True)
    mean_log_pos = (log_prob * pos_mask.float()).sum(dim=1) / pos_mask.float().sum(dim=1).clamp(min=1.0)
    return -mean_log_pos[valid].mean()

def weighted_focal_bce(logits, targets, pos_weight, gamma=0.5, label_smoothing=0.02, mask=None):
    logits = logits.float()
    targets = targets.float()
    t_smooth = targets * (1.0 - label_smoothing) + 0.5 * label_smoothing
    pw = torch.tensor(pos_weight, dtype=torch.float32, device=logits.device)
    bce = F.binary_cross_entropy_with_logits(logits, t_smooth, pos_weight=pw, reduction='none')
    if gamma > 0:
        p = torch.sigmoid(logits).clamp(1e-5, 1.0 - 1e-5)
        pt = targets * p + (1.0 - targets) * (1.0 - p)
        bce = bce * ((1.0 - pt).clamp(min=1e-4) ** gamma)
    if mask is not None:
        mask = mask.float()
        return (bce * mask).sum() / mask.sum().clamp(min=1.0)
    return bce.mean()

print("✅ Sẵn sàng kiến trúc MCR-SANCL-ViT + Supervised Contrastive Loss!")
`),

  // ==================== CELL 5 ====================
  md(['## Ô 5: Huấn luyện 2 Giai đoạn (LLRD + Cosine Warmup) & Hiệu chuẩn Nhiệt độ (Temperature Scaling)']),
  code(`# ============================================================
# CELL 5: TRAIN MCR-SANCL-VIT + CALIBRATE TEMPERATURE & THRESHOLDS
# ============================================================
# T4 GPU chỉ hỗ trợ FP16 (dễ overflow NaN ở SigLIP + Noisy-OR), nên chỉ bật AMP khi GPU hỗ trợ bfloat16 (L4/A100),
# còn trên T4 chạy FP32 chuẩn với batch_size=8 x grad_accum=2 (effective batch=16, ~7GB VRAM, 0% NaN).
USE_BF16 = torch.cuda.is_bf16_supported()
def amp_ctx():
    return torch.amp.autocast('cuda', dtype=torch.bfloat16) if USE_BF16 else torch.amp.autocast('cuda', enabled=False)

print(f"⚙️ Precision mode: {'bfloat16 AMP' if USE_BF16 else 'FP32 chuẩn (chống NaN tuyệt đối trên T4 GPU)'}")

def eval_split(model, loader, temp=1.0):
    model.eval()
    out_d = {k: [] for k in ['p_ov', 'p_tx', 'p_vi', 'alpha', 'p_asp', 'cos', 'logit_ov', 'y_ov', 'y_tx', 'y_vi', 'vis_m', 'y_asp']}
    with torch.no_grad():
        for b in loader:
            b = {k: v.to(DEVICE) for k, v in b.items()}
            with amp_ctx():
                o = model(b)
            out_d['logit_ov'].extend(o['logit_ov'].float().cpu().numpy().tolist())
            out_d['p_ov'].extend(torch.sigmoid(o['logit_ov'].float() / temp).cpu().numpy().tolist())
            out_d['p_tx'].extend(torch.sigmoid(o['logit_txt'].float()).cpu().numpy().tolist())
            out_d['p_vi'].extend(torch.sigmoid(o['logit_vis'].float()).cpu().numpy().tolist())
            out_d['alpha'].extend(o['alpha_vis'].float().cpu().numpy().tolist())
            out_d['p_asp'].extend(torch.sigmoid(o['logit_asp'].float()).cpu().numpy().tolist())
            out_d['cos'].extend(o['cos_sim'].float().cpu().numpy().tolist())
            out_d['y_ov'].extend(b['y_overall'].cpu().numpy().tolist())
            out_d['y_tx'].extend(b['y_textual'].cpu().numpy().tolist())
            out_d['y_vi'].extend(b['y_visual'].cpu().numpy().tolist())
            out_d['vis_m'].extend(b['vis_mask'].cpu().numpy().tolist())
            out_d['y_asp'].extend(b['y_aspects'].cpu().numpy().tolist())
    return {k: np.nan_to_num(np.array(v), nan=0.5, posinf=1.0, neginf=0.0) if k.startswith('p_') else np.array(v) for k, v in out_d.items()}

def find_best_threshold(y_true, probs):
    best_t, best_f1 = 0.5, -1.0
    for t in np.linspace(0.25, 0.75, 51):
        f1 = f1_score(y_true, (probs >= t).astype(int), average='macro', zero_division=0)
        if f1 > best_f1:
            best_f1, best_t = f1, float(t)
    return best_t, best_f1

def compute_binary_metrics(y_true, probs, thr):
    pred = (probs >= thr).astype(int)
    return {
        'threshold': round(thr, 3),
        'macro_f1': round(float(f1_score(y_true, pred, average='macro', zero_division=0)), 4),
        'f1_pos': round(float(f1_score(y_true, pred, pos_label=1, zero_division=0)), 4),
        'precision_pos': round(float(precision_score(y_true, pred, pos_label=1, zero_division=0)), 4),
        'recall_pos': round(float(recall_score(y_true, pred, pos_label=1, zero_division=0)), 4),
        'roc_auc': round(float(roc_auc_score(y_true, probs)), 4) if len(np.unique(y_true)) > 1 else 0.0,
        'pr_auc': round(float(average_precision_score(y_true, probs)), 4) if len(np.unique(y_true)) > 1 else 0.0,
    }

# num_workers=0 ổn định tuyệt đối trên Colab Python 3.13; batch 8 x accum 2 = effective batch 16
BATCH_SIZE = 16 if USE_BF16 else 8
GRAD_ACCUM = 1 if USE_BF16 else 2
tr_loader = DataLoader(train_ds, batch_size=BATCH_SIZE, shuffle=True,  num_workers=0, pin_memory=True)
va_loader = DataLoader(val_ds,   batch_size=16,         shuffle=False, num_workers=0, pin_memory=True)
te_loader = DataLoader(test_ds,  batch_size=16,         shuffle=False, num_workers=0, pin_memory=True)

FORCE_RETRAIN = False
CKPT_PATH = os.path.join(MODEL_DIR, 'model5_phobert_mcr_sancl_best.pt')

seed_everything(SEED)
model = MCRSANCLInconsistencyNet().to(DEVICE)

if os.path.exists(CKPT_PATH) and not FORCE_RETRAIN:
    print(f"♻️ Tải lại checkpoint PhoBERT-v2 đã huấn luyện: {CKPT_PATH}")
    model.load_state_dict(torch.load(CKPT_PATH, map_location=DEVICE))
else:
    best_val_score = -1.0

    stages = [
        ('Stage 1 — Warmup Fusion & MCR/SANCL Heads', 3, 5e-4, 0, 0),
        ('Stage 2 — Fine-tune Top-6 PhoBERT-v2 + Top-4 SigLIP ViT', 8, 1.5e-4, 6, 4),
    ]

    for st_name, epochs, head_lr, u_txt, u_vis in stages:
        model.freeze_backbone(unfreeze_txt=u_txt, unfreeze_vis=u_vis)
        txt_params, vis_params, head_params = [], [], []
        for n, p in model.named_parameters():
            if not p.requires_grad: continue
            if 'text_enc' in n: txt_params.append(p)
            elif 'vit_enc' in n: vis_params.append(p)
            else: head_params.append(p)

        groups = [{'params': head_params, 'lr': head_lr, 'weight_decay': 1e-2}]
        if txt_params: groups.append({'params': txt_params, 'lr': 3e-5,   'weight_decay': 1e-2})
        if vis_params: groups.append({'params': vis_params, 'lr': 1.5e-5, 'weight_decay': 1e-2})

        opt = torch.optim.AdamW(groups)
        steps_per_ep = math.ceil(len(tr_loader) / GRAD_ACCUM)
        total_steps = max(1, epochs * steps_per_ep)
        sched = torch.optim.lr_scheduler.OneCycleLR(
            opt, max_lr=[g['lr'] for g in groups], total_steps=total_steps, pct_start=0.15
        )

        print(f"\\n--- {st_name} | Epochs: {epochs} | batch={BATCH_SIZE}x{GRAD_ACCUM} ---")
        for ep in range(1, epochs + 1):
            t0 = time.time()
            model.train()
            tot_loss, valid_batches = 0.0, 0
            opt.zero_grad(set_to_none=True)
            for step_i, b in enumerate(tr_loader, 1):
                b = {k: v.to(DEVICE) for k, v in b.items()}
                with amp_ctx():
                    o = model(b)
                l_ov   = weighted_focal_bce(o['logit_ov'],  b['y_overall'], PW_OV, gamma=0.5)
                l_tx   = weighted_focal_bce(o['logit_txt'], b['y_textual'], PW_TX, gamma=0.5)
                l_vi   = weighted_focal_bce(o['logit_vis'], b['y_visual'],  PW_VI, gamma=0.5, mask=b['vis_mask'])
                l_gate = F.binary_cross_entropy_with_logits(o['logit_gate'].float(), b['vis_mask'].float())
                l_asp  = F.binary_cross_entropy_with_logits(o['logit_asp'].float(), b['y_aspects'].float(), pos_weight=PW_ASP_T)
                l_con  = supcon_loss(o['z_supcon'], b['y_overall'], temp=0.15)
                loss   = 1.2 * l_ov + 0.7 * l_tx + 0.85 * l_vi + 0.25 * l_gate + 0.55 * l_asp + 0.25 * l_con

                if not torch.isfinite(loss):
                    print(f"  ⚠️ Bỏ qua batch {step_i} vì loss không hữu hạn ({loss.item()})")
                    opt.zero_grad(set_to_none=True)
                    continue

                (loss / GRAD_ACCUM).backward()
                tot_loss += loss.item()
                valid_batches += 1

                if (step_i % GRAD_ACCUM == 0) or (step_i == len(tr_loader)):
                    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
                    opt.step()
                    sched.step()
                    opt.zero_grad(set_to_none=True)

            va = eval_split(model, va_loader)
            t_ov, f1_ov = find_best_threshold(va['y_ov'], va['p_ov'])
            auc_ov = roc_auc_score(va['y_ov'], va['p_ov'])
            pr_ov  = average_precision_score(va['y_ov'], va['p_ov'])
            vm = va['vis_m'] > 0.5
            auc_vi = roc_auc_score(va['y_vi'][vm], va['p_vi'][vm]) if vm.sum() > 5 else 0.5
            sel = 0.45 * f1_ov + 0.35 * auc_ov + 0.20 * pr_ov
            flag = ''
            if sel > best_val_score:
                best_val_score = sel
                torch.save(model.state_dict(), CKPT_PATH)
                flag = ' ⭐ BEST SAVED'
            print(f"Ep {ep}/{epochs} | loss={tot_loss/max(1, valid_batches):.4f} | val Macro-F1={f1_ov:.4f} (thr={t_ov:.2f}) | "
                  f"ROC-AUC={auc_ov:.4f} | PR-AUC={pr_ov:.4f} | Vis-AUC={auc_vi:.4f} | {time.time()-t0:.1f}s{flag}")

    model.load_state_dict(torch.load(CKPT_PATH, map_location=DEVICE))

# ---- Post-hoc Temperature Scaling trên tập Val (hiệu chuẩn % xác suất cho người dùng) ----
va_raw = eval_split(model, va_loader, temp=1.0)
val_logits_t = torch.tensor(va_raw['logit_ov'], dtype=torch.float32)
val_y_t      = torch.tensor(va_raw['y_ov'], dtype=torch.float32)
best_T, best_nll = 1.0, 1e9
for cand_T in np.linspace(0.5, 2.5, 41):
    nll = F.binary_cross_entropy_with_logits(val_logits_t / cand_T, val_y_t).item()
    if nll < best_nll:
        best_nll, best_T = nll, float(cand_T)
print(f"🌡️ Optimal Calibration Temperature (trên Val): T = {best_T:.2f} (NLL={best_nll:.4f})")

va_cal = eval_split(model, va_loader, temp=best_T)
te_cal = eval_split(model, te_loader, temp=best_T)

thr_ov, _ = find_best_threshold(va_cal['y_ov'], va_cal['p_ov'])
thr_tx, _ = find_best_threshold(va_cal['y_tx'], va_cal['p_tx'])
vm_va = va_cal['vis_m'] > 0.5
thr_vi, _ = find_best_threshold(va_cal['y_vi'][vm_va], va_cal['p_vi'][vm_va])

# Per-aspect thresholds trên Val
thr_asp = []
for j in range(len(ASPECTS)):
    tj, _ = find_best_threshold(va_cal['y_asp'][:, j], va_cal['p_asp'][:, j])
    thr_asp.append(tj)

m_ov = compute_binary_metrics(te_cal['y_ov'], te_cal['p_ov'], thr_ov)
m_tx = compute_binary_metrics(te_cal['y_tx'], te_cal['p_tx'], thr_tx)
vm_te = te_cal['vis_m'] > 0.5
m_vi = compute_binary_metrics(te_cal['y_vi'][vm_te], te_cal['p_vi'][vm_te], thr_vi)
asp_preds = np.column_stack([(te_cal['p_asp'][:, j] >= thr_asp[j]).astype(int) for j in range(len(ASPECTS))])
asp_micro_f1 = round(float(f1_score(te_cal['y_asp'], asp_preds, average='micro', zero_division=0)), 4)

print("\\n" + "="*65)
print("🏆 KẾT QUẢ TEST GOLD (470 MẪU DUYỆT TAY) — MCR-SANCL-ViT (CẢI TIẾN)")
print("="*65)
print("Overall :", m_ov)
print("Textual :", m_tx)
print("Visual  :", m_vi)
print("Aspect Micro-F1:", asp_micro_f1, "| Val thresholds:", [round(x, 2) for x in thr_asp])
`),

  // ==================== CELL 6 ====================
  md(['## Ô 6: XAI Văn bản 2 Tầng (`PhoBERT Compound IG` + `Clause-Level Semantic Occlusion`) + XAI Ảnh Tách Nền & Xuất File Web Demo']),
  code(`# ============================================================
# CELL 6: DUAL-LAYER SEMANTIC TEXT XAI + GARMENT VISUAL XAI + WEB EXPORT
# ============================================================
if importlib.util.find_spec('captum') is None:
    !pip -q install captum
from captum.attr import LayerIntegratedGradients

model.eval()

PUNCT_ONLY_RE = re.compile(r'^[\\W_]+$', re.UNICODE)
CLAUSE_SPLIT_RE = re.compile(r'[,.;!?\\n]+|\\s+(?=nhưng\\b|mà\\b|tuy\\s+nhiên\\b|chỉ\\s+tiếc\\b|mỗi\\s+tội\\b|cơ\\s+mà\\b|nên\\b)', re.IGNORECASE)

def _text_only_prob_batch(input_ids_in, mask_in):
    t_out = model.text_enc(input_ids=input_ids_in, attention_mask=mask_in)
    t_seq = model.txt_proj(t_out.last_hidden_state.float())
    t_cls = t_seq[:, 0]
    t_mean = masked_mean_pool(t_seq, mask_in)
    t_max = t_seq.masked_fill(mask_in.unsqueeze(-1) == 0, -1e4).max(dim=1).values
    h_txt = model.txt_mlp(torch.cat([t_cls, t_mean, t_max], dim=-1))
    return torch.sigmoid(model.head_txt(h_txt).squeeze(-1))

def explain_dual_text_ig_from_strings(ad_txt, rv_txt, n_steps=12):
    """Giải thích XAI văn bản 2 chiều bằng Captum LayerIntegratedGradients (hỗ trợ chuẩn từ ghép PhoBERT '@@' & '_')."""
    enc = encode_ad_review_pair(ad_txt, rv_txt)
    ids  = enc['input_ids'].to(DEVICE)
    mask = enc['attention_mask'].to(DEVICE)

    def fwd_text_only(input_ids_in):
        bs = input_ids_in.shape[0]
        m_exp = mask.expand(bs, -1).contiguous()
        return _text_only_prob_batch(input_ids_in, m_exp)

    lig = LayerIntegratedGradients(fwd_text_only, model.text_enc.embeddings.word_embeddings)
    base = torch.full_like(ids, tokenizer.pad_token_id)
    base[0, 0] = tokenizer.cls_token_id
    with torch.enable_grad():
        attrs = lig.attribute(inputs=ids, baselines=base, n_steps=n_steps, internal_batch_size=4)
    scores = attrs.sum(dim=-1).squeeze(0).detach().cpu().numpy()

    ids_list = ids[0].cpu().tolist()
    tokens = tokenizer.convert_ids_to_tokens(ids_list)
    sep_pos = [i for i, tid in enumerate(ids_list) if tid == tokenizer.sep_token_id]
    ad_end = sep_pos[0] if sep_pos else len(tokens)
    rv_start = (sep_pos[1] + 1) if len(sep_pos) >= 2 else (ad_end + 1)

    is_bpe_at = ('phobert' in TEXT_MODEL_NAME.lower()) or ('vietnamese-bi-encoder' in TEXT_MODEL_NAME.lower()) or ('Phobert' in tokenizer.__class__.__name__)

    def merge_words(start_i, end_i):
        ws = []
        buf_word, buf_score = '', 0.0
        for i in range(start_i, end_i):
            tk = tokens[i]
            if tk in (tokenizer.pad_token, tokenizer.sep_token, tokenizer.cls_token):
                break
            sc = float(scores[i])
            if is_bpe_at:
                if tk.endswith('@@'):
                    buf_word += tk[:-2]
                    buf_score += sc
                else:
                    full_w = (buf_word + tk).replace('_', ' ')
                    full_s = buf_score + sc
                    if full_w.strip():
                        ws.append({'word': full_w.strip(), 'score': full_s})
                    buf_word, buf_score = '', 0.0
            else:
                if tk.startswith('▁') or len(ws) == 0:
                    ws.append({'word': tk.lstrip('▁'), 'score': sc})
                else:
                    ws[-1]['word'] += tk
                    ws[-1]['score'] += sc
        if buf_word.strip():
            ws.append({'word': buf_word.replace('_', ' ').strip(), 'score': buf_score})
        ws = [w for w in ws if w['word'].strip()]
        # Không để dấu câu đơn lẻ làm mốc chuẩn hóa max
        content_scores = [abs(w['score']) for w in ws if not PUNCT_ONLY_RE.match(w['word'])]
        mx = max(content_scores + [1e-6])
        for w in ws:
            ns = 0.0 if PUNCT_ONLY_RE.match(w['word']) else (w['score'] / mx)
            w['score'] = round(float(w['score']), 5)
            w['norm_score'] = round(float(max(-1.0, min(1.0, ns))), 4)
        return ws

    return {
        'ad_words': merge_words(1, ad_end),
        'review_words': merge_words(rv_start, len(tokens)),
    }

@torch.no_grad()
def explain_review_clauses(ad_txt, rv_txt):
    """Tầng XAI 2 — Clause/Phrase-level Semantic Occlusion:
    Tách bình luận thành các mệnh đề ngữ nghĩa, che từng mệnh đề để đo độ tụt xác suất ΔP trực tiếp."""
    raw = str(rv_txt or '').strip()
    if not raw:
        return []
    parts = [p.strip() for p in CLAUSE_SPLIT_RE.split(raw) if p and p.strip()]
    # Nếu câu chỉ có 1 mệnh đề dài > 9 từ thì chia theo cụm 5 từ để vẫn giải thích được từng ý
    clauses = []
    for p in parts:
        wds = p.split()
        if len(wds) > 10:
            for k in range(0, len(wds), 5):
                sub = ' '.join(wds[k:k+5]).strip()
                if sub: clauses.append(sub)
        else:
            clauses.append(p)
    if len(clauses) <= 1:
        enc0 = encode_ad_review_pair(ad_txt, raw)
        p0 = float(_text_only_prob_batch(enc0['input_ids'].to(DEVICE), enc0['attention_mask'].to(DEVICE)).item())
        return [{'clause': raw, 'delta_prob': round(p0 - 0.5, 4), 'p_without': 0.5, 'p_base': round(p0, 4)}]

    # Batch tất cả (1 gốc + K biến thể bỏ từng mệnh đề) chạy 1 lần trên GPU
    texts = [raw]
    for idx in range(len(clauses)):
        rem = ', '.join(clauses[:idx] + clauses[idx+1:]).strip()
        texts.append(rem if rem else 'bình thường')

    ids_l, m_l = [], []
    for t in texts:
        e = encode_ad_review_pair(ad_txt, t)
        ids_l.append(e['input_ids'])
        m_l.append(e['attention_mask'])
    ids_b = torch.cat(ids_l, dim=0).to(DEVICE)
    m_b   = torch.cat(m_l, dim=0).to(DEVICE)
    probs = _text_only_prob_batch(ids_b, m_b).float().cpu().numpy()
    p_base = float(probs[0])

    out = []
    for idx, cl in enumerate(clauses):
        p_wo = float(probs[idx + 1])
        delta = p_base - p_wo  # > 0: mệnh đề đẩy về KHÔNG NHẤT QUÁN; < 0: mệnh đề kéo về NHẤT QUÁN
        out.append({
            'clause': cl,
            'delta_prob': round(delta, 4),
            'p_without': round(p_wo, 4),
            'p_base': round(p_base, 4),
        })
    return out

def explain_dual_text_ig(row, c_delta_np, n_steps=12):
    return explain_dual_text_ig_from_strings(build_ad_side(row), build_review_side(row), n_steps=n_steps)

@torch.no_grad()
def explain_dense_visual_diff_from_pil(ad_pil, rev_pil, c_delta_np=None, ad_mask_np=None, rev_mask_np=None):
    """Dense Visual XAI 14x14 (SigLIP Patch-to-Patch Semantic Discrepancy + Patch CIELAB ΔE + Garment Mask):
    Bất biến vị trí & góc chụp — chỉ chính xác chỗ sai họa tiết/lỗi đường may/lệch màu trên sản phẩm."""
    G = 14
    ad_t = tf_eval(ad_pil.convert('RGB')).unsqueeze(0).to(DEVICE)
    rv_t = tf_eval(rev_pil.convert('RGB')).unsqueeze(0).to(DEVICE)

    va_tok = F.normalize(model.vit_enc(pixel_values=ad_t).last_hidden_state.float().squeeze(0), dim=-1, eps=1e-6)
    vr_tok = F.normalize(model.vit_enc(pixel_values=rv_t).last_hidden_state.float().squeeze(0), dim=-1, eps=1e-6)

    if ad_mask_np is not None:
        am14 = (cv2.resize(ad_mask_np.astype(np.float32), (G, G), interpolation=cv2.INTER_LINEAR) > 0.25).reshape(-1)
        if am14.sum() < 4: am14 = np.ones(G * G, dtype=bool)
    else:
        am14 = np.ones(G * G, dtype=bool)

    if rev_mask_np is not None:
        rm14 = (cv2.resize(rev_mask_np.astype(np.float32), (G, G), interpolation=cv2.INTER_LINEAR) > 0.25).astype(np.float32)
        if rm14.sum() < 4: rm14 = np.ones((G, G), dtype=np.float32)
    else:
        rm14 = np.ones((G, G), dtype=np.float32)

    va_fg = va_tok[torch.tensor(am14, device=DEVICE)]
    sim_mat = torch.matmul(vr_tok, va_fg.T)
    max_sim = sim_mat.max(dim=1).values
    sem_diff = (1.0 - max_sim).clamp(min=0.0).cpu().numpy().reshape(G, G)

    lab1 = cv2.cvtColor(np.array(ad_pil.convert('RGB').resize((G * 8, G * 8))), cv2.COLOR_RGB2LAB).astype(np.float32)
    lab2 = cv2.cvtColor(np.array(rev_pil.convert('RGB').resize((G * 8, G * 8))), cv2.COLOR_RGB2LAB).astype(np.float32)
    p1_lab = lab1.reshape(G, 8, G, 8, 3).mean(axis=(1, 3)).reshape(G * G, 3)[am14]
    p2_lab = lab2.reshape(G, 8, G, 8, 3).mean(axis=(1, 3)).reshape(G * G, 3)
    d_lab = np.linalg.norm(p2_lab[:, None, :] - p1_lab[None, :, :], axis=-1).min(axis=1).reshape(G, G)
    lab_diff = np.clip(d_lab / 45.0, 0.0, 1.0)

    def norm_fg(arr):
        v = arr * rm14
        fg_vals = v[rm14 > 0.5]
        if fg_vals.size == 0:
            return np.zeros_like(arr)
        lo, hi = np.percentile(fg_vals, 25), np.percentile(fg_vals, 98)
        if hi - lo < 1e-5:
            return np.clip(v / (hi + 1e-6), 0.0, 1.0)
        return np.clip((v - lo) / (hi - lo), 0.0, 1.0) * rm14

    combined = (0.65 * norm_fg(sem_diff) + 0.35 * norm_fg(lab_diff)) * rm14
    combined = cv2.GaussianBlur(combined.astype(np.float32), (3, 3), 0.65) * rm14
    mx = float(combined.max())
    hm14 = (combined / mx) if mx > 1e-6 else combined
    hm7  = cv2.resize(hm14.astype(np.float32), (7, 7), interpolation=cv2.INTER_AREA)
    return np.round(np.nan_to_num(hm14, nan=0.0), 4).tolist(), np.round(np.nan_to_num(hm7, nan=0.0), 4).tolist()

@torch.no_grad()
def explain_garment_occlusion(row, c_delta_np, grid_size=14):
    ad_rel = (row.get('matched_ad_image') or '').replace('\\\\', '/')
    rv_rel = (row.get('primary_review_image') or '').replace('\\\\', '/')
    ad_p = os.path.join(MASK_DIR, ad_rel) if os.path.exists(os.path.join(MASK_DIR, ad_rel)) else os.path.join(IMG_DIR, ad_rel)
    rv_p = os.path.join(MASK_DIR, rv_rel) if os.path.exists(os.path.join(MASK_DIR, rv_rel)) else os.path.join(IMG_DIR, rv_rel)
    amp = os.path.join(MASK_DIR, ad_rel + '.mask.png')
    rmp = os.path.join(MASK_DIR, rv_rel + '.mask.png')
    am = (np.array(Image.open(amp).convert('L')) / 255.0) if os.path.exists(amp) else None
    rm = (np.array(Image.open(rmp).convert('L')) / 255.0) if os.path.exists(rmp) else None
    return explain_dense_visual_diff_from_pil(Image.open(ad_p), Image.open(rv_p), c_delta_np, am, rm)

# Xuất dự đoán cho toàn bộ 470 mẫu Test Gold + tính XAI 2 tầng cho tất cả mẫu Không nhất quán + 40 mẫu Nhất quán
pos_idx = [i for i, r in enumerate(test_rows) if r['overall_inconsistency'] == 1]
neg_idx = [i for i, r in enumerate(test_rows) if r['overall_inconsistency'] == 0][:40]
xai_set = set(pos_idx + neg_idx)
print(f"Đang xuất dự đoán cho 470 mẫu Test Gold & tính XAI 2 tầng (PhoBERT IG + Clause Occlusion + Garment Occlusion) cho {len(xai_set)} mẫu...")

export_samples = {}
for i, r in enumerate(tqdm(test_rows, desc="Exporting Web Demo JSON")):
    rid = str(r['review_id'])
    p_ov = float(te_cal['p_ov'][i])
    p_tx = float(te_cal['p_tx'][i])
    p_vi = float(te_cal['p_vi'][i])
    alpha = float(te_cal['alpha'][i])
    p_asp = {ASPECTS[j]: round(float(te_cal['p_asp'][i, j]), 4) for j in range(len(ASPECTS))}
    pred_asps = [ASPECTS[j] for j in range(len(ASPECTS)) if te_cal['p_asp'][i, j] >= thr_asp[j]]

    rec = {
        'review_id': rid,
        'pred_label': int(p_ov >= thr_ov),
        'prob_overall': round(p_ov, 4),
        'prob_textual': round(p_tx, 4),
        'prob_visual':  round(p_vi, 4),
        'alpha_vis':    round(alpha, 4),
        'cos_sim':      round(float(te_cal['cos'][i]), 4),
        'prob_aspects': p_asp,
        'pred_aspects': pred_asps,
        'has_xai': False,
    }
    if i in xai_set:
        ad_s = build_ad_side(r)
        rv_s = build_review_side(r)
        ig = explain_dual_text_ig_from_strings(ad_s, rv_s, n_steps=12)
        cl = explain_review_clauses(ad_s, rv_s)
        hm14, hm7 = explain_garment_occlusion(r, test_ds.color_deltas[i])
        rec['has_xai'] = True
        rec['ad_xai_words'] = ig['ad_words']
        rec['review_xai_words'] = ig['review_words']
        rec['review_clause_xai'] = cl
        rec['visual_heatmap_14x14'] = hm14
        rec['visual_heatmap_7x7'] = hm7
    export_samples[rid] = rec

# ==================== XAI FAITHFULNESS EVALUATION (QUANTITATIVE) ====================
@torch.no_grad()
def evaluate_xai_faithfulness(eval_indices, max_samples=40):
    """Đánh giá định lượng độ trung thực XAI (Faithfulness):
    - Nhánh Văn bản: Comprehensiveness@20% (↑) & Sufficiency@20% (↓) so với xóa ngẫu nhiên.
    - Nhánh Hình ảnh: Deletion AUC (↓) & Insertion AUC (↑) bằng Gaussian Blur so với che ngẫu nhiên."""
    rng = np.random.RandomState(42)
    chosen = list(eval_indices)[:max_samples]
    trapz_fn = getattr(np, 'trapezoid', np.trapz)
    fracs = np.array([0.0, 0.2, 0.4, 0.6, 0.8, 1.0], dtype=np.float32)

    txt_comp_x, txt_comp_r, txt_suff_x, txt_suff_r = [], [], [], []
    vis_del_x, vis_del_r, vis_ins_x, vis_ins_r = [], [], [], []

    for idx in tqdm(chosen, desc="Evaluating XAI Faithfulness"):
        r = test_rows[idx]
        rid = str(r['review_id'])
        rec = export_samples.get(rid)
        if not rec or not rec.get('has_xai'):
            continue

        # 1. Textual Faithfulness (Comprehensiveness & Sufficiency @ 20%)
        ad_s = build_ad_side(r)
        rv_s = build_review_side(r)
        r_words = [w for w in (rec.get('review_xai_words') or []) if w.get('word') and not PUNCT_ONLY_RE.match(w['word'])]
        if len(r_words) >= 3:
            k = max(1, int(round(0.20 * len(r_words))))
            order_x = np.argsort([-float(w.get('score', 0.0)) for w in r_words])
            order_r = rng.permutation(len(r_words))
            top_x = set(order_x[:k].tolist())
            top_r = set(order_r[:k].tolist())

            def _join_sel(keep_set):
                s = ' '.join(r_words[j]['word'] for j in range(len(r_words)) if j in keep_set).strip()
                return s if s else 'bình thường'

            all_idx = set(range(len(r_words)))
            variants = [
                rv_s,
                _join_sel(all_idx - top_x),
                _join_sel(top_x),
                _join_sel(all_idx - top_r),
                _join_sel(top_r),
            ]
            ids_l, m_l = [], []
            for t in variants:
                enc = encode_ad_review_pair(ad_s, t)
                ids_l.append(enc['input_ids'])
                m_l.append(enc['attention_mask'])
            probs = _text_only_prob_batch(torch.cat(ids_l, dim=0).to(DEVICE), torch.cat(m_l, dim=0).to(DEVICE)).float().cpu().numpy()
            p0, p_wo_x, p_only_x, p_wo_r, p_only_r = [float(x) for x in probs]
            txt_comp_x.append(p0 - p_wo_x)
            txt_suff_x.append(p0 - p_only_x)
            txt_comp_r.append(p0 - p_wo_r)
            txt_suff_r.append(p0 - p_only_r)

        # 2. Visual Faithfulness (Deletion AUC & Insertion AUC with Gaussian Blur)
        hm14 = rec.get('visual_heatmap_14x14')
        if hm14 and len(hm14) == 14:
            ad_rel = (r.get('matched_ad_image') or '').replace('\\\\', '/')
            rv_rel = (r.get('primary_review_image') or '').replace('\\\\', '/')
            ad_p = os.path.join(MASK_DIR, ad_rel) if os.path.exists(os.path.join(MASK_DIR, ad_rel)) else os.path.join(IMG_DIR, ad_rel)
            rv_p = os.path.join(MASK_DIR, rv_rel) if os.path.exists(os.path.join(MASK_DIR, rv_rel)) else os.path.join(IMG_DIR, rv_rel)
            if os.path.exists(ad_p) and os.path.exists(rv_p):
                ad_pil = Image.open(ad_p).convert('RGB')
                rv_np = np.array(Image.open(rv_p).convert('RGB').resize((224, 224)))
                rv_blur = cv2.GaussianBlur(rv_np, (21, 21), 8.0)
                flat_hm = np.array(hm14, dtype=np.float32).reshape(-1)
                ord_x = np.argsort(-flat_hm)
                ord_r = rng.permutation(196)

                enc0 = encode_ad_review_pair(ad_s, rv_s)
                ad_t0 = tf_eval(ad_pil).unsqueeze(0).to(DEVICE)
                cd_t0 = torch.tensor(test_ds.color_deltas[idx], dtype=torch.float32, device=DEVICE).unsqueeze(0)
                cl_t0 = torch.tensor([float(r.get('review_img_clarity_score') or 150.0) / 500.0], dtype=torch.float32, device=DEVICE).clamp(0.0, 1.0)

                def _vis_curve(order_arr, mode='del'):
                    imgs = []
                    for fr in fracs:
                        n_p = int(round(float(fr) * 196))
                        canvas = rv_np.copy() if mode == 'del' else rv_blur.copy()
                        src_px = rv_blur if mode == 'del' else rv_np
                        for p_idx in order_arr[:n_p]:
                            gy, gx = divmod(int(p_idx), 14)
                            y0, x0 = gy * 16, gx * 16
                            canvas[y0:y0+16, x0:x0+16] = src_px[y0:y0+16, x0:x0+16]
                        imgs.append(tf_eval(Image.fromarray(canvas)))
                    rv_b = torch.stack(imgs, dim=0).to(DEVICE)
                    B = rv_b.shape[0]
                    out = model.forward_from_inputs(
                        enc0['input_ids'].to(DEVICE).expand(B, -1),
                        enc0['attention_mask'].to(DEVICE).expand(B, -1),
                        ad_t0.expand(B, -1, -1, -1),
                        rv_b,
                        cd_t0.expand(B, -1),
                        cl_t0.expand(B),
                    )
                    probs_v = torch.sigmoid(out['logit_vis'].float() / best_T).cpu().numpy()
                    return float(trapz_fn(probs_v, fracs))

                vis_del_x.append(_vis_curve(ord_x, 'del'))
                vis_del_r.append(_vis_curve(ord_r, 'del'))
                vis_ins_x.append(_vis_curve(ord_x, 'ins'))
                vis_ins_r.append(_vis_curve(ord_r, 'ins'))

    def _m(arr):
        return round(float(np.mean(arr)), 4) if arr else None

    return {
        'n_samples': len(txt_comp_x),
        'visual': {
            'xai_deletion_auc': _m(vis_del_x),
            'random_deletion_auc': _m(vis_del_r),
            'xai_insertion_auc': _m(vis_ins_x),
            'random_insertion_auc': _m(vis_ins_r),
        },
        'textual': {
            'xai_comp_20': _m(txt_comp_x),
            'random_comp_20': _m(txt_comp_r),
            'xai_suff_20': _m(txt_suff_x),
            'random_suff_20': _m(txt_suff_r),
        },
    }

xai_faithfulness = evaluate_xai_faithfulness(pos_idx, max_samples=40)
print("📐 KẾT QUẢ XAI FAITHFULNESS:", json.dumps(xai_faithfulness, ensure_ascii=False))

bundle = {
    'meta': {
        'model_name': 'Model 5 — PhoBERT-v2 MCR-SANCL-ViT (SegFormer + LAB Delta + Clause XAI)',
        'text_backbone': TEXT_MODEL_NAME,
        'calibration_temp': round(best_T, 3),
        'thresholds': {
            'overall': round(thr_ov, 3),
            'textual': round(thr_tx, 3),
            'visual': round(thr_vi, 3),
            'aspects': {ASPECTS[j]: round(thr_asp[j], 3) for j in range(len(ASPECTS))},
        },
        'metrics_test_gold': {
            'overall': m_ov,
            'textual': m_tx,
            'visual': m_vi,
            'aspect_micro_f1': asp_micro_f1,
        },
        'xai_faithfulness': xai_faithfulness,
    },
    'samples': export_samples,
}

out_json = os.path.join(RESULT_DIR, 'inconsistency_xai_demo_export.json')
with open(out_json, 'w', encoding='utf-8') as f:
    json.dump(bundle, f, ensure_ascii=False, allow_nan=False)

print(f"🎉 ĐÃ XUẤT XONG: {out_json} ({round(os.path.getsize(out_json)/1024, 1)} KB)")
print("👉 Tải file inconsistency_xai_demo_export.json về máy và bấm '📥 Nạp kết quả Colab (.json)' trên Web Demo!")
`),

  // ==================== CELL 7 ====================
  md([
    '## Ô 7 (Tùy chọn — Live Inference API): Mở Link API Miễn phí để Tab 3 Web Demo Gọi Thẳng Mô hình Thật!',
    '- Chạy ô này khi bạn muốn **gõ bình luận mới + tải 2 ảnh mới trực tiếp ở Tab 3 trên Web Demo** và để **PhoBERT-v2 MCR-SANCL-ViT trên GPU T4** suy luận + giải thích XAI thật ngay lập tức!',
    '- Dùng **Cloudflare Quick Tunnel** (miễn phí 100%, không cần đăng ký tài khoản hay token).',
    '- Copy đường link **`https://....trycloudflare.com`** hiện ra ở cuối ô rồi dán vào ô **🔗 Kết nối Live API** trong Tab 3 của Web Demo.',
  ]),
  code(`# ============================================================
# CELL 7: LIVE INFERENCE API SERVER (FASTAPI + CLOUDFLARE TUNNEL)
# ============================================================
!pip -q install fastapi uvicorn
if not os.path.exists('/usr/local/bin/cloudflared'):
    !wget -q https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 -O /usr/local/bin/cloudflared
    !chmod +x /usr/local/bin/cloudflared

import io, base64, threading
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import uvicorn

app = FastAPI(title="PhoBERT-v2 MCR-SANCL-ViT Live XAI API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

class PredictReq(BaseModel):
    ad_text: str = ""
    variant: str = ""
    review_text: str = ""
    ad_image_b64: str = ""
    rev_image_b64: str = ""

def decode_b64_pil(b64_str):
    if not b64_str:
        return None
    if ',' in b64_str:
        b64_str = b64_str.split(',', 1)[1]
    return Image.open(io.BytesIO(base64.b64decode(b64_str))).convert('RGB')

def quick_garment_mask_pil(img_pil):
    """Tách nền nhanh bằng GrabCut trung tâm cho ảnh mới tải lên ở Tab 3."""
    im = np.array(img_pil.resize((256, 256), Image.BILINEAR))
    try:
        gc_mask = np.zeros((256, 256), np.uint8)
        bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
        cv2.grabCut(im, gc_mask, (18, 18, 220, 220), bgd, fgd, 2, cv2.GC_INIT_WITH_RECT)
        mask = np.where((gc_mask == 1) | (gc_mask == 3), 1, 0).astype(np.uint8)
        if not (0.08 <= mask.mean() <= 0.92):
            mask = np.ones((256, 256), np.uint8)
    except Exception:
        mask = np.ones((256, 256), np.uint8)
    mask_dil = cv2.dilate(mask, np.ones((5, 5), np.uint8), iterations=1)
    masked_rgb = np.where(mask_dil[:, :, None] > 0, im, np.full_like(im, 128))
    return Image.fromarray(masked_rgb), mask_dil

@app.get("/health")
def health():
    return {
        "ok": True,
        "model_name": "Model 5 — PhoBERT-v2 MCR-SANCL-ViT (Live GPU T4)",
        "device": str(DEVICE),
        "threshold_overall": round(thr_ov, 3),
        "calibration_temp": round(best_T, 3),
    }

@app.post("/predict")
def predict_live(req: PredictReq):
    model.eval()
    ad_full = req.ad_text.strip()
    if req.variant.strip():
        ad_full = f"{ad_full}. Phân loại {req.variant.strip()}" if ad_full else f"Phân loại {req.variant.strip()}"
    rv_full = req.review_text.strip()

    ad_pil = decode_b64_pil(req.ad_image_b64)
    rv_pil = decode_b64_pil(req.rev_image_b64)
    has_imgs = (ad_pil is not None) and (rv_pil is not None)

    enc = encode_ad_review_pair(ad_full, rv_full)
    ids  = enc['input_ids'].to(DEVICE)
    mask = enc['attention_mask'].to(DEVICE)

    if has_imgs:
        ad_m_pil, ad_mask = quick_garment_mask_pil(ad_pil)
        rv_m_pil, rv_mask = quick_garment_mask_pil(rv_pil)
        m1_128 = cv2.resize(ad_mask, (128, 128), interpolation=cv2.INTER_NEAREST) > 0
        m2_128 = cv2.resize(rv_mask, (128, 128), interpolation=cv2.INTER_NEAREST) > 0
        c_delta = compute_lab_color_delta_from_pil(ad_m_pil, rv_m_pil, m1_128, m2_128)
        gray = cv2.cvtColor(np.array(rv_pil.resize((256, 256))), cv2.COLOR_RGB2GRAY)
        clarity = float(cv2.Laplacian(gray, cv2.CV_64F).var())
        clarity_norm = math.log1p(max(0.0, clarity)) / 8.0
        ad_t = tf_eval(ad_m_pil).unsqueeze(0).to(DEVICE)
        rv_t = tf_eval(rv_m_pil).unsqueeze(0).to(DEVICE)
    else:
        c_delta = np.zeros(8, dtype=np.float32)
        clarity_norm = 0.0
        ad_t = torch.zeros(1, 3, IMG_SIZE, IMG_SIZE, device=DEVICE)
        rv_t = torch.zeros(1, 3, IMG_SIZE, IMG_SIZE, device=DEVICE)

    cd_t = torch.tensor(c_delta, dtype=torch.float32, device=DEVICE).unsqueeze(0)
    cl_t = torch.tensor([clarity_norm], dtype=torch.float32, device=DEVICE)

    with torch.no_grad():
        o = model.forward_from_inputs(ids, mask, ad_t, rv_t, cd_t, cl_t)
        p_tx = float(torch.sigmoid(o['logit_txt'].float()).item())
        p_vi = float(torch.sigmoid(o['logit_vis'].float()).item()) if has_imgs else 0.0
        alpha = float(o['alpha_vis'].float().item()) if has_imgs else 0.0
        p_ov = float(torch.sigmoid(o['logit_ov'].float() / best_T).item()) if has_imgs else float(torch.sigmoid(o['logit_txt'].float() / best_T).item())
        p_asp_arr = torch.sigmoid(o['logit_asp'].float()).squeeze(0).cpu().numpy()

    p_asp = {ASPECTS[j]: round(float(p_asp_arr[j]), 4) for j in range(len(ASPECTS))}
    pred_asps = [ASPECTS[j] for j in range(len(ASPECTS)) if p_asp_arr[j] >= thr_asp[j]]

    ig = explain_dual_text_ig_from_strings(ad_full, rv_full, n_steps=12)
    cl = explain_review_clauses(ad_full, rv_full)
    hm14, hm7 = None, None
    if has_imgs:
        hm14, hm7 = explain_dense_visual_diff_from_pil(ad_m_pil, rv_m_pil, c_delta, ad_mask, rv_mask)

    return {
        "model_name": "PhoBERT-v2 MCR-SANCL-ViT (Live GPU T4)",
        "pred_label": int(p_ov >= thr_ov),
        "threshold_overall": round(thr_ov, 3),
        "prob_overall": round(p_ov, 4),
        "prob_textual": round(p_tx, 4),
        "prob_visual": round(p_vi, 4),
        "alpha_vis": round(alpha, 4),
        "prob_aspects": p_asp,
        "pred_aspects": pred_asps,
        "ad_xai_words": ig['ad_words'],
        "review_xai_words": ig['review_words'],
        "review_clause_xai": cl,
        "visual_heatmap_14x14": hm14,
        "visual_heatmap_7x7": hm7,
        "has_imgs": has_imgs,
    }

# Khởi động FastAPI nền + Cloudflare Tunnel
def _run_api():
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="warning")

threading.Thread(target=_run_api, daemon=True).start()
time.sleep(2)
print("🌐 Đang mở Cloudflare Quick Tunnel tới Live API (giữ ô này chạy khi test ở Tab 3)...")
proc = subprocess.Popen(
    ["/usr/local/bin/cloudflared", "tunnel", "--url", "http://127.0.0.1:8000"],
    stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True
)
public_url = None
for line in proc.stdout:
    m = re.search(r'https://[a-zA-Z0-9-]+\\.trycloudflare\\.com', line)
    if m and not public_url:
        public_url = m.group(0)
        print("\\n" + "="*68)
        print(f"🚀 LIVE API URL (Copy dán vào Tab 3 Web Demo): {public_url}")
        print("="*68 + "\\n")
        break
print("✅ Live API đang hoạt động! (Để nguyên ô này hoặc bấm nút Stop khi không dùng nữa)")
proc.wait()
`),
];

const nb = {
  nbformat: 4,
  nbformat_minor: 5,
  metadata: {
    kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
    language_info: { name: 'python', version: '3.11.0' },
    accelerator: 'GPU',
  },
  cells,
};

const outPath = path.join(ROOT_DIR, 'notebooks', '05_mcr_sancl_inconsistency_xai_colab.ipynb');
fs.writeFileSync(outPath, JSON.stringify(nb, null, 2), 'utf8');
console.log('Generated improved notebook:', outPath, '| cells:', cells.length);
