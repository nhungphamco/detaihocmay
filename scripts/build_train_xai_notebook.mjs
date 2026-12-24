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
    '# 🚀 Huấn luyện 4 Mô hình So sánh (Ablation Study) & Giải thích XAI — ViMRHP Fashion',
    '',
    '**Đề tài:** Phát hiện sự không nhất quán giữa quảng cáo và phản hồi khách hàng trong thương mại điện tử (Ngành Thời trang) bằng Học sâu Đa phương thức và XAI.',
    '',
    '### Trước khi chạy (chỉ cần làm 2 việc):',
    '1. Bật **T4 GPU**: menu **Thời gian chạy (Runtime)** → **Thay đổi loại thời gian chạy** → **T4 GPU** → Lưu.',
    '2. Upload **duy nhất 1 file** `fashion_final_for_training.jsonl` (từ `data/processed/` trên máy) vào thư mục `vimrhp_project` trên Google Drive của bạn.',
    '',
    '### Quy trình 10 ô trong Notebook:',
    '- **Ô 1–2:** Kết nối Google Drive, tự động giải nén đúng các ảnh cần dùng từ ViMRHP `Fashion.zip`, cài thư viện.',
    '- **Ô 3–4:** Tạo PyTorch Dataset (0 rò rỉ số sao, **không dùng ColorJitter**), hàm mất mát `Masked Binary Focal Loss` (khóa nhánh ảnh khi `visual == -1`) và bộ thước đo.',
    '- **Ô 5–7:** Huấn luyện 2 giai đoạn (Two-Stage Fine-tuning) và đánh giá công bằng **4 mô hình** trên tập **Test Gold (470 mẫu đã duyệt tay)**:',
    '  1. `Model 1`: Chỉ văn bản (**PhoBERT-base-v2**)',
    '  2. `Model 2`: Chỉ hình ảnh (**Siamese SigLIP ViT-B/16 + Patch Cross-Attention**)',
    '  3. `Model 3`: Ghép đa phương thức cơ bản (**Basic Concat Fusion**)',
    '  4. `Model 4` *(Đề xuất)*: **Cross-Modal Discrepancy Network** (PhoBERT + Siamese ViT + Patch Cross-Attention + Cross-Modal Gated Fusion + Multi-task `overall/textual/visual/aspects`)',
    '- **Ô 8:** XAI Hình ảnh (**ViT Grad-CAM + Patch Difference Map**) & Đo độ trung thực (**Deletion / Insertion AUC**).',
    '- **Ô 9:** XAI Văn bản (**Captum Layer Integrated Gradients** ghép từ tiếng Việt PhoBERT) & Đo **Comprehensiveness / Sufficiency**.',
    '- **Ô 10:** Đồ thị tri thức Thời trang (**Fashion Knowledge Graph – NetworkX**) & xuất toàn bộ biểu đồ, bảng số liệu vào Google Drive để đưa thẳng vào báo cáo!',
  ]),

  // ==================== CELL 1 ====================
  md(['## Ô 1: Mount Google Drive, Kiểm tra T4 GPU & Chuẩn bị Ảnh']),
  code(`# ============================================================
# CELL 1: MOUNT GOOGLE DRIVE, KIỂM TRA GPU & TẢI ẢNH CẦN DÙNG
# ============================================================
import os, json, zipfile, subprocess, torch
from google.colab import drive

drive.mount('/content/drive')

# Tự động tìm đúng thư mục vimrhp_project (kể cả khi tên thư mục bị dư dấu cách)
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
assert os.path.exists(DATA_JSONL), (
    f"Không tìm thấy {DATA_JSONL}!\\n"
    "Hãy upload file data/processed/fashion_final_for_training.jsonl vào thư mục vimrhp_project trên Google Drive."
)

MODEL_DIR = os.path.join(DRIVE_DIR, 'models')
RESULT_DIR = os.path.join(DRIVE_DIR, 'results')
IMG_DIR = '/content/images'
os.makedirs(MODEL_DIR, exist_ok=True)
os.makedirs(RESULT_DIR, exist_ok=True)
os.makedirs(IMG_DIR, exist_ok=True)

print("DRIVE_DIR :", repr(DRIVE_DIR))
print("DATA_JSONL:", DATA_JSONL)
print("CUDA available:", torch.cuda.is_available())
if not torch.cuda.is_available():
    raise RuntimeError("Vui lòng bật T4 GPU: Runtime -> Change runtime type -> T4 GPU!")
print("GPU:", torch.cuda.get_device_name(0), "| VRAM:", round(torch.cuda.get_device_properties(0).total_memory / 1e9, 2), "GB")

# Thu thập danh sách đúng các ảnh cần dùng trong fashion_final_for_training.jsonl
needed_imgs = set()
with open(DATA_JSONL, 'r', encoding='utf-8') as f:
    for line in f:
        if not line.strip():
            continue
        r = json.loads(line)
        if r.get('matched_ad_image'):
            needed_imgs.add(r['matched_ad_image'].replace('\\\\', '/'))
        if r.get('primary_review_image'):
            needed_imgs.add(r['primary_review_image'].replace('\\\\', '/'))

existing = sum(1 for p in needed_imgs if os.path.exists(os.path.join(IMG_DIR, p)))
print(f"Ảnh cần dùng: {len(needed_imgs)} | Đã có sẵn trên máy Colab: {existing}")

if existing < len(needed_imgs):
    ZIP_PATH = '/content/Fashion.zip'
    if not os.path.exists(ZIP_PATH) or os.path.getsize(ZIP_PATH) < 6_000_000_000:
        print("Đang tải Fashion.zip từ HuggingFace (~6.7 GB, mất ~3–4 phút)...")
        url = 'https://huggingface.co/datasets/trucmtnguyen/ViMRHP/resolve/main/Fashion.zip'
        subprocess.run(['wget', '-q', '--show-progress', '-c', '-O', ZIP_PATH, url], check=True)
    print("Đang giải nén đúng các ảnh cần huấn luyện...")
    extracted = 0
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
                    extracted += 1
    existing = sum(1 for p in needed_imgs if os.path.exists(os.path.join(IMG_DIR, p)))
    print(f"Đã giải nén thêm {extracted} ảnh. Tổng sẵn sàng: {existing}/{len(needed_imgs)}")
assert existing == len(needed_imgs), f"Thiếu {len(needed_imgs) - existing} ảnh!"
print("✅ Sẵn sàng dữ liệu & hình ảnh!")`),

  // ==================== CELL 2 ====================
  md(['## Ô 2: Cài đặt Thư viện cần thiết (PyTorch, Transformers, Captum, NetworkX)']),
  code(`# ============================================================
# CELL 2: CÀI ĐẶT THƯ VIỆN & KHỞI TẠO SEED CỐ ĐỊNH
# ============================================================
!pip install -q transformers captum networkx scikit-learn matplotlib seaborn opencv-python-headless pillow

import random, gc, math, time, warnings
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
    AutoTokenizer,
    AutoModel,
    AutoImageProcessor,
    SiglipVisionModel,
    get_cosine_schedule_with_warmup,
)
from sklearn.metrics import (
    f1_score, precision_score, recall_score, roc_auc_score,
    average_precision_score, confusion_matrix, roc_curve, precision_recall_curve, auc
)

os.environ['TOKENIZERS_PARALLELISM'] = 'false'
warnings.filterwarnings('ignore')

SEED = 42
def seed_everything(seed=SEED):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)

seed_everything(SEED)
DEVICE = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
print("PyTorch:", torch.__version__, "| Device:", DEVICE)`),

  // ==================== CELL 3 ====================
  md([
    '## Ô 3: Tải Dữ liệu & Xây dựng PyTorch Dataset',
    '- **Chống rò rỉ dữ liệu tuyệt đối:** Không đưa `rating`, `product_quality_rating`, `delivery_rating`, hay `ai_reason` vào đầu vào mô hình.',
    '- **Không dùng `ColorJitter`** cho nhánh ảnh để bảo toàn thông tin sai lệch màu sắc (`color`).',
  ]),
  code(`# ============================================================
# CELL 3: TẢI DỮ LIỆU & XÂY DỰNG PYTORCH DATASET (0 DATA LEAKAGE)
# ============================================================
TEXT_MODEL_ID = 'FacebookAI/xlm-roberta-base'  # XLM-RoBERTa-base (hỗ trợ tiếng Việt mạnh, có sẵn tokenizer.json, chạy mượt trên transformers v5)
VISION_MODEL_ID = 'google/siglip-base-patch16-224'
ASPECT_NAMES = ['color', 'material', 'size_fit', 'design', 'defect']
ASPECT_VI = {
    'color': 'Màu sắc',
    'material': 'Chất liệu',
    'size_fit': 'Form/Size',
    'design': 'Kiểu dáng',
    'defect': 'Lỗi hỏng',
}

tokenizer = AutoTokenizer.from_pretrained(TEXT_MODEL_ID)
img_processor = AutoImageProcessor.from_pretrained(VISION_MODEL_ID)
IMG_MEAN = getattr(img_processor, 'image_mean', [0.5, 0.5, 0.5])
IMG_STD = getattr(img_processor, 'image_std', [0.5, 0.5, 0.5])

all_rows = []
with open(DATA_JSONL, 'r', encoding='utf-8') as f:
    for line in f:
        if line.strip():
            all_rows.append(json.loads(line))

train_rows = [r for r in all_rows if r['split_by_shop'] == 'train']
val_rows   = [r for r in all_rows if r['split_by_shop'] == 'val']
test_rows  = [r for r in all_rows if r['split_by_shop'] == 'test']

def summarize_split(name, rows):
    n = len(rows)
    ov1 = sum(1 for r in rows if r['overall_inconsistency'] == 1)
    tx1 = sum(1 for r in rows if r['textual_inconsistency'] == 1)
    vi1 = sum(1 for r in rows if r['visual_inconsistency'] == 1)
    vim1 = sum(1 for r in rows if r['visual_inconsistency'] == -1)
    shops = len({r['shop_id'] for r in rows})
    print(f"  [{name:5s}] N={n:4d} ({shops:3d} shops) | Overall=1: {ov1:3d} ({ov1/n*100:4.1f}%) | Text=1: {tx1:3d} | Vis=1: {vi1:3d} | Vis=-1: {vim1:3d}")

print("=== THỐNG KÊ TẬP DỮ LIỆU HUẤN LUYỆN ===")
summarize_split('train', train_rows)
summarize_split('val', val_rows)
summarize_split('test', test_rows)

# Kiểm tra 0% trùng lặp shop giữa Train / Val / Test
tr_s = {r['shop_id'] for r in train_rows}
va_s = {r['shop_id'] for r in val_rows}
te_s = {r['shop_id'] for r in test_rows}
assert len(tr_s & va_s) == 0 and len(tr_s & te_s) == 0 and len(va_s & te_s) == 0, "Bị trùng shop giữa các tập!"
print("✅ Đã xác nhận 0% rò rỉ shop giữa Train / Val / Test.")

def format_ad_text(r):
    parts = [f"Sản phẩm: {r.get('product_name', '').strip()}"]
    if r.get('purchased_variant_primary'):
        parts.append(f"Phân loại mua: {r['purchased_variant_primary']}")
    if r.get('ocr_ad_text'):
        parts.append(f"Chữ trên ảnh: {r['ocr_ad_text']}")
    if r.get('ad_visual_caption'):
        parts.append(f"Mô tả ảnh quảng cáo: {r['ad_visual_caption']}")
    return " | ".join(parts)

def format_review_text(r):
    parts = []
    tags = r.get('structured_tags') or {}
    if tags:
        tag_str = ", ".join(f"{k}: {v}" for k, v in tags.items())
        parts.append(f"Thẻ đánh giá: {tag_str}")
    txt = (r.get('clean_review_text_norm') or r.get('clean_review_text') or '').strip()
    parts.append(f"Bình luận: {txt}")
    return " | ".join(parts)

# Augmentation cho Train: KHÔNG DÙNG ColorJitter để bảo toàn sai lệch màu sắc!
train_img_tf = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.RandomHorizontalFlip(p=0.5),
    transforms.RandomRotation(degrees=8),
    transforms.ToTensor(),
    transforms.Normalize(mean=IMG_MEAN, std=IMG_STD),
])

eval_img_tf = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=IMG_MEAN, std=IMG_STD),
])

class FashionInconsistencyDataset(Dataset):
    def __init__(self, rows, is_train=False, max_ad_len=128, max_rev_len=160, max_pair_len=256):
        self.rows = rows
        self.img_tf = train_img_tf if is_train else eval_img_tf
        self.max_ad_len = max_ad_len
        self.max_rev_len = max_rev_len
        self.max_pair_len = max_pair_len

    def __len__(self):
        return len(self.rows)

    def _load_img(self, rel_path):
        full = os.path.join(IMG_DIR, rel_path.replace('\\\\', '/'))
        try:
            img = Image.open(full).convert('RGB')
        except Exception:
            img = Image.new('RGB', (224, 224), (128, 128, 128))
        return self.img_tf(img)

    def __getitem__(self, idx):
        r = self.rows[idx]
        ad_txt = format_ad_text(r)
        rev_txt = format_review_text(r)

        ad_enc = tokenizer(ad_txt, truncation=True, max_length=self.max_ad_len, padding='max_length', return_tensors='pt')
        rev_enc = tokenizer(rev_txt, truncation=True, max_length=self.max_rev_len, padding='max_length', return_tensors='pt')
        pair_enc = tokenizer(ad_txt, rev_txt, truncation=True, max_length=self.max_pair_len, padding='max_length', return_tensors='pt')

        ad_img = self._load_img(r['matched_ad_image'])
        rev_img = self._load_img(r['primary_review_image'])

        y_ov = float(r['overall_inconsistency'])
        y_tx = float(r['textual_inconsistency'])
        raw_vis = int(r['visual_inconsistency'])
        vis_mask = 0.0 if raw_vis == -1 else 1.0
        y_vi = 0.0 if raw_vis == -1 else float(raw_vis)

        asp_set = set(r.get('inconsistency_aspects') or [])
        y_asp = torch.tensor([1.0 if a in asp_set else 0.0 for a in ASPECT_NAMES], dtype=torch.float32)

        return {
            'review_id': str(r['review_id']),
            'ad_input_ids': ad_enc['input_ids'].squeeze(0),
            'ad_attention_mask': ad_enc['attention_mask'].squeeze(0),
            'rev_input_ids': rev_enc['input_ids'].squeeze(0),
            'rev_attention_mask': rev_enc['attention_mask'].squeeze(0),
            'pair_input_ids': pair_enc['input_ids'].squeeze(0),
            'pair_attention_mask': pair_enc['attention_mask'].squeeze(0),
            'ad_img': ad_img,
            'rev_img': rev_img,
            'y_ov': torch.tensor(y_ov, dtype=torch.float32),
            'y_tx': torch.tensor(y_tx, dtype=torch.float32),
            'y_vi': torch.tensor(y_vi, dtype=torch.float32),
            'vis_mask': torch.tensor(vis_mask, dtype=torch.float32),
            'y_asp': y_asp,
        }

BATCH_SIZE = 16
train_ds = FashionInconsistencyDataset(train_rows, is_train=True)
val_ds   = FashionInconsistencyDataset(val_rows, is_train=False)
test_ds  = FashionInconsistencyDataset(test_rows, is_train=False)

train_loader = DataLoader(train_ds, batch_size=BATCH_SIZE, shuffle=True,  num_workers=0, pin_memory=True, drop_last=False)
val_loader   = DataLoader(val_ds,   batch_size=BATCH_SIZE, shuffle=False, num_workers=0, pin_memory=True)
test_loader  = DataLoader(test_ds,  batch_size=BATCH_SIZE, shuffle=False, num_workers=0, pin_memory=True)

# Kiểm tra nhanh 1 batch
sample_b = next(iter(train_loader))
print("✅ Batch shapes:", {k: tuple(v.shape) for k, v in sample_b.items() if torch.is_tensor(v)})`),

  // ==================== CELL 4 ====================
  md([
    '## Ô 4: Hàm mất mát `Masked Binary Focal Loss` & Thước đo Đánh giá',
    '- `BinaryFocalLoss` với trọng số lớp dương tính tự động theo tỷ lệ tập Train để xử lý mất cân bằng (~25% lớp lỗi).',
    '- **Masked Visual Loss:** Tự động gán `loss = 0` cho nhánh hình ảnh khi gặp mẫu `visual_inconsistency = -1` (ảnh mờ / ảnh nhận xu).',
    '- Tối ưu ngưỡng quyết định (`threshold`) **chỉ trên tập Validation**, sau đó áp nguyên ngưỡng đó lên tập **Test Gold**.',
  ]),
  code(`# ============================================================
# CELL 4: HÀM MẤT MÁT MASKED FOCAL LOSS & BỘ THƯỚC ĐO ĐÁNH GIÁ
# ============================================================
class BinaryFocalLoss(nn.Module):
    """Weighted BCE + Focal nhẹ (gamma=0.5) & label smoothing: giữ xác suất đầu ra rõ ràng (không bị nén về 25-45%)."""
    def __init__(self, pos_weight=2.0, gamma=0.5, label_smoothing=0.02):
        super().__init__()
        self.register_buffer('pos_weight', torch.tensor(float(pos_weight)))
        self.gamma = gamma
        self.label_smoothing = label_smoothing

    def forward(self, logits, targets, mask=None):
        t_smooth = targets * (1.0 - self.label_smoothing) + 0.5 * self.label_smoothing
        bce = F.binary_cross_entropy_with_logits(
            logits, t_smooth, pos_weight=self.pos_weight.to(logits.device), reduction='none'
        )
        if self.gamma > 0:
            probs = torch.sigmoid(logits)
            pt = probs * targets + (1.0 - probs) * (1.0 - targets)
            loss = ((1.0 - pt).clamp(min=1e-6) ** self.gamma) * bce
        else:
            loss = bce
        if mask is not None:
            loss = loss * mask
            denom = mask.sum().clamp(min=1.0)
            return loss.sum() / denom
        return loss.mean()

# Tính pos_weight tự động từ tập Train (kẹp nhẹ để tránh quá nhạy)
def calc_pos_weight(pos_cnt, total_cnt, cap=4.0):
    neg = max(1, total_cnt - pos_cnt)
    return min(cap, max(1.0, math.sqrt(neg / max(1, pos_cnt)) * 1.35))

n_tr = len(train_rows)
pw_ov = calc_pos_weight(sum(r['overall_inconsistency'] == 1 for r in train_rows), n_tr)
pw_tx = calc_pos_weight(sum(r['textual_inconsistency'] == 1 for r in train_rows), n_tr)
tr_vis_valid = [r for r in train_rows if r['visual_inconsistency'] != -1]
pw_vi = calc_pos_weight(sum(r['visual_inconsistency'] == 1 for r in tr_vis_valid), len(tr_vis_valid))

print(f"Focal pos_weight -> Overall: {pw_ov:.2f} | Textual: {pw_tx:.2f} | Visual: {pw_vi:.2f}")

def find_best_threshold(y_true, y_prob):
    best_th, best_f1 = 0.5, -1.0
    for th in np.linspace(0.25, 0.75, 51):
        preds = (y_prob >= th).astype(int)
        score = f1_score(y_true, preds, average='macro', zero_division=0)
        if score > best_f1:
            best_f1 = score
            best_th = float(th)
    return best_th, best_f1

def compute_binary_metrics(y_true, y_prob, threshold=0.5):
    y_true = np.asarray(y_true).astype(int)
    y_prob = np.asarray(y_prob).astype(float)
    y_pred = (y_prob >= threshold).astype(int)
    out = {
        'threshold': round(float(threshold), 3),
        'macro_f1': round(float(f1_score(y_true, y_pred, average='macro', zero_division=0)), 4),
        'f1_pos': round(float(f1_score(y_true, y_pred, pos_label=1, zero_division=0)), 4),
        'precision_pos': round(float(precision_score(y_true, y_pred, pos_label=1, zero_division=0)), 4),
        'recall_pos': round(float(recall_score(y_true, y_pred, pos_label=1, zero_division=0)), 4),
    }
    if len(np.unique(y_true)) == 2:
        out['roc_auc'] = round(float(roc_auc_score(y_true, y_prob)), 4)
        out['pr_auc'] = round(float(average_precision_score(y_true, y_prob)), 4)
    else:
        out['roc_auc'] = 0.0
        out['pr_auc'] = 0.0
    return out`),

  // ==================== CELL 5 ====================
  md([
    '## Ô 5: Định nghĩa 4 Kiến trúc Mô hình cho Ablation Study',
    '1. **`TextOnlyPhoBERT`:** Chỉ dùng `PhoBERT-base-v2` trên cặp chữ (Quảng cáo ↔ Bình luận).',
    '2. **`ImageOnlySiameseViT`:** Chỉ dùng `Siamese SigLIP ViT-B/16` + `Patch Cross-Attention` + Vector sai lệch `[v_ad, v_rev, |v_ad - v_rev|, v_ad * v_rev]`.',
    '3. **`BasicMultimodalFusion`:** Ghép nối cơ bản (`Concat`) giữa PhoBERT và SigLIP ViT.',
    '4. **`CrossModalDiscrepancyNet` (Mô hình đề xuất):**',
    '   - Hai nhánh mã hóa song song (`PhoBERT-base-v2` + `Siamese SigLIP ViT-B/16`).',
    '   - **Patch Cross-Attention (Ảnh ↔ Ảnh):** Gióng hàng 196 patch ảnh thật sang 196 patch ảnh quảng cáo bất chấp góc chụp.',
    '   - **Cross-Modal Attention (Chữ ↔ Vùng ảnh sai lệch):** Bình luận khách hàng chú ý trực tiếp vào các patch ảnh bị sai lệch.',
    '   - **Gated Fusion (Cổng trọng số động):** Tự động giảm trọng số nhánh ảnh khi gặp ảnh mờ/nhận xu và dồn trọng số cho nhánh chữ.',
    '   - **Đa nhiệm (Multi-Task):** Dự đoán đồng thời `overall`, `textual`, `visual` và 5 khía cạnh (`color`, `material`, `size_fit`, `design`, `defect`).',
  ]),
  code(`# ============================================================
# CELL 5: ĐỊNH NGHĨA 4 MÔ HÌNH ABLATION STUDY
# ============================================================
def get_vit_root(vision_encoder):
    """Tương thích cả transformers v4 (.vision_model) và v5 (trực tiếp .encoder)."""
    return vision_encoder.vision_model if hasattr(vision_encoder, 'vision_model') else vision_encoder

def extract_vit_outputs(vision_encoder, pixel_values):
    """Tương thích 100% cả transformers v4 & v5 cho SiglipVisionModel."""
    out = vision_encoder(pixel_values=pixel_values, return_dict=True)
    patches = out.last_hidden_state  # (B, 196, 768)
    pooled = out.pooler_output if getattr(out, 'pooler_output', None) is not None else patches.mean(dim=1)
    return pooled, patches

def extract_text_outputs(text_encoder, input_ids, attention_mask):
    out = text_encoder(input_ids=input_ids, attention_mask=attention_mask, return_dict=True)
    seq = out.last_hidden_state      # (B, L, 768)
    cls = seq[:, 0, :]               # (B, 768)
    return cls, seq

# ---------- MODEL 1: TEXT-ONLY BASELINE (PhoBERT-base-v2) ----------
class TextOnlyPhoBERT(nn.Module):
    def __init__(self, dropout=0.3):
        super().__init__()
        self.text_encoder = AutoModel.from_pretrained(TEXT_MODEL_ID)
        h = self.text_encoder.config.hidden_size
        self.head_shared = nn.Sequential(nn.Dropout(dropout), nn.Linear(h, 256), nn.GELU(), nn.Dropout(dropout))
        self.head_ov = nn.Linear(256, 1)
        self.head_tx = nn.Linear(256, 1)
        self.head_vi = nn.Linear(256, 1)
        self.head_asp = nn.Linear(256, len(ASPECT_NAMES))

    def freeze_backbones(self):
        for p in self.text_encoder.parameters():
            p.requires_grad = False

    def unfreeze_top_layers(self, n_layers=2):
        for p in self.text_encoder.parameters():
            p.requires_grad = False
        layers = self.text_encoder.encoder.layer
        for layer in layers[-n_layers:]:
            for p in layer.parameters():
                p.requires_grad = True

    def forward(self, batch):
        cls, _ = extract_text_outputs(self.text_encoder, batch['pair_input_ids'], batch['pair_attention_mask'])
        z = self.head_shared(cls)
        return {
            'logit_ov': self.head_ov(z).squeeze(-1),
            'logit_tx': self.head_tx(z).squeeze(-1),
            'logit_vi': self.head_vi(z).squeeze(-1),
            'logit_asp': self.head_asp(z),
        }

# ---------- MODEL 2: IMAGE-ONLY BASELINE (Siamese SigLIP ViT-B/16 + Patch Cross-Attention) ----------
class ImageOnlySiameseViT(nn.Module):
    def __init__(self, dropout=0.3):
        super().__init__()
        self.vision_encoder = SiglipVisionModel.from_pretrained(VISION_MODEL_ID)
        d = self.vision_encoder.config.hidden_size  # 768
        self.patch_attn = nn.MultiheadAttention(embed_dim=d, num_heads=4, dropout=0.1, batch_first=True)
        self.patch_norm = nn.LayerNorm(d)
        # Discrepancy vector: [v_ad, v_rev, |v_ad - v_rev|, v_ad * v_rev, patch_diff_mean] = 5*d
        self.head_shared = nn.Sequential(
            nn.Dropout(dropout), nn.Linear(5 * d, 384), nn.GELU(), nn.LayerNorm(384), nn.Dropout(dropout)
        )
        self.head_ov = nn.Linear(384, 1)
        self.head_tx = nn.Linear(384, 1)
        self.head_vi = nn.Linear(384, 1)
        self.head_asp = nn.Linear(384, len(ASPECT_NAMES))

    def freeze_backbones(self):
        for p in self.vision_encoder.parameters():
            p.requires_grad = False

    def unfreeze_top_layers(self, n_layers=2):
        for p in self.vision_encoder.parameters():
            p.requires_grad = False
        root = get_vit_root(self.vision_encoder)
        for layer in root.encoder.layers[-n_layers:]:
            for p in layer.parameters():
                p.requires_grad = True
        for attr in ('post_layernorm', 'head'):
            if hasattr(root, attr) and getattr(root, attr) is not None:
                for p in getattr(root, attr).parameters():
                    p.requires_grad = True

    def forward(self, batch):
        v_ad, p_ad = extract_vit_outputs(self.vision_encoder, batch['ad_img'])
        v_rev, p_rev = extract_vit_outputs(self.vision_encoder, batch['rev_img'])
        p_aligned, _ = self.patch_attn(query=p_rev, key=p_ad, value=p_ad)
        p_diff = self.patch_norm(torch.abs(p_rev - p_aligned)).mean(dim=1)
        disc = torch.cat([v_ad, v_rev, torch.abs(v_ad - v_rev), v_ad * v_rev, p_diff], dim=-1)
        z = self.head_shared(disc)
        return {
            'logit_ov': self.head_ov(z).squeeze(-1),
            'logit_tx': self.head_tx(z).squeeze(-1),
            'logit_vi': self.head_vi(z).squeeze(-1),
            'logit_asp': self.head_asp(z),
        }

# ---------- MODEL 3: BASIC MULTIMODAL CONCAT FUSION ----------
class BasicMultimodalFusion(nn.Module):
    def __init__(self, dropout=0.3):
        super().__init__()
        self.text_encoder = AutoModel.from_pretrained(TEXT_MODEL_ID)
        self.vision_encoder = SiglipVisionModel.from_pretrained(VISION_MODEL_ID)
        ht = self.text_encoder.config.hidden_size
        hv = self.vision_encoder.config.hidden_size
        self.head_shared = nn.Sequential(
            nn.Dropout(dropout), nn.Linear(ht + 2 * hv, 384), nn.GELU(), nn.LayerNorm(384), nn.Dropout(dropout)
        )
        self.head_ov = nn.Linear(384, 1)
        self.head_tx = nn.Linear(384, 1)
        self.head_vi = nn.Linear(384, 1)
        self.head_asp = nn.Linear(384, len(ASPECT_NAMES))

    def freeze_backbones(self):
        for p in self.text_encoder.parameters(): p.requires_grad = False
        for p in self.vision_encoder.parameters(): p.requires_grad = False

    def unfreeze_top_layers(self, n_layers=2):
        self.freeze_backbones()
        for layer in self.text_encoder.encoder.layer[-n_layers:]:
            for p in layer.parameters(): p.requires_grad = True
        root = get_vit_root(self.vision_encoder)
        for layer in root.encoder.layers[-n_layers:]:
            for p in layer.parameters(): p.requires_grad = True
        for attr in ('post_layernorm', 'head'):
            if hasattr(root, attr) and getattr(root, attr) is not None:
                for p in getattr(root, attr).parameters(): p.requires_grad = True

    def forward(self, batch):
        t_cls, _ = extract_text_outputs(self.text_encoder, batch['pair_input_ids'], batch['pair_attention_mask'])
        v_ad, _ = extract_vit_outputs(self.vision_encoder, batch['ad_img'])
        v_rev, _ = extract_vit_outputs(self.vision_encoder, batch['rev_img'])
        z = self.head_shared(torch.cat([t_cls, v_ad, v_rev], dim=-1))
        return {
            'logit_ov': self.head_ov(z).squeeze(-1),
            'logit_tx': self.head_tx(z).squeeze(-1),
            'logit_vi': self.head_vi(z).squeeze(-1),
            'logit_asp': self.head_asp(z),
        }

# ---------- MODEL 4 (ĐỀ XUẤT V2): CROSS-MODAL DISCREPANCY NETWORK (CROSS-ENCODER + NOISY-OR GATE) ----------
class CrossModalDiscrepancyNet(nn.Module):
    def __init__(self, d_model=256, dropout=0.35):
        super().__init__()
        self.text_encoder = AutoModel.from_pretrained(TEXT_MODEL_ID)
        self.vision_encoder = SiglipVisionModel.from_pretrained(VISION_MODEL_ID)
        ht = self.text_encoder.config.hidden_size   # 768
        hv = self.vision_encoder.config.hidden_size # 768

        # 1. Text Cross-Encoder Branch: (Ad_Text </s> Review_Text) -> giữ trọn tương tác 12 tầng
        self.txt_disc_mlp = nn.Sequential(
            nn.Dropout(dropout), nn.Linear(ht, d_model), nn.LayerNorm(d_model), nn.GELU(), nn.Dropout(dropout)
        )
        self.txt_seq_proj = nn.Sequential(nn.Linear(ht, d_model), nn.LayerNorm(d_model), nn.GELU())
        self.vis_proj = nn.Sequential(nn.Linear(hv, d_model), nn.LayerNorm(d_model), nn.GELU())

        # 2. Patch Cross-Attention (Ảnh thật <-> Ảnh quảng cáo trên 196 patch)
        self.patch_cross_attn = nn.MultiheadAttention(embed_dim=d_model, num_heads=4, dropout=0.15, batch_first=True)
        self.patch_diff_norm = nn.LayerNorm(d_model)

        # 3. Vision Discrepancy MLP: [v_ad, v_rev, |v_ad - v_rev|, v_ad * v_rev, p_diff_pool, cos_sim]
        self.vis_disc_mlp = nn.Sequential(
            nn.Dropout(dropout), nn.Linear(5 * d_model + 1, d_model), nn.LayerNorm(d_model), nn.GELU(), nn.Dropout(dropout)
        )

        # 4. Visual Reliability Gate (tự học nhận diện ảnh rõ=1 vs ảnh mờ/nhận xu=0)
        self.vis_gate_head = nn.Sequential(
            nn.Dropout(dropout), nn.Linear(2 * d_model, 64), nn.GELU(), nn.Linear(64, 1)
        )

        # 5. Cross-Modal Attention (Bình luận <-> Vùng patch ảnh sai lệch)
        self.cross_modal_attn = nn.MultiheadAttention(embed_dim=d_model, num_heads=4, dropout=0.15, batch_first=True)
        self.cm_norm = nn.LayerNorm(d_model)

        # 6. Branch Heads + Noisy-OR Residual Fusion + Multi-Label Aspect Head
        self.head_tx = nn.Linear(d_model, 1)
        self.head_vi = nn.Linear(d_model, 1)
        self.cm_res_head = nn.Sequential(
            nn.Dropout(dropout), nn.Linear(3 * d_model, 128), nn.GELU(), nn.Dropout(dropout), nn.Linear(128, 1)
        )
        self.or_scale  = nn.Parameter(torch.tensor(1.0))
        self.res_scale = nn.Parameter(torch.tensor(0.25))
        self.ov_bias   = nn.Parameter(torch.tensor(0.0))

        self.head_asp = nn.Sequential(
            nn.Dropout(dropout), nn.Linear(3 * d_model, d_model), nn.LayerNorm(d_model), nn.GELU(),
            nn.Dropout(dropout), nn.Linear(d_model, len(ASPECT_NAMES))
        )

        # Lưu biến trung gian khi chạy XAI (ViT Grad-CAM + Patch Difference Map)
        self.xai_cache = {}

    def freeze_backbones(self):
        for p in self.text_encoder.parameters(): p.requires_grad = False
        for p in self.vision_encoder.parameters(): p.requires_grad = False

    def unfreeze_top_layers(self, n_text_layers=4, n_vis_layers=3):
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
        d_txt = self.txt_disc_mlp(t_cls)
        return self.head_tx(d_txt).squeeze(-1)

    def forward(self, batch, keep_xai=False):
        # 1. Text Cross-Encoder Branch
        t_cls, t_seq = extract_text_outputs(self.text_encoder, batch['pair_input_ids'], batch['pair_attention_mask'])
        d_txt = self.txt_disc_mlp(t_cls)       # (B, D)
        u_seq = self.txt_seq_proj(t_seq)       # (B, L, D)

        # 2. Vision Branch (Siamese ViT-B/16)
        v_ad_raw, p_ad_raw = extract_vit_outputs(self.vision_encoder, batch['ad_img'])
        v_rev_raw, p_rev_raw = extract_vit_outputs(self.vision_encoder, batch['rev_img'])

        if keep_xai and p_rev_raw.requires_grad:
            p_rev_raw.retain_grad()
            self.xai_cache['p_rev_raw'] = p_rev_raw
        if keep_xai:
            self.xai_cache['v_rev_raw'] = v_rev_raw.detach()

        cos_sim = F.cosine_similarity(v_ad_raw.float(), v_rev_raw.float(), dim=-1, eps=1e-6).unsqueeze(-1).to(v_ad_raw.dtype)
        v_ad = self.vis_proj(v_ad_raw)         # (B, D)
        v_rev = self.vis_proj(v_rev_raw)       # (B, D)
        p_ad = self.vis_proj(p_ad_raw)         # (B, 196, D)
        p_rev = self.vis_proj(p_rev_raw)       # (B, 196, D)

        # Patch Cross-Attention (gióng hàng vùng ảnh thật sang vùng ảnh QC tương ứng)
        p_ad_aligned, patch_attn_w = self.patch_cross_attn(query=p_rev, key=p_ad, value=p_ad)
        p_diff_tokens = self.patch_diff_norm(torch.abs(p_rev - p_ad_aligned))  # (B, 196, D)

        if keep_xai:
            self.xai_cache['patch_diff_map'] = torch.norm(p_rev - p_ad_aligned, dim=-1).detach()  # (B, 196)
            self.xai_cache['patch_attn_w'] = patch_attn_w.detach()

        p_diff_pool = p_diff_tokens.mean(dim=1)
        d_vis = self.vis_disc_mlp(torch.cat([v_ad, v_rev, torch.abs(v_ad - v_rev), v_ad * v_rev, p_diff_pool, cos_sim], dim=-1))

        # 3. Visual Reliability Gate (alpha_vis in (0, 1))
        logit_vis_gate = self.vis_gate_head(torch.cat([v_rev, p_diff_pool], dim=-1)).squeeze(-1)
        alpha_vis = torch.sigmoid(logit_vis_gate)

        # 4. Cross-Modal Attention (Chữ <-> Vùng patch ảnh sai lệch)
        cm_out, _ = self.cross_modal_attn(query=u_seq, key=p_diff_tokens, value=p_diff_tokens)
        cm_mask = batch['pair_attention_mask'].unsqueeze(-1).float()
        d_cm = self.cm_norm((cm_out * cm_mask).sum(dim=1) / cm_mask.sum(dim=1).clamp(min=1.0))

        # 5. Branch Logits + Noisy-OR Residual Fusion (tính trong float32 cho ổn định số học)
        logit_tx = self.head_tx(d_txt).squeeze(-1)
        logit_vi = self.head_vi(d_vis).squeeze(-1)

        p_tx = torch.sigmoid(logit_tx.float()).clamp(1e-4, 1.0 - 1e-4)
        p_vi = torch.sigmoid(logit_vi.float()).clamp(1e-4, 1.0 - 1e-4)
        a_vi = alpha_vis.float().clamp(1e-4, 1.0 - 1e-4)
        p_or = (1.0 - (1.0 - p_tx) * (1.0 - a_vi * p_vi)).clamp(1e-4, 1.0 - 1e-4)
        z_or = torch.logit(p_or)

        joint_feat = torch.cat([d_txt, d_vis, d_cm], dim=-1)
        delta_cm = torch.tanh(self.cm_res_head(joint_feat).squeeze(-1).float())
        logit_ov = (self.or_scale * z_or + self.res_scale * delta_cm + self.ov_bias).to(logit_tx.dtype)

        if keep_xai:
            self.xai_cache['alpha_vis'] = alpha_vis.detach()

        return {
            'logit_ov': logit_ov,
            'logit_tx': logit_tx,
            'logit_vi': logit_vi,
            'logit_vis_gate': logit_vis_gate,
            'logit_asp': self.head_asp(joint_feat),
        }

print("✅ Đã định nghĩa thành công 4 kiến trúc mô hình!")`),

  // ==================== CELL 6 ====================
  md([
    '## Ô 6: Bộ máy Huấn luyện 2 Giai đoạn (Two-Stage Training) & Đánh giá',
    '- **Giai đoạn 1 (4 epoch):** Đóng băng backbone `PhoBERT` & `SigLIP`, chỉ train lớp Attention + Fusion + Head (`lr = 5e-4`).',
    '- **Giai đoạn 2 (6 epoch):** Mở khóa 2 tầng cuối của `PhoBERT` & `SigLIP ViT` với tốc độ học phân tầng (`backbone = 1.5e-5`, `head = 1e-4`), lưu checkpoint tốt nhất theo **Validation Macro-F1** thẳng vào Google Drive.',
  ]),
  code(`# ============================================================
# CELL 6: TWO-STAGE TRAINING ENGINE + ĐÁNH GIÁ CHÍNH XÁC
# ============================================================
criterion_ov  = BinaryFocalLoss(pos_weight=pw_ov, gamma=0.5, label_smoothing=0.02).to(DEVICE)
criterion_tx  = BinaryFocalLoss(pos_weight=pw_tx, gamma=0.5, label_smoothing=0.02).to(DEVICE)
criterion_vi  = BinaryFocalLoss(pos_weight=pw_vi, gamma=0.5, label_smoothing=0.02).to(DEVICE)

# Trọng số riêng cho từng khía cạnh dựa theo tỷ lệ xuất hiện thực tế trên Train
asp_pos_weights = []
for a in ASPECT_NAMES:
    pos_a = sum(1 for r in train_rows if a in (r.get('inconsistency_aspects') or []))
    neg_a = max(1, len(train_rows) - pos_a)
    asp_pos_weights.append(min(8.0, max(2.0, math.sqrt(neg_a / max(1, pos_a)) * 1.8)))
criterion_asp = nn.BCEWithLogitsLoss(pos_weight=torch.tensor(asp_pos_weights, dtype=torch.float32, device=DEVICE))
criterion_gate = nn.BCEWithLogitsLoss()
print("Aspect pos_weights:", dict(zip(ASPECT_NAMES, [round(x, 2) for x in asp_pos_weights])))

def compute_multitask_loss(out, batch, mode='multimodal'):
    y_ov = batch['y_ov'].to(DEVICE)
    y_tx = batch['y_tx'].to(DEVICE)
    y_vi = batch['y_vi'].to(DEVICE)
    vis_mask = batch['vis_mask'].to(DEVICE)
    y_asp = batch['y_asp'].to(DEVICE)

    loss_ov = criterion_ov(out['logit_ov'], y_ov)
    loss_tx = criterion_tx(out['logit_tx'], y_tx)
    loss_vi = criterion_vi(out['logit_vi'], y_vi, mask=vis_mask)
    loss_asp = criterion_asp(out['logit_asp'], y_asp)
    loss_gate = criterion_gate(out['logit_vis_gate'], vis_mask) if 'logit_vis_gate' in out else 0.0

    if mode == 'text_only':
        return 1.0 * loss_ov + 0.8 * loss_tx + 0.6 * loss_asp
    elif mode == 'image_only':
        return 0.7 * loss_ov + 1.0 * loss_vi + 0.4 * loss_asp
    else:
        return 1.0 * loss_ov + 0.9 * loss_tx + 0.8 * loss_vi + 0.8 * loss_asp + 0.3 * loss_gate

@torch.no_grad()
def predict_loader(model, loader):
    model.eval()
    res = {'review_id': [], 'y_ov': [], 'y_tx': [], 'y_vi': [], 'vis_mask': [], 'y_asp': [],
           'p_ov': [], 'p_tx': [], 'p_vi': [], 'p_asp': []}
    for batch in loader:
        b_dev = {k: (v.to(DEVICE, non_blocking=True) if torch.is_tensor(v) else v) for k, v in batch.items()}
        with torch.amp.autocast('cuda', enabled=True):
            out = model(b_dev)
        res['review_id'].extend(batch['review_id'])
        res['y_ov'].append(batch['y_ov'].numpy())
        res['y_tx'].append(batch['y_tx'].numpy())
        res['y_vi'].append(batch['y_vi'].numpy())
        res['vis_mask'].append(batch['vis_mask'].numpy())
        res['y_asp'].append(batch['y_asp'].numpy())
        res['p_ov'].append(torch.sigmoid(out['logit_ov']).float().cpu().numpy())
        res['p_tx'].append(torch.sigmoid(out['logit_tx']).float().cpu().numpy())
        res['p_vi'].append(torch.sigmoid(out['logit_vi']).float().cpu().numpy())
        res['p_asp'].append(torch.sigmoid(out['logit_asp']).float().cpu().numpy())
    for k in res:
        if k != 'review_id':
            res[k] = np.concatenate(res[k], axis=0)
    return res

def evaluate_predictions(val_pred, test_pred):
    # Chọn ngưỡng tối ưu CHỈ trên Validation
    th_ov, _ = find_best_threshold(val_pred['y_ov'], val_pred['p_ov'])
    th_tx, _ = find_best_threshold(val_pred['y_tx'], val_pred['p_tx'])
    vm_val = val_pred['vis_mask'] > 0.5
    th_vi, _ = find_best_threshold(val_pred['y_vi'][vm_val], val_pred['p_vi'][vm_val])

    # Áp ngưỡng lên Test Gold
    m_ov = compute_binary_metrics(test_pred['y_ov'], test_pred['p_ov'], th_ov)
    m_tx = compute_binary_metrics(test_pred['y_tx'], test_pred['p_tx'], th_tx)
    vm_test = test_pred['vis_mask'] > 0.5
    m_vi = compute_binary_metrics(test_pred['y_vi'][vm_test], test_pred['p_vi'][vm_test], th_vi)
    # Tìm ngưỡng tối ưu riêng cho từng khía cạnh trên Validation rồi áp lên Test Gold
    best_ths_asp = []
    for j in range(len(ASPECT_NAMES)):
        bt, bs = 0.45, -1.0
        for th_a in np.linspace(0.20, 0.75, 23):
            s_a = f1_score(val_pred['y_asp'][:, j].astype(int), (val_pred['p_asp'][:, j] >= th_a).astype(int), pos_label=1, zero_division=0)
            if s_a > bs:
                bs, bt = s_a, float(th_a)
        best_ths_asp.append(bt)
    asp_pred_bin = np.column_stack([(test_pred['p_asp'][:, j] >= best_ths_asp[j]).astype(int) for j in range(len(ASPECT_NAMES))])
    asp_micro_f1 = round(float(f1_score(test_pred['y_asp'].astype(int), asp_pred_bin, average='micro', zero_division=0)), 4)

    return {
        'overall': m_ov,
        'textual': m_tx,
        'visual': m_vi,
        'aspect_micro_f1': asp_micro_f1,
    }

def train_two_stage(model, model_key, mode='multimodal', stage1_epochs=3, stage2_epochs=8, grad_accum=2, force_retrain=False):
    ckpt_path = os.path.join(MODEL_DIR, f'{model_key}_best.pt')
    hist_path = os.path.join(RESULT_DIR, f'{model_key}_history.json')

    model = model.to(DEVICE)
    if os.path.exists(ckpt_path) and not force_retrain:
        print(f"♻️ Đã có sẵn checkpoint {ckpt_path}, tải luôn để đánh giá!")
        model.load_state_dict(torch.load(ckpt_path, map_location=DEVICE))
        val_pred = predict_loader(model, val_loader)
        test_pred = predict_loader(model, test_loader)
        metrics = evaluate_predictions(val_pred, test_pred)
        return model, metrics, val_pred, test_pred

    scaler = torch.amp.GradScaler('cuda', enabled=True)
    best_val_f1 = -1.0
    history = []

    # Differential learning rate chống lệch tốc độ hội tụ giữa Text (XLM-R) và Vision (ViT)
    stages = [
        ('Stage 1 (Freeze Backbone)', stage1_epochs, 4e-4, 0.0,    0.0),
        ('Stage 2 (Unfreeze Top)',    stage2_epochs, 1e-4, 2.5e-5, 8e-6),
    ]

    for stage_name, n_epochs, lr_head, lr_txt, lr_vis in stages:
        if lr_txt == 0.0 and lr_vis == 0.0:
            model.freeze_backbones()
            opt_groups = [{'params': [p for p in model.parameters() if p.requires_grad], 'lr': lr_head}]
        else:
            model.unfreeze_top_layers()
            txt_params, vis_params, head_params = [], [], []
            for name, p in model.named_parameters():
                if not p.requires_grad:
                    continue
                if name.startswith('text_encoder'):
                    txt_params.append(p)
                elif name.startswith('vision_encoder'):
                    vis_params.append(p)
                else:
                    head_params.append(p)
            opt_groups = []
            if txt_params:  opt_groups.append({'params': txt_params,  'lr': lr_txt})
            if vis_params:  opt_groups.append({'params': vis_params,  'lr': lr_vis})
            if head_params: opt_groups.append({'params': head_params, 'lr': lr_head})

        optimizer = torch.optim.AdamW(opt_groups, weight_decay=0.03)
        total_steps = max(1, math.ceil(len(train_loader) / grad_accum) * n_epochs)
        scheduler = get_cosine_schedule_with_warmup(optimizer, int(0.1 * total_steps), total_steps)

        print(f"\\n--- [{model_key}] {stage_name} | Epochs: {n_epochs} ---")
        for ep in range(1, n_epochs + 1):
            t0 = time.time()
            model.train()
            optimizer.zero_grad(set_to_none=True)
            running_loss = 0.0

            for step_i, batch in enumerate(tqdm(train_loader, desc=f"{model_key} {stage_name[:7]} E{ep}", leave=False), 1):
                b_dev = {k: (v.to(DEVICE, non_blocking=True) if torch.is_tensor(v) else v) for k, v in batch.items()}
                with torch.amp.autocast('cuda', enabled=True):
                    out = model(b_dev)
                    loss = compute_multitask_loss(out, b_dev, mode=mode) / grad_accum
                scaler.scale(loss).backward()
                running_loss += loss.item() * grad_accum

                if step_i % grad_accum == 0 or step_i == len(train_loader):
                    scaler.unscale_(optimizer)
                    torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
                    scaler.step(optimizer)
                    scaler.update()
                    optimizer.zero_grad(set_to_none=True)
                    scheduler.step()

            val_pred = predict_loader(model, val_loader)
            if mode == 'image_only':
                vm = val_pred['vis_mask'] > 0.5
                _, val_score = find_best_threshold(val_pred['y_vi'][vm], val_pred['p_vi'][vm])
                _, val_ov_f1 = find_best_threshold(val_pred['y_ov'], val_pred['p_ov'])
                select_metric = 0.5 * val_score + 0.5 * val_ov_f1
            else:
                _, val_ov_f1 = find_best_threshold(val_pred['y_ov'], val_pred['p_ov'])
                select_metric = val_ov_f1

            avg_loss = running_loss / len(train_loader)
            dt = time.time() - t0
            history.append({'stage': stage_name, 'epoch': ep, 'train_loss': round(avg_loss, 4), 'val_macro_f1': round(val_ov_f1, 4)})
            mark = ''
            if select_metric > best_val_f1:
                best_val_f1 = select_metric
                torch.save(model.state_dict(), ckpt_path)
                mark = ' ⭐ BEST SAVED'
            print(f"  Epoch {ep}/{n_epochs} | loss={avg_loss:.4f} | val_overall_macro_F1={val_ov_f1:.4f} | {dt:.1f}s{mark}")

    with open(hist_path, 'w', encoding='utf-8') as f:
        json.dump(history, f, indent=2, ensure_ascii=False)

    model.load_state_dict(torch.load(ckpt_path, map_location=DEVICE))
    val_pred = predict_loader(model, val_loader)
    test_pred = predict_loader(model, test_loader)
    metrics = evaluate_predictions(val_pred, test_pred)
    return model, metrics, val_pred, test_pred

print("✅ Training Engine đã sẵn sàng!")`),

  // ==================== CELL 7 ====================
  md([
    '## Ô 7: Chạy Thực nghiệm So sánh 4 Mô hình (Ablation Study) & Xuất Biểu đồ',
    'Tổng thời gian chạy đủ cả 4 mô hình trên T4 GPU khoảng **25–35 phút**. Mỗi mô hình xong đều lưu checkpoint lên Drive (nếu bị ngắt kết nối chỉ cần chạy lại ô này, mô hình đã xong sẽ tự bỏ qua).',
  ]),
  code(`# ============================================================
# CELL 7: CHẠY ABLATION STUDY (4 MÔ HÌNH) & XUẤT BẢNG + BIỂU ĐỒ
# ============================================================
FORCE_RETRAIN = False  # Đổi thành True nếu muốn huấn luyện lại từ đầu

EXPERIMENTS = [
    ('model1_text_only',   '1. Text-Only (XLM-RoBERTa-base)',       lambda: TextOnlyPhoBERT(),            'text_only'),
    ('model2_image_only',  '2. Image-Only (Siamese SigLIP ViT)',    lambda: ImageOnlySiameseViT(),        'image_only'),
    ('model3_basic_fusion','3. Basic Fusion (XLM-R + ViT Concat)',  lambda: BasicMultimodalFusion(),      'multimodal'),
    ('model4_proposed',    '4. Proposed (Cross-Modal Discrepancy)', lambda: CrossModalDiscrepancyNet(),   'multimodal'),
]

all_metrics = {}
all_test_preds = {}

for key, label, builder, mode in EXPERIMENTS:
    print(f"\\n============================================================")
    print(f"🚀 ĐANG CHẠY: {label}")
    print(f"============================================================")
    seed_everything(SEED)
    model = builder()
    model, metrics, val_pred, test_pred = train_two_stage(
        model, key, mode=mode, stage1_epochs=3, stage2_epochs=8, grad_accum=2, force_retrain=FORCE_RETRAIN
    )
    all_metrics[key] = {'label': label, **metrics}
    all_test_preds[key] = test_pred
    print(f"📊 KẾT QUẢ TEST GOLD [{label}]:")
    print("   Overall:", metrics['overall'])
    print("   Textual:", metrics['textual'])
    print("   Visual :", metrics['visual'])
    print("   Aspect Micro-F1:", metrics['aspect_micro_f1'])

    # Giải phóng VRAM trước khi sang mô hình kế tiếp
    del model
    gc.collect()
    torch.cuda.empty_cache()

# 1. Xuất bảng tổng hợp Ablation Study (CSV + JSON)
summary_rows = []
for key, label, _, _ in EXPERIMENTS:
    m = all_metrics[key]
    summary_rows.append({
        'Model': label,
        'Overall_Macro_F1': m['overall']['macro_f1'],
        'Overall_F1_Pos': m['overall']['f1_pos'],
        'Overall_Precision': m['overall']['precision_pos'],
        'Overall_Recall': m['overall']['recall_pos'],
        'Overall_ROC_AUC': m['overall']['roc_auc'],
        'Overall_PR_AUC': m['overall']['pr_auc'],
        'Textual_Macro_F1': m['textual']['macro_f1'],
        'Visual_Macro_F1': m['visual']['macro_f1'],
        'Visual_ROC_AUC': m['visual']['roc_auc'],
        'Aspect_Micro_F1': m['aspect_micro_f1'],
    })

df_ablation = pd.DataFrame(summary_rows)
df_ablation.to_csv(os.path.join(RESULT_DIR, 'ablation_results.csv'), index=False, encoding='utf-8-sig')
with open(os.path.join(RESULT_DIR, 'ablation_results.json'), 'w', encoding='utf-8') as f:
    json.dump(all_metrics, f, indent=2, ensure_ascii=False)

print("\\n================ BẢNG SO SÁNH 4 MÔ HÌNH TRÊN TEST GOLD (470 MẪU) ================")
display(df_ablation)

# 2. Vẽ biểu đồ ROC & PR Curve so sánh 4 mô hình
fig, axes = plt.subplots(1, 2, figsize=(13, 5))
for key, label, _, _ in EXPERIMENTS:
    tp = all_test_preds[key]
    fpr, tpr, _ = roc_curve(tp['y_ov'], tp['p_ov'])
    roc_a = auc(fpr, tpr)
    axes[0].plot(fpr, tpr, lw=2, label=f"{label} (AUC={roc_a:.3f})")

    prec, rec, _ = precision_recall_curve(tp['y_ov'], tp['p_ov'])
    pr_a = average_precision_score(tp['y_ov'], tp['p_ov'])
    axes[1].plot(rec, prec, lw=2, label=f"{label} (AP={pr_a:.3f})")

axes[0].plot([0, 1], [0, 1], 'k--', alpha=0.4)
axes[0].set_title('ROC Curve — Test Gold (Overall Inconsistency)')
axes[0].set_xlabel('False Positive Rate'); axes[0].set_ylabel('True Positive Rate')
axes[0].legend(fontsize=8.5); axes[0].grid(alpha=0.3)

axes[1].set_title('Precision-Recall Curve — Test Gold (Lớp Không nhất quán)')
axes[1].set_xlabel('Recall'); axes[1].set_ylabel('Precision')
axes[1].legend(fontsize=8.5); axes[1].grid(alpha=0.3)

plt.tight_layout()
roc_path = os.path.join(RESULT_DIR, 'roc_pr_curves_ablation.png')
plt.savefig(roc_path, dpi=180)
plt.show()

# 3. Vẽ Confusion Matrix cho Model 4 (Đề xuất)
m4_tp = all_test_preds['model4_proposed']
m4_th = all_metrics['model4_proposed']['overall']['threshold']
cm = confusion_matrix(m4_tp['y_ov'].astype(int), (m4_tp['p_ov'] >= m4_th).astype(int))
plt.figure(figsize=(5.5, 4.5))
sns.heatmap(cm, annot=True, fmt='d', cmap='Blues',
            xticklabels=['Nhất quán (0)', 'Không nhất quán (1)'],
            yticklabels=['Nhất quán (0)', 'Không nhất quán (1)'])
plt.title(f'Confusion Matrix — Model 4 Proposed (Test Gold, th={m4_th})')
plt.ylabel('Nhãn thật (Gold Human)'); plt.xlabel('Dự đoán Mô hình')
plt.tight_layout()
cm_path = os.path.join(RESULT_DIR, 'confusion_matrix_model4.png')
plt.savefig(cm_path, dpi=180)
plt.show()
print("✅ Đã lưu bảng & biểu đồ vào:", RESULT_DIR)`),

  // ==================== CELL 8 ====================
  md([
    '## Ô 8: XAI Hình ảnh (`ViT Grad-CAM` + `Patch Difference Map`) & Kiểm định `Deletion / Insertion AUC`',
    '- Tận dụng trực tiếp lưới **$14 \\times 14 = 196$ patch** của nhánh `SigLIP ViT-B/16` trong **Model 4** để tô bản đồ nhiệt (Heatmap) chỉ rõ vị trí lệch màu / rách / sai kiểu dáng trên ảnh thật khách chụp.',
    '- Định lượng độ trung thực XAI (Faithfulness) bằng **Deletion AUC** (che dần vùng đỏ → xác suất báo lỗi phải tụt nhanh hơn che ngẫu nhiên) và **Insertion AUC**.',
  ]),
  code(`# ============================================================
# CELL 8: VISUAL XAI (ViT GRAD-CAM + PATCH DIFF) & DELETION/INSERTION AUC
# ============================================================
model4 = CrossModalDiscrepancyNet().to(DEVICE)
model4.load_state_dict(torch.load(os.path.join(MODEL_DIR, 'model4_proposed_best.pt'), map_location=DEVICE))
model4.eval()

@torch.no_grad()
def compute_visual_heatmap(model, item_dict, win=56, stride=16, occ_batch=32):
    """
    Visual XAI chuẩn cho Siamese ViT: Batched Occlusion Sensitivity (Causal Attribution).
    Khắc phục triệt để hiện tượng đốm chấm (register-token artifacts) của Grad-CAM trên ViT:
    trượt cửa sổ làm mờ 56x56 qua từng vùng ảnh thật và đo chính xác mức sụt giảm P(Lệch ảnh).
    """
    model.eval()
    base_b = {k: (v.unsqueeze(0).to(DEVICE) if torch.is_tensor(v) else [v]) for k, v in item_dict.items()}
    with torch.amp.autocast('cuda', enabled=True):
        out0 = model(base_b, keep_xai=True)
    prob_vi = torch.sigmoid(out0['logit_vi'][0]).float().item()
    alpha_vis = float(model.xai_cache['alpha_vis'][0].item()) if 'alpha_vis' in model.xai_cache else 1.0

    # Tiền tính nhánh ảnh QC & nhánh chữ 1 lần (vì chỉ thay đổi ảnh thật rev_img) -> chạy chỉ ~0.3s/ảnh!
    rev_orig = base_b['rev_img']  # (1, 3, 224, 224)
    rev_np = rev_orig[0].cpu().numpy().transpose(1, 2, 0)
    blur_np = cv2.GaussianBlur(rev_np, (41, 41), 18).transpose(2, 0, 1)
    rev_blur = torch.from_numpy(blur_np).unsqueeze(0).to(DEVICE)

    v_ad_raw, p_ad_raw = extract_vit_outputs(model.vision_encoder, base_b['ad_img'])
    v_ad = model.vis_proj(v_ad_raw)
    p_ad = model.vis_proj(p_ad_raw)

    coords = [(y, x) for y in range(0, 224 - win + 1, stride) for x in range(0, 224 - win + 1, stride)]
    occ_imgs = []
    for (y, x) in coords:
        im = rev_orig.clone()
        im[:, :, y:y+win, x:x+win] = rev_blur[:, :, y:y+win, x:x+win]
        occ_imgs.append(im)
    occ_tensor = torch.cat(occ_imgs, dim=0)  # (N_win, 3, 224, 224)

    drops = []
    for s in range(0, len(coords), occ_batch):
        chunk = occ_tensor[s:s+occ_batch]
        bsz = chunk.size(0)
        with torch.amp.autocast('cuda', enabled=True):
            v_r_raw, p_r_raw = extract_vit_outputs(model.vision_encoder, chunk)
            v_ad_e = v_ad_raw.expand(bsz, -1)
            cos_sim = F.cosine_similarity(v_ad_e.float(), v_r_raw.float(), dim=-1, eps=1e-6).unsqueeze(-1).to(v_r_raw.dtype)
            v_r = model.vis_proj(v_r_raw)
            p_r = model.vis_proj(p_r_raw)
            v_a = v_ad.expand(bsz, -1)
            p_a = p_ad.expand(bsz, -1, -1)
            p_aligned, _ = model.patch_cross_attn(query=p_r, key=p_a, value=p_a)
            p_diff = model.patch_diff_norm(torch.abs(p_r - p_aligned)).mean(dim=1)
            d_vis = model.vis_disc_mlp(torch.cat([v_a, v_r, torch.abs(v_a - v_r), v_a * v_r, p_diff, cos_sim], dim=-1))
            p_chunk = torch.sigmoid(model.head_vi(d_vis).squeeze(-1)).float().cpu().numpy()
        drops.extend((prob_vi - p_chunk).tolist())

    # Tích lũy mượt lên bản đồ 224x224
    acc_map = np.zeros((224, 224), dtype=np.float32)
    cnt_map = np.zeros((224, 224), dtype=np.float32)
    for (y, x), d in zip(coords, drops):
        val = max(0.0, float(d))
        acc_map[y:y+win, x:x+win] += val
        cnt_map[y:y+win, x:x+win] += 1.0
    hm = acc_map / np.maximum(cnt_map, 1.0)
    hm = cv2.GaussianBlur(hm, (31, 31), 0)

    # Nếu toàn bộ vùng đều có drop nhỏ (ca âm tính), lấy độ lệch Patch Cross-Attention làm phụ trợ nhẹ
    if hm.max() < 1e-4:
        diff14 = model.xai_cache['patch_diff_map'][0].float().cpu().numpy().reshape(14, 14)
        hm = cv2.GaussianBlur(cv2.resize(diff14, (224, 224), interpolation=cv2.INTER_CUBIC), (31, 31), 0)

    lo, hi = float(hm.min()), float(hm.max())
    heatmap_224 = (hm - lo) / (hi - lo + 1e-8)
    grid14 = cv2.resize(heatmap_224, (14, 14), interpolation=cv2.INTER_AREA)
    return heatmap_224, grid14, prob_vi, alpha_vis

def overlay_heatmap_with_box(pil_img, heatmap_224, alpha=0.52, top_thresh=0.58):
    """Phủ bản đồ nhiệt mượt không lốm đốm + vẽ khung đỏ quanh vùng sai lệch liên tục lớn nhất."""
    rgb = np.array(pil_img.resize((224, 224)))
    hm_u8 = np.uint8(255 * heatmap_224)
    color_hm = cv2.cvtColor(cv2.applyColorMap(hm_u8, cv2.COLORMAP_JET), cv2.COLOR_BGR2RGB)
    weight = np.clip((heatmap_224 - 0.22) / 0.78, 0.0, 1.0)[..., None] * alpha
    blended = np.uint8((1.0 - weight) * rgb + weight * color_hm)

    # Tìm vùng liên thông lớn nhất (largest connected component) có điểm >= top_thresh để bo khung gọn đẹp
    mask_bin = (heatmap_224 >= top_thresh).astype(np.uint8)
    num_lbl, lbls, stats, _ = cv2.connectedComponentsWithStats(mask_bin, connectivity=8)
    if num_lbl > 1:
        best_c = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        x0, y0, w, h, area = stats[best_c]
        if area > 40:
            cv2.rectangle(blended, (max(0, x0-3), max(0, y0-3)), (min(223, x0+w+3), min(223, y0+h+3)), (220, 38, 38), 2)
    return rgb, blended

def eval_deletion_insertion(model, dataset, indices, max_frac=0.50, steps=11):
    """Đo Deletion AUC trên các ca mô hình phát hiện đúng Lệch ảnh (dùng làm mờ ảnh thay vì tô xám trắng để không tạo giả mạo khác ảnh QC)."""
    fracs = np.linspace(0.0, max_frac, steps)
    del_xai_curves, del_rand_curves = [], []
    rng = np.random.default_rng(SEED)

    for idx in tqdm(indices, desc="Đo Visual Deletion AUC (XAI vs Random)"):
        item = dataset[idx]
        _, grid14, _, _ = compute_visual_heatmap(model, item)
        order_xai = np.argsort(-grid14.reshape(-1))
        order_rand = rng.permutation(196)

        base_batch = {k: (v.unsqueeze(0).to(DEVICE) if torch.is_tensor(v) else [v]) for k, v in item.items()}
        rev_orig = base_batch['rev_img'].clone()  # (1, 3, 224, 224)
        # Dùng ảnh làm mờ mạnh (blur) làm baseline che vùng lỗi thay vì ô xám 0.0
        rev_np = rev_orig[0].cpu().numpy().transpose(1, 2, 0)
        blur_np = cv2.GaussianBlur(rev_np, (35, 35), 15).transpose(2, 0, 1)
        rev_blur = torch.from_numpy(blur_np).unsqueeze(0).to(DEVICE)

        @torch.no_grad()
        def run_del(order):
            probs = []
            for f in fracs:
                k_patches = int(round(f * 196))
                img_mod = rev_orig.clone()
                for p_idx in order[:k_patches]:
                    r_p, c_p = divmod(int(p_idx), 14)
                    r0, r1 = r_p * 16, (r_p + 1) * 16
                    c0, c1 = c_p * 16, (c_p + 1) * 16
                    img_mod[:, :, r0:r1, c0:c1] = rev_blur[:, :, r0:r1, c0:c1]
                base_batch['rev_img'] = img_mod
                probs.append(torch.sigmoid(model(base_batch)['logit_vi']).item())
            return np.array(probs)

        del_xai_curves.append(run_del(order_xai))
        del_rand_curves.append(run_del(order_rand))

    mean_del_xai  = np.mean(del_xai_curves, axis=0)
    mean_del_rand = np.mean(del_rand_curves, axis=0)
    norm_x = fracs / max_frac  # Chuẩn hóa trục ngang [0, 1] để AUC nằm trong [0, 1]

    return {
        'n_samples': len(indices),
        'max_frac': max_frac,
        'deletion_auc_xai': round(float(auc(norm_x, mean_del_xai)), 4),
        'deletion_auc_random': round(float(auc(norm_x, mean_del_rand)), 4),
        'prob_drop_xai': round(float(mean_del_xai[0] - mean_del_xai[-1]), 4),
        'prob_drop_random': round(float(mean_del_rand[0] - mean_del_rand[-1]), 4),
        'fracs': fracs.tolist(),
        'mean_del_xai': mean_del_xai.tolist(),
        'mean_del_rand': mean_del_rand.tolist(),
    }

# Chọn các ca Test Gold mà mô hình phát hiện đúng Lệch ảnh (True Positives) để đo Faithfulness đúng chuẩn XAI
if 'all_metrics' not in globals():
    with open(os.path.join(RESULT_DIR, 'ablation_results.json'), 'r', encoding='utf-8') as f:
        all_metrics = json.load(f)
th_vi_m4 = all_metrics['model4_proposed']['visual']['threshold']

vis_pos_indices = [i for i, r in enumerate(test_rows) if r['visual_inconsistency'] == 1]
scored_vis = []
for idx in vis_pos_indices:
    hm224, _, prob_vi, alpha_vis = compute_visual_heatmap(model4, test_ds[idx])
    scored_vis.append((prob_vi, idx, hm224, alpha_vis))
scored_vis.sort(key=lambda x: -x[0])

tp_vis_indices = [idx for (p, idx, _, _) in scored_vis if p >= th_vi_m4]
if len(tp_vis_indices) < 5:
    tp_vis_indices = [idx for (_, idx, _, _) in scored_vis[:15]]

vis_faith = eval_deletion_insertion(model4, test_ds, tp_vis_indices, max_frac=0.50, steps=11)
print("=== KẾT QUẢ KIỂM ĐỊNH ĐỘ TRUNG THỰC XAI HÌNH ẢNH (TRUE POSITIVES) ===")
print(f"  Số ca Lệch ảnh kiểm định: {vis_faith['n_samples']}")
print(f"  Deletion AUC (XAI - càng THẤP càng tốt) : {vis_faith['deletion_auc_xai']:.4f}  (vs Ngẫu nhiên: {vis_faith['deletion_auc_random']:.4f})")
print(f"  Độ giảm xác suất khi che 50% vùng lỗi   : -{vis_faith['prob_drop_xai']*100:.1f}% (vs Ngẫu nhiên: -{vis_faith['prob_drop_random']*100:.1f}%)")

# Chọn 4 ca từ 4 sản phẩm KHÁC NHAU để minh họa đa dạng trong báo cáo
show_cases, seen_pids = [], set()
for item_c in scored_vis:
    pid = test_rows[item_c[1]]['product_id']
    if pid not in seen_pids:
        seen_pids.add(pid)
        show_cases.append(item_c)
    if len(show_cases) == 4:
        break

fig, axes = plt.subplots(len(show_cases), 3, figsize=(11.5, 3.8 * len(show_cases)))
if len(show_cases) == 1:
    axes = np.expand_dims(axes, 0)

for row_i, (prob_vi, idx, hm224, alpha_vis) in enumerate(show_cases):
    r = test_rows[idx]
    ad_pil = Image.open(os.path.join(IMG_DIR, r['matched_ad_image'])).convert('RGB')
    rev_pil = Image.open(os.path.join(IMG_DIR, r['primary_review_image'])).convert('RGB')
    rev_rgb, rev_blend = overlay_heatmap_with_box(rev_pil, hm224)
    verdict = "LỆCH ẢNH" if prob_vi >= th_vi_m4 else "NGHI NGỜ THẤP"

    axes[row_i, 0].imshow(ad_pil.resize((224, 224)))
    axes[row_i, 0].set_title(f"Ảnh Quảng cáo (đúng màu)\\nPhân loại: {r.get('purchased_variant_primary','')[:28]}", fontsize=9)
    axes[row_i, 1].imshow(rev_rgb)
    axes[row_i, 1].set_title(f"Ảnh thật khách chụp\\nGold Aspects: {','.join(r.get('inconsistency_aspects',[]))}", fontsize=9)
    axes[row_i, 2].imshow(rev_blend)
    axes[row_i, 2].set_title(f"XAI Lọc nền + Khung lỗi ({verdict})\\nP(Lệch ảnh)={prob_vi:.1%} | Tin cậy ảnh α={alpha_vis:.2f}", fontsize=9, color='#b91c1c')
    for c in range(3):
        axes[row_i, c].axis('off')

plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'xai_visual_heatmaps.png'), dpi=180)
plt.show()

# Vẽ đường cong Deletion (XAI vs Che ngẫu nhiên trên 0% -> 50%)
plt.figure(figsize=(6.8, 4.3))
plt.plot([f*100 for f in vis_faith['fracs']], vis_faith['mean_del_xai'], 'r-o', lw=2.2, label=f"XAI Deletion (AUC={vis_faith['deletion_auc_xai']:.3f})")
plt.plot([f*100 for f in vis_faith['fracs']], vis_faith['mean_del_rand'], 'k--', lw=1.8, label=f"Random Deletion (AUC={vis_faith['deletion_auc_random']:.3f})")
plt.xlabel('Tỷ lệ vùng ảnh (patch) bị làm mờ (%)')
plt.ylabel('Xác suất dự đoán Lệch ảnh')
plt.title('Visual XAI Faithfulness — Deletion Curve (True Positives)')
plt.legend(); plt.grid(alpha=0.3); plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'xai_visual_faithfulness.png'), dpi=180)
plt.show()`),

  // ==================== CELL 9 ====================
  md([
    '## Ô 9: XAI Văn bản (`Captum Layer Integrated Gradients` trên PhoBERT) & Đo `Comprehensiveness / Sufficiency`',
    '- Tính điểm đóng góp của từng từ trong bình luận khách hàng bằng **Integrated Gradients** (có tự động ghép hậu tố `@@` của PhoBERT về từ tiếng Việt hoàn chỉnh).',
    '- Kiểm định độ trung thực bằng **Comprehensiveness** (xác suất tụt mạnh khi bỏ 20% từ quan trọng nhất) và **Sufficiency** (giữ lại chỉ 20% từ đó vẫn giữ được dự đoán).',
  ]),
  code(`# ============================================================
# CELL 9: TEXTUAL XAI (LAYER INTEGRATED GRADIENTS) & FAITHFULNESS
# ============================================================
from captum.attr import LayerIntegratedGradients

def explain_review_text_ig(model, item_dict, n_steps=20):
    """Chạy LayerIntegratedGradients nhanh trên cặp (Ad </s> Review), chỉ quy thuộc cho phần Bình luận."""
    model.eval()
    b = {k: (v.unsqueeze(0).to(DEVICE) if torch.is_tensor(v) else [v]) for k, v in item_dict.items()}
    pair_ids = b['pair_input_ids']
    pair_mask = b['pair_attention_mask']

    # Tìm vị trí phân tách </s> giữa Quảng cáo và Bình luận để chỉ che phần Bình luận trong baseline
    ids_list = pair_ids.squeeze(0).detach().cpu().tolist()
    sep_positions = [i for i, tid in enumerate(ids_list) if tid == tokenizer.sep_token_id]
    rev_start = (sep_positions[1] + 1) if len(sep_positions) >= 2 else (sep_positions[0] + 1 if sep_positions else 1)

    baseline_ids = pair_ids.clone()
    for pos in range(rev_start, len(ids_list)):
        if ids_list[pos] not in (tokenizer.sep_token_id, tokenizer.pad_token_id):
            baseline_ids[0, pos] = tokenizer.pad_token_id

    def forward_text_only(input_ids_var):
        bsz = input_ids_var.size(0)
        return model.forward_text_logit(input_ids_var, pair_mask.expand(bsz, -1))

    with torch.enable_grad():
        lig = LayerIntegratedGradients(forward_text_only, model.text_encoder.embeddings)
        attributions = lig.attribute(inputs=pair_ids, baselines=baseline_ids, n_steps=n_steps, internal_batch_size=8)
    scores = attributions.sum(dim=-1).squeeze(0).detach().cpu().numpy()

    tokens = tokenizer.convert_ids_to_tokens(ids_list)

    # Ghép subword phần Bình luận (hỗ trợ cả SentencePiece '▁' và BPE '@@')
    words, word_scores, token_groups = [], [], []
    cur_word, cur_score, cur_idxs = '', 0.0, []
    is_sp = any(t.startswith('▁') for t in tokens)
    for pos in range(rev_start, len(tokens)):
        tok, sc = tokens[pos], scores[pos]
        if tok in (tokenizer.cls_token, tokenizer.sep_token, tokenizer.pad_token):
            continue
        if is_sp:
            if tok.startswith('▁'):
                if cur_word:
                    words.append(cur_word); word_scores.append(cur_score); token_groups.append(cur_idxs)
                cur_word, cur_score, cur_idxs = tok[1:], float(sc), [pos]
            else:
                cur_word += tok; cur_score += float(sc); cur_idxs.append(pos)
        else:
            if tok.endswith('@@'):
                cur_word += tok[:-2]; cur_score += float(sc); cur_idxs.append(pos)
            else:
                cur_word += tok; cur_score += float(sc); cur_idxs.append(pos)
                words.append(cur_word.replace('_', ' ')); word_scores.append(cur_score); token_groups.append(cur_idxs)
                cur_word, cur_score, cur_idxs = '', 0.0, []
    if cur_word:
        words.append(cur_word.replace('_', ' ')); word_scores.append(cur_score); token_groups.append(cur_idxs)

    with torch.no_grad():
        prob_tx = torch.sigmoid(forward_text_only(pair_ids)).item()
    return words, np.array(word_scores), token_groups, prob_tx

def eval_text_faithfulness(model, dataset, indices, top_ratio=0.20):
    comps, suffs, rand_comps = [], [], []
    rng = np.random.default_rng(SEED)
    for idx in tqdm(indices, desc="Đo Text Comprehensiveness & Sufficiency"):
        item = dataset[idx]
        words, w_scores, groups, p_orig = explain_review_text_ig(model, item, n_steps=16)
        if len(words) < 4:
            continue
        k = max(1, int(round(len(words) * top_ratio)))
        top_g = np.argsort(-w_scores)[:k]
        rand_g = rng.choice(len(words), size=k, replace=False)

        b = {k_: (v.unsqueeze(0).to(DEVICE) if torch.is_tensor(v) else [v]) for k_, v in item.items()}
        orig_ids = b['pair_input_ids'].clone()

        @torch.no_grad()
        def eval_masked(keep_or_drop_groups, mode='drop'):
            mod = orig_ids.clone()
            pos_set = {p for gi in keep_or_drop_groups for p in groups[gi]}
            if mode == 'drop':
                for p in pos_set:
                    mod[0, p] = tokenizer.pad_token_id
            else:
                all_pos = {p for grp in groups for p in grp}
                for p in (all_pos - pos_set):
                    mod[0, p] = tokenizer.pad_token_id
            return torch.sigmoid(model.forward_text_logit(mod, b['pair_attention_mask'])).item()

        p_drop = eval_masked(top_g, 'drop')
        p_keep = eval_masked(top_g, 'keep')
        p_rand = eval_masked(rand_g, 'drop')

        comps.append(p_orig - p_drop)
        suffs.append(p_orig - p_keep)
        rand_comps.append(p_orig - p_rand)

    return {
        'n_samples': len(comps),
        'top_ratio': top_ratio,
        'comprehensiveness_xai': round(float(np.mean(comps)), 4),
        'comprehensiveness_random': round(float(np.mean(rand_comps)), 4),
        'sufficiency_xai': round(float(np.mean(suffs)), 4),
    }

txt_pos_indices = [i for i, r in enumerate(test_rows) if r['textual_inconsistency'] == 1]
txt_faith = eval_text_faithfulness(model4, test_ds, txt_pos_indices[:40], top_ratio=0.20)
print("=== KẾT QUẢ KIỂM ĐỊNH ĐỘ TRUNG THỰC XAI VĂN BẢN ===")
print(f"  Số mẫu kiểm định (textual=1): {txt_faith['n_samples']}")
print(f"  Comprehensiveness (càng CAO càng tốt): {txt_faith['comprehensiveness_xai']:.4f}  (vs Bỏ ngẫu nhiên: {txt_faith['comprehensiveness_random']:.4f})")
print(f"  Sufficiency       (càng THẤP càng tốt): {txt_faith['sufficiency_xai']:.4f}")

# Hiển thị XAI Văn bản TRỰC QUAN: Tô màu đỏ/xanh trực tiếp từng từ tiếng Việt + Biểu đồ thanh Top từ khóa
from IPython.display import HTML, display as ipydisplay
import html as html_lib

def render_highlighted_review_html(row, words, w_scores, p_tx):
    mx = max(float(np.max(np.abs(w_scores))), 1e-6)
    spans = []
    for w, sc in zip(words, w_scores):
        norm = sc / mx
        if norm > 0.12:
            alpha = min(0.85, 0.18 + 0.70 * norm)
            bg = f"rgba(220, 38, 38, {alpha:.2f})"
            fg = "#fff" if alpha > 0.55 else "#7f1d1d"
        elif norm < -0.12:
            alpha = min(0.75, 0.18 + 0.60 * abs(norm))
            bg = f"rgba(22, 163, 74, {alpha:.2f})"
            fg = "#fff" if alpha > 0.55 else "#14532d"
        else:
            bg, fg = "transparent", "#0f172a"
        spans.append(f'<span style="background:{bg};color:{fg};padding:2px 4px;border-radius:4px;margin:1px;display:inline-block" title="score={sc:+.3f}">{html_lib.escape(w)}</span>')
    return (
        f'<div style="border:1.5px solid #cbd5e1;border-radius:10px;padding:12px 14px;margin:10px 0;background:#fff;font-family:sans-serif;line-height:1.8">'
        f'<div style="font-size:13px;color:#1e3a8a;font-weight:700">📦 {html_lib.escape(row["product_name"][:95])}</div>'
        f'<div style="font-size:12.5px;color:#475569;margin-bottom:6px">'
        f'review_id={row["review_id"]} | <b>P(Lệch mô tả) = <span style="color:#dc2626">{p_tx:.1%}</span></b> | Gold Aspects: <b>{", ".join(row["inconsistency_aspects"])}</b>'
        f' &nbsp; (<span style="background:rgba(220,38,38,.7);color:#fff;padding:1px 5px;border-radius:3px">Đỏ = gây nghi ngờ lệch</span> '
        f'<span style="background:rgba(22,163,74,.65);color:#fff;padding:1px 5px;border-radius:3px">Xanh = ủng hộ khớp</span>)</div>'
        f'<div style="font-size:14.5px">{"".join(spans)}</div></div>'
    )

print("\\n=== TRỰC QUAN HÓA XAI VĂN BẢN (TÔ MÀU TỪ KHÓA TRÊN 4 MẪU TEST GOLD) ===")
text_bar_cases = []
html_blocks = []
for idx in txt_pos_indices[:4]:
    r = test_rows[idx]
    words, w_scores, _, p_tx = explain_review_text_ig(model4, test_ds[idx], n_steps=20)
    html_blocks.append(render_highlighted_review_html(r, words, w_scores, p_tx))
    # Lọc bỏ các từ tiền tố hệ thống ("Bình luận:", "Thẻ đánh giá:", "dung_voi_mo_ta:", "|") để chỉ giữ từ thật của khách
    PREFIX_STOP = {'thẻ', 'đánh', 'giá:', 'bình', 'luận:', '|', 'dung_voi_mo_ta:', 'mau_sac:', 'chat_lieu:', ':', ',', '.'}
    keep_i = [i for i, w in enumerate(words) if w.lower().strip() not in PREFIX_STOP and len(w.strip()) > 1]
    top_i = sorted(keep_i, key=lambda i: -abs(w_scores[i]))[:8]
    text_bar_cases.append((r, [words[i] for i in top_i][::-1], [float(w_scores[i]) for i in top_i][::-1], p_tx))

ipydisplay(HTML("".join(html_blocks)))

fig, axes = plt.subplots(2, 2, figsize=(13, 7.5))
for ax, (r, w_list, s_list, p_tx) in zip(axes.flat, text_bar_cases):
    bar_cols = ['#dc2626' if s > 0 else '#16a34a' for s in s_list]
    ax.barh(range(len(w_list)), s_list, color=bar_cols, alpha=0.88)
    ax.set_yticks(range(len(w_list))); ax.set_yticklabels(w_list, fontsize=10)
    ax.axvline(0, color='#334155', lw=1)
    ax.set_title(f"review_id={r['review_id']} | P(Lệch chữ)={p_tx:.1%}\\nAspects: {', '.join(r['inconsistency_aspects'])}", fontsize=9.5)
    ax.set_xlabel('Điểm đóng góp Integrated Gradients (+ Lệch / - Khớp)', fontsize=8.5)
    ax.grid(axis='x', alpha=0.3)
plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'xai_text_highlights.png'), dpi=180)
plt.show()

# Lưu toàn bộ chỉ số Faithfulness XAI ra JSON
xai_metrics_out = {'visual_faithfulness': vis_faith, 'textual_faithfulness': txt_faith}
with open(os.path.join(RESULT_DIR, 'xai_faithfulness_metrics.json'), 'w', encoding='utf-8') as f:
    json.dump(xai_metrics_out, f, indent=2, ensure_ascii=False)`),

  // ==================== CELL 10 ====================
  md([
    '## Ô 10: Đồ thị Tri thức Thời trang (`Fashion Knowledge Graph` — NetworkX) & Xuất Báo cáo Giải thích Tổng hợp',
    '- Kết nối **Phân loại sản phẩm** → **Khía cạnh sai lệch** → **Bằng chứng ngôn ngữ/hình ảnh** → **Mức độ rủi ro & Khuyến nghị**.',
    '- Xuất sẵn file `test_predictions_with_xai.jsonl` và `fashion_kg.json` về Google Drive để nạp trực tiếp vào **Web Demo Streamlit** và **Chương 4 Báo cáo**.',
  ]),
  code(`# ============================================================
# CELL 10: FASHION KNOWLEDGE GRAPH (NETWORKX) & BÁO CÁO XAI TỔNG HỢP
# ============================================================
import networkx as nx

KG_RULES = {
    'color': {
        'vi': 'Sai lệch Màu sắc',
        'keywords': ['lệch màu', 'khác màu', 'sai màu', 'nhạt hơn', 'đậm hơn', 'xỉn', 'ố', 'màu khác', 'không giống màu', 'giao nhầm màu'],
        'severity': 'Trung bình – Cao',
        'action': 'Kiểm tra lại ánh sáng chụp ảnh studio và đồng bộ ảnh phân loại màu trên Shopee.',
    },
    'material': {
        'vi': 'Sai lệch Chất liệu / Độ dày',
        'keywords': ['mỏng', 'nóng', 'bí', 'xù', 'cứng', 'thô', 'ráp', 'nhăn', 'vải đểu', 'nhựa', 'không co giãn', 'xuyên thấu', 'kém chất lượng'],
        'severity': 'Cao',
        'action': 'Cảnh báo mô tả phóng đại chất liệu; yêu cầu shop bổ sung định lượng vải/ảnh cận chất.',
    },
    'size_fit': {
        'vi': 'Sai lệch Kích thước / Form dáng',
        'keywords': ['chật', 'rộng', 'ngắn', 'dài quá', 'nhỏ', 'bé', 'khó mặc', 'không vừa', 'lệch form', 'ôm quá', 'size bé', 'form nhỏ'],
        'severity': 'Trung bình',
        'action': 'Cập nhật lại bảng quy đổi chiều cao/cân nặng và khuyến nghị tăng/giảm size cho khách.',
    },
    'design': {
        'vi': 'Sai Kiểu dáng / Họa tiết / Giao sai mẫu',
        'keywords': ['khác hình', 'không giống ảnh', 'khác mẫu', 'sai mẫu', 'sai hình', 'không có logo', 'họa tiết khác', 'kiểu khác', 'giao nhầm'],
        'severity': 'Rất cao',
        'action': 'Gắn cờ cảnh báo gian lận hình ảnh quảng cáo hoặc lỗi đóng gói sai mẫu nghiêm trọng.',
    },
    'defect': {
        'vi': 'Lỗi gia công / Hỏng hóc',
        'keywords': ['rách', 'bung chỉ', 'chỉ thừa', 'bẩn', 'ố vàng', 'hỏng khóa', 'gãy', 'vỡ', 'lỗi', 'tuột', 'bong keo', 'móp'],
        'severity': 'Cao',
        'action': 'Yêu cầu kiểm duyệt QC trước khi đóng gói và ưu tiên hỗ trợ đổi trả.',
    },
}

# 1. Xây dựng Đồ thị Tri thức Fashion KG bằng NetworkX
G = nx.DiGraph()
G.add_node('ROOT', label='Không nhất quán Thời trang', node_type='root')
for asp, info in KG_RULES.items():
    G.add_node(asp, label=info['vi'], node_type='aspect', severity=info['severity'], action=info['action'])
    G.add_edge('ROOT', asp, relation='GỒM_KHÍA_CẠNH')
    for kw in info['keywords'][:6]:
        kw_id = f"kw_{asp}_{kw}"
        G.add_node(kw_id, label=kw, node_type='evidence')
        G.add_edge(asp, kw_id, relation='BẰNG_CHỨNG')

print(f"✅ Đã xây Fashion Knowledge Graph: {G.number_of_nodes()} nút, {G.number_of_edges()} cạnh.")

# Vẽ minh họa Đồ thị Tri thức Fashion KG
plt.figure(figsize=(13, 8))
pos = nx.spring_layout(G, k=0.65, seed=SEED)
colors = []
sizes = []
for n, d in G.nodes(data=True):
    if d['node_type'] == 'root':
        colors.append('#1e3a8a'); sizes.append(2200)
    elif d['node_type'] == 'aspect':
        colors.append('#dc2626'); sizes.append(1400)
    else:
        colors.append('#0f766e'); sizes.append(600)

nx.draw_networkx_edges(G, pos, alpha=0.35, arrows=True, edge_color='#64748b')
nx.draw_networkx_nodes(G, pos, node_color=colors, node_size=sizes, alpha=0.92)
labels = {n: d['label'] for n, d in G.nodes(data=True)}
nx.draw_networkx_labels(G, pos, labels=labels, font_size=7.5, font_color='white', font_weight='bold')
plt.title('Fashion Inconsistency Knowledge Graph (NetworkX)', fontsize=13, fontweight='bold')
plt.axis('off'); plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'fashion_knowledge_graph.png'), dpi=180)
plt.show()

# 2. Hàm sinh giải thích XAI bằng tiếng Việt tự nhiên kết hợp Model 4 + KG
def generate_vietnamese_xai_explanation(row, prob_ov, prob_tx, prob_vi, prob_asp_vec, top_words=None):
    th_ov = all_metrics['model4_proposed']['overall']['threshold']
    is_incon = prob_ov >= th_ov
    pred_aspects = [ASPECT_NAMES[i] for i, p in enumerate(prob_asp_vec) if p >= 0.45]
    text_low = (row.get('clean_review_text_norm') or row.get('clean_review_text') or '').lower()

    matched_kg = []
    for asp, info in KG_RULES.items():
        hits = [kw for kw in info['keywords'] if kw in text_low]
        if hits or asp in pred_aspects:
            matched_kg.append({
                'aspect': asp,
                'aspect_vi': info['vi'],
                'kg_keywords_hit': hits,
                'severity': info['severity'],
                'recommendation': info['action'],
            })

    if not is_incon:
        summary = f"NHẤT QUÁN (độ tin cậy {1 - prob_ov:.1%}). Ảnh thực tế và phản hồi khách hàng phù hợp với quảng cáo."
    else:
        reasons = []
        if prob_vi >= 0.5:
            reasons.append(f"phát hiện sai lệch hình ảnh ({prob_vi:.1%})")
        if prob_tx >= 0.5:
            reasons.append(f"phát hiện mâu thuẫn mô tả trong bình luận ({prob_tx:.1%})")
        asp_str = ", ".join(x['aspect_vi'] for x in matched_kg[:3]) or "Sai lệch tổng thể"
        kw_str = ", ".join(top_words[:4]) if top_words else ""
        summary = f"KHÔNG NHẤT QUÁN ({prob_ov:.1%}) — {'; '.join(reasons) or 'dấu hiệu đa phương thức'}. Khía cạnh: {asp_str}."
        if kw_str:
            summary += f" Từ khóa chính: [{kw_str}]."
    return {
        'verdict': 'KHÔNG NHẤT QUÁN' if is_incon else 'NHẤT QUÁN',
        'summary_vi': summary,
        'kg_reasoning': matched_kg,
    }

# 3. Xuất toàn bộ dự đoán Test Gold kèm giải thích XAI + KG (tự tải lại nếu vừa restart Colab)
if 'all_metrics' not in globals():
    with open(os.path.join(RESULT_DIR, 'ablation_results.json'), 'r', encoding='utf-8') as f:
        all_metrics = json.load(f)
if 'all_test_preds' not in globals() or 'model4_proposed' not in all_test_preds:
    m4_tp = predict_loader(model4, test_loader)
else:
    m4_tp = all_test_preds['model4_proposed']
out_xai_path = os.path.join(RESULT_DIR, 'test_predictions_with_xai.jsonl')
with open(out_xai_path, 'w', encoding='utf-8') as f:
    for i, r in enumerate(test_rows):
        exp = generate_vietnamese_xai_explanation(
            r, float(m4_tp['p_ov'][i]), float(m4_tp['p_tx'][i]), float(m4_tp['p_vi'][i]), m4_tp['p_asp'][i]
        )
        rec = {
            'review_id': str(r['review_id']),
            'product_name': r['product_name'],
            'sub_category': r['sub_category'],
            'matched_ad_image': r['matched_ad_image'],
            'primary_review_image': r['primary_review_image'],
            'clean_review_text': r['clean_review_text'],
            'gold_overall': int(r['overall_inconsistency']),
            'gold_visual': int(r['visual_inconsistency']),
            'gold_textual': int(r['textual_inconsistency']),
            'gold_aspects': r.get('inconsistency_aspects', []),
            'pred_prob_overall': round(float(m4_tp['p_ov'][i]), 4),
            'pred_prob_textual': round(float(m4_tp['p_tx'][i]), 4),
            'pred_prob_visual': round(float(m4_tp['p_vi'][i]), 4),
            'pred_prob_aspects': {a: round(float(m4_tp['p_asp'][i][j]), 4) for j, a in enumerate(ASPECT_NAMES)},
            'xai_explanation': exp,
        }
        f.write(json.dumps(rec, ensure_ascii=False) + '\\n')

with open(os.path.join(RESULT_DIR, 'fashion_kg.json'), 'w', encoding='utf-8') as f:
    json.dump(KG_RULES, f, indent=2, ensure_ascii=False)

# 4. Vẽ Thẻ Chẩn đoán XAI Đa phương thức 4 khung (Ảnh QC | Ảnh thật + Heatmap khoanh lỗi | Từ khóa XAI | Kết luận KG)
import textwrap
both_pos = [i for i, r in enumerate(test_rows) if r['visual_inconsistency'] == 1 and r['textual_inconsistency'] == 1]
card_idxs = (both_pos + [i for i, r in enumerate(test_rows) if r['overall_inconsistency'] == 1])[:3]

fig, axes = plt.subplots(len(card_idxs), 4, figsize=(16, 4.2 * len(card_idxs)))
if len(card_idxs) == 1:
    axes = np.expand_dims(axes, 0)

for row_i, idx in enumerate(card_idxs):
    r = test_rows[idx]
    hm224, _, prob_vi, alpha_vis = compute_visual_heatmap(model4, test_ds[idx])
    words, w_scores, _, prob_tx = explain_review_text_ig(model4, test_ds[idx], n_steps=16)
    top_i = np.argsort(-w_scores)[:6]
    top_w = [words[j] for j in top_i]
    top_s = [float(w_scores[j]) for j in top_i]

    ad_pil = Image.open(os.path.join(IMG_DIR, r['matched_ad_image'])).convert('RGB')
    rev_pil = Image.open(os.path.join(IMG_DIR, r['primary_review_image'])).convert('RGB')
    _, rev_blend = overlay_heatmap_with_box(rev_pil, hm224)

    exp = generate_vietnamese_xai_explanation(
        r, float(m4_tp['p_ov'][idx]), prob_tx, prob_vi, m4_tp['p_asp'][idx], top_words=top_w
    )

    axes[row_i, 0].imshow(ad_pil.resize((224, 224)))
    axes[row_i, 0].set_title(f"1. Ảnh Quảng cáo\\n{r.get('purchased_variant_primary','')[:26]}", fontsize=9.5, fontweight='bold')
    axes[row_i, 0].axis('off')

    axes[row_i, 1].imshow(rev_blend)
    axes[row_i, 1].set_title(f"2. Visual XAI (ViT Grad-CAM)\\nP(Lệch ảnh)={prob_vi:.1%} | α_vis={alpha_vis:.2f}", fontsize=9.5, fontweight='bold', color='#b91c1c')
    axes[row_i, 1].axis('off')

    axes[row_i, 2].barh(range(len(top_w)), top_s[::-1], color=['#dc2626' if s > 0 else '#16a34a' for s in top_s[::-1]], alpha=0.85)
    axes[row_i, 2].set_yticks(range(len(top_w))); axes[row_i, 2].set_yticklabels(top_w[::-1], fontsize=9.5)
    axes[row_i, 2].axvline(0, color='#334155', lw=0.8)
    axes[row_i, 2].set_title(f"3. Text XAI (Integrated Gradients)\\nP(Lệch chữ)={prob_tx:.1%}", fontsize=9.5, fontweight='bold', color='#1e3a8a')
    axes[row_i, 2].grid(axis='x', alpha=0.25)

    axes[row_i, 3].axis('off')
    kg_lines = [
        f"4. KẾT LUẬN: {exp['verdict']}",
        f"• Overall={float(m4_tp['p_ov'][idx]):.1%} | Text={prob_tx:.1%} | Vis={prob_vi:.1%}",
        f"• Gold Aspects: {', '.join(r.get('inconsistency_aspects', []))}",
        "",
        "Tóm tắt XAI:",
        *textwrap.wrap(exp['summary_vi'], width=36),
        "",
        "Bình luận khách:",
        *textwrap.wrap(r['clean_review_text'][:130], width=36),
    ]
    axes[row_i, 3].text(
        0.02, 0.96, "\\n".join(kg_lines), va='top', ha='left', fontsize=8.5,
        bbox=dict(boxstyle='round,pad=0.5', facecolor='#f8fafc', edgecolor='#94a3b8')
    )

plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'xai_end_to_end_cards.png'), dpi=180)
plt.show()

print("\\n🎉 HOÀN TẤT TOÀN BỘ HUẤN LUYỆN 4 MÔ HÌNH & XAI!")
print("Tất cả file kết quả & mô hình đã lưu an toàn trên Google Drive:")
print("  📁 Models :", MODEL_DIR)
print("  📁 Results:", RESULT_DIR)
for fn in sorted(os.listdir(RESULT_DIR)):
    print("    -", fn)`),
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

const outPath = path.join(process.cwd(), 'notebooks', '02_train_models_and_xai_colab.ipynb');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(nb, null, 2), 'utf8');
console.log('Generated notebook:', outPath, '| Cells:', cells.length, '| Bytes:', fs.statSync(outPath).size);
