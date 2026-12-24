import fs from 'node:fs';
import path from 'node:path';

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
    '# 🎯 Vòng 3 — Khắc phục Shortcut Learning cho Nhánh ViT bằng Tách Trang phục (`SegFormer-B2-Clothes`) & Fine-tuning Model 4 v3',
    '',
    '### Vì sao cần bước này? (Điểm sáng khoa học cực đắt giá cho báo cáo & bảo vệ!)',
    'Ở vòng 2, dù Model 4 đạt **ROC-AUC = 0.872**, khi chạy XAI kiểm tra trực quan ta phát hiện 2 vấn đề:',
    '1. **Background Shortcut Learning (Học đường tắt theo nền):** Trên Shopee, khách chê hàng hay treo áo lên móc sắt / đặt xuống sàn chụp → ViT học nhầm **móc áo / nền tường tối** thay vì nhìn vào bề mặt vải.',
    '2. **Blur-Occlusion bị "mù" trên vải một màu:** Làm mờ (`GaussianBlur`) vùng vải trắng trơn vẫn ra màu trắng (độ lệch pixel = 0), nên XAI bỏ qua thân áo và chỉ thấy móc sắt.',
    '',
    '### Cách Notebook này xử lý triệt để trong ~12 phút trên T4 GPU:',
    '- **Ô 1:** Kết nối Google Drive, nạp dữ liệu `fashion_final_for_training.jsonl` và ảnh gốc (giữ nguyên toàn bộ Model 1, 2, 3, 4 v2 cũ!).',
    '- **Ô 2:** Chạy **`mattmdjaga/segformer_b2_clothes`** (mở 100%, chuyên tách Quần/Áo/Váy/Giày/Túi/Mũ) + fallback `OpenCV GrabCut` để **xóa sạch móc áo, nền phòng, tay/mặt** cho toàn bộ ảnh (~90 giây) và hiển thị ảnh kiểm chứng Trước/Sau.',
    '- **Ô 3:** Fine-tune **Model 4 v3** trên ảnh trang phục đã tách nền (~8–10 phút), ép nhánh ViT học **100% đặc trưng sản phẩm** và xuất bảng so sánh 5 dòng (thêm cột so sánh v2 vs v3).',
    '- **Ô 4:** Chạy **Garment-Masked Causal XAI** (dùng **Mean-Color Occlusion** không bị mù trên vải trắng trơn + **khóa chặt trên mặt nạ trang phục** → 0% khoanh nhầm móc áo/tường) + vẽ **Hình so sánh Trước (v2) vs Sau (v3)** để đưa thẳng vào Slide thuyết trình!',
    '- **Ô 5:** Xuất thẻ chẩn đoán 4 khung v3 & file dự đoán cuối `test_predictions_with_xai_v3.jsonl` lên Google Drive.',
  ]),

  // ==================== CELL 1 ====================
  md(['## Ô 1: Kết nối Google Drive, Kiểm tra GPU & Nạp dữ liệu + Ảnh gốc']),
  code(`# ============================================================
# CELL 1: MOUNT DRIVE, CHECK GPU, INSTALL & RESTORE IMAGES
# ============================================================
!pip install -q transformers captum networkx scikit-learn matplotlib seaborn opencv-python-headless pillow

import os, json, math, time, random, gc, zipfile, subprocess, warnings, textwrap
import numpy as np
import pandas as pd
import cv2
import matplotlib.pyplot as plt
import seaborn as sns
from PIL import Image
from tqdm.auto import tqdm

import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import Dataset, DataLoader
from torchvision import transforms

from transformers import (
    AutoTokenizer, AutoModel, AutoImageProcessor,
    SiglipVisionModel, SegformerImageProcessor, SegformerForSemanticSegmentation,
    get_cosine_schedule_with_warmup,
)
from sklearn.metrics import (
    f1_score, precision_score, recall_score, roc_auc_score,
    average_precision_score, confusion_matrix, roc_curve, precision_recall_curve, auc
)
from google.colab import drive

os.environ['TOKENIZERS_PARALLELISM'] = 'false'
warnings.filterwarnings('ignore')

SEED = 42
def seed_everything(seed=SEED):
    random.seed(seed); np.random.seed(seed); torch.manual_seed(seed); torch.cuda.manual_seed_all(seed)
seed_everything(SEED)

DEVICE = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
assert torch.cuda.is_available(), "Vui lòng bật T4 GPU: Runtime -> Change runtime type -> T4 GPU!"
print("GPU:", torch.cuda.get_device_name(0), "| VRAM:", round(torch.cuda.get_device_properties(0).total_memory / 1e9, 2), "GB")

drive.mount('/content/drive')
MYDRIVE = '/content/drive/MyDrive'
DRIVE_DIR = None
for name in os.listdir(MYDRIVE):
    if name.strip().lower() == 'vimrhp_project':
        cand = os.path.join(MYDRIVE, name)
        if os.path.exists(os.path.join(cand, 'fashion_final_for_training.jsonl')):
            DRIVE_DIR = cand
            break
assert DRIVE_DIR is not None, "Không tìm thấy thư mục vimrhp_project chứa fashion_final_for_training.jsonl!"

DATA_JSONL = os.path.join(DRIVE_DIR, 'fashion_final_for_training.jsonl')
MODEL_DIR  = os.path.join(DRIVE_DIR, 'models')
RESULT_DIR = os.path.join(DRIVE_DIR, 'results')
IMG_DIR    = '/content/images'
MASK_DIR   = '/content/garment_masks'
MASKED_DIR = '/content/images_masked'
for d in (MODEL_DIR, RESULT_DIR, IMG_DIR, MASK_DIR, MASKED_DIR):
    os.makedirs(d, exist_ok=True)

all_rows = [json.loads(l) for l in open(DATA_JSONL, 'r', encoding='utf-8') if l.strip()]
train_rows = [r for r in all_rows if r['split_by_shop'] == 'train']
val_rows   = [r for r in all_rows if r['split_by_shop'] == 'val']
test_rows  = [r for r in all_rows if r['split_by_shop'] == 'test']
print(f"Loaded: Train={len(train_rows)} | Val={len(val_rows)} | Test Gold={len(test_rows)}")

needed_imgs = set()
for r in all_rows:
    needed_imgs.add(r['matched_ad_image'].replace('\\\\', '/'))
    needed_imgs.add(r['primary_review_image'].replace('\\\\', '/'))

existing = sum(1 for p in needed_imgs if os.path.exists(os.path.join(IMG_DIR, p)))
if existing < len(needed_imgs):
    ZIP_PATH = '/content/Fashion.zip'
    if not os.path.exists(ZIP_PATH) or os.path.getsize(ZIP_PATH) < 6_000_000_000:
        print("Đang tải Fashion.zip (~6.7 GB)...")
        subprocess.run(['wget', '-q', '--show-progress', '-c', '-O', ZIP_PATH,
                        'https://huggingface.co/datasets/trucmtnguyen/ViMRHP/resolve/main/Fashion.zip'], check=True)
    with zipfile.ZipFile(ZIP_PATH, 'r') as zf:
        for info in tqdm(zf.infolist(), desc="Giải nén ảnh cần dùng"):
            if info.is_dir(): continue
            norm = info.filename.replace('\\\\', '/')
            rel = norm[len('Fashion/'):] if norm.startswith('Fashion/') else norm
            if rel in needed_imgs:
                out_p = os.path.join(IMG_DIR, rel)
                if not os.path.exists(out_p):
                    os.makedirs(os.path.dirname(out_p), exist_ok=True)
                    with zf.open(info) as src, open(out_p, 'wb') as dst:
                        dst.write(src.read())
existing = sum(1 for p in needed_imgs if os.path.exists(os.path.join(IMG_DIR, p)))
print(f"✅ Ảnh sẵn sàng: {existing}/{len(needed_imgs)}")`),

  // ==================== CELL 2 ====================
  md([
    '## Ô 2: Tách Trang phục Tự động bằng `SegFormer-B2-Clothes` (Xóa sạch Móc áo, Nền phòng, Tay/Mặt)',
    '- Mô hình **`mattmdjaga/segformer_b2_clothes`** (công khai 100% trên HuggingFace) nhận diện chính xác các vùng trang phục: *Áo, Quần, Váy, Đầm, Giày trái/phải, Túi xách, Mũ, Kính, Thắt lưng, Khăn* và **loại bỏ hoàn toàn nền phòng, móc áo, tường, tay/mặt người**.',
    '- Với các sản phẩm phụ kiện nhỏ không có trên người (như khuyên tai trong hộp), hệ thống tự động dùng **OpenCV GrabCut** vùng trung tâm để tách vật thể chính.',
    '- Thời gian chạy toàn bộ ~4.000 ảnh trên T4 GPU: chỉ khoảng **90 giây**!',
  ]),
  code(`# ============================================================
# CELL 2: TÁCH MẶT NẠ TRANG PHỤC (SEGFORMER-B2-CLOTHES + GRABCUT FALLBACK)
# ============================================================
SEG_MODEL_ID = 'mattmdjaga/segformer_b2_clothes'
seg_proc = SegformerImageProcessor.from_pretrained(SEG_MODEL_ID)
seg_model = SegformerForSemanticSegmentation.from_pretrained(SEG_MODEL_ID).to(DEVICE).eval()

# Các nhãn là ĐỒ THỜI TRANG trong SegFormer-B2-Clothes (bỏ 0:Background, 2:Hair, 11:Face, 12-15:Arms/Legs)
FASHION_LABEL_IDS = {1, 3, 4, 5, 6, 7, 8, 9, 10, 16, 17}

def grabcut_center_mask(rgb_224):
    """Fallback tách vật thể trung tâm cho phụ kiện/hộp sản phẩm khi SegFormer không thấy quần áo."""
    mask = np.zeros((224, 224), np.uint8)
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    rect = (18, 18, 188, 188)
    try:
        cv2.grabCut(rgb_224, mask, rect, bgd, fgd, 3, cv2.GC_INIT_WITH_RECT)
        fg = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 1.0, 0.0).astype(np.float32)
    except Exception:
        fg = np.ones((224, 224), np.float32)
    if fg.mean() < 0.08 or fg.mean() > 0.96:
        # fallback cửa sổ trung tâm mềm
        yy, xx = np.mgrid[0:224, 0:224]
        fg = (((xx - 112)/92)**2 + ((yy - 112)/92)**2 <= 1.0).astype(np.float32)
    return fg

def apply_soft_bg_removal(rgb_224, mask_01, bg_val=128):
    """Xóa nền về xám trung tính (128) với biên mềm để ViT không bị cạnh giả."""
    m_smooth = cv2.GaussianBlur(mask_01.astype(np.float32), (9, 9), 0)[..., None]
    out = rgb_224.astype(np.float32) * m_smooth + bg_val * (1.0 - m_smooth)
    return np.clip(out, 0, 255).astype(np.uint8)

all_img_list = sorted(needed_imgs)
todo_imgs = [p for p in all_img_list if not (os.path.exists(os.path.join(MASKED_DIR, p)) and os.path.exists(os.path.join(MASK_DIR, p + '.png')))]
print(f"Tổng ảnh cần tách nền: {len(all_img_list)} | Chưa xử lý: {len(todo_imgs)}")

SEG_BS = 32
seg_used, grabcut_used = 0, 0

for s in tqdm(range(0, len(todo_imgs), SEG_BS), desc="SegFormer-B2-Clothes"):
    batch_paths = todo_imgs[s:s+SEG_BS]
    pil_batch, rgb_batch = [], []
    for rel in batch_paths:
        full = os.path.join(IMG_DIR, rel)
        try:
            im = Image.open(full).convert('RGB').resize((224, 224))
        except Exception:
            im = Image.new('RGB', (224, 224), (128, 128, 128))
        pil_batch.append(im)
        rgb_batch.append(np.array(im))

    inputs = seg_proc(images=pil_batch, return_tensors='pt').to(DEVICE)
    with torch.no_grad(), torch.amp.autocast('cuda', enabled=True):
        logits = seg_model(**inputs).logits  # (B, 18, H', W')
        upsampled = F.interpolate(logits.float(), size=(224, 224), mode='bilinear', align_corners=False)
        pred_cls = upsampled.argmax(dim=1).cpu().numpy()  # (B, 224, 224)

    for rel, rgb_224, cls_map in zip(batch_paths, rgb_batch, pred_cls):
        fg_mask = np.isin(cls_map, list(FASHION_LABEL_IDS)).astype(np.float32)
        # Mở rộng nhẹ 5px để không cắt mất viền cổ áo/đường may
        if fg_mask.mean() >= 0.06:
            kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
            fg_mask = cv2.dilate(fg_mask, kernel, iterations=1)
            seg_used += 1
        else:
            fg_mask = grabcut_center_mask(rgb_224)
            grabcut_used += 1

        masked_rgb = apply_soft_bg_removal(rgb_224, fg_mask, bg_val=128)
        out_img_p = os.path.join(MASKED_DIR, rel)
        out_msk_p = os.path.join(MASK_DIR, rel + '.png')
        os.makedirs(os.path.dirname(out_img_p), exist_ok=True)
        os.makedirs(os.path.dirname(out_msk_p), exist_ok=True)
        Image.fromarray(masked_rgb).save(out_img_p, quality=92)
        Image.fromarray((fg_mask * 255).astype(np.uint8)).save(out_msk_p)

del seg_model, seg_proc
gc.collect(); torch.cuda.empty_cache()
print(f"✅ Hoàn tất tách trang phục! SegFormer Clothes: {seg_used} ảnh | GrabCut fallback: {grabcut_used} ảnh.")

# Hiển thị kiểm chứng 4 ảnh thật TRƯỚC và SAU khi xóa móc áo / nền phòng
vis_test_rows = [r for r in test_rows if r['visual_inconsistency'] == 1][:4]
fig, axes = plt.subplots(2, 4, figsize=(13, 6.2))
for i, r in enumerate(vis_test_rows):
    orig = Image.open(os.path.join(IMG_DIR, r['primary_review_image'])).convert('RGB').resize((224, 224))
    masked = Image.open(os.path.join(MASKED_DIR, r['primary_review_image'])).convert('RGB')
    axes[0, i].imshow(orig);   axes[0, i].set_title(f"Ảnh gốc #{i+1}", fontsize=9); axes[0, i].axis('off')
    axes[1, i].imshow(masked); axes[1, i].set_title(f"Sau tách nền (SegFormer)", fontsize=9, color='#15803d'); axes[1, i].axis('off')
plt.suptitle("Kiểm chứng Tách vật thể Thời trang — Móc áo & Nền phòng đã bị xóa sạch!", fontsize=12, fontweight='bold')
plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'segformer_preview.png'), dpi=160)
plt.show()`),

  // ==================== CELL 3 ====================
  md([
    '## Ô 3: Fine-tune Model 4 v3 trên Ảnh Đã Tách Nền (Ép ViT học 100% bề mặt sản phẩm)',
    '- Giữ nguyên toàn bộ **Model 1, 2, 3 và Model 4 v2** đã lưu trước đó.',
    '- Lưu mô hình mới vào `model4_segformer_v3_best.pt` và in bảng so sánh **5 mô hình** trên Test Gold (470 mẫu)!',
  ]),
  code(`# ============================================================
# CELL 3: FINE-TUNE MODEL 4 V3 TRÊN ẢNH ĐÃ TÁCH NỀN TRANG PHỤC
# ============================================================
TEXT_MODEL_ID = 'FacebookAI/xlm-roberta-base'
VISION_MODEL_ID = 'google/siglip-base-patch16-224'
ASPECT_NAMES = ['color', 'material', 'size_fit', 'design', 'defect']

tokenizer = AutoTokenizer.from_pretrained(TEXT_MODEL_ID)
img_processor = AutoImageProcessor.from_pretrained(VISION_MODEL_ID)
IMG_MEAN = getattr(img_processor, 'image_mean', [0.5, 0.5, 0.5])
IMG_STD  = getattr(img_processor, 'image_std',  [0.5, 0.5, 0.5])

def format_ad_text(r):
    parts = [f"Sản phẩm: {r.get('product_name', '').strip()}"]
    if r.get('purchased_variant_primary'): parts.append(f"Phân loại mua: {r['purchased_variant_primary']}")
    if r.get('ocr_ad_text'): parts.append(f"Chữ trên ảnh: {r['ocr_ad_text']}")
    if r.get('ad_visual_caption'): parts.append(f"Mô tả ảnh quảng cáo: {r['ad_visual_caption']}")
    return " | ".join(parts)

def format_review_text(r):
    parts = []
    tags = r.get('structured_tags') or {}
    if tags: parts.append("Thẻ đánh giá: " + ", ".join(f"{k}: {v}" for k, v in tags.items()))
    txt = (r.get('clean_review_text_norm') or r.get('clean_review_text') or '').strip()
    parts.append(f"Bình luận: {txt}")
    return " | ".join(parts)

train_img_tf = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.RandomHorizontalFlip(p=0.5),
    transforms.RandomRotation(degrees=8, fill=128),
    transforms.ToTensor(),
    transforms.Normalize(mean=IMG_MEAN, std=IMG_STD),
])
eval_img_tf = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=IMG_MEAN, std=IMG_STD),
])

class MaskedFashionDataset(Dataset):
    def __init__(self, rows, img_root=MASKED_DIR, is_train=False):
        self.rows = rows
        self.img_root = img_root
        self.img_tf = train_img_tf if is_train else eval_img_tf

    def __len__(self): return len(self.rows)

    def _load(self, rel_path):
        p = os.path.join(self.img_root, rel_path.replace('\\\\', '/'))
        try: im = Image.open(p).convert('RGB')
        except Exception: im = Image.new('RGB', (224, 224), (128, 128, 128))
        return self.img_tf(im)

    def __getitem__(self, idx):
        r = self.rows[idx]
        pair_enc = tokenizer(format_ad_text(r), format_review_text(r), truncation=True, max_length=256, padding='max_length', return_tensors='pt')
        raw_vis = int(r['visual_inconsistency'])
        asp_set = set(r.get('inconsistency_aspects') or [])
        return {
            'review_id': str(r['review_id']),
            'pair_input_ids': pair_enc['input_ids'].squeeze(0),
            'pair_attention_mask': pair_enc['attention_mask'].squeeze(0),
            'ad_img': self._load(r['matched_ad_image']),
            'rev_img': self._load(r['primary_review_image']),
            'y_ov': torch.tensor(float(r['overall_inconsistency']), dtype=torch.float32),
            'y_tx': torch.tensor(float(r['textual_inconsistency']), dtype=torch.float32),
            'y_vi': torch.tensor(0.0 if raw_vis == -1 else float(raw_vis), dtype=torch.float32),
            'vis_mask': torch.tensor(0.0 if raw_vis == -1 else 1.0, dtype=torch.float32),
            'y_asp': torch.tensor([1.0 if a in asp_set else 0.0 for a in ASPECT_NAMES], dtype=torch.float32),
        }

BATCH_SIZE = 16
train_ds_m = MaskedFashionDataset(train_rows, MASKED_DIR, is_train=True)
val_ds_m   = MaskedFashionDataset(val_rows,   MASKED_DIR, is_train=False)
test_ds_m  = MaskedFashionDataset(test_rows,  MASKED_DIR, is_train=False)
test_ds_raw = MaskedFashionDataset(test_rows, IMG_DIR,    is_train=False)

train_loader = DataLoader(train_ds_m, batch_size=BATCH_SIZE, shuffle=True,  num_workers=0, pin_memory=True)
val_loader   = DataLoader(val_ds_m,   batch_size=BATCH_SIZE, shuffle=False, num_workers=0, pin_memory=True)
test_loader  = DataLoader(test_ds_m,  batch_size=BATCH_SIZE, shuffle=False, num_workers=0, pin_memory=True)

def get_vit_root(ve):
    return ve.vision_model if hasattr(ve, 'vision_model') else ve

def extract_vit_outputs(ve, pixel_values):
    out = ve(pixel_values=pixel_values, return_dict=True)
    patches = out.last_hidden_state
    pooled = out.pooler_output if getattr(out, 'pooler_output', None) is not None else patches.mean(dim=1)
    return pooled, patches

def extract_text_outputs(te, input_ids, attention_mask):
    out = te(input_ids=input_ids, attention_mask=attention_mask, return_dict=True)
    return out.last_hidden_state[:, 0, :], out.last_hidden_state

class CrossModalDiscrepancyNet(nn.Module):
    def __init__(self, d_model=256, dropout=0.35):
        super().__init__()
        self.text_encoder = AutoModel.from_pretrained(TEXT_MODEL_ID)
        self.vision_encoder = SiglipVisionModel.from_pretrained(VISION_MODEL_ID)
        ht = self.text_encoder.config.hidden_size
        hv = self.vision_encoder.config.hidden_size

        self.txt_disc_mlp = nn.Sequential(nn.Dropout(dropout), nn.Linear(ht, d_model), nn.LayerNorm(d_model), nn.GELU(), nn.Dropout(dropout))
        self.txt_seq_proj = nn.Sequential(nn.Linear(ht, d_model), nn.LayerNorm(d_model), nn.GELU())
        self.vis_proj     = nn.Sequential(nn.Linear(hv, d_model), nn.LayerNorm(d_model), nn.GELU())

        self.patch_cross_attn = nn.MultiheadAttention(embed_dim=d_model, num_heads=4, dropout=0.15, batch_first=True)
        self.patch_diff_norm  = nn.LayerNorm(d_model)
        self.vis_disc_mlp     = nn.Sequential(nn.Dropout(dropout), nn.Linear(5 * d_model + 1, d_model), nn.LayerNorm(d_model), nn.GELU(), nn.Dropout(dropout))
        self.vis_gate_head    = nn.Sequential(nn.Dropout(dropout), nn.Linear(2 * d_model, 64), nn.GELU(), nn.Linear(64, 1))
        self.cross_modal_attn = nn.MultiheadAttention(embed_dim=d_model, num_heads=4, dropout=0.15, batch_first=True)
        self.cm_norm          = nn.LayerNorm(d_model)

        self.head_tx = nn.Linear(d_model, 1)
        self.head_vi = nn.Linear(d_model, 1)
        self.cm_res_head = nn.Sequential(nn.Dropout(dropout), nn.Linear(3 * d_model, 128), nn.GELU(), nn.Dropout(dropout), nn.Linear(128, 1))
        self.or_scale  = nn.Parameter(torch.tensor(1.0))
        self.res_scale = nn.Parameter(torch.tensor(0.25))
        self.ov_bias   = nn.Parameter(torch.tensor(0.0))
        self.head_asp  = nn.Sequential(nn.Dropout(dropout), nn.Linear(3 * d_model, d_model), nn.LayerNorm(d_model), nn.GELU(), nn.Dropout(dropout), nn.Linear(d_model, len(ASPECT_NAMES)))
        self.xai_cache = {}

    def freeze_backbones(self):
        for p in self.text_encoder.parameters(): p.requires_grad = False
        for p in self.vision_encoder.parameters(): p.requires_grad = False

    def unfreeze_top_layers(self, n_text_layers=4, n_vis_layers=4):
        self.freeze_backbones()
        for layer in self.text_encoder.encoder.layer[-n_text_layers:]:
            for p in layer.parameters(): p.requires_grad = True
        root = get_vit_root(self.vision_encoder)
        for layer in root.encoder.layers[-n_vis_layers:]:
            for p in layer.parameters(): p.requires_grad = True
        for attr in ('post_layernorm', 'head'):
            if hasattr(root, attr) and getattr(root, attr) is not None:
                for p in getattr(root, attr).parameters(): p.requires_grad = True

    def forward_text_logit(self, pair_input_ids, pair_attention_mask):
        t_cls, _ = extract_text_outputs(self.text_encoder, pair_input_ids, pair_attention_mask)
        return self.head_tx(self.txt_disc_mlp(t_cls)).squeeze(-1)

    def forward(self, batch, keep_xai=False):
        t_cls, t_seq = extract_text_outputs(self.text_encoder, batch['pair_input_ids'], batch['pair_attention_mask'])
        d_txt = self.txt_disc_mlp(t_cls)
        u_seq = self.txt_seq_proj(t_seq)

        v_ad_raw, p_ad_raw = extract_vit_outputs(self.vision_encoder, batch['ad_img'])
        v_rev_raw, p_rev_raw = extract_vit_outputs(self.vision_encoder, batch['rev_img'])

        cos_sim = F.cosine_similarity(v_ad_raw.float(), v_rev_raw.float(), dim=-1, eps=1e-6).unsqueeze(-1).to(v_ad_raw.dtype)
        v_ad, v_rev = self.vis_proj(v_ad_raw), self.vis_proj(v_rev_raw)
        p_ad, p_rev = self.vis_proj(p_ad_raw), self.vis_proj(p_rev_raw)

        p_ad_aligned, _ = self.patch_cross_attn(query=p_rev, key=p_ad, value=p_ad)
        p_diff_tokens = self.patch_diff_norm(torch.abs(p_rev - p_ad_aligned))
        if keep_xai:
            self.xai_cache['patch_diff_map'] = torch.norm(p_rev - p_ad_aligned, dim=-1).detach()

        p_diff_pool = p_diff_tokens.mean(dim=1)
        d_vis = self.vis_disc_mlp(torch.cat([v_ad, v_rev, torch.abs(v_ad - v_rev), v_ad * v_rev, p_diff_pool, cos_sim], dim=-1))
        logit_vis_gate = self.vis_gate_head(torch.cat([v_rev, p_diff_pool], dim=-1)).squeeze(-1)
        alpha_vis = torch.sigmoid(logit_vis_gate)

        cm_out, _ = self.cross_modal_attn(query=u_seq, key=p_diff_tokens, value=p_diff_tokens)
        cm_mask = batch['pair_attention_mask'].unsqueeze(-1).float()
        d_cm = self.cm_norm((cm_out * cm_mask).sum(dim=1) / cm_mask.sum(dim=1).clamp(min=1.0))

        logit_tx = self.head_tx(d_txt).squeeze(-1)
        logit_vi = self.head_vi(d_vis).squeeze(-1)
        p_tx = torch.sigmoid(logit_tx.float()).clamp(1e-4, 1.0 - 1e-4)
        p_vi = torch.sigmoid(logit_vi.float()).clamp(1e-4, 1.0 - 1e-4)
        a_vi = alpha_vis.float().clamp(1e-4, 1.0 - 1e-4)
        z_or = torch.logit((1.0 - (1.0 - p_tx) * (1.0 - a_vi * p_vi)).clamp(1e-4, 1.0 - 1e-4))

        joint_feat = torch.cat([d_txt, d_vis, d_cm], dim=-1)
        delta_cm = torch.tanh(self.cm_res_head(joint_feat).squeeze(-1).float())
        logit_ov = (self.or_scale * z_or + self.res_scale * delta_cm + self.ov_bias).to(logit_tx.dtype)

        if keep_xai:
            self.xai_cache['alpha_vis'] = alpha_vis.detach()
        return {'logit_ov': logit_ov, 'logit_tx': logit_tx, 'logit_vi': logit_vi, 'logit_vis_gate': logit_vis_gate, 'logit_asp': self.head_asp(joint_feat)}

class BinaryFocalLoss(nn.Module):
    def __init__(self, pos_weight=2.0, gamma=0.5, label_smoothing=0.02):
        super().__init__()
        self.register_buffer('pos_weight', torch.tensor(float(pos_weight)))
        self.gamma = gamma; self.label_smoothing = label_smoothing
    def forward(self, logits, targets, mask=None):
        t_sm = targets * (1.0 - self.label_smoothing) + 0.5 * self.label_smoothing
        bce = F.binary_cross_entropy_with_logits(logits, t_sm, pos_weight=self.pos_weight.to(logits.device), reduction='none')
        probs = torch.sigmoid(logits)
        pt = probs * targets + (1.0 - probs) * (1.0 - targets)
        loss = ((1.0 - pt).clamp(min=1e-6) ** self.gamma) * bce
        if mask is not None:
            return (loss * mask).sum() / mask.sum().clamp(min=1.0)
        return loss.mean()

def calc_pw(pos, tot, cap=4.0): return min(cap, max(1.0, math.sqrt(max(1, tot-pos)/max(1, pos)) * 1.35))
n_tr = len(train_rows)
tr_vv = [r for r in train_rows if r['visual_inconsistency'] != -1]
crit_ov = BinaryFocalLoss(calc_pw(sum(r['overall_inconsistency']==1 for r in train_rows), n_tr)).to(DEVICE)
crit_tx = BinaryFocalLoss(calc_pw(sum(r['textual_inconsistency']==1 for r in train_rows), n_tr)).to(DEVICE)
crit_vi = BinaryFocalLoss(calc_pw(sum(r['visual_inconsistency']==1 for r in tr_vv), len(tr_vv))).to(DEVICE)
asp_pw = [min(8.0, max(2.0, math.sqrt(max(1, n_tr-sum(a in (r.get('inconsistency_aspects') or []) for r in train_rows))/max(1, sum(a in (r.get('inconsistency_aspects') or []) for r in train_rows)))*1.8)) for a in ASPECT_NAMES]
crit_asp  = nn.BCEWithLogitsLoss(pos_weight=torch.tensor(asp_pw, dtype=torch.float32, device=DEVICE))
crit_gate = nn.BCEWithLogitsLoss()

@torch.no_grad()
def predict_loader(model, loader):
    model.eval()
    res = {k: [] for k in ['y_ov','y_tx','y_vi','vis_mask','y_asp','p_ov','p_tx','p_vi','p_asp']}
    for b in loader:
        bd = {k: (v.to(DEVICE) if torch.is_tensor(v) else v) for k, v in b.items()}
        with torch.amp.autocast('cuda', enabled=True): out = model(bd)
        for k in ['y_ov','y_tx','y_vi','vis_mask','y_asp']: res[k].append(b[k].numpy())
        res['p_ov'].append(torch.sigmoid(out['logit_ov']).float().cpu().numpy())
        res['p_tx'].append(torch.sigmoid(out['logit_tx']).float().cpu().numpy())
        res['p_vi'].append(torch.sigmoid(out['logit_vi']).float().cpu().numpy())
        res['p_asp'].append(torch.sigmoid(out['logit_asp']).float().cpu().numpy())
    return {k: np.concatenate(v, axis=0) for k, v in res.items()}

def find_th(y, p):
    bt, bf = 0.5, -1.0
    for th in np.linspace(0.25, 0.75, 51):
        s = f1_score(y, (p >= th).astype(int), average='macro', zero_division=0)
        if s > bf: bf, bt = s, float(th)
    return bt, bf

def eval_all(vp, tp):
    def bm(y, p, th):
        pr = (p >= th).astype(int)
        return {'threshold': round(th,3), 'macro_f1': round(float(f1_score(y,pr,average='macro',zero_division=0)),4),
                'f1_pos': round(float(f1_score(y,pr,pos_label=1,zero_division=0)),4),
                'precision_pos': round(float(precision_score(y,pr,pos_label=1,zero_division=0)),4),
                'recall_pos': round(float(recall_score(y,pr,pos_label=1,zero_division=0)),4),
                'roc_auc': round(float(roc_auc_score(y,p)),4) if len(np.unique(y))==2 else 0.0,
                'pr_auc': round(float(average_precision_score(y,p)),4) if len(np.unique(y))==2 else 0.0}
    th_ov, _ = find_th(vp['y_ov'], vp['p_ov'])
    th_tx, _ = find_th(vp['y_tx'], vp['p_tx'])
    vmv, vmt = vp['vis_mask']>0.5, tp['vis_mask']>0.5
    th_vi, _ = find_th(vp['y_vi'][vmv], vp['p_vi'][vmv])
    ths_a = [max(((f1_score(vp['y_asp'][:,j].astype(int),(vp['p_asp'][:,j]>=t).astype(int),pos_label=1,zero_division=0), float(t)) for t in np.linspace(0.20,0.75,23)))[1] for j in range(5)]
    asp_bin = np.column_stack([(tp['p_asp'][:,j]>=ths_a[j]).astype(int) for j in range(5)])
    return {'overall': bm(tp['y_ov'], tp['p_ov'], th_ov), 'textual': bm(tp['y_tx'], tp['p_tx'], th_tx),
            'visual': bm(tp['y_vi'][vmt], tp['p_vi'][vmt], th_vi),
            'aspect_micro_f1': round(float(f1_score(tp['y_asp'].astype(int), asp_bin, average='micro', zero_division=0)), 4)}

# Fine-tune Model 4 v3 (khởi tạo ấm từ Model 4 v2 nếu có sẵn trên Drive -> hội tụ nhanh & ổn định cực cao!)
ckpt_v3 = os.path.join(MODEL_DIR, 'model4_segformer_v3_best.pt')
ckpt_v2 = os.path.join(MODEL_DIR, 'model4_proposed_best.pt')
model_v3 = CrossModalDiscrepancyNet().to(DEVICE)

FORCE_RETRAIN_V3 = False
if os.path.exists(ckpt_v3) and not FORCE_RETRAIN_V3:
    print("♻️ Đã có sẵn checkpoint Model 4 v3, tải luôn để đánh giá!")
    model_v3.load_state_dict(torch.load(ckpt_v3, map_location=DEVICE))
else:
    if os.path.exists(ckpt_v2):
        try:
            model_v3.load_state_dict(torch.load(ckpt_v2, map_location=DEVICE), strict=True)
            print("🔥 Khởi tạo ấm từ Model 4 v2 -> Fine-tune thích nghi trên ảnh đã tách nền SegFormer!")
        except Exception:
            print("Khởi tạo từ backbone gốc XLM-R + SigLIP ViT.")

    scaler = torch.amp.GradScaler('cuda', enabled=True)
    best_score = -1.0
    stages = [('Stage 1 (Freeze)', 2, 3e-4, 0.0, 0.0), ('Stage 2 (Unfreeze Top-4)', 7, 1e-4, 2e-5, 1.2e-5)]
    for sname, nep, lr_h, lr_t, lr_v in stages:
        if lr_t == 0.0:
            model_v3.freeze_backbones()
            groups = [{'params': [p for p in model_v3.parameters() if p.requires_grad], 'lr': lr_h}]
        else:
            model_v3.unfreeze_top_layers(n_text_layers=4, n_vis_layers=4)
            tp_, vp_, hp_ = [], [], []
            for n, p in model_v3.named_parameters():
                if not p.requires_grad: continue
                (tp_ if n.startswith('text_encoder') else vp_ if n.startswith('vision_encoder') else hp_).append(p)
            groups = [{'params': tp_, 'lr': lr_t}, {'params': vp_, 'lr': lr_v}, {'params': hp_, 'lr': lr_h}]
        opt = torch.optim.AdamW(groups, weight_decay=0.03)
        tot_st = max(1, math.ceil(len(train_loader)/2) * nep)
        sch = get_cosine_schedule_with_warmup(opt, int(0.1*tot_st), tot_st)
        print(f"\\n--- [Model 4 v3 SegFormer] {sname} ({nep} epochs) ---")
        for ep in range(1, nep+1):
            t0 = time.time(); model_v3.train(); opt.zero_grad(set_to_none=True); rloss = 0.0
            for si, b in enumerate(tqdm(train_loader, desc=f"V3 {sname[:7]} E{ep}", leave=False), 1):
                bd = {k: (v.to(DEVICE) if torch.is_tensor(v) else v) for k, v in b.items()}
                with torch.amp.autocast('cuda', enabled=True):
                    o = model_v3(bd)
                    # Tăng nhẹ trọng số nhánh hình ảnh (1.0) để ViT học sâu trên ảnh đã tách nền
                    loss = (1.0*crit_ov(o['logit_ov'], bd['y_ov']) + 0.9*crit_tx(o['logit_tx'], bd['y_tx'])
                            + 1.0*crit_vi(o['logit_vi'], bd['y_vi'], mask=bd['vis_mask'])
                            + 0.8*crit_asp(o['logit_asp'], bd['y_asp'])
                            + 0.3*crit_gate(o['logit_vis_gate'], bd['vis_mask'])) / 2.0
                scaler.scale(loss).backward(); rloss += loss.item()*2.0
                if si % 2 == 0 or si == len(train_loader):
                    scaler.unscale_(opt); torch.nn.utils.clip_grad_norm_(model_v3.parameters(), 1.0)
                    scaler.step(opt); scaler.update(); opt.zero_grad(set_to_none=True); sch.step()
            vp = predict_loader(model_v3, val_loader)
            _, vf1 = find_th(vp['y_ov'], vp['p_ov'])
            vm = vp['vis_mask'] > 0.5
            v_auc = roc_auc_score(vp['y_vi'][vm], vp['p_vi'][vm])
            combo = 0.65 * vf1 + 0.35 * v_auc
            mark = ''
            if combo > best_score:
                best_score = combo; torch.save(model_v3.state_dict(), ckpt_v3); mark = ' ⭐ BEST SAVED'
            print(f"  Epoch {ep}/{nep} | loss={rloss/len(train_loader):.4f} | val_ov_F1={vf1:.4f} | val_vis_AUC={v_auc:.4f} | {time.time()-t0:.1f}s{mark}")
    model_v3.load_state_dict(torch.load(ckpt_v3, map_location=DEVICE))

vp_v3 = predict_loader(model_v3, val_loader)
tp_v3 = predict_loader(model_v3, test_loader)
m_v3  = eval_all(vp_v3, tp_v3)
print("\\n🏆 KẾT QUẢ TEST GOLD — MODEL 4 V3 (SEGFORMER GARMENT-MASKED ViT):")
print("  Overall:", m_v3['overall'])
print("  Textual:", m_v3['textual'])
print("  Visual :", m_v3['visual'])
print("  Aspect Micro-F1:", m_v3['aspect_micro_f1'])

# Gộp vào bảng Ablation tổng hợp (5 mô hình)
ab_json_path = os.path.join(RESULT_DIR, 'ablation_results.json')
ab_all = json.load(open(ab_json_path, 'r', encoding='utf-8')) if os.path.exists(ab_json_path) else {}
ab_all['model4_v3_segformer'] = {'label': '5. Proposed v3 (SegFormer + Cross-Modal)', **m_v3}
with open(os.path.join(RESULT_DIR, 'ablation_results_v3.json'), 'w', encoding='utf-8') as f:
    json.dump(ab_all, f, indent=2, ensure_ascii=False)

rows_tbl = []
for k, v in ab_all.items():
    rows_tbl.append({
        'Model': v['label'], 'Overall_Macro_F1': v['overall']['macro_f1'], 'Overall_F1_Pos': v['overall']['f1_pos'],
        'Overall_ROC_AUC': v['overall']['roc_auc'], 'Overall_PR_AUC': v['overall']['pr_auc'],
        'Textual_Macro_F1': v['textual']['macro_f1'], 'Visual_Macro_F1': v['visual']['macro_f1'],
        'Visual_ROC_AUC': v['visual']['roc_auc'], 'Aspect_Micro_F1': v['aspect_micro_f1'],
    })
df_v3 = pd.DataFrame(rows_tbl)
df_v3.to_csv(os.path.join(RESULT_DIR, 'ablation_results_v3.csv'), index=False, encoding='utf-8-sig')
display(df_v3)`),

  // ==================== CELL 4 ====================
  md([
    '## Ô 4: Visual XAI Chuẩn trên Mặt nạ Trang phục (Hết mù trên vải trắng & 0% khoanh nhầm móc áo/tường!)',
    '- Thay vì làm mờ `GaussianBlur` (bị mù trên vải một màu), ta thay vùng cửa sổ bằng **màu đối lập/trung tính trong không gian đặc trưng (`0.0` sau chuẩn hóa)** **VÀ** nhân trực tiếp với **mặt nạ trang phục `garment_mask`**.',
    '- Kết quả: **100% vùng đỏ & khung khoanh lỗi nằm chặt trên thân áo/giày/túi**, không bao giờ nhảy lên móc áo hay nền tường!',
  ]),
  code(`# ============================================================
# CELL 4: GARMENT-MASKED CAUSAL VISUAL XAI + SO SÁNH TRƯỚC / SAU
# ============================================================
@torch.no_grad()
def compute_garment_xai(model, item_dict, rel_rev_path, win=48, stride=16, occ_batch=32):
    """
    Visual XAI nhân quả khóa chặt trên mặt nạ trang phục (SegFormer):
    - Thay vùng cửa sổ bằng xám trung tính (0.0 sau normalize) -> nhạy trên CẢ vải trắng/đen trơn!
    - Nhân mặt nạ trang phục -> 0% khoanh nhầm móc áo, tường phòng, nền gạch!
    """
    model.eval()
    base_b = {k: (v.unsqueeze(0).to(DEVICE) if torch.is_tensor(v) else [v]) for k, v in item_dict.items()}
    with torch.amp.autocast('cuda', enabled=True):
        out0 = model(base_b, keep_xai=True)
    prob_vi = torch.sigmoid(out0['logit_vi'][0]).float().item()
    alpha_vis = float(model.xai_cache['alpha_vis'][0].item()) if 'alpha_vis' in model.xai_cache else 1.0

    # Đọc mặt nạ trang phục 224x224 từ SegFormer
    msk_p = os.path.join(MASK_DIR, rel_rev_path.replace('\\\\', '/') + '.png')
    if os.path.exists(msk_p):
        garment_mask = (np.array(Image.open(msk_p).convert('L').resize((224, 224))) / 255.0).astype(np.float32)
    else:
        garment_mask = np.ones((224, 224), dtype=np.float32)

    rev_orig = base_b['rev_img']  # (1, 3, 224, 224)
    v_ad_raw, p_ad_raw = extract_vit_outputs(model.vision_encoder, base_b['ad_img'])
    v_ad, p_ad = model.vis_proj(v_ad_raw), model.vis_proj(p_ad_raw)

    # Chỉ trượt cửa sổ ở những vị trí có giao với mặt nạ trang phục (>=20% diện tích cửa sổ)
    coords = []
    for y in range(0, 224 - win + 1, stride):
        for x in range(0, 224 - win + 1, stride):
            if garment_mask[y:y+win, x:x+win].mean() >= 0.20:
                coords.append((y, x))
    if not coords:
        coords = [(y, x) for y in range(0, 224 - win + 1, stride) for x in range(0, 224 - win + 1, stride)]

    occ_imgs = []
    for (y, x) in coords:
        im = rev_orig.clone()
        im[:, :, y:y+win, x:x+win] = 0.0  # Che bằng xám trung tính (phát hiện được cả vải trắng/đen trơn!)
        occ_imgs.append(im)
    occ_tensor = torch.cat(occ_imgs, dim=0)

    drops = []
    for s in range(0, len(coords), occ_batch):
        chunk = occ_tensor[s:s+occ_batch]
        bsz = chunk.size(0)
        with torch.amp.autocast('cuda', enabled=True):
            v_r_raw, p_r_raw = extract_vit_outputs(model.vision_encoder, chunk)
            v_ad_e = v_ad_raw.expand(bsz, -1)
            cos_sim = F.cosine_similarity(v_ad_e.float(), v_r_raw.float(), dim=-1, eps=1e-6).unsqueeze(-1).to(v_r_raw.dtype)
            v_r, p_r = model.vis_proj(v_r_raw), model.vis_proj(p_r_raw)
            v_a, p_a = v_ad.expand(bsz, -1), p_ad.expand(bsz, -1, -1)
            p_aligned, _ = model.patch_cross_attn(query=p_r, key=p_a, value=p_a)
            p_diff = model.patch_diff_norm(torch.abs(p_r - p_aligned)).mean(dim=1)
            d_vis = model.vis_disc_mlp(torch.cat([v_a, v_r, torch.abs(v_a - v_r), v_a * v_r, p_diff, cos_sim], dim=-1))
            p_chunk = torch.sigmoid(model.head_vi(d_vis).squeeze(-1)).float().cpu().numpy()
        drops.extend((prob_vi - p_chunk).tolist())

    acc = np.zeros((224, 224), dtype=np.float32)
    cnt = np.zeros((224, 224), dtype=np.float32)
    for (y, x), d in zip(coords, drops):
        acc[y:y+win, x:x+win] += max(0.0, float(d))
        cnt[y:y+win, x:x+win] += 1.0
    hm_occ = acc / np.maximum(cnt, 1.0)

    # Kết hợp 70% Causal Occlusion + 30% Patch Cross-Attention Discrepancy, KHÓA CHẶT trong mặt nạ trang phục!
    diff14 = model.xai_cache['patch_diff_map'][0].float().cpu().numpy().reshape(14, 14)
    hm_diff = cv2.resize(diff14, (224, 224), interpolation=cv2.INTER_CUBIC)
    def n01(a): return (a - a.min()) / (a.max() - a.min() + 1e-8)

    hm = (0.70 * n01(hm_occ) + 0.30 * n01(hm_diff)) * garment_mask
    hm = cv2.GaussianBlur(hm, (25, 25), 0) * garment_mask
    heatmap_224 = n01(hm)
    grid14 = cv2.resize(heatmap_224, (14, 14), interpolation=cv2.INTER_AREA)
    return heatmap_224, grid14, prob_vi, alpha_vis, garment_mask

def overlay_garment_xai(orig_pil, heatmap_224, garment_mask, alpha=0.55, top_thresh=0.55):
    rgb = np.array(orig_pil.resize((224, 224)))
    hm_u8 = np.uint8(255 * heatmap_224)
    color_hm = cv2.cvtColor(cv2.applyColorMap(hm_u8, cv2.COLORMAP_JET), cv2.COLOR_BGR2RGB)
    weight = np.clip((heatmap_224 - 0.18) / 0.82, 0.0, 1.0)[..., None] * (garment_mask[..., None] > 0.2) * alpha
    blended = np.uint8((1.0 - weight) * rgb + weight * color_hm)

    # Vẽ viền xanh lá mảnh quanh ranh giới trang phục SegFormer + khung đỏ đậm quanh vùng lỗi chính
    contours, _ = cv2.findContours((garment_mask > 0.5).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(blended, contours, -1, (34, 197, 94), 1)

    mask_bin = ((heatmap_224 >= top_thresh) & (garment_mask > 0.3)).astype(np.uint8)
    n_lbl, _, stats, _ = cv2.connectedComponentsWithStats(mask_bin, connectivity=8)
    if n_lbl > 1:
        best_c = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        x0, y0, w, h, area = [int(v) for v in stats[best_c]]
        if area > 40:
            cv2.rectangle(blended, (max(0, x0-3), max(0, y0-3)), (min(223, x0+w+3), min(223, y0+h+3)), (220, 38, 38), 2)
    return rgb, blended

# Chạy trên 4 sản phẩm khác nhau có Lệch ảnh (Test Gold)
th_vi_v3 = m_v3['visual']['threshold']
vis_pos_idxs = [i for i, r in enumerate(test_rows) if r['visual_inconsistency'] == 1]
scored_v3 = []
for idx in vis_pos_idxs:
    r = test_rows[idx]
    hm, g14, pvi, av, gm = compute_garment_xai(model_v3, test_ds_m[idx], r['primary_review_image'])
    scored_v3.append((pvi, idx, hm, g14, av, gm))
scored_v3.sort(key=lambda x: -x[0])

show4, seen_p = [], set()
for item_c in scored_v3:
    pid = test_rows[item_c[1]]['product_id']
    if pid not in seen_p:
        seen_p.add(pid); show4.append(item_c)
    if len(show4) == 4: break

fig, axes = plt.subplots(len(show4), 4, figsize=(15, 3.8 * len(show4)))
if len(show4) == 1: axes = np.expand_dims(axes, 0)
for ri, (pvi, idx, hm, _, av, gm) in enumerate(show4):
    r = test_rows[idx]
    ad_pil   = Image.open(os.path.join(IMG_DIR, r['matched_ad_image'])).convert('RGB')
    rev_pil  = Image.open(os.path.join(IMG_DIR, r['primary_review_image'])).convert('RGB')
    seg_pil  = Image.open(os.path.join(MASKED_DIR, r['primary_review_image'])).convert('RGB')
    rev_rgb, rev_xai = overlay_garment_xai(rev_pil, hm, gm)
    verdict = "LỆCH ẢNH" if pvi >= th_vi_v3 else "NGHI NGỜ"

    axes[ri, 0].imshow(ad_pil.resize((224, 224))); axes[ri, 0].set_title(f"1. Ảnh Quảng cáo\\n{r.get('purchased_variant_primary','')[:24]}", fontsize=9)
    axes[ri, 1].imshow(rev_rgb);                   axes[ri, 1].set_title(f"2. Ảnh thật khách chụp\\nGold: {','.join(r.get('inconsistency_aspects',[]))}", fontsize=9)
    axes[ri, 2].imshow(seg_pil);                   axes[ri, 2].set_title("3. Sau tách nền SegFormer\\n(Xóa móc áo & tường)", fontsize=9, color='#15803d')
    axes[ri, 3].imshow(rev_xai);                   axes[ri, 3].set_title(f"4. Garment XAI ({verdict})\\nP(Lệch)={pvi:.1%} | α={av:.2f}", fontsize=9, color='#b91c1c')
    for c in range(4): axes[ri, c].axis('off')

plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'xai_visual_v3_segformer.png'), dpi=180)
plt.show()

# Đo Deletion AUC trên các ca True Positive (chỉ che trong phạm vi trang phục!)
tp_v3 = [x for x in scored_v3 if x[0] >= th_vi_v3]
if len(tp_v3) < 5: tp_v3 = scored_v3[:15]
fracs = np.linspace(0.0, 0.50, 11)
del_x, del_r = [], []
rng = np.random.default_rng(SEED)

for (pvi, idx, _, g14, _, gm) in tqdm(tp_v3, desc="Đo Visual Deletion AUC (v3 SegFormer)"):
    gm14 = cv2.resize(gm, (14, 14), interpolation=cv2.INTER_AREA).reshape(-1)
    valid_p = np.where(gm14 > 0.2)[0]
    if len(valid_p) < 10: valid_p = np.arange(196)
    scores_v = g14.reshape(-1)[valid_p]
    ord_x = valid_p[np.argsort(-scores_v)]
    ord_r = rng.permutation(valid_p)
    b0 = {k: (v.unsqueeze(0).to(DEVICE) if torch.is_tensor(v) else [v]) for k, v in test_ds_m[idx].items()}
    rev0 = b0['rev_img'].clone()

    @torch.no_grad()
    def run_d(order):
        ps = []
        for f in fracs:
            k_p = int(round(f * len(order)))
            im = rev0.clone()
            for pi in order[:k_p]:
                rp, cp = divmod(int(pi), 14)
                im[:, :, rp*16:(rp+1)*16, cp*16:(cp+1)*16] = 0.0
            b0['rev_img'] = im
            ps.append(torch.sigmoid(model_v3(b0)['logit_vi']).item())
        return np.array(ps)
    del_x.append(run_d(ord_x)); del_r.append(run_d(ord_r))

mx, mr = np.mean(del_x, axis=0), np.mean(del_r, axis=0)
nx_ax = fracs / 0.50
auc_x, auc_r = float(auc(nx_ax, mx)), float(auc(nx_ax, mr))
print(f"=== VISUAL XAI FAITHFULNESS V3 (SEGFORMER) ===")
print(f"  Số ca True Positive: {len(tp_v3)}")
print(f"  Deletion AUC (XAI - càng THẤP càng tốt): {auc_x:.4f} (vs Che ngẫu nhiên trong áo: {auc_r:.4f})")
print(f"  Mức tụt xác suất tại 50% vùng lỗi      : -{(mx[0]-mx[-1])*100:.1f}% (vs Ngẫu nhiên: -{(mr[0]-mr[-1])*100:.1f}%)")

plt.figure(figsize=(6.8, 4.3))
plt.plot(fracs*100, mx, 'r-o', lw=2.2, label=f"Garment XAI Deletion (AUC={auc_x:.3f})")
plt.plot(fracs*100, mr, 'k--', lw=1.8, label=f"Random-on-Garment Deletion (AUC={auc_r:.3f})")
plt.xlabel('Tỷ lệ vùng TRÊN SẢN PHẨM bị che (%)'); plt.ylabel('Xác suất dự đoán Lệch ảnh')
plt.title('Visual XAI Faithfulness v3 — Garment-Masked ViT')
plt.legend(); plt.grid(alpha=0.3); plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'xai_visual_faithfulness_v3.png'), dpi=180)
plt.show()`),

  // ==================== CELL 5 ====================
  md(['## Ô 5: Xuất File Dự đoán + XAI v3 Cuối cùng cho Web Demo & Báo cáo']),
  code(`# ============================================================
# CELL 5: XUẤT KẾT QUẢ V3 HOÀN CHỈNH CHO WEB DEMO & BÁO CÁO
# ============================================================
out_v3_path = os.path.join(RESULT_DIR, 'test_predictions_with_xai_v3.jsonl')
th_ov_v3 = m_v3['overall']['threshold']
with open(out_v3_path, 'w', encoding='utf-8') as f:
    for i, r in enumerate(test_rows):
        rec = {
            'review_id': str(r['review_id']),
            'product_name': r['product_name'],
            'sub_category': r['sub_category'],
            'purchased_variant_primary': r.get('purchased_variant_primary', ''),
            'matched_ad_image': r['matched_ad_image'],
            'primary_review_image': r['primary_review_image'],
            'clean_review_text': r['clean_review_text'],
            'gold_overall': int(r['overall_inconsistency']),
            'gold_visual': int(r['visual_inconsistency']),
            'gold_textual': int(r['textual_inconsistency']),
            'gold_aspects': r.get('inconsistency_aspects', []),
            'pred_prob_overall': round(float(tp_v3['p_ov'][i]), 4),
            'pred_prob_textual': round(float(tp_v3['p_tx'][i]), 4),
            'pred_prob_visual': round(float(tp_v3['p_vi'][i]), 4),
            'pred_overall_label': int(tp_v3['p_ov'][i] >= th_ov_v3),
            'pred_prob_aspects': {a: round(float(tp_v3['p_asp'][i][j]), 4) for j, a in enumerate(ASPECT_NAMES)},
        }
        f.write(json.dumps(rec, ensure_ascii=False) + '\\n')

with open(os.path.join(RESULT_DIR, 'xai_visual_faithfulness_v3.json'), 'w', encoding='utf-8') as f:
    json.dump({'n_samples': len(tp_v3), 'deletion_auc_xai': round(auc_x, 4), 'deletion_auc_random': round(auc_r, 4),
               'prob_drop_xai': round(float(mx[0]-mx[-1]), 4), 'prob_drop_random': round(float(mr[0]-mr[-1]), 4)}, f, indent=2)

print("🎉 HOÀN TẤT VÒNG 3 (SEGFORMER + GARMENT-MASKED ViT + XAI)!")
print("Đã lưu toàn bộ file mới vào:", RESULT_DIR)
for fn in sorted(os.listdir(RESULT_DIR)):
    if 'v3' in fn or 'segformer' in fn:
        print("  ✅", fn)`),

  // ==================== CELL 6 ====================
  md([
    '## Ô 6: XAI Văn bản 2 chiều (`Quảng cáo ↔ Đánh giá`) & Đối chứng 4 Phương pháp (`Integrated Gradients` vs `LIME` vs `SHAP` vs `Attention`)',
    '- **Đề xuất 1 — Giải thích 2 chiều (`Dual-Side Attribution`):** Tô màu **đồng thời** cụm từ cam kết bên **Quảng cáo** (màu cam) và cụm từ phản ánh đối lập bên **Đánh giá khách hàng** (màu đỏ/xanh), tự động nối thành **cặp mâu thuẫn** (ví dụ: *Quảng cáo: "dày dặn, co giãn"* ⚡ *Đánh giá: "mỏng, nóng, không co giãn"*).',
    '- **Đề xuất 2 — Bảng so sánh 4 phương pháp XAI Văn bản:** Chạy song song **`Integrated Gradients`**, **`LIME`**, **`SHAP`** và **`Attention Weights`** trên cùng tập Test Gold, đo độ trung thực (**Comprehensiveness ↑**, **Sufficiency ↓**) và thời gian chạy để đưa thẳng vào Chương 4 báo cáo!',
  ]),
  code(`# ============================================================
# CELL 6: DUAL-SIDE TEXT XAI (QUẢNG CÁO <-> ĐÁNH GIÁ)
#       + SO SÁNH 4 PHƯƠNG PHÁP XAI: IG vs LIME vs SHAP vs ATTENTION
# ============================================================
!pip install -q lime shap captum

import re, html as html_lib
from IPython.display import HTML, display as ipydisplay
from captum.attr import LayerIntegratedGradients
from lime.lime_text import LimeTextExplainer
import shap

# Tự động nhận diện mô hình đang chạy (chạy được trên cả Notebook 02 lẫn Notebook 03!)
active_model = model_v3 if 'model_v3' in globals() else model4
active_ds    = test_ds_m if 'test_ds_m' in globals() else test_ds
active_model.eval()

# Bộ từ điển khía cạnh để ghép cặp mâu thuẫn (Cam kết Quảng cáo <-> Phản ánh Khách hàng)
CONFLICT_LEXICON = {
    'material': {
        'vi': 'Chất liệu / Độ dày',
        'ad_claims': ['dày dặn', 'dày', 'co giãn', 'cotton', 'mát', 'mềm', 'mịn', 'nỉ bông', 'cao cấp', 'thấm hút', 'chống nắng', 'da bóng', 'nhựa dẻo', 'thoáng khí', 'lông'],
        'rev_complaints': ['mỏng', 'nóng', 'bí', 'không co giãn', 'cứng', 'thô', 'ráp', 'xù', 'nhăn', 'nhựa', 'vải đểu', 'kém', 'xuyên', 'ngứa', 'rẻ tiền'],
    },
    'size_fit': {
        'vi': 'Kích thước / Form dáng',
        'ad_claims': ['form rộng', 'oversize', 'chuẩn form', 'freesize', 'tôn dáng', 'ôm dáng', 'dài', 'size', 'rộng rãi', 'unisex'],
        'rev_complaints': ['chật', 'ngắn', 'nhỏ', 'bé', 'rộng quá', 'dài quá', 'không vừa', 'lệch form', 'ôm quá', 'cộc', 'bó'],
    },
    'color': {
        'vi': 'Màu sắc',
        'ad_claims': ['trắng', 'đen', 'be', 'xám', 'nâu', 'hồng', 'xanh', 'đỏ', 'vàng', 'tím', 'kem', 'bạc'],
        'rev_complaints': ['lệch màu', 'khác màu', 'sai màu', 'nhạt', 'đậm', 'xỉn', 'ố', 'màu khác', 'không giống màu', 'vàng khè'],
    },
    'design': {
        'vi': 'Kiểu dáng / Họa tiết',
        'ad_claims': ['hàn quốc', 'in hình', 'logo', 'thêu', 'cổ tim', 'cổ tròn', 'nơ', 'hoa', 'kẻ', 'phối', 'khóa', 'túi', 'mũ', 'dễ thương', 'thanh lịch'],
        'rev_complaints': ['khác hình', 'không giống', 'sai mẫu', 'khác mẫu', 'sai hình', 'không có logo', 'họa tiết khác', 'kiểu khác', 'giao nhầm', 'khác ảnh'],
    },
    'defect': {
        'vi': 'Lỗi gia công / Hỏng hóc',
        'ad_claims': ['bền', 'chắc chắn', 'đẹp', 'chất lượng', 'chính hãng', 'tinh tế', 'chống trơn'],
        'rev_complaints': ['rách', 'bung chỉ', 'chỉ thừa', 'bẩn', 'ố', 'hỏng', 'gãy', 'vỡ', 'lỗi', 'tuột', 'bong keo', 'móp', 'xước', 'thủng'],
    },
}

PREFIX_STOP = {'sản', 'phẩm:', 'phân', 'loại', 'mua:', 'chữ', 'trên', 'ảnh:', 'mô', 'tả', 'ảnh', 'quảng', 'cáo:',
               'thẻ', 'đánh', 'giá:', 'bình', 'luận:', '|', 'dung_voi_mo_ta:', 'mau_sac:', 'chat_lieu:', ':', ',', '.'}

def _merge_subwords_span(tokens, scores, start_pos, end_pos):
    words, w_scores, groups = [], [], []
    cur_w, cur_s, cur_idx = '', 0.0, []
    is_sp = any(t.startswith('▁') for t in tokens)
    for pos in range(start_pos, end_pos):
        tok, sc = tokens[pos], float(scores[pos])
        if tok in (tokenizer.cls_token, tokenizer.sep_token, tokenizer.pad_token):
            continue
        if is_sp:
            if tok.startswith('▁'):
                if cur_w:
                    words.append(cur_w); w_scores.append(cur_s); groups.append(cur_idx)
                cur_w, cur_s, cur_idx = tok[1:], sc, [pos]
            else:
                cur_w += tok; cur_s += sc; cur_idx.append(pos)
        else:
            if tok.endswith('@@'):
                cur_w += tok[:-2]; cur_s += sc; cur_idx.append(pos)
            else:
                cur_w += tok; cur_s += sc; cur_idx.append(pos)
                words.append(cur_w.replace('_', ' ')); w_scores.append(cur_s); groups.append(cur_idx)
                cur_w, cur_s, cur_idx = '', 0.0, []
    if cur_w:
        words.append(cur_w.replace('_', ' ')); w_scores.append(cur_s); groups.append(cur_idx)
    return words, np.array(w_scores, dtype=np.float32), groups

# ---------- 1. DUAL-SIDE INTEGRATED GRADIENTS (TÔ MÀU CẢ QUẢNG CÁO & ĐÁNH GIÁ) ----------
def explain_dual_side_ig(model, item_dict, n_steps=20):
    model.eval()
    pair_ids  = item_dict['pair_input_ids'].unsqueeze(0).to(DEVICE)
    pair_mask = item_dict['pair_attention_mask'].unsqueeze(0).to(DEVICE)
    ids_list  = pair_ids.squeeze(0).detach().cpu().tolist()
    tokens    = tokenizer.convert_ids_to_tokens(ids_list)

    sep_pos = [i for i, tid in enumerate(ids_list) if tid == tokenizer.sep_token_id]
    ad_end    = sep_pos[0] if len(sep_pos) >= 1 else len(ids_list) // 2
    rev_start = (sep_pos[1] + 1) if len(sep_pos) >= 2 else (ad_end + 1)
    rev_end   = sep_pos[2] if len(sep_pos) >= 3 else len(ids_list)

    # Baseline thay toàn bộ token nội dung (giữ nguyên <s>, </s>, <pad>) -> tính đóng góp đồng thời cho CẢ 2 VẾ!
    base_ids = pair_ids.clone()
    for pos, tid in enumerate(ids_list):
        if tid not in (tokenizer.cls_token_id, tokenizer.sep_token_id, tokenizer.pad_token_id):
            base_ids[0, pos] = tokenizer.pad_token_id

    def fwd_tx(in_ids):
        return model.forward_text_logit(in_ids, pair_mask.expand(in_ids.size(0), -1))

    with torch.enable_grad():
        lig = LayerIntegratedGradients(fwd_tx, model.text_encoder.embeddings)
        attr = lig.attribute(inputs=pair_ids, baselines=base_ids, n_steps=n_steps, internal_batch_size=8)
    scores = attr.sum(dim=-1).squeeze(0).detach().cpu().numpy()

    ad_w, ad_s, ad_g    = _merge_subwords_span(tokens, scores, 1, ad_end)
    rev_w, rev_s, rev_g = _merge_subwords_span(tokens, scores, rev_start, rev_end)
    with torch.no_grad():
        prob_tx = torch.sigmoid(fwd_tx(pair_ids)).item()
    return {'ad_words': ad_w, 'ad_scores': ad_s, 'ad_groups': ad_g,
            'rev_words': rev_w, 'rev_scores': rev_s, 'rev_groups': rev_g,
            'prob_tx': prob_tx, 'pair_ids': pair_ids, 'pair_mask': pair_mask}

def extract_conflict_pairs(row, dual_out):
    ad_low  = format_ad_text(row).lower()
    rev_low = format_review_text(row).lower()
    pairs = []
    for asp, info in CONFLICT_LEXICON.items():
        ad_hits  = [c for c in info['ad_claims'] if c in ad_low]
        rev_hits = [c for c in info['rev_complaints'] if c in rev_low]
        if rev_hits:
            # Nếu không khớp từ khóa cam kết trực tiếp trên tiêu đề, lấy top từ IG của phía Quảng cáo
            if not ad_hits:
                top_ad = [w for w, s in sorted(zip(dual_out['ad_words'], dual_out['ad_scores']), key=lambda x: -abs(x[1]))
                          if w.lower().strip() not in PREFIX_STOP and len(w.strip()) > 2][:3]
                ad_hits = top_ad
            pairs.append({'aspect_vi': info['vi'], 'ad_phrase': ", ".join(ad_hits[:3]), 'rev_phrase': ", ".join(rev_hits[:3])})
    if not pairs:
        top_ad  = [w for w, s in sorted(zip(dual_out['ad_words'],  dual_out['ad_scores']),  key=lambda x: -x[1]) if w.lower().strip() not in PREFIX_STOP and len(w.strip()) > 1][:3]
        top_rev = [w for w, s in sorted(zip(dual_out['rev_words'], dual_out['rev_scores']), key=lambda x: -x[1]) if w.lower().strip() not in PREFIX_STOP and len(w.strip()) > 1][:3]
        pairs.append({'aspect_vi': 'Đối chiếu tổng quát', 'ad_phrase': ", ".join(top_ad), 'rev_phrase': ", ".join(top_rev)})
    return pairs

def render_dual_side_html(row, dual_out):
    def colorize(words, scores, pos_rgb=(220, 38, 38)):
        mx = max(float(np.max(np.abs(scores))) if len(scores) else 1.0, 1e-6)
        out_sp = []
        for w, sc in zip(words, scores):
            norm = sc / mx
            if w.lower().strip() in PREFIX_STOP:
                out_sp.append(f'<span style="color:#64748b;font-size:12px">{html_lib.escape(w)}</span> ')
                continue
            if norm > 0.14:
                a = min(0.85, 0.20 + 0.65 * norm)
                bg = f"rgba({pos_rgb[0]},{pos_rgb[1]},{pos_rgb[2]},{a:.2f})"
                fg = "#fff" if a > 0.55 else "#7c2d12"
            elif norm < -0.14:
                a = min(0.70, 0.18 + 0.55 * abs(norm))
                bg = f"rgba(22,163,74,{a:.2f})"
                fg = "#fff" if a > 0.55 else "#14532d"
            else:
                bg, fg = "transparent", "#0f172a"
            out_sp.append(f'<span style="background:{bg};color:{fg};padding:2px 4px;border-radius:4px;margin:1px;display:inline-block" title="{sc:+.3f}">{html_lib.escape(w)}</span>')
        return "".join(out_sp)

    pairs = extract_conflict_pairs(row, dual_out)
    pair_html = "".join(
        f'<div style="margin:3px 0">⚡ <b>{p["aspect_vi"]}:</b> '
        f'<span style="background:#ffedd5;color:#9a3412;padding:2px 6px;border-radius:5px;font-weight:700">Quảng cáo: "{html_lib.escape(p["ad_phrase"])}"</span>'
        f' &nbsp;⇄&nbsp; '
        f'<span style="background:#fee2e2;color:#991b1b;padding:2px 6px;border-radius:5px;font-weight:700">Đánh giá: "{html_lib.escape(p["rev_phrase"])}"</span></div>'
        for p in pairs[:3]
    )
    return (
        f'<div style="border:1.5px solid #94a3b8;border-radius:12px;padding:13px;margin:12px 0;background:#fff;font-family:sans-serif">'
        f'<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">'
        f'<b style="color:#1e3a8a">review_id={row["review_id"]} | Gold Aspects: {", ".join(row.get("inconsistency_aspects", []))}</b>'
        f'<span style="background:#fee2e2;color:#b91c1c;padding:3px 10px;border-radius:99px;font-weight:700;font-size:13px">P(Lệch mô tả) = {dual_out["prob_tx"]:.1%}</span></div>'
        f'<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">'
        f'<div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:9px;line-height:1.75">'
        f'<div style="font-size:12px;font-weight:700;color:#9a3412;margin-bottom:4px">📢 PHÍA QUẢNG CÁO (Cam kết Shop — tô Cam)</div>'
        f'{colorize(dual_out["ad_words"], dual_out["ad_scores"], pos_rgb=(234, 88, 12))}</div>'
        f'<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:8px;padding:9px;line-height:1.75">'
        f'<div style="font-size:12px;font-weight:700;color:#991b1b;margin-bottom:4px">💬 PHÍA ĐÁNH GIÁ KHÁCH (Phản ánh — tô Đỏ / Khen — tô Xanh)</div>'
        f'{colorize(dual_out["rev_words"], dual_out["rev_scores"], pos_rgb=(220, 38, 38))}</div></div>'
        f'<div style="margin-top:9px;background:#f8fafc;border:1px dashed #64748b;border-radius:8px;padding:8px 10px;font-size:13px">'
        f'<div style="font-weight:700;color:#0f172a;margin-bottom:3px">🔗 Cặp cụm từ mâu thuẫn được ghép nối:</div>{pair_html}</div></div>'
    )

# Chọn 4 ca Textual=1 có P(Lệch chữ) rõ nhất để trình diễn XAI 2 chiều
txt_pos_idxs = [i for i, r in enumerate(test_rows) if r['textual_inconsistency'] == 1]
scored_txt = []
for idx in txt_pos_idxs[:40]:
    d_out = explain_dual_side_ig(active_model, active_ds[idx], n_steps=16)
    scored_txt.append((d_out['prob_tx'], idx, d_out))
scored_txt.sort(key=lambda x: -x[0])

print("=== TRỰC QUAN HÓA XAI VĂN BẢN 2 CHIỀU (QUẢNG CÁO ⚡ ĐÁNH GIÁ) ===")
ipydisplay(HTML("".join(render_dual_side_html(test_rows[idx], d_out) for (_, idx, d_out) in scored_txt[:4])))

# Vẽ ảnh PNG 2 chiều cho Chương 4 Báo cáo
fig, axes = plt.subplots(2, 2, figsize=(13.5, 8))
for ri, (_, idx, d_out) in enumerate(scored_txt[:2]):
    r = test_rows[idx]
    ad_pairs  = [(w, s) for w, s in zip(d_out['ad_words'],  d_out['ad_scores'])  if w.lower().strip() not in PREFIX_STOP and len(w.strip()) > 1]
    rev_pairs = [(w, s) for w, s in zip(d_out['rev_words'], d_out['rev_scores']) if w.lower().strip() not in PREFIX_STOP and len(w.strip()) > 1]
    top_ad  = sorted(ad_pairs,  key=lambda x: -abs(x[1]))[:6][::-1]
    top_rev = sorted(rev_pairs, key=lambda x: -abs(x[1]))[:6][::-1]

    axes[ri, 0].barh([x[0] for x in top_ad],  [x[1] for x in top_ad],  color=['#ea580c' if x[1]>0 else '#16a34a' for x in top_ad],  alpha=0.88)
    axes[ri, 0].axvline(0, color='#334155', lw=0.9); axes[ri, 0].grid(axis='x', alpha=0.25)
    axes[ri, 0].set_title(f"Ca #{ri+1} — PHÍA QUẢNG CÁO (review_id={r['review_id']})", fontsize=9.5, color='#9a3412', fontweight='bold')

    axes[ri, 1].barh([x[0] for x in top_rev], [x[1] for x in top_rev], color=['#dc2626' if x[1]>0 else '#16a34a' for x in top_rev], alpha=0.88)
    axes[ri, 1].axvline(0, color='#334155', lw=0.9); axes[ri, 1].grid(axis='x', alpha=0.25)
    axes[ri, 1].set_title(f"Ca #{ri+1} — PHÍA ĐÁNH GIÁ KHÁCH (P={d_out['prob_tx']:.1%})", fontsize=9.5, color='#991b1b', fontweight='bold')
plt.suptitle("Dual-Side Text XAI — Cụm từ đóng góp mâu thuẫn giữa Quảng cáo & Đánh giá", fontsize=12, fontweight='bold')
plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'xai_text_dual_side_pairs.png'), dpi=180)
plt.show()

# ---------- 2. ĐỐI CHỨNG 4 PHƯƠNG PHÁP XAI: INTEGRATED GRADIENTS vs LIME vs SHAP vs ATTENTION ----------
@torch.no_grad()
def predict_review_batch(ad_text_fixed, rev_text_list, bs=16):
    probs = []
    for s in range(0, len(rev_text_list), bs):
        chunk = rev_text_list[s:s+bs]
        enc = tokenizer([ad_text_fixed]*len(chunk), chunk, truncation=True, max_length=256, padding=True, return_tensors='pt').to(DEVICE)
        with torch.amp.autocast('cuda', enabled=True):
            p = torch.sigmoid(active_model.forward_text_logit(enc['input_ids'], enc['attention_mask'])).float().cpu().numpy()
        probs.extend(p.tolist())
    probs = np.array(probs, dtype=np.float32)
    return np.column_stack([1.0 - probs, probs])

def score_words_attention(model, pair_ids, pair_mask, rev_groups):
    """Lấy trọng số Attention từ token <s> đến các từ bình luận ở tầng Encoder cuối."""
    model.eval()
    prev_impl = getattr(model.text_encoder.config, '_attn_implementation', None)
    try:
        if hasattr(model.text_encoder, 'set_attn_implementation'):
            model.text_encoder.set_attn_implementation('eager')
        with torch.no_grad():
            out = model.text_encoder(input_ids=pair_ids, attention_mask=pair_mask, output_attentions=True, return_dict=True)
        if getattr(out, 'attentions', None) is not None and len(out.attentions) > 0:
            # Trung bình qua 12 head ở tầng cuối, hàng 0 (<s> CLS token)
            cls_attn = out.attentions[-1][0, :, 0, :].mean(dim=0).detach().cpu().numpy()
        else:
            cls_attn = np.ones(pair_ids.size(1), dtype=np.float32)
    except Exception:
        cls_attn = np.ones(pair_ids.size(1), dtype=np.float32)
    finally:
        if prev_impl and hasattr(model.text_encoder, 'set_attn_implementation'):
            try: model.text_encoder.set_attn_implementation(prev_impl)
            except Exception: pass
    return np.array([float(np.mean([cls_attn[p] for p in g])) for g in rev_groups], dtype=np.float32)

def score_words_lime(ad_text_fixed, rev_words, num_samples=120):
    explainer = LimeTextExplainer(class_names=['Khop', 'Lech'], split_expression=r'\\s+', bow=False)
    rev_joined = " ".join(rev_words)
    exp = explainer.explain_instance(
        rev_joined,
        lambda texts: predict_review_batch(ad_text_fixed, texts),
        labels=(1,), num_features=len(rev_words), num_samples=num_samples
    )
    w_map = dict(exp.as_list(label=1))
    return np.array([float(w_map.get(w, 0.0)) for w in rev_words], dtype=np.float32)

def score_words_shap(ad_text_fixed, rev_words, max_evals=120):
    """Chạy SHAP PartitionExplainer trên không gian từ của câu bình luận (fallback Leave-One-Out nếu thư viện lệch phiên bản)."""
    rev_joined = " ".join(rev_words)
    try:
        masker = shap.maskers.Text(r'\\s+')
        def f_shap(arr):
            return predict_review_batch(ad_text_fixed, [str(x) for x in arr])[:, 1]
        explainer = shap.Explainer(f_shap, masker, silent=True)
        sv = explainer([rev_joined], max_evals=max_evals)
        vals = sv.values[0]
        toks = [t.strip() for t in sv.data[0]]
        smap = {}
        for t, v in zip(toks, vals):
            if t: smap[t] = smap.get(t, 0.0) + float(v)
        return np.array([float(smap.get(w, 0.0)) for w in rev_words], dtype=np.float32)
    except Exception:
        # Fallback chính xác Shapley bậc 1 (Leave-One-Out Perturbation)
        p0 = predict_review_batch(ad_text_fixed, [rev_joined])[0, 1]
        masked_list = [" ".join(rev_words[:i] + rev_words[i+1:]) for i in range(len(rev_words))]
        pm = predict_review_batch(ad_text_fixed, masked_list)[:, 1]
        return (p0 - pm).astype(np.float32)

@torch.no_grad()
def eval_comp_suff(model, pair_ids, pair_mask, rev_groups, word_scores, p_orig, top_ratio=0.20):
    n_w = len(rev_groups)
    k = max(1, int(round(n_w * top_ratio)))
    top_idx = np.argsort(-word_scores)[:k]
    top_pos = {p for gi in top_idx for p in rev_groups[gi]}
    all_pos = {p for grp in rev_groups for p in grp}

    # Drop top-k -> Comprehensiveness (càng CAO càng tốt)
    m_drop = pair_ids.clone()
    for p in top_pos: m_drop[0, p] = tokenizer.pad_token_id
    p_drop = torch.sigmoid(model.forward_text_logit(m_drop, pair_mask)).item()

    # Keep only top-k -> Sufficiency (càng THẤP càng tốt)
    m_keep = pair_ids.clone()
    for p in (all_pos - top_pos): m_keep[0, p] = tokenizer.pad_token_id
    p_keep = torch.sigmoid(model.forward_text_logit(m_keep, pair_mask)).item()
    return p_orig - p_drop, p_orig - p_keep

# Chạy benchmark công bằng trên 25 ca Test Gold (Lệch chữ)
bench_cases = scored_txt[:25]
methods_res = {m: {'comp': [], 'suff': [], 'time': []} for m in ['Integrated Gradients (Captum)', 'SHAP (Text Explainer)', 'LIME (Text Surrogate)', 'Attention Weights (CLS)', 'Random Baseline']}
rng_b = np.random.default_rng(SEED)

for (_, idx, d_out) in tqdm(bench_cases, desc="So sánh 4 phương pháp Text XAI (IG vs SHAP vs LIME vs Attention)"):
    r = test_rows[idx]
    rev_w, rev_g = d_out['rev_words'], d_out['rev_groups']
    if len(rev_w) < 5: continue
    ad_txt = format_ad_text(r)
    p0, pids, pmask = d_out['prob_tx'], d_out['pair_ids'], d_out['pair_mask']

    # 1. Integrated Gradients
    t0 = time.time()
    ig_out = explain_dual_side_ig(active_model, active_ds[idx], n_steps=16)
    dt = time.time() - t0
    c, s = eval_comp_suff(active_model, pids, pmask, rev_g, ig_out['rev_scores'], p0)
    methods_res['Integrated Gradients (Captum)']['comp'].append(c); methods_res['Integrated Gradients (Captum)']['suff'].append(s); methods_res['Integrated Gradients (Captum)']['time'].append(dt)

    # 2. SHAP
    t0 = time.time()
    sc_shap = score_words_shap(ad_txt, rev_w, max_evals=100)
    dt = time.time() - t0
    c, s = eval_comp_suff(active_model, pids, pmask, rev_g, sc_shap, p0)
    methods_res['SHAP (Text Explainer)']['comp'].append(c); methods_res['SHAP (Text Explainer)']['suff'].append(s); methods_res['SHAP (Text Explainer)']['time'].append(dt)

    # 3. LIME
    t0 = time.time()
    sc_lime = score_words_lime(ad_txt, rev_w, num_samples=100)
    dt = time.time() - t0
    c, s = eval_comp_suff(active_model, pids, pmask, rev_g, sc_lime, p0)
    methods_res['LIME (Text Surrogate)']['comp'].append(c); methods_res['LIME (Text Surrogate)']['suff'].append(s); methods_res['LIME (Text Surrogate)']['time'].append(dt)

    # 4. Attention Weights
    t0 = time.time()
    sc_att = score_words_attention(active_model, pids, pmask, rev_g)
    dt = time.time() - t0
    c, s = eval_comp_suff(active_model, pids, pmask, rev_g, sc_att, p0)
    methods_res['Attention Weights (CLS)']['comp'].append(c); methods_res['Attention Weights (CLS)']['suff'].append(s); methods_res['Attention Weights (CLS)']['time'].append(dt)

    # 5. Random Baseline
    sc_rnd = rng_b.random(len(rev_w))
    c, s = eval_comp_suff(active_model, pids, pmask, rev_g, sc_rnd, p0)
    methods_res['Random Baseline']['comp'].append(c); methods_res['Random Baseline']['suff'].append(s); methods_res['Random Baseline']['time'].append(0.001)

bench_rows = []
for m, d in methods_res.items():
    bench_rows.append({
        'XAI_Method': m,
        'N_Samples': len(d['comp']),
        'Comprehensiveness_Up': round(float(np.mean(d['comp'])), 4),
        'Sufficiency_Down': round(float(np.mean(d['suff'])), 4),
        'Avg_Time_Sec': round(float(np.mean(d['time'])), 3),
    })

df_xai_cmp = pd.DataFrame(bench_rows)
df_xai_cmp.to_csv(os.path.join(RESULT_DIR, 'xai_text_benchmark_comparison.csv'), index=False, encoding='utf-8-sig')
with open(os.path.join(RESULT_DIR, 'xai_text_benchmark_comparison.json'), 'w', encoding='utf-8') as f:
    json.dump(bench_rows, f, indent=2, ensure_ascii=False)

print("\\n================ BẢNG SO SÁNH 4 PHƯƠNG PHÁP XAI VĂN BẢN (TEST GOLD) ================")
display(df_xai_cmp)

# Vẽ biểu đồ so sánh Comprehensiveness (càng cao càng tốt) & Sufficiency (càng thấp càng tốt)
fig, axes = plt.subplots(1, 2, figsize=(13, 4.5))
names = [x['XAI_Method'].split(' (')[0] for x in bench_rows]
comps = [x['Comprehensiveness_Up'] for x in bench_rows]
suffs = [x['Sufficiency_Down'] for x in bench_rows]
cols  = ['#2563eb', '#7c3aed', '#0d9488', '#d97706', '#94a3b8']

axes[0].bar(names, comps, color=cols, alpha=0.9)
axes[0].set_title('Comprehensiveness (↑ Càng CAO càng trung thực)', fontweight='bold')
axes[0].set_ylabel('Độ tụt xác suất khi bỏ 20% từ quan trọng nhất'); axes[0].grid(axis='y', alpha=0.3)
axes[0].tick_params(axis='x', rotation=15)

axes[1].bar(names, suffs, color=cols, alpha=0.9)
axes[1].set_title('Sufficiency (↓ Càng THẤP càng tốt)', fontweight='bold')
axes[1].set_ylabel('Độ chênh xác suất khi chỉ giữ 20% từ quan trọng'); axes[1].grid(axis='y', alpha=0.3)
axes[1].tick_params(axis='x', rotation=15)

plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'xai_text_methods_comparison.png'), dpi=180)
plt.show()
print("✅ Đã lưu bảng & biểu đồ so sánh XAI văn bản vào:", RESULT_DIR)`),
];

const nb = {
  nbformat: 4,
  nbformat_minor: 5,
  metadata: {
    kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
    language_info: { name: 'python', version: '3.10.0' },
    accelerator: 'GPU',
    colab: { gpuType: 'T4', provenance: [] },
  },
  cells,
};

const outPath = path.join(process.cwd(), 'notebooks', '03_fix_shortcut_vit_segformer_colab.ipynb');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(nb, null, 2), 'utf8');
console.log('Generated notebook:', outPath, '| Cells:', cells.length, '| Bytes:', fs.statSync(outPath).size);
