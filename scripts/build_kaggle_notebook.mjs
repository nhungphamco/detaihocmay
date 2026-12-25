import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const colabPath = path.join(ROOT_DIR, 'notebooks', '05_mcr_sancl_inconsistency_xai_colab.ipynb');
const outPath = path.join(ROOT_DIR, 'notebooks', '05_mcr_sancl_inconsistency_xai_kaggle.ipynb');

const nb = JSON.parse(fs.readFileSync(colabPath, 'utf8'));

function toLines(str) {
  const arr = str.replace(/\r\n/g, '\n').split('\n');
  return arr.map((l, i) => (i === arr.length - 1 ? l : l + '\n'));
}

// Cell 0: Update Markdown instructions for Kaggle
nb.cells[0].source = toLines(`# 🚀 Mô hình Cải tiến MCR-SANCL-ViT (PhoBERT-v2 BKAI) — Bản Chuyên Dụng cho KAGGLE (30h GPU miễn phí/tuần)

**Đầu ra giữ nguyên 100% theo đề tài của bạn:**
- Phân loại **NHẤT QUÁN (0)** vs **KHÔNG NHẤT QUÁN (1)** kèm **% xác suất hiệu chuẩn (Calibrated Probability)**.
- Dự đoán chi tiết: **Lệch Hình ảnh (\`Visual %\`)**, **Lệch Văn bản (\`Textual %\`)**, **Độ tin cậy ảnh (\`α_vis\`)**, **5 Khía cạnh lỗi** và **XAI Văn bản 2 tầng** (PhoBERT Compound IG + Clause-Level Semantic Occlusion) + **XAI Ảnh Tách Nền**.

### Hướng dẫn cài đặt Kaggle trước khi bấm Run (chỉ mất 30 giây):
1. Thanh bên phải (**Notebook / Session options**):
   - **Accelerator:** Chọn **\`GPU P100\`** (khuyên dùng, 16GB VRAM chạy siêu nhanh & ổn định) hoặc **\`GPU T4 x2\`**.
   - **Internet:** Bật **\`ON\`** (để tải \`Fashion.zip\` từ Hugging Face & model PhoBERT-v2 / SigLIP / SegFormer).
2. Mục **Input** (thanh bên phải) → bấm **\`+ Upload\` → \`New Dataset\`** → tải file **\`fashion_final_for_training.jsonl\`** từ máy tính của bạn lên (đặt tên bất kỳ, Ô 1 sẽ tự động quét tìm thấy!).
3. Chạy lần lượt **Ô 1 → Ô 6**. Kết quả **\`inconsistency_xai_demo_export.json\`** và checkpoint **\`model5_phobert_mcr_sancl_best.pt\`** sẽ tự lưu trong **\`/kaggle/working/\`** (mục **Output** bên phải) để tải thẳng về máy!`);

// Cell 1: Markdown header for Cell 1
nb.cells[1].source = toLines('## Ô 1: Kiểm tra GPU Kaggle, Tự Tìm File Dữ liệu & Giải nén Đúng Ảnh Cần Dùng (vào `/tmp`)');

// Cell 2: Code Cell 1 for Kaggle (no google.colab, auto-find dataset in /kaggle/input, extract zip to /tmp and remove zip to save disk)
nb.cells[2].source = toLines(`# ============================================================
# CELL 1 (KAGGLE): CHECK GPU, AUTO-FIND DATASET & EXTRACT IMAGES
# ============================================================
import os, glob, json, zipfile, subprocess, torch

os.environ["TOKENIZERS_PARALLELISM"] = "false"

# Tự động tìm file fashion_final_for_training.jsonl trong /kaggle/input hoặc /kaggle/working
cands = (
    glob.glob('/kaggle/input/**/fashion_final_for_training.jsonl', recursive=True)
    + glob.glob('/kaggle/working/**/fashion_final_for_training.jsonl', recursive=True)
)
assert len(cands) > 0, (
    "❌ Không tìm thấy 'fashion_final_for_training.jsonl' trong /kaggle/input!\\n"
    "👉 Hãy bấm '+ Upload' -> 'New Dataset' ở thanh bên phải Kaggle và tải file fashion_final_for_training.jsonl lên trước."
)
DATA_JSONL = cands[0]

# Lưu model checkpoint & file JSON xuất web trực tiếp vào /kaggle/working để dễ tải về (tab Output bên phải)
WORK_DIR   = '/kaggle/working'
MODEL_DIR  = os.path.join(WORK_DIR, 'models_v4_mcr_sancl')
RESULT_DIR = WORK_DIR  # Để inconsistency_xai_demo_export.json hiện ngay ngoài cùng mục Output
IMG_DIR    = '/tmp/images'
MASK_DIR   = '/tmp/images_garment_masked'
for d in [MODEL_DIR, RESULT_DIR, IMG_DIR, MASK_DIR]:
    os.makedirs(d, exist_ok=True)

print("DATA_JSONL:", DATA_JSONL)
print("GPU:", torch.cuda.get_device_name(0) if torch.cuda.is_available() else "CPU")
if not torch.cuda.is_available():
    raise RuntimeError("❌ Chưa bật GPU! Hãy mở Session options bên phải -> Accelerator -> chọn GPU P100 hoặc GPU T4 x2.")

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
print(f"Ảnh cần dùng: {len(needed_imgs)} | Đã giải nén sẵn: {existing}")

if existing < len(needed_imgs):
    ZIP_PATH = '/tmp/Fashion.zip'
    if not os.path.exists(ZIP_PATH) or os.path.getsize(ZIP_PATH) < 6_000_000_000:
        url = 'https://huggingface.co/datasets/trucmtnguyen/ViMRHP/resolve/main/Fashion.zip'
        print("Đang tải Fashion.zip từ Hugging Face (nhớ bật Internet: ON ở thanh bên phải)...")
        subprocess.run(['wget', '-q', '--show-progress', '-c', '-O', ZIP_PATH, url], check=True)
    print("Đang giải nén đúng các ảnh cần dùng vào /tmp/images...")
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
    # Xóa Fashion.zip sau khi giải nén để giải phóng ~6.5GB đĩa tạm
    try:
        os.remove(ZIP_PATH)
    except Exception:
        pass
    print("✅ Giải nén hoàn tất & đã dọn file zip tạm!")
`);

// Cell 4: Code Cell 2 — avoid upgrading preinstalled numpy/scipy/sklearn on Kaggle; only install captum + pyvi safely
nb.cells[4].source = toLines(
  nb.cells[4].source
    .join('')
    .replace(
      '!pip -q install -U transformers captum pyvi scikit-learn scipy opencv-python-headless pandas matplotlib tqdm',
      '!pip -q install captum pyvi'
    )
);

// Cell 14: Code Cell 7 — Kaggle cloudflared path in /tmp (avoid /usr/local/bin permission issues if any)
nb.cells[14].source = toLines(
  nb.cells[14].source
    .join('')
    .replaceAll('/usr/local/bin/cloudflared', '/tmp/cloudflared')
);

fs.writeFileSync(outPath, JSON.stringify(nb, null, 2), 'utf8');
console.log('Generated Kaggle notebook:', outPath, '| cells:', nb.cells.length);
