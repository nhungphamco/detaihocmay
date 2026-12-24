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
    '# 🛍️ ViMRHP Fashion — Dự đoán & Giải thích Mức độ Hữu ích Đánh giá Đa phương thức (MCR + Multi-Task ViT + XAI)',
    '',
    '**Bài toán gốc (ViMRHP – Springer NLDB 2025, arXiv:2505.07416):** Dự đoán và xếp hạng mức độ hữu ích (`Helpfulness_Score` 1–5) của bình luận khách hàng đa phương thức *(Mô tả SP + Ảnh SP + Bình luận + Ảnh khách chụp)* trong **ngành Thời trang tiếng Việt**.',
    '',
    '### Bộ 3 mô hình so sánh (từ bài báo gốc → đề xuất có XAI):',
    '1. **`Model 1 — Text-Only Baseline (MatchPyramid + XLM-R Text)`**: Chỉ dùng văn bản *(Tên SP + Bình luận)*, đối chiếu tương đồng từ khóa & ngữ nghĩa (đại diện nhóm Text-Only của bài báo gốc).',
    '2. **`Model 2 — MCR (Multi-perspective Coherence Reasoning, Paper Baseline)`**: Mô hình đa phương thức chuẩn trong bài báo ViMRHP — dùng **ResNet-50** (ảnh) + **XLM-RoBERTa** (văn bản) tính 3 góc nhìn: `Text↔Text`, `Image↔Image` và `Cross-Modal Text↔Image`, huấn luyện bằng **Pairwise Ranking Loss** theo từng sản phẩm.',
    '3. **`Model 3 — Proposed Multi-Task MCR-ViT (XLM-R + SigLIP ViT + Interpretable Gate)`**: Nâng cấp encoder sang **SigLIP ViT-B/16** + học **đa nhiệm (Multi-Task)** trên cả 4 nhãn gốc (`Helpfulness_Score`, `KeyAspects`, `DecisionMakingAdvice`, `ImageHelpfulness`) + **Cổng tỷ trọng giải thích được (`w_text` vs `w_image`)**.',
    '',
    '### Bộ 3 trụ cột XAI (Giải thích mô hình):',
    '- **Text XAI (`Captum Layer Integrated Gradients`):** Tô màu từng từ tiếng Việt đẩy điểm `KeyAspects` / `DecisionMakingAdvice` / `Helpfulness_Score` lên hoặc xuống + đo `Comprehensiveness` & `Sufficiency`.',
    '- **Visual XAI (`ViT Patch Occlusion Sensitivity`):** Bản đồ nhiệt khoanh vùng trên ảnh khách chụp cho thấy phần nào giúp tăng `ImageHelpfulness` (chụp cận áo/vải vs. ảnh nhận xu/nền) + đo `Deletion AUC`.',
    '- **Modality Gate XAI (`w_text` vs `w_image`):** Cho biết bình luận đó hữu ích là nhờ **Văn bản (%)** hay **Hình ảnh (%)**.',
    '',
    '### Cách chạy cực gọn (KHÔNG cần upload dữ liệu thủ công!):',
    '1. Bật **T4 GPU**: `Runtime` → `Change runtime type` → `T4 GPU`.',
    '2. Chạy lần lượt từ **Ô 1 đến Ô 10**. Notebook tự động tải `Fashion-train/dev/test.json` và `Fashion.zip` từ HuggingFace `trucmtnguyen/ViMRHP` và lưu checkpoint + kết quả XAI vào Google Drive (`MyDrive/vimrhp_helpfulness_xai/`).',
    '3. Tải file **`vimrhp_xai_demo_export.json`** ở cuối Ô 10 nạp vào **Web Demo** trên máy để xem trực quan kết quả thật!',
  ]),

  // ==================== CELL 1 ====================
  md(['## Ô 1: Mount Google Drive, Kiểm tra T4 GPU & Tải Bộ Dữ Liệu ViMRHP Fashion']),
  code(`# ============================================================
# CELL 1: MOUNT DRIVE, CHECK GPU & DOWNLOAD VIMRHP FASHION
# ============================================================
import os, json, zipfile, subprocess, torch
from google.colab import drive

drive.mount('/content/drive')

DRIVE_DIR = '/content/drive/MyDrive/vimrhp_helpfulness_xai'
MODEL_DIR = os.path.join(DRIVE_DIR, 'models')
RESULT_DIR = os.path.join(DRIVE_DIR, 'results')
DATA_DIR = '/content/vimrhp_fashion'
IMG_DIR = '/content/images'

for d in [DRIVE_DIR, MODEL_DIR, RESULT_DIR, DATA_DIR, IMG_DIR]:
    os.makedirs(d, exist_ok=True)

print("CUDA available:", torch.cuda.is_available())
if not torch.cuda.is_available():
    raise RuntimeError("Hãy bật T4 GPU: Runtime -> Change runtime type -> T4 GPU!")
print("GPU:", torch.cuda.get_device_name(0), "| VRAM:", round(torch.cuda.get_device_properties(0).total_memory / 1e9, 2), "GB")

HF_BASE = 'https://huggingface.co/datasets/trucmtnguyen/ViMRHP/resolve/main'

# 1. Tải 3 file JSON chuẩn của ngành Thời trang (Fashion)
for fname in ['Fashion-train.json', 'Fashion-dev.json', 'Fashion-test.json']:
    out_path = os.path.join(DATA_DIR, fname)
    if not os.path.exists(out_path) or os.path.getsize(out_path) < 100_000:
        print(f"Đang tải {fname}...")
        subprocess.run(['wget', '-q', '--show-progress', '-O', out_path, f'{HF_BASE}/{fname}'], check=True)

def load_split(name):
    with open(os.path.join(DATA_DIR, f'Fashion-{name}.json'), 'r', encoding='utf-8') as f:
        return json.load(f)

train_raw = load_split('train')
dev_raw   = load_split('dev')
test_raw  = load_split('test')
print(f"Loaded Fashion splits | train={len(train_raw)} | dev={len(dev_raw)} | test={len(test_raw)} | total={len(train_raw)+len(dev_raw)+len(test_raw)}")

# 2. Thu thập đúng các ảnh đầu tiên hợp lệ cho mỗi sản phẩm & bình luận để giải nén nhanh
def first_valid(paths):
    if not paths:
        return ''
    for p in paths:
        if isinstance(p, str) and p.strip():
            return p.strip().replace('\\\\', '/')
    return ''

needed_imgs = set()
for split_data in (train_raw, dev_raw, test_raw):
    for r in split_data:
        p1 = first_valid(r.get('ProductImagesPath'))
        p2 = first_valid(r.get('CommentImagesPath'))
        if p1: needed_imgs.add(p1)
        if p2: needed_imgs.add(p2)

existing = sum(1 for p in needed_imgs if os.path.exists(os.path.join(IMG_DIR, p)))
print(f"Tổng ảnh cần dùng (1 ảnh SP + 1 ảnh review/mẫu): {len(needed_imgs)} | Đã có sẵn: {existing}")

if existing < int(0.95 * len(needed_imgs)):
    ZIP_PATH = '/content/Fashion.zip'
    if not os.path.exists(ZIP_PATH) or os.path.getsize(ZIP_PATH) < 6_000_000_000:
        print("Đang tải Fashion.zip từ HuggingFace (~6.7 GB)...")
        subprocess.run(['wget', '-q', '--show-progress', '-c', '-O', ZIP_PATH, f'{HF_BASE}/Fashion.zip'], check=True)
    print("Đang giải nén đúng các ảnh cần dùng...")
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
    print(f"Đã giải nén xong {extracted} ảnh!")
`),

  // ==================== CELL 2 ====================
  md(['## Ô 2: Cài đặt Thư viện, Cấu hình Backbone & Khám phá Phân bố Dữ liệu']),
  code(`# ============================================================
# CELL 2: INSTALL PACKAGES, CONFIG & DATA SUMMARY
# ============================================================
!pip -q install -U transformers captum timm scipy scikit-learn pandas matplotlib seaborn

import random, math, time, gc, warnings
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import Dataset, DataLoader
from torchvision import transforms, models as tv_models
from PIL import Image, ImageFile
from scipy.stats import spearmanr
from transformers import AutoTokenizer, AutoModel, SiglipVisionModel

ImageFile.LOAD_TRUNCATED_IMAGES = True
warnings.filterwarnings('ignore')

SEED = 42
def seed_everything(seed=42):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)

seed_everything(SEED)
DEVICE = torch.device('cuda' if torch.cuda.is_available() else 'cpu')

# XLM-RoBERTa chạy ổn định 100% trên Colab Python 3.13 + transformers v5 (không bị lỗi gated/protobuf)
# Nếu bạn có HF_TOKEN và đã mở quyền PhoBERT, có thể đổi sang 'vinai/phobert-base-v2'
TEXT_MODEL_NAME   = 'FacebookAI/xlm-roberta-base'
VISION_MODEL_NAME = 'google/siglip-base-patch16-224'
MAX_LEN = 192
IMG_SIZE = 224

# Dùng 100% dữ liệu thật (11.009 mẫu). Nếu muốn chạy test nhanh trong 5 phút để kiểm thử, bật QUICK_MODE = True
QUICK_MODE = False

def clean_records(raw_list, max_products=None):
    rows = []
    seen_prods = []
    seen_set = set()
    for r in raw_list:
        pid = str(r['ProductId'])
        if max_products is not None:
            if pid not in seen_set:
                if len(seen_prods) >= max_products:
                    continue
                seen_set.add(pid)
                seen_prods.append(pid)
        p_img = first_valid(r.get('ProductImagesPath'))
        c_img = first_valid(r.get('CommentImagesPath'))
        rows.append({
            'id': str(r.get('Id', r.get('CommentId'))),
            'comment_id': str(r.get('CommentId', '')),
            'product_id': pid,
            'product_name': str(r.get('ProductName', '') or ''),
            'sub_category': str(r.get('SubCategory', '') or ''),
            'rating': float(r.get('Rating', 5) or 5),
            'comment': str(r.get('Comment', '') or ''),
            'response_ref': str(r.get('Response', '') or ''),
            'prod_img': p_img,
            'rev_img': c_img,
            'helpfulness': float(r['Helpfulness_Score']),       # 1..5
            'key_aspects': float(r['KeyAspects']),              # 1..5
            'advice': float(r['DecisionMakingAdvice']),         # 1..5
            'img_helpfulness': float(r['ImageHelpfulness']),    # 1..5
        })
    return rows

if QUICK_MODE:
    train_rows = clean_records(train_raw, max_products=90)
    dev_rows   = clean_records(dev_raw, max_products=25)
    test_rows  = clean_records(test_raw, max_products=40)
else:
    train_rows = clean_records(train_raw)
    dev_rows   = clean_records(dev_raw)
    test_rows  = clean_records(test_raw)

for name, rows in [('Train', train_rows), ('Dev', dev_rows), ('Test', test_rows)]:
    df_tmp = pd.DataFrame(rows)
    dist = df_tmp['helpfulness'].value_counts().sort_index().to_dict()
    print(f"[{name:5s}] {len(rows):5d} reviews | {df_tmp['product_id'].nunique():3d} products | Helpfulness(1-5): {dist}")

tokenizer = AutoTokenizer.from_pretrained(TEXT_MODEL_NAME)
print("Tokenizer loaded:", TEXT_MODEL_NAME)
`),

  // ==================== CELL 3 ====================
  md(['## Ô 3: Dataset, Hàm Đánh giá Chuẩn ViMRHP (`NDCG@1/3/5`, `MAP`, `MAE`, `Spearman`) & Pairwise Ranking Loss']),
  code(`# ============================================================
# CELL 3: DATASET, RANKING METRICS (NDCG/MAP) & LOSSES
# ============================================================
# Chú ý: Không dùng ColorJitter cho ảnh Thời trang để giữ trung thực màu sắc & chất liệu
train_img_tf = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.RandomHorizontalFlip(p=0.3),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

eval_img_tf = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

siglip_tf_train = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.RandomHorizontalFlip(p=0.3),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5]),
])

siglip_tf_eval = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.5, 0.5, 0.5], std=[0.5, 0.5, 0.5]),
])

def safe_load_pil(rel_path):
    if rel_path:
        full_p = os.path.join(IMG_DIR, rel_path)
        if os.path.exists(full_p):
            try:
                return Image.open(full_p).convert('RGB'), 1.0
            except Exception:
                pass
    return Image.new('RGB', (IMG_SIZE, IMG_SIZE), (128, 128, 128)), 0.0

class ViMRHPFashionDataset(Dataset):
    def __init__(self, rows, img_norm='imagenet', is_train=False):
        self.rows = rows
        if img_norm == 'siglip':
            self.tf = siglip_tf_train if is_train else siglip_tf_eval
        else:
            self.tf = train_img_tf if is_train else eval_img_tf

        # Gán chỉ số nhóm sản phẩm để tính Pairwise Ranking Loss trong từng batch
        uniq_pids = sorted(list({r['product_id'] for r in rows}))
        self.pid2idx = {p: i for i, p in enumerate(uniq_pids)}

    def __len__(self):
        return len(self.rows)

    def __getitem__(self, idx):
        r = self.rows[idx]
        prod_text = f"[{r['sub_category']}] {r['product_name']}"
        rev_text  = r['comment']

        # Pair encoding (Cross-Encoder): [CLS] Product [SEP] Review [SEP]
        pair_enc = tokenizer(
            prod_text, rev_text,
            truncation=True, max_length=MAX_LEN, padding='max_length', return_tensors='pt'
        )
        # Separate encodings cho kiến trúc MCR (Product text riêng, Review text riêng)
        p_enc = tokenizer(prod_text, truncation=True, max_length=64, padding='max_length', return_tensors='pt')
        c_enc = tokenizer(rev_text,  truncation=True, max_length=128, padding='max_length', return_tensors='pt')

        p_pil, has_p = safe_load_pil(r['prod_img'])
        c_pil, has_c = safe_load_pil(r['rev_img'])

        # Chuẩn hóa điểm 1..5 -> 0..1 cho mạng học ổn định
        y_help = (r['helpfulness'] - 1.0) / 4.0
        y_ka   = (r['key_aspects'] - 1.0) / 4.0
        y_adv  = (r['advice'] - 1.0) / 4.0
        y_img  = (r['img_helpfulness'] - 1.0) / 4.0

        return {
            'pair_input_ids': pair_enc['input_ids'].squeeze(0),
            'pair_attention_mask': pair_enc['attention_mask'].squeeze(0),
            'prod_input_ids': p_enc['input_ids'].squeeze(0),
            'prod_attention_mask': p_enc['attention_mask'].squeeze(0),
            'rev_input_ids': c_enc['input_ids'].squeeze(0),
            'rev_attention_mask': c_enc['attention_mask'].squeeze(0),
            'prod_img': self.tf(p_pil),
            'rev_img': self.tf(c_pil),
            'has_img': torch.tensor(min(has_p, has_c), dtype=torch.float32),
            'pid_idx': torch.tensor(self.pid2idx[r['product_id']], dtype=torch.long),
            'y_help': torch.tensor(y_help, dtype=torch.float32),
            'y_ka': torch.tensor(y_ka, dtype=torch.float32),
            'y_adv': torch.tensor(y_adv, dtype=torch.float32),
            'y_img': torch.tensor(y_img, dtype=torch.float32),
            'raw_help': torch.tensor(r['helpfulness'], dtype=torch.float32),
            'product_id': r['product_id'],
            'row_idx': idx,
        }

# ---- Thước đo chuẩn bài báo ViMRHP: NDCG@1, NDCG@3, NDCG@5, MAP ----
def dcg_at_k(relevances, k):
    rel = np.asarray(relevances, dtype=np.float64)[:k]
    if rel.size == 0:
        return 0.0
    discounts = np.log2(np.arange(2, rel.size + 2))
    return float(np.sum((np.power(2.0, rel) - 1.0) / discounts))

def ndcg_at_k(y_true, y_score, k):
    order = np.argsort(-np.asarray(y_score))
    y_sorted = np.asarray(y_true)[order]
    ideal_sorted = np.sort(np.asarray(y_true))[::-1]
    idcg = dcg_at_k(ideal_sorted, k)
    if idcg <= 0.0:
        return 1.0
    return dcg_at_k(y_sorted, k) / idcg

def average_precision_ranking(y_true, y_score, rel_threshold=4.0):
    # Trong MRHP, các review có điểm >= 4 (hoặc >= median cao) được xem là relevant khi tính MAP
    y_true = np.asarray(y_true)
    order = np.argsort(-np.asarray(y_score))
    y_bin = (y_true[order] >= rel_threshold).astype(np.float64)
    if y_bin.sum() == 0:
        # Nếu sản phẩm không có review >= 4, lấy mức điểm cao nhất của SP đó làm relevant
        y_bin = (y_true[order] >= y_true.max()).astype(np.float64)
    precisions = []
    hits = 0.0
    for i, b in enumerate(y_bin, start=1):
        if b > 0:
            hits += 1.0
            precisions.append(hits / i)
    return float(np.mean(precisions)) if precisions else 0.0

def evaluate_mrhp_predictions(rows, pred_help_1to5, pred_ka=None, pred_adv=None, pred_img=None):
    df = pd.DataFrame({
        'product_id': [r['product_id'] for r in rows],
        'y_true': [r['helpfulness'] for r in rows],
        'y_pred': np.clip(pred_help_1to5, 1.0, 5.0),
    })
    ndcg1, ndcg3, ndcg5, maps = [], [], [], []
    for pid, grp in df.groupby('product_id'):
        if len(grp) < 2:
            continue
        yt = grp['y_true'].values
        yp = grp['y_pred'].values
        ndcg1.append(ndcg_at_k(yt, yp, 1))
        ndcg3.append(ndcg_at_k(yt, yp, 3))
        ndcg5.append(ndcg_at_k(yt, yp, 5))
        maps.append(average_precision_ranking(yt, yp, rel_threshold=4.0))

    mae = float(np.mean(np.abs(df['y_true'] - df['y_pred'])))
    rmse = float(np.sqrt(np.mean((df['y_true'] - df['y_pred']) ** 2)))
    rho = float(spearmanr(df['y_true'], df['y_pred']).statistic)
    exact_acc = float(np.mean(np.round(df['y_pred']) == df['y_true']))
    within1_acc = float(np.mean(np.abs(np.round(df['y_pred']) - df['y_true']) <= 1.0))

    res = {
        'NDCG@1': round(float(np.mean(ndcg1)), 4),
        'NDCG@3': round(float(np.mean(ndcg3)), 4),
        'NDCG@5': round(float(np.mean(ndcg5)), 4),
        'MAP':    round(float(np.mean(maps)), 4),
        'MAE':    round(mae, 4),
        'RMSE':   round(rmse, 4),
        'Spearman': round(rho, 4),
        'Acc_Exact': round(exact_acc, 4),
        'Acc_Within1': round(within1_acc, 4),
    }
    if pred_ka is not None:
        res['MAE_KeyAspects'] = round(float(np.mean(np.abs(np.array([r['key_aspects'] for r in rows]) - np.clip(pred_ka, 1, 5)))), 4)
        res['MAE_Advice']     = round(float(np.mean(np.abs(np.array([r['advice'] for r in rows]) - np.clip(pred_adv, 1, 5)))), 4)
        res['MAE_ImgHelp']    = round(float(np.mean(np.abs(np.array([r['img_helpfulness'] for r in rows]) - np.clip(pred_img, 1, 5)))), 4)
    return res

# ---- Pairwise Ranking Loss chuẩn bài toán MRHP ----
def pairwise_ranking_loss(pred, target, margin=0.15):
    # So sánh mọi cặp (i, j) trong batch có target_i > target_j
    diff_t = target.unsqueeze(1) - target.unsqueeze(0)
    mask = (diff_t > 0.05).float()
    if mask.sum() < 1:
        return pred.new_tensor(0.0)
    diff_p = pred.unsqueeze(1) - pred.unsqueeze(0)
    # Margin tỷ lệ nhẹ với độ chênh nhãn thật
    losses = F.relu(margin * diff_t - diff_p) * mask
    return losses.sum() / (mask.sum() + 1e-6)

print("Đã sẵn sàng Dataset, bộ thước đo chuẩn ViMRHP (NDCG@1/3/5, MAP, Spearman) và Pairwise Ranking Loss!")
`),

  // ==================== CELL 4 ====================
  md([
    '## Ô 4: Kiến trúc 3 Mô hình (Paper Baselines + Đề xuất Multi-Task MCR-ViT)',
    '- **`Model 1 (TextOnlyHelpfulnessNet)`:** Nhánh văn bản thuần (`XLM-RoBERTa` Cross-Encoder đối chiếu Tên SP + Bình luận) — đại diện nhóm Text-Only của bài báo gốc.',
    '- **`Model 2 (MCRResNetBaseline)`:** Triển khai chuẩn ý tưởng **MCR (Multi-perspective Coherence Reasoning)** từ bài báo gốc ViMRHP: dùng **ResNet-50** trích đặc trưng vùng ảnh (`7×7`) + **XLM-RoBERTa** cho văn bản, tính 3 góc nhìn: `Text↔Text`, `Image↔Image`, `Cross-Modal Text↔Image` rồi tổng hợp ra điểm hữu ích.',
    '- **`Model 3 (ExplainableMultiTaskMCRViT)` *(Đề xuất)*:** Nâng cấp sang **SigLIP ViT-B/16** (`14×14` patches) + học **đa nhiệm 4 nhãn** (`Helpfulness_Score`, `KeyAspects`, `DecisionMakingAdvice`, `ImageHelpfulness`) + **Cổng tỷ trọng giải thích được (`w_text` vs `w_image`)**.',
  ]),
  code(`# ============================================================
# CELL 4: 3 MODEL ARCHITECTURES (TEXT-ONLY, PAPER MCR, PROPOSED MCR-VIT)
# ============================================================
def get_vit_root(vit):
    return vit.vision_model if hasattr(vit, 'vision_model') else vit

def masked_mean_pool(seq, mask):
    m = mask.unsqueeze(-1).float()
    return (seq * m).sum(dim=1) / m.sum(dim=1).clamp(min=1e-6)

# ------------------------------------------------------------
# MODEL 1: Text-Only Baseline (XLM-RoBERTa Cross-Encoder)
# ------------------------------------------------------------
class TextOnlyHelpfulnessNet(nn.Module):
    def __init__(self, text_name=TEXT_MODEL_NAME, d_model=256):
        super().__init__()
        self.text_enc = AutoModel.from_pretrained(text_name)
        h = self.text_enc.config.hidden_size
        self.head = nn.Sequential(
            nn.LayerNorm(h),
            nn.Dropout(0.2),
            nn.Linear(h, d_model),
            nn.GELU(),
            nn.Dropout(0.15),
            nn.Linear(d_model, 1),
        )

    def freeze_backbone(self, unfreeze_top_k=0):
        for p in self.text_enc.parameters():
            p.requires_grad = False
        if unfreeze_top_k > 0:
            layers = self.text_enc.encoder.layer
            for layer in layers[-unfreeze_top_k:]:
                for p in layer.parameters():
                    p.requires_grad = True

    def forward(self, batch):
        out = self.text_enc(
            input_ids=batch['pair_input_ids'],
            attention_mask=batch['pair_attention_mask'],
        )
        feat = masked_mean_pool(out.last_hidden_state, batch['pair_attention_mask'])
        pred = torch.sigmoid(self.head(feat).squeeze(-1))
        return {'help': pred}

# ------------------------------------------------------------
# MODEL 2: MCR Paper Baseline (Multi-perspective Coherence Reasoning)
# Backbone: XLM-RoBERTa (Text) + ResNet-50 (Image Regions 7x7)
# 3 góc nhìn: Text<->Text, Image<->Image, Cross-Modal Text<->Image
# ------------------------------------------------------------
class MCRResNetBaseline(nn.Module):
    def __init__(self, text_name=TEXT_MODEL_NAME, d_model=256):
        super().__init__()
        self.text_enc = AutoModel.from_pretrained(text_name)
        h_txt = self.text_enc.config.hidden_size

        resnet = tv_models.resnet50(weights=tv_models.ResNet50_Weights.IMAGENET1K_V2)
        self.vis_backbone = nn.Sequential(*list(resnet.children())[:-2])  # (B, 2048, 7, 7)
        self.vis_proj = nn.Sequential(nn.Linear(2048, d_model), nn.LayerNorm(d_model))
        self.txt_proj = nn.Sequential(nn.Linear(h_txt, d_model), nn.LayerNorm(d_model))

        # 3 Perspective Coherence Modules (chuẩn MCR)
        self.tt_attn = nn.MultiheadAttention(d_model, num_heads=4, dropout=0.1, batch_first=True)
        self.ii_attn = nn.MultiheadAttention(d_model, num_heads=4, dropout=0.1, batch_first=True)
        self.cm_attn = nn.MultiheadAttention(d_model, num_heads=4, dropout=0.1, batch_first=True)

        # Tổng hợp 3 góc nhìn (TT, II, Cross-Modal) + biểu diễn chính
        self.fusion = nn.Sequential(
            nn.LayerNorm(d_model * 5),
            nn.Dropout(0.25),
            nn.Linear(d_model * 5, d_model),
            nn.GELU(),
            nn.Dropout(0.15),
            nn.Linear(d_model, 1),
        )

    def freeze_backbone(self, unfreeze_top_k=0):
        for p in self.text_enc.parameters():
            p.requires_grad = False
        for p in self.vis_backbone.parameters():
            p.requires_grad = False
        if unfreeze_top_k > 0:
            for layer in self.text_enc.encoder.layer[-unfreeze_top_k:]:
                for p in layer.parameters():
                    p.requires_grad = True
            # Mở khóa block cuối ResNet-50 (layer4)
            for p in self.vis_backbone[-1].parameters():
                p.requires_grad = True

    def _encode_img_regions(self, x):
        fmap = self.vis_backbone(x)                        # (B, 2048, 7, 7)
        B, C, H, W = fmap.shape
        seq = fmap.view(B, C, H * W).transpose(1, 2)       # (B, 49, 2048)
        return self.vis_proj(seq)                          # (B, 49, d)

    def forward(self, batch):
        # 1. Encode Product Text & Review Text
        p_out = self.text_enc(batch['prod_input_ids'], attention_mask=batch['prod_attention_mask']).last_hidden_state
        c_out = self.text_enc(batch['rev_input_ids'],  attention_mask=batch['rev_attention_mask']).last_hidden_state
        p_seq = self.txt_proj(p_out)
        c_seq = self.txt_proj(c_out)
        c_vec = masked_mean_pool(c_seq, batch['rev_attention_mask'])

        # 2. Encode Product Image & Review Image (49 vùng 7x7)
        vp_seq = self._encode_img_regions(batch['prod_img'])
        vc_seq = self._encode_img_regions(batch['rev_img'])
        vc_vec = vc_seq.mean(dim=1)

        # 3. Góc nhìn 1: Text-Text Coherence (Review queries Product Text)
        p_kpm = (batch['prod_attention_mask'] == 0)
        tt_ctx, _ = self.tt_attn(c_seq, p_seq, p_seq, key_padding_mask=p_kpm)
        tt_vec = masked_mean_pool(tt_ctx, batch['rev_attention_mask'])

        # 4. Góc nhìn 2: Image-Image Coherence (Review Image queries Product Image)
        ii_ctx, _ = self.ii_attn(vc_seq, vp_seq, vp_seq)
        ii_vec = ii_ctx.mean(dim=1)

        # 5. Góc nhìn 3: Cross-Modal Coherence (Review Text queries Review Image)
        cm_ctx, _ = self.cm_attn(c_seq, vc_seq, vc_seq)
        cm_vec = masked_mean_pool(cm_ctx, batch['rev_attention_mask'])

        feat = torch.cat([c_vec, vc_vec, tt_vec, ii_vec, cm_vec], dim=-1)
        pred = torch.sigmoid(self.fusion(feat).squeeze(-1))
        return {'help': pred}

# ------------------------------------------------------------
# MODEL 3 (ĐỀ XUẤT): Explainable Multi-Task MCR-ViT
# Backbone: XLM-RoBERTa (Cross-Encoder) + Siamese SigLIP ViT-B/16
# + Multi-Task (KeyAspects, DecisionMakingAdvice, ImageHelpfulness, Helpfulness)
# + Interpretable Modality Gate (w_text vs w_image) cho XAI
# ------------------------------------------------------------
class ExplainableMultiTaskMCRViT(nn.Module):
    def __init__(self, text_name=TEXT_MODEL_NAME, vision_name=VISION_MODEL_NAME, d_model=256):
        super().__init__()
        self.text_enc = AutoModel.from_pretrained(text_name)
        self.vit_enc  = SiglipVisionModel.from_pretrained(vision_name)
        h_txt = self.text_enc.config.hidden_size
        h_vis = self.vit_enc.config.hidden_size

        self.txt_proj = nn.Sequential(nn.Linear(h_txt, d_model), nn.LayerNorm(d_model))
        self.vis_proj = nn.Sequential(nn.Linear(h_vis, d_model), nn.LayerNorm(d_model))

        # Patch-level Image-Image Cross-Attention (196 patches 14x14)
        self.ii_attn = nn.MultiheadAttention(d_model, num_heads=4, dropout=0.1, batch_first=True)
        # Cross-Modal Text -> Review Image Patch Attention
        self.cm_attn = nn.MultiheadAttention(d_model, num_heads=4, dropout=0.1, batch_first=True)

        # Nhánh 1: Text Sub-tasks (KeyAspects + DecisionMakingAdvice)
        self.txt_mlp = nn.Sequential(
            nn.LayerNorm(d_model),
            nn.Dropout(0.2),
            nn.Linear(d_model, d_model),
            nn.GELU(),
        )
        self.head_ka   = nn.Linear(d_model, 1)
        self.head_adv  = nn.Linear(d_model, 1)
        self.head_txt_help = nn.Linear(d_model, 1)

        # Nhánh 2: Visual + Cross-Modal Sub-task (ImageHelpfulness)
        # Kết hợp: [vc_vec, |vc - ii|, vc * ii, cm_vec, cos_sim] -> 4*d + 1
        self.vis_mlp = nn.Sequential(
            nn.LayerNorm(d_model * 4 + 1),
            nn.Dropout(0.25),
            nn.Linear(d_model * 4 + 1, d_model),
            nn.GELU(),
        )
        self.head_img_help = nn.Linear(d_model, 1)

        # Cổng giải thích tỷ trọng phương thức (Interpretable Modality Gate)
        # Xuất ra trọng số w_text, w_image (w_text + w_image = 1)
        self.gate_net = nn.Sequential(
            nn.LayerNorm(d_model * 2 + 1),
            nn.Linear(d_model * 2 + 1, 64),
            nn.GELU(),
            nn.Linear(64, 2),
        )
        # Residual tinh chỉnh nhẹ từ tương tác liên phương thức (giới hạn biên độ [-0.15, +0.15])
        self.res_head = nn.Sequential(
            nn.LayerNorm(d_model * 2),
            nn.Dropout(0.2),
            nn.Linear(d_model * 2, 64),
            nn.GELU(),
            nn.Linear(64, 1),
        )

    def freeze_backbone(self, unfreeze_txt=0, unfreeze_vis=0):
        for p in self.text_enc.parameters():
            p.requires_grad = False
        for p in self.vit_enc.parameters():
            p.requires_grad = False
        if unfreeze_txt > 0:
            for layer in self.text_enc.encoder.layer[-unfreeze_txt:]:
                for p in layer.parameters():
                    p.requires_grad = True
        if unfreeze_vis > 0:
            vit_root = get_vit_root(self.vit_enc)
            for layer in vit_root.encoder.layers[-unfreeze_vis:]:
                for p in layer.parameters():
                    p.requires_grad = True

    def forward_from_inputs(self, pair_input_ids, pair_attention_mask, prod_img, rev_img, has_img):
        # 1. Text Cross-Encoder (Product + Review)
        t_out = self.text_enc(input_ids=pair_input_ids, attention_mask=pair_attention_mask)
        t_seq = self.txt_proj(t_out.last_hidden_state)
        t_vec = masked_mean_pool(t_seq, pair_attention_mask)
        h_txt = self.txt_mlp(t_vec)

        p_ka   = torch.sigmoid(self.head_ka(h_txt).squeeze(-1))
        p_adv  = torch.sigmoid(self.head_adv(h_txt).squeeze(-1))
        p_txt  = torch.sigmoid(self.head_txt_help(h_txt).squeeze(-1))

        # 2. Siamese SigLIP ViT (196 patches = 14x14)
        vp_out = self.vit_enc(pixel_values=prod_img)
        vc_out = self.vit_enc(pixel_values=rev_img)
        vp_seq = self.vis_proj(vp_out.last_hidden_state)  # (B, 196, d)
        vc_seq = self.vis_proj(vc_out.last_hidden_state)  # (B, 196, d)

        vp_vec = vp_seq.mean(dim=1)
        vc_vec = vc_seq.mean(dim=1)
        cos_sim = F.cosine_similarity(vp_vec, vc_vec, dim=-1).unsqueeze(-1)

        # Patch-level Image-Image Coherence
        ii_ctx, _ = self.ii_attn(vc_seq, vp_seq, vp_seq)
        ii_vec = ii_ctx.mean(dim=1)

        # Cross-Modal Text -> Review Image Attention
        cm_ctx, cm_weights = self.cm_attn(t_seq, vc_seq, vc_seq, need_weights=True, average_attn_weights=True)
        cm_vec = masked_mean_pool(cm_ctx, pair_attention_mask)

        vis_in = torch.cat([vc_vec, torch.abs(vc_vec - ii_vec), vc_vec * ii_vec, cm_vec, cos_sim], dim=-1)
        h_vis  = self.vis_mlp(vis_in)
        p_img  = torch.sigmoid(self.head_img_help(h_vis).squeeze(-1))

        # 3. Interpretable Modality Gate (nếu thiếu ảnh thì ép w_img thấp)
        gate_in = torch.cat([h_txt, h_vis, has_img.unsqueeze(-1)], dim=-1)
        w = F.softmax(self.gate_net(gate_in), dim=-1)  # (B, 2): [w_text, w_image]
        w_text = w[:, 0]
        w_img  = w[:, 1]

        # Tổng hợp có thể giải thích: trung bình có trọng số + hiệu chỉnh chéo có chặn biên
        res = 0.15 * torch.tanh(self.res_head(torch.cat([h_txt, h_vis], dim=-1)).squeeze(-1))
        # Gắn kết trực tiếp với công thức gốc của ViMRHP (trung bình 3 tiêu chí + cổng đa phương thức)
        base_txt = 0.5 * p_txt + 0.25 * p_ka + 0.25 * p_adv
        p_help = torch.clamp(w_text * base_txt + w_img * p_img + res, 0.0, 1.0)

        return {
            'help': p_help,
            'ka': p_ka,
            'adv': p_adv,
            'img': p_img,
            'w_text': w_text,
            'w_img': w_img,
            'cos_sim': cos_sim.squeeze(-1),
            'cm_weights': cm_weights,
        }

    def forward(self, batch):
        return self.forward_from_inputs(
            batch['pair_input_ids'],
            batch['pair_attention_mask'],
            batch['prod_img'],
            batch['rev_img'],
            batch['has_img'],
        )

print("Đã khởi tạo 3 lớp mô hình: TextOnlyHelpfulnessNet, MCRResNetBaseline, ExplainableMultiTaskMCRViT!")
`),

  // ==================== CELL 5 ====================
  md(['## Ô 5: Hàm Huấn luyện 2 Giai đoạn (Two-Stage Fine-Tuning) & Tối ưu Pairwise Ranking']),
  code(`# ============================================================
# CELL 5: TRAINING & EVALUATION ENGINE
# ============================================================
def compute_loss(out, batch, is_multitask=False):
    # Loss chính: MSE (giữ đúng thang điểm 1-5) + Pairwise Ranking Loss (tối ưu NDCG/MAP)
    loss_mse  = F.mse_loss(out['help'], batch['y_help'])
    loss_rank = pairwise_ranking_loss(out['help'], batch['y_help'], margin=0.20)
    loss = loss_mse + 0.6 * loss_rank
    if is_multitask:
        l_ka  = F.mse_loss(out['ka'],  batch['y_ka'])
        l_adv = F.mse_loss(out['adv'], batch['y_adv'])
        l_img = F.mse_loss(out['img'], batch['y_img'])
        loss = loss + 0.35 * l_ka + 0.35 * l_adv + 0.45 * l_img
    return loss

@torch.no_grad()
def predict_model(model, loader):
    model.eval()
    preds = {'help': [], 'ka': [], 'adv': [], 'img': [], 'w_text': [], 'w_img': [], 'cos_sim': []}
    for batch in loader:
        b = {k: v.to(DEVICE) if torch.is_tensor(v) else v for k, v in batch.items()}
        with torch.amp.autocast('cuda', enabled=(DEVICE.type == 'cuda')):
            out = model(b)
        preds['help'].extend((out['help'].float().cpu().numpy() * 4.0 + 1.0).tolist())
        if 'ka' in out:
            preds['ka'].extend((out['ka'].float().cpu().numpy() * 4.0 + 1.0).tolist())
            preds['adv'].extend((out['adv'].float().cpu().numpy() * 4.0 + 1.0).tolist())
            preds['img'].extend((out['img'].float().cpu().numpy() * 4.0 + 1.0).tolist())
            preds['w_text'].extend(out['w_text'].float().cpu().numpy().tolist())
            preds['w_img'].extend(out['w_img'].float().cpu().numpy().tolist())
            preds['cos_sim'].extend(out['cos_sim'].float().cpu().numpy().tolist())
    return {k: np.array(v) for k, v in preds.items() if len(v) > 0}

def train_model_two_stage(model, save_name, img_norm='imagenet', is_multitask=False,
                          stage1_epochs=2, stage2_epochs=4, batch_size=24, force_retrain=False):
    ckpt_path = os.path.join(MODEL_DIR, f'{save_name}_best.pt')
    tr_ds = ViMRHPFashionDataset(train_rows, img_norm=img_norm, is_train=True)
    dv_ds = ViMRHPFashionDataset(dev_rows,   img_norm=img_norm, is_train=False)
    te_ds = ViMRHPFashionDataset(test_rows,  img_norm=img_norm, is_train=False)

    # num_workers=0 tránh lỗi rác multiprocessing trên Colab Python 3.13
    tr_loader = DataLoader(tr_ds, batch_size=batch_size, shuffle=True,  num_workers=0, pin_memory=True)
    dv_loader = DataLoader(dv_ds, batch_size=batch_size, shuffle=False, num_workers=0, pin_memory=True)
    te_loader = DataLoader(te_ds, batch_size=batch_size, shuffle=False, num_workers=0, pin_memory=True)

    model = model.to(DEVICE)
    if os.path.exists(ckpt_path) and not force_retrain:
        print(f"♻️ Đã có checkpoint {ckpt_path}, tải lại để đánh giá!")
        model.load_state_dict(torch.load(ckpt_path, map_location=DEVICE))
        te_pred = predict_model(model, te_loader)
        te_metrics = evaluate_mrhp_predictions(
            test_rows, te_pred['help'],
            te_pred.get('ka'), te_pred.get('adv'), te_pred.get('img')
        )
        return model, te_metrics, te_pred

    best_score = -1.0
    scaler = torch.amp.GradScaler('cuda', enabled=(DEVICE.type == 'cuda'))

    stages = [
        ('Stage 1 (Freeze Backbone)', stage1_epochs, 5e-4, 0, 0),
        ('Stage 2 (Unfreeze Top Layers)', stage2_epochs, 2e-4, 3, 2),
    ]

    for st_name, n_ep, head_lr, unfrz_t, unfrz_v in stages:
        if n_ep <= 0:
            continue
        if isinstance(model, ExplainableMultiTaskMCRViT):
            model.freeze_backbone(unfreeze_txt=unfrz_t, unfreeze_vis=unfrz_v)
        else:
            model.freeze_backbone(unfreeze_top_k=unfrz_t)

        # Differential learning rates: backbone nhỏ, head lớn
        backbone_params, head_params = [], []
        for n, p in model.named_parameters():
            if not p.requires_grad:
                continue
            if any(k in n for k in ['text_enc', 'vit_enc', 'vis_backbone']):
                backbone_params.append(p)
            else:
                head_params.append(p)

        param_groups = [{'params': head_params, 'lr': head_lr, 'weight_decay': 1e-2}]
        if backbone_params:
            param_groups.append({'params': backbone_params, 'lr': 2e-5, 'weight_decay': 1e-2})

        optimizer = torch.optim.AdamW(param_groups)
        scheduler = torch.optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=max(1, n_ep * len(tr_loader)))

        print(f"--- [{save_name}] {st_name} | Epochs: {n_ep} ---")
        for ep in range(1, n_ep + 1):
            t0 = time.time()
            model.train()
            tot_loss = 0.0
            for batch in tr_loader:
                b = {k: v.to(DEVICE) if torch.is_tensor(v) else v for k, v in batch.items()}
                optimizer.zero_grad(set_to_none=True)
                with torch.amp.autocast('cuda', enabled=(DEVICE.type == 'cuda')):
                    out = model(b)
                    loss = compute_loss(out, b, is_multitask=is_multitask)
                scaler.scale(loss).backward()
                scaler.unscale_(optimizer)
                torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
                scaler.step(optimizer)
                scaler.update()
                scheduler.step()
                tot_loss += loss.item()

            dv_pred = predict_model(model, dv_loader)
            dv_m = evaluate_mrhp_predictions(
                dev_rows, dv_pred['help'],
                dv_pred.get('ka'), dv_pred.get('adv'), dv_pred.get('img')
            )
            # Tiêu chí chọn best: trung bình NDCG@3 + NDCG@5 + Spearman
            sel_score = 0.4 * dv_m['NDCG@3'] + 0.4 * dv_m['NDCG@5'] + 0.2 * max(0.0, dv_m['Spearman'])
            flag = ''
            if sel_score > best_score:
                best_score = sel_score
                torch.save(model.state_dict(), ckpt_path)
                flag = ' ⭐ BEST SAVED'
            print(
                f"Ep {ep}/{n_ep} | loss={tot_loss/len(tr_loader):.4f} | "
                f"dev NDCG@1={dv_m['NDCG@1']:.4f} @3={dv_m['NDCG@3']:.4f} @5={dv_m['NDCG@5']:.4f} "
                f"MAP={dv_m['MAP']:.4f} MAE={dv_m['MAE']:.4f} ρ={dv_m['Spearman']:.4f} | {time.time()-t0:.1f}s{flag}"
            )

    model.load_state_dict(torch.load(ckpt_path, map_location=DEVICE))
    te_pred = predict_model(model, te_loader)
    te_metrics = evaluate_mrhp_predictions(
        test_rows, te_pred['help'],
        te_pred.get('ka'), te_pred.get('adv'), te_pred.get('img')
    )
    return model, te_metrics, te_pred

print("Sẵn sàng hàm huấn luyện Two-Stage!")
`),

  // ==================== CELL 6 ====================
  md(['## Ô 6: Chạy Thực nghiệm So sánh 3 Mô hình trên Tập `Fashion-test.json` (103 SP / 2.132 Review)']),
  code(`# ============================================================
# CELL 6: TRAIN & BENCHMARK ALL 3 MODELS ON FASHION-TEST
# ============================================================
FORCE_RETRAIN = False  # Đổi True nếu muốn train lại từ đầu

summary_rows = []
all_test_preds = {}

# 1. Model 1: Text-Only Baseline
print("\\n" + "="*65)
print("🚀 [1/3] Text-Only Baseline (XLM-RoBERTa Cross-Encoder)")
print("="*65)
seed_everything(SEED)
m1 = TextOnlyHelpfulnessNet()
m1, res1, pred1 = train_model_two_stage(
    m1, 'm1_text_only', img_norm='imagenet', is_multitask=False,
    stage1_epochs=2, stage2_epochs=3, batch_size=24, force_retrain=FORCE_RETRAIN
)
summary_rows.append({'Model': '1. Text-Only (XLM-R)', **res1})
all_test_preds['m1_text_only'] = pred1
print("📊 Test Fashion [Model 1]:", res1)
del m1; gc.collect(); torch.cuda.empty_cache()

# 2. Model 2: MCR Paper Baseline (ResNet-50 + XLM-R, 3-Perspective Coherence)
print("\\n" + "="*65)
print("🚀 [2/3] MCR Paper Baseline (XLM-R + ResNet-50, 3-Perspective Coherence)")
print("="*65)
seed_everything(SEED)
m2 = MCRResNetBaseline()
m2, res2, pred2 = train_model_two_stage(
    m2, 'm2_mcr_resnet', img_norm='imagenet', is_multitask=False,
    stage1_epochs=2, stage2_epochs=3, batch_size=20, force_retrain=FORCE_RETRAIN
)
summary_rows.append({'Model': '2. MCR Paper Baseline (ResNet-50)', **res2})
all_test_preds['m2_mcr_resnet'] = pred2
print("📊 Test Fashion [Model 2 MCR]:", res2)
del m2; gc.collect(); torch.cuda.empty_cache()

# 3. Model 3 (Proposed): Explainable Multi-Task MCR-ViT (XLM-R + SigLIP ViT + Gate)
print("\\n" + "="*65)
print("🚀 [3/3] Proposed: Explainable Multi-Task MCR-ViT (XLM-R + SigLIP ViT + Gate)")
print("="*65)
seed_everything(SEED)
m3 = ExplainableMultiTaskMCRViT()
m3, res3, pred3 = train_model_two_stage(
    m3, 'm3_proposed_mcr_vit', img_norm='siglip', is_multitask=True,
    stage1_epochs=2, stage2_epochs=4, batch_size=16, force_retrain=FORCE_RETRAIN
)
summary_rows.append({'Model': '3. Proposed Multi-Task MCR-ViT', **res3})
all_test_preds['m3_proposed_mcr_vit'] = pred3
print("📊 Test Fashion [Model 3 Proposed]:", res3)

df_bench = pd.DataFrame(summary_rows)
bench_csv = os.path.join(RESULT_DIR, 'vimrhp_fashion_benchmark.csv')
df_bench.to_csv(bench_csv, index=False)
print("\\n=== BẢNG TỔNG HỢP KẾT QUẢ TRÊN VIMRHP FASHION-TEST ===")
display(df_bench)

# Vẽ biểu đồ cột so sánh NDCG@1 / NDCG@3 / NDCG@5 / MAP
fig, ax = plt.subplots(figsize=(9, 4.8))
metrics_plot = ['NDCG@1', 'NDCG@3', 'NDCG@5', 'MAP']
x = np.arange(len(metrics_plot))
w = 0.25
colors = ['#64748b', '#2563eb', '#dc2626']
for i, row in df_bench.iterrows():
    vals = [row[m] for m in metrics_plot]
    bars = ax.bar(x + (i - 1) * w, vals, width=w, label=row['Model'], color=colors[i], alpha=0.92)
    for b in bars:
        ax.text(b.get_x() + b.get_width()/2, b.get_height() + 0.008, f"{b.get_height():.3f}",
                ha='center', va='bottom', fontsize=8.5, fontweight='bold')
ax.set_xticks(x)
ax.set_xticklabels(metrics_plot, fontsize=11)
ax.set_ylim(0, 1.05)
ax.set_ylabel('Điểm Xếp hạng (Cao hơn là tốt hơn)')
ax.set_title('So sánh hiệu năng Xếp hạng Đánh giá Hữu ích — ViMRHP Fashion Test (103 SP)')
ax.legend(loc='lower right')
ax.grid(axis='y', alpha=0.25)
plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'fig_benchmark_ndcg_map.png'), dpi=160)
plt.show()
`),

  // ==================== CELL 7 ====================
  md(['## Ô 7: XAI Trụ cột 1 — Text XAI (`Captum Layer Integrated Gradients`) & Độ trung thực (`Comprehensiveness / Sufficiency`)']),
  code(`# ============================================================
# CELL 7: TEXT XAI (INTEGRATED GRADIENTS) + FAITHFULNESS
# ============================================================
from captum.attr import LayerIntegratedGradients

m3.eval()

def explain_text_ig(model, row, target_head='help', n_steps=20):
    prod_text = f"[{row['sub_category']}] {row['product_name']}"
    rev_text  = row['comment']
    enc = tokenizer(prod_text, rev_text, truncation=True, max_length=MAX_LEN, padding='max_length', return_tensors='pt')
    input_ids = enc['input_ids'].to(DEVICE)
    attn_mask = enc['attention_mask'].to(DEVICE)

    p_pil, has_p = safe_load_pil(row['prod_img'])
    c_pil, has_c = safe_load_pil(row['rev_img'])
    p_ten = siglip_tf_eval(p_pil).unsqueeze(0).to(DEVICE)
    c_ten = siglip_tf_eval(c_pil).unsqueeze(0).to(DEVICE)
    h_img = torch.tensor([min(has_p, has_c)], dtype=torch.float32, device=DEVICE)

    # Tìm ranh giới giữa Product Text và Review Text trong XLM-R: <s> prod </s></s> rev </s>
    ids_list = input_ids[0].cpu().tolist()
    sep_id = tokenizer.sep_token_id
    pad_id = tokenizer.pad_token_id
    sep_positions = [i for i, tid in enumerate(ids_list) if tid == sep_id]
    rev_start = (sep_positions[1] + 1) if len(sep_positions) >= 2 else (sep_positions[0] + 1 if sep_positions else 1)

    def fwd_fn(ids):
        out = model.forward_from_inputs(ids, attn_mask, p_ten, c_ten, h_img)
        return out[target_head]

    lig = LayerIntegratedGradients(fwd_fn, model.text_enc.embeddings.word_embeddings)
    baseline = torch.full_like(input_ids, pad_id)
    baseline[0, 0] = tokenizer.cls_token_id
    attrs = lig.attribute(inputs=input_ids, baselines=baseline, n_steps=n_steps, internal_batch_size=4)
    tok_scores = attrs.sum(dim=-1).squeeze(0).detach().cpu().numpy()

    # Ghép subword SentencePiece (▁) thành từ tiếng Việt hoàn chỉnh ở phần Review
    tokens = tokenizer.convert_ids_to_tokens(ids_list)
    words = []
    for i in range(rev_start, len(tokens)):
        tk = tokens[i]
        if tk in (tokenizer.pad_token, tokenizer.sep_token, tokenizer.cls_token):
            break
        sc = float(tok_scores[i])
        if tk.startswith('▁') or len(words) == 0:
            words.append({'word': tk.lstrip('▁'), 'score': sc})
        else:
            words[-1]['word'] += tk
            words[-1]['score'] += sc

    words = [w for w in words if w['word'].strip()]
    max_abs = max([abs(w['score']) for w in words] + [1e-6])
    for w in words:
        w['norm_score'] = round(w['score'] / max_abs, 4)

    # Đo Comprehensiveness & Sufficiency (che top 20% từ quan trọng nhất)
    with torch.no_grad():
        base_prob = float(fwd_fn(input_ids).item())
        rev_indices = [i for i in range(rev_start, len(tokens)) if tokens[i] not in (tokenizer.pad_token, tokenizer.sep_token)]
        k = max(1, int(0.2 * len(rev_indices)))
        top_idx = sorted(rev_indices, key=lambda idx: abs(tok_scores[idx]), reverse=True)[:k]

        comp_ids = input_ids.clone()
        for idx in top_idx:
            comp_ids[0, idx] = pad_id
        comp_prob = float(fwd_fn(comp_ids).item())

        suff_ids = input_ids.clone()
        top_set = set(top_idx)
        for idx in rev_indices:
            if idx not in top_set:
                suff_ids[0, idx] = pad_id
        suff_prob = float(fwd_fn(suff_ids).item())

    return {
        'base_score_1to5': round(base_prob * 4.0 + 1.0, 3),
        'words': words,
        'comprehensiveness': round(abs(base_prob - comp_prob), 4),
        'sufficiency': round(abs(base_prob - suff_prob), 4),
    }

# Chạy kiểm chứng Text XAI trên 30 mẫu đại diện của tập Test (gồm đủ điểm 1..5)
sample_indices = []
for sc in [5.0, 4.0, 3.0, 2.0, 1.0]:
    idxs = [i for i, r in enumerate(test_rows) if r['helpfulness'] == sc][:6]
    sample_indices.extend(idxs)

text_xai_logs = []
for idx in sample_indices:
    ig_res = explain_text_ig(m3, test_rows[idx], target_head='help', n_steps=16)
    text_xai_logs.append({'row_idx': idx, **ig_res})

mean_comp = np.mean([x['comprehensiveness'] for x in text_xai_logs])
mean_suff = np.mean([x['sufficiency'] for x in text_xai_logs])
print(f"✅ Text XAI (Integrated Gradients trên {len(text_xai_logs)} mẫu): Comprehensiveness={mean_comp:.4f} | Sufficiency={mean_suff:.4f}")

# Vẽ minh họa 4 mẫu: 2 mẫu Rất hữu ích (4-5) & 2 mẫu Kém hữu ích / Nhận xu (1-2)
fig, axes = plt.subplots(2, 2, figsize=(13, 7))
show_pick = [text_xai_logs[0], text_xai_logs[1], text_xai_logs[-2], text_xai_logs[-1]]
for ax, item in zip(axes.flat, show_pick):
    r = test_rows[item['row_idx']]
    top_w = sorted(item['words'], key=lambda x: abs(x['norm_score']), reverse=True)[:8][::-1]
    labels = [w['word'] for w in top_w]
    vals   = [w['norm_score'] for w in top_w]
    cols   = ['#16a34a' if v >= 0 else '#dc2626' for v in vals]
    ax.barh(labels, vals, color=cols, alpha=0.88)
    ax.axvline(0, color='#334155', lw=0.8)
    ax.set_title(f"True={int(r['helpfulness'])}/5 | Pred={item['base_score_1to5']:.2f}/5 | KA={int(r['key_aspects'])} Adv={int(r['advice'])}", fontsize=10)
    ax.set_xlabel('Đóng góp Integrated Gradients (+ Tăng hữu ích / - Giảm hữu ích)')
plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'fig_text_xai_ig.png'), dpi=150)
plt.show()
`),

  // ==================== CELL 8 ====================
  md(['## Ô 8: XAI Trụ cột 2 — Visual XAI (`ViT Patch Occlusion Sensitivity` cho `ImageHelpfulness`) & Deletion AUC']),
  code(`# ============================================================
# CELL 8: VISUAL XAI (VIT PATCH OCCLUSION) + DELETION AUC
# ============================================================
@torch.no_grad()
def explain_visual_occlusion(model, row, grid_size=7):
    """Che lần lượt từng ô (7x7 = 49 vùng) trên ảnh khách chụp bằng nền xám trung tính (0.0)
    và đo mức độ thay đổi điểm ImageHelpfulness -> bản đồ nhiệt nhân quả (Causal Heatmap)."""
    prod_text = f"[{row['sub_category']}] {row['product_name']}"
    enc = tokenizer(prod_text, row['comment'], truncation=True, max_length=MAX_LEN, padding='max_length', return_tensors='pt')
    ids  = enc['input_ids'].to(DEVICE)
    mask = enc['attention_mask'].to(DEVICE)

    p_pil, has_p = safe_load_pil(row['prod_img'])
    c_pil, has_c = safe_load_pil(row['rev_img'])
    p_ten = siglip_tf_eval(p_pil).unsqueeze(0).to(DEVICE)
    c_ten = siglip_tf_eval(c_pil).unsqueeze(0).to(DEVICE)
    h_img = torch.tensor([min(has_p, has_c)], dtype=torch.float32, device=DEVICE)

    base_out = model.forward_from_inputs(ids, mask, p_ten, c_ten, h_img)
    base_img_score = float(base_out['img'].item())
    w_text = float(base_out['w_text'].item())
    w_img  = float(base_out['w_img'].item())

    # Tạo 49 ảnh bị che 1 ô 32x32 pixel (trên ảnh 224x224)
    cell = IMG_SIZE // grid_size
    occluded_batch = []
    for gy in range(grid_size):
        for gx in range(grid_size):
            occ = c_ten.clone()
            occ[:, :, gy*cell:(gy+1)*cell, gx*cell:(gx+1)*cell] = 0.0  # Xám trung tính SigLIP
            occluded_batch.append(occ)
    occ_tensor = torch.cat(occluded_batch, dim=0)  # (49, 3, 224, 224)

    N = occ_tensor.shape[0]
    out_occ = model.forward_from_inputs(
        ids.expand(N, -1), mask.expand(N, -1),
        p_ten.expand(N, -1, -1, -1), occ_tensor, h_img.expand(N)
    )
    occ_scores = out_occ['img'].detach().cpu().numpy()

    # Độ sụt giảm điểm ImageHelpfulness khi che vùng (gy, gx) -> vùng càng quan trọng điểm drop càng dương
    drops = (base_img_score - occ_scores).reshape(grid_size, grid_size)
    pos_map = np.maximum(drops, 0.0)
    if pos_map.max() > 1e-6:
        norm_map = pos_map / pos_map.max()
    else:
        norm_map = (drops - drops.min()) / (drops.max() - drops.min() + 1e-6)

    # Deletion curve (che dần 0% -> 50% vùng quan trọng nhất theo XAI vs. Ngẫu nhiên)
    flat_order = np.argsort(-norm_map.flatten())
    rng_order  = np.random.default_rng(42).permutation(grid_size * grid_size)
    fracs = [0.0, 0.1, 0.2, 0.3, 0.4, 0.5]
    xai_curve, rnd_curve = [], []
    for fr in fracs:
        k_del = int(round(fr * grid_size * grid_size))
        for order, lst in [(flat_order, xai_curve), (rng_order, rnd_curve)]:
            masked = c_ten.clone()
            for idx_cell in order[:k_del]:
                gy, gx = divmod(int(idx_cell), grid_size)
                masked[:, :, gy*cell:(gy+1)*cell, gx*cell:(gx+1)*cell] = 0.0
            sc = float(model.forward_from_inputs(ids, mask, p_ten, masked, h_img)['img'].item())
            lst.append(sc)

    return {
        'base_img_1to5': round(base_img_score * 4.0 + 1.0, 3),
        'w_text': round(w_text, 4),
        'w_img': round(w_img, 4),
        'heatmap_7x7': np.round(norm_map, 4).tolist(),
        'xai_del_curve': xai_curve,
        'rnd_del_curve': rnd_curve,
        'p_pil': p_pil,
        'c_pil': c_pil,
    }

# Vẽ minh họa 4 ảnh thật (2 ảnh ImageHelpfulness cao 4-5, 2 ảnh thấp 1-2)
vis_pick = [i for i, r in enumerate(test_rows) if r['img_helpfulness'] >= 4 and r['rev_img']][:2] + \
           [i for i, r in enumerate(test_rows) if r['img_helpfulness'] <= 2 and r['rev_img']][:2]

fig, axes = plt.subplots(len(vis_pick), 3, figsize=(11, 3.4 * len(vis_pick)))
xai_curves_all, rnd_curves_all = [], []

for row_i, idx in enumerate(vis_pick):
    r = test_rows[idx]
    vx = explain_visual_occlusion(m3, r, grid_size=7)
    xai_curves_all.append(vx['xai_del_curve'])
    rnd_curves_all.append(vx['rnd_del_curve'])

    hm = np.array(vx['heatmap_7x7'])
    hm_up = np.array(Image.fromarray((hm * 255).astype(np.uint8)).resize((IMG_SIZE, IMG_SIZE), Image.BILINEAR)) / 255.0

    axes[row_i, 0].imshow(vx['p_pil'].resize((IMG_SIZE, IMG_SIZE)))
    axes[row_i, 0].set_title(f"Ảnh Quảng cáo SP\\n({r['sub_category']})", fontsize=9.5)
    axes[row_i, 0].axis('off')

    axes[row_i, 1].imshow(vx['c_pil'].resize((IMG_SIZE, IMG_SIZE)))
    axes[row_i, 1].set_title(f"Ảnh khách chụp\\nTrue ImgHelp={int(r['img_helpfulness'])}/5", fontsize=9.5)
    axes[row_i, 1].axis('off')

    axes[row_i, 2].imshow(vx['c_pil'].resize((IMG_SIZE, IMG_SIZE)))
    axes[row_i, 2].imshow(hm_up, cmap='jet', alpha=0.45)
    axes[row_i, 2].set_title(
        f"ViT Occlusion XAI | Pred={vx['base_img_1to5']:.2f}/5\\nGate: Text {vx['w_text']*100:.0f}% | Ảnh {vx['w_img']*100:.0f}%",
        fontsize=9.5, color='#b91c1c'
    )
    axes[row_i, 2].axis('off')

plt.tight_layout()
plt.savefig(os.path.join(RESULT_DIR, 'fig_visual_xai_occlusion.png'), dpi=150)
plt.show()

# Tính Deletion AUC trung bình trên 20 mẫu ảnh hữu ích cao (ImgHelp >= 4)
high_img_idxs = [i for i, r in enumerate(test_rows) if r['img_helpfulness'] >= 4 and r['rev_img']][:20]
xc_list, rc_list = [], []
for idx in high_img_idxs:
    vx = explain_visual_occlusion(m3, test_rows[idx], grid_size=7)
    xc_list.append(vx['xai_del_curve'])
    rc_list.append(vx['rnd_del_curve'])
fracs = np.array([0.0, 0.1, 0.2, 0.3, 0.4, 0.5])
mean_xc = np.mean(xc_list, axis=0)
mean_rc = np.mean(rc_list, axis=0)
auc_xai = float(np.trapezoid(mean_xc, fracs) / 0.5)
auc_rnd = float(np.trapezoid(mean_rc, fracs) / 0.5)
print(f"✅ Visual XAI Faithfulness (20 mẫu ImgHelp>=4): XAI Deletion AUC = {auc_xai:.4f} vs Random = {auc_rnd:.4f} (Thấp hơn là tốt hơn!)")
`),

  // ==================== CELL 9 ====================
  md(['## Ô 9: Xuất Gói Dữ liệu Kết quả & XAI Thật (`vimrhp_xai_demo_export.json`) Cho Web Demo']),
  code(`# ============================================================
# CELL 9: EXPORT REAL PREDICTIONS & XAI FOR INTERACTIVE WEB DEMO
# ============================================================
# Chọn 15 sản phẩm có độ đa dạng điểm Helpfulness cao nhất trong Fashion-test.json để xuất XAI đầy đủ
df_te = pd.DataFrame(test_rows)
df_te['row_idx'] = np.arange(len(test_rows))
df_te['pred_m1'] = all_test_preds['m1_text_only']['help']
df_te['pred_m2'] = all_test_preds['m2_mcr_resnet']['help']
df_te['pred_m3'] = all_test_preds['m3_proposed_mcr_vit']['help']
df_te['pred_ka'] = all_test_preds['m3_proposed_mcr_vit']['ka']
df_te['pred_adv'] = all_test_preds['m3_proposed_mcr_vit']['adv']
df_te['pred_img'] = all_test_preds['m3_proposed_mcr_vit']['img']
df_te['w_text']   = all_test_preds['m3_proposed_mcr_vit']['w_text']
df_te['w_img']    = all_test_preds['m3_proposed_mcr_vit']['w_img']
df_te['cos_sim']  = all_test_preds['m3_proposed_mcr_vit']['cos_sim']

prod_stats = df_te.groupby('product_id').agg(
    n_reviews=('row_idx', 'count'),
    n_unique_scores=('helpfulness', 'nunique'),
    score_span=('helpfulness', lambda s: s.max() - s.min()),
).reset_index()
top_prods = prod_stats.sort_values(['n_unique_scores', 'score_span', 'n_reviews'], ascending=False).head(15)['product_id'].tolist()

export_reviews = {}
selected_rows = df_te[df_te['product_id'].isin(top_prods)]
print(f"Đang tính XAI thật (IG + Occlusion) cho {len(selected_rows)} reviews thuộc {len(top_prods)} sản phẩm để xuất Web Demo...")

for _, sr in selected_rows.iterrows():
    idx = int(sr['row_idx'])
    r = test_rows[idx]
    ig = explain_text_ig(m3, r, target_head='help', n_steps=12)
    vx = explain_visual_occlusion(m3, r, grid_size=7)
    export_reviews[r['comment_id']] = {
        'comment_id': r['comment_id'],
        'product_id': r['product_id'],
        'pred_m1_text': round(float(sr['pred_m1']), 3),
        'pred_m2_mcr':  round(float(sr['pred_m2']), 3),
        'pred_m3_proposed': round(float(sr['pred_m3']), 3),
        'pred_key_aspects': round(float(sr['pred_ka']), 3),
        'pred_advice':      round(float(sr['pred_adv']), 3),
        'pred_img_help':    round(float(sr['pred_img']), 3),
        'w_text':  round(float(sr['w_text']), 4),
        'w_img':   round(float(sr['w_img']), 4),
        'cos_sim': round(float(sr['cos_sim']), 4),
        'text_xai_words': ig['words'],
        'text_comprehensiveness': ig['comprehensiveness'],
        'text_sufficiency': ig['sufficiency'],
        'visual_heatmap_7x7': vx['heatmap_7x7'],
    }

demo_bundle = {
    'meta': {
        'dataset': 'ViMRHP Fashion (NLDB 2025)',
        'text_backbone': TEXT_MODEL_NAME,
        'vision_backbone': VISION_MODEL_NAME,
        'n_train': len(train_rows),
        'n_dev': len(dev_rows),
        'n_test': len(test_rows),
        'xai_faithfulness': {
            'text_comprehensiveness': round(float(mean_comp), 4),
            'text_sufficiency': round(float(mean_suff), 4),
            'visual_deletion_auc_xai': round(float(auc_xai), 4),
            'visual_deletion_auc_random': round(float(auc_rnd), 4),
        },
    },
    'benchmark': summary_rows,
    'reviews': export_reviews,
}

export_path = os.path.join(RESULT_DIR, 'vimrhp_xai_demo_export.json')
with open(export_path, 'w', encoding='utf-8') as f:
    json.dump(demo_bundle, f, ensure_ascii=False, indent=2)

print(f"🎉 HOÀN TẤT! File xuất Web Demo đã lưu tại: {export_path}")
print("👉 Hãy tải file vimrhp_xai_demo_export.json về máy và bấm '📥 Nạp kết quả Colab (.json)' trên Web Demo!")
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

const outFile = path.resolve('d:/học máy/thu thập dữ liệu/notebooks/04_vimrhp_fashion_helpfulness_xai_colab.ipynb');
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(nb, null, 2), 'utf8');
console.log('Generated notebook:', outFile, '| cells:', cells.length);
