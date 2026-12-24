# ⚖️ Kiểm định Tính Nhất quán Quảng cáo ↔ Thực tế & Giải thích XAI (Ngành Thời trang — ViMRHP Fashion)

Hệ thống AI đa phương thức (Multimodal AI + Explainable AI) hỗ trợ người mua hàng thương mại điện tử **kiểm định mức độ nhất quán giữa thông tin quảng cáo của Shop (Mô tả + Ảnh mẫu) và hàng nhận thực tế (Bình luận + Ảnh khách chụp)**, đồng thời tổng hợp nhiều đánh giá để đưa ra **điểm tin cậy & lời khuyên mua hàng cụ thể**.

---

## 🎯 Kiến trúc Hệ thống 2 Tầng

| Tầng | Mục tiêu | Đầu ra chính |
| :--- | :--- | :--- |
| **Tầng 1 — Kiểm định Cấp Bình luận (Review-level Verification & XAI)** | Đối chiếu **1 cặp** *(Quảng cáo ↔ 1 Bình luận + Ảnh thật)* | • Nhãn **Nhất quán / Không nhất quán** kèm **% xác suất hiệu chuẩn (Calibrated)**<br>• Tách riêng xác suất **Lệch Văn bản**, **Lệch Hình ảnh**, **Cổng tin cậy ảnh ($\alpha_{\text{vis}}$)** và **Cổng lọc Spam/Nhận xu ($\alpha_{\text{txt}}$)**<br>• Phân rã **5 khía cạnh thời trang**: `Màu sắc`, `Chất liệu`, `Kích cỡ/Form`, `Kiểu dáng`, `Lỗi gia công`<br>• **XAI Văn bản 2 tầng**: *Layer Integrated Gradients* (từ ghép 2 chiều) + *Clause-Level Semantic Occlusion* (cấp mệnh đề $\Delta P$)<br>• **XAI Hình ảnh 14×14**: *Dense SigLIP Patch Discrepancy + CIELAB $\Delta E$* + **Phóng to cận cảnh vùng lỗi** + **Kính lúp 3×** |
| **Tầng 2 — Tổng hợp Cấp Sản phẩm (Product-level Consumer Advisory)** | Gom toàn bộ bình luận hợp lệ của **cùng 1 sản phẩm (`product_id`)** (tự động loại spam nhận xu) | • **Điểm Tin cậy Quảng cáo (`Trust Score 0–100`)**<br>• Khuyến nghị 3 mức: **🟢 Nên mua** / **🟡 Cân nhắc** / **🔴 Rủi ro cao**<br>• Thống kê lỗi lặp lại theo 5 khía cạnh & **Gợi ý hành động cụ thể cho người mua** (tăng size, kiểm tra đường may, xem ảnh thật...) |

---

## 🧠 Kiến trúc Mô hình Chính (`Model 5 — PhoBERT-v2 MCR-SANCL-ViT`)

- **Nhánh Văn bản:** `bkai-foundation-models/vietnamese-bi-encoder` *(nền tảng `PhoBERT-base-v2`, public không cần token, kèm tách từ ghép tiếng Việt `pyvi` & chuẩn hóa phương ngữ/viết tắt Shopee)*.
- **Nhánh Hình ảnh:** Siamese `google/siglip-base-patch16-224` (`ViT-Base/16`, lưới `14×14 = 196` patch) + tách nền thời trang bằng **`SegFormer-B2-Clothes`** *(loại bỏ tường/sàn/móc treo/da tay tránh Shortcut Learning)* + 8 đặc trưng chênh lệch màu **CIELAB Color Delta**.
- **Cơ chế Hợp nhất (Kế thừa MCR + SANCL từ ViMRHP):**
  1. **MCR 3-Perspective Coherence:** Đối chiếu song song `Text↔Text`, `Image↔Image` (Patch Cross-Attention) và `Cross-Modal Text↔Image` hai chiều.
  2. **SANCL Selective Patch Attention + Supervised Contrastive Loss (`SupCon`):** Dìm patch nhiễu & đẩy cụm *Nhất quán* tách xa cụm *Không nhất quán*.
  3. **Noisy-OR Fusion + Cổng Tin cậy Ảnh ($\alpha_{\text{vis}}$) + Multi-Sample Dropout (5 nhánh) + Post-hoc Temperature Scaling**.
- **XAI (Explainable AI):**
  - *Văn bản:* **Captum Layer Integrated Gradients (LIG)** + **Clause-Level Semantic Occlusion** + **Cổng lọc Spam/Nhận xu ($\alpha_{\text{txt}}$)**.
  - *Hình ảnh:* **Dense SigLIP 14×14 Patch-to-Patch Discrepancy + CIELAB $\Delta E$ + Auto Zoom-In ROI + Kính lúp 3×**.

---

## 📊 Dữ liệu & Thống kê Thực nghiệm

Nguồn gốc từ bộ dữ liệu **ViMRHP (Fashion)** chia theo **Shop (`split_by_shop`)** đảm bảo **0% rò rỉ sản phẩm/cửa hàng** giữa Train – Val – Test:

- **Tập dữ liệu huấn luyện cuối (`data/processed/fashion_final_for_training.jsonl`):** **3.274 mẫu**
  - `Train`: **2.266 mẫu**
  - `Val`: **538 mẫu**
  - `Test Gold` *(duyệt tay 100%)*: **470 mẫu** thuộc **71 sản phẩm** (70/71 sản phẩm có từ 3–13 bình luận).
- **Kiểm định chất lượng nhãn (Silver Audit):** 141 mẫu đối chứng đạt **Cohen's Kappa = 1.0**; bộ khớp ảnh quảng cáo tự động SigLIP đạt **79.71%** và đã hiệu chỉnh thủ công 124 ảnh.

### Kết quả Ablation Study trên Tập Test Gold (470 Mẫu Duyệt Tay)

| Phiên bản Mô hình | Overall Macro-F1 ↑ | Overall ROC-AUC ↑ | Overall PR-AUC ↑ | Textual Macro-F1 ↑ | Visual ROC-AUC ↑ | Aspect Micro-F1 ↑ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| 1. Text-Only Baseline (`XLM-RoBERTa`) | 0.7617 | 0.8273 | 0.6959 | 0.8247 | 0.4643 | 0.2971 |
| 2. Image-Only Baseline (`Siamese SigLIP ViT`) | 0.5864 | 0.6161 | 0.4055 | 0.4854 | 0.7261 | 0.2585 |
| 3. Basic Concat Fusion (`XLM-R + ViT`) | 0.6370 | 0.7122 | 0.4885 | 0.6791 | 0.6456 | 0.2980 |
| 4. Model 4 v2 (`Cross-Encoder + Noisy-OR Gate`) | — | **0.8720** | **0.7650** | — | — | — |
| 5. `MCR-SANCL-ViT` (`Notebook 05` — XLM-R v4) | 0.7525 | 0.8033 | 0.6835 | 0.7928 *(AUC 0.8973)* | 0.5726 | **0.3649** |

> *(Chạy Notebook 05 bản **PhoBERT-v2 BKAI** rồi nạp file `inconsistency_xai_demo_export.json` vào Web Demo để tự cập nhật dòng 5 mới nhất.)*

---

## 📁 Cấu trúc Thư mục Dự án

```text
.
├── README.md                                  # Tài liệu tổng quan & hướng dẫn chạy dự án
├── CONTRIBUTING.md                            # Quy trình Git Flow chi tiết cho cộng tác viên
├── ANNOTATION_GUIDELINE.md                    # Quy chuẩn gán nhãn thủ công Test Gold
├── MO_WEB_DEMO_NHAT_QUAN_XAI.bat              # Khởi chạy nhanh Web Demo (http://127.0.0.1:8770)
├── MO_WEB_DUYET_NHAN.bat                      # Mở công cụ duyệt nhãn dữ liệu cục bộ
│
├── inconsistency_xai_web/                     # 🌐 Web Demo chính (2 Tầng: Review XAI + Tư vấn Sản phẩm)
│   ├── server.mjs                             # Máy chủ Node.js (API Test Gold + Proxy Live GPU API)
│   ├── index.html                             # Giao diện 4 Tab (Test Gold, Tư vấn 71 SP, Benchmark, Live Test)
│   └── inconsistency_xai_demo_export.json     # Kết quả dự đoán + XAI thật đã xuất sẵn từ Colab
│
├── notebooks/                                 # 📓 Các Jupyter Notebook huấn luyện & XAI
│   ├── 01_enrich_and_silver_label_colab.ipynb # Làm giàu mô tả ảnh & sinh nhãn bạc (Silver Labels)
│   ├── 02_train_models_and_xai_colab.ipynb    # Train các Baseline 1–4 & đánh giá Ablation Study
│   ├── 03_fix_shortcut_vit_segformer_colab.ipynb # Thử nghiệm SegFormer lọc nền khắc phục Shortcut Learning
│   ├── 05_mcr_sancl_inconsistency_xai_colab.ipynb  # ⭐ Notebook chính (Colab): PhoBERT-v2 + MCR-SANCL + XAI + Live API
│   └── 05_mcr_sancl_inconsistency_xai_kaggle.ipynb # ⭐ Notebook chính (Kaggle — 30h GPU P100/T4 miễn phí)
│
├── data/processed/                            # 📦 Dữ liệu đã xử lý gọn nhẹ (không chứa ảnh thô nặng)
│   ├── fashion_final_for_training.jsonl       # Tập dữ liệu chuẩn 3.274 mẫu (Train/Val/Test Gold)
│   ├── gold_annotations.json                  # Nhãn duyệt tay Test Gold & Audit
│   ├── dataset_summary.json                   # Thống kê phân bổ tập dữ liệu
│   ├── silver_audit_kappa_report.json         # Báo cáo độ đồng thuận Cohen's Kappa
│   └── needed_image_paths.txt                 # Danh sách đúng 12.046 đường dẫn ảnh cần giải nén
│
├── scripts/                                   # 🛠️ Script xử lý dữ liệu, tách ảnh & sinh Notebook
│   ├── prepare_fashion_dataset.mjs            # Làm sạch, lọc spam & chia tập theo Shop
│   ├── extract_and_verify_images.ps1          # Giải nén đúng các ảnh cần dùng từ Fashion.zip
│   ├── merge_team_gold.mjs                    # Hợp nhất nhãn duyệt tay của nhóm
│   ├── build_mcr_sancl_inconsistency_notebook.mjs # Mã nguồn sinh Notebook 05 (Colab)
│   └── build_kaggle_notebook.mjs              # Mã nguồn sinh Notebook 05 (Kaggle)
│
├── tools/                                     # Công cụ duyệt nhãn thủ công cho nhóm
│   └── label_reviewer_server.mjs
│
└── docs/                                      # 📄 Tài liệu chuyên đề XAI, sơ đồ SVG & slide thuyết trình
```

---

## 🚀 Hướng dẫn Cài đặt & Chạy Từng Bước cho Người Cộng tác

### Yêu cầu môi trường
- **Node.js ≥ 18** (khuyên dùng bản LTS 20/22/24 — Web Demo chạy thuần Node.js, **không cần `npm install`**).
- **Git ≥ 2.30** để làm việc theo Git Flow.
- **Google Colab** hoặc **Kaggle Notebooks** (GPU T4 / P100 miễn phí) nếu muốn huấn luyện lại mô hình hoặc bật **Live GPU API (Ô 7)**.

### Bước 1: Clone dự án & chuyển sang nhánh `develop`
```bash
git clone https://github.com/nhungphamco/detaihocmay.git
cd detaihocmay
git checkout develop
```

### Bước 2: (Tùy chọn cho Web Demo đầy đủ ảnh local) Tải & giải nén bộ ảnh sản phẩm
Do kho ảnh gốc `Fashion.zip` nặng ~6.5 GB nên không đẩy lên GitHub. Để hiển thị đầy đủ hình ảnh của 470 mẫu Test Gold trên máy local:
1. Tải file `Fashion.zip` từ Hugging Face Dataset ViMRHP:
   - Link: https://huggingface.co/datasets/trucmtnguyen/ViMRHP/resolve/main/Fashion.zip
   - Đặt vào: `data/vimrhp_fashion/Fashion.zip`
2. Chạy script giải nén đúng các ảnh cần dùng vào `data/images/` (Windows PowerShell):
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/extract_and_verify_images.ps1
   ```

### Bước 3: Khởi chạy Web Demo Local (4 Tab đầy đủ)
- **Windows:** Nháy đúp file `MO_WEB_DEMO_NHAT_QUAN_XAI.bat` (giữ cửa sổ dòng lệnh mở).
- **Hoặc chạy bằng Terminal (Windows / macOS / Linux):**
  ```bash
  node inconsistency_xai_web/server.mjs
  ```
- Mở trình duyệt tại **`http://127.0.0.1:8770`**:
  - **Tab 1 (`🔍 Kiểm định & XAI`):** Xem kết quả & XAI văn bản 2 chiều + XAI ảnh 14×14 phóng to vùng lỗi trên 470 mẫu Test Gold (file `inconsistency_xai_demo_export.json` đã được nạp sẵn!).
  - **Tab 2 (`🛒 Tư vấn Mua hàng`):** Xem báo cáo tổng hợp **71 sản phẩm** (Trust Score, khuyến nghị 3 mức, thống kê 5 khía cạnh & gợi ý mua hàng).
  - **Tab 3 (`📊 Cải tiến MCR-SANCL & Kết quả`):** Bảng so sánh Ablation Study.
  - **Tab 4 (`🧪 Kiểm tra Mẫu Mới trực tiếp`):** Nhập mô tả + bình luận + tải 2 ảnh mới để kiểm định (chạy Offline hoặc nối Live GPU từ Ô 7) & gom nhiều bình luận thành báo cáo tư vấn sản phẩm mới.

### Bước 4: Huấn luyện lại / Xuất JSON mới / Bật Live GPU API (Colab hoặc Kaggle)
- **Trên Google Colab:**
  1. Upload `data/processed/fashion_final_for_training.jsonl` vào `MyDrive/vimrhp_project/`.
  2. Mở `notebooks/05_mcr_sancl_inconsistency_xai_colab.ipynb`, bật **T4 GPU**, chạy **Ô 1 → Ô 6**.
  3. Tải file `inconsistency_xai_demo_export.json` (trong `MyDrive/vimrhp_project/results_v4_mcr_sancl/`) về rồi bấm nút **📥 Nạp kết quả Colab (.json)** trên Web Demo.
  4. *(Tùy chọn)* Chạy **Ô 7** để lấy link `https://xxxx.trycloudflare.com`, dán vào mục **🔗 Kết nối Mô hình Thật** ở Tab 4 Web Demo để suy luận trực tiếp trên GPU.
- **Trên Kaggle (30 giờ GPU miễn phí/tuần):**
  1. Import `notebooks/05_mcr_sancl_inconsistency_xai_kaggle.ipynb`.
  2. Trong **Session options**: chọn **Accelerator = GPU P100** (hoặc **T4 x2**) và bật **Internet = ON**.
  3. Upload `data/processed/fashion_final_for_training.jsonl` làm Dataset Input rồi chạy **Ô 1 → Ô 6** (file output nằm ngay trong `/kaggle/working/`).

---

## 🌿 Quy trình Cộng tác Chuẩn Git Flow

Dự án áp dụng mô hình **Git Flow** tiêu chuẩn:

```text
main        ────●────────────────────────────●──────── (Bản ổn định / Bảo vệ / Release)
                 \                          /
develop           ●────●────●────────●────●─────────── (Nhánh tích hợp phát triển chính)
                        \  /          \  /
feature/*                ●──●          ●──●            (Tính năng mới / Thử nghiệm mô hình)
```

- **`main`**: Chỉ chứa mã nguồn đã kiểm thử ổn định, sẵn sàng demo/nộp báo cáo. **Không push trực tiếp lên `main`**.
- **`develop`**: Nhánh tích hợp mặc định cho mọi tính năng mới.
- **`feature/<ten-tinh-nang>`**: Tách từ `develop` (ví dụ: `feature/xai-visual-zoom`, `feature/product-advisory`, `feature/model-phobert`).
- **`fix/<ten-loi>`**: Sửa lỗi trên `develop` (ví dụ: `fix/nan-fp16-colab`).
- **`hotfix/<ten-loi>`**: Sửa lỗi khẩn cấp tách từ `main` rồi merge ngược về cả `main` và `develop`.

👉 Xem hướng dẫn chi tiết từng lệnh Git, quy ước Commit (`feat:`, `fix:`, `docs:`, `refactor:`) và Checklist tạo Pull Request tại **[CONTRIBUTING.md](CONTRIBUTING.md)**.
