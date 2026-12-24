# TỔNG HỢP Ý TƯỞNG, LÝ THUYẾT & HƯỚNG PHÁT TRIỂN ĐỀ TÀI (DÙNG ĐỂ THUYẾT TRÌNH)

**Tên đề tài:** Phát hiện sự không nhất quán giữa quảng cáo và phản hồi khách hàng trong thương mại điện tử bằng Học sâu Đa phương thức và Trí tuệ nhân tạo có thể giải thích (XAI)
**Phạm vi dữ liệu:** Ngành Thời trang – Thương mại điện tử Việt Nam (`ViMRHP – Fashion`, nguồn Shopee Việt Nam)

---

## SLIDE 1–2: ĐẶT VẤN ĐỀ & PHÁT BIỂU BÀI TOÁN

### 1. Thực trạng & 4 vấn đề thực tế cần giải quyết
1. **"Ảnh mạng khác ảnh thật" và quảng cáo phóng đại:** Nhiều gian hàng dùng ảnh chỉnh sửa quá mức hoặc cam kết chất liệu/form dáng không đúng thực tế (*"cotton dày dặn, form chuẩn"* ↔ hàng nhận *mỏng xuyên nắng, lệch màu, sai form*).
2. **Điểm mù của điểm sao trung bình (*Rating Bias*):** Thống kê trực tiếp trên bộ dữ liệu thực tế `ViMRHP – Fashion` (10.923 đánh giá Shopee) cho thấy **93.4% là 5 sao**, nhưng có tới **~629 đánh giá 4–5 sao vẫn chê ngầm sự sai lệch** trong bình luận và ảnh thật (do khách ngại shop làm phiền hoặc chấm 5 sao lấy xu). Nhìn điểm sao trung bình sẽ bỏ sót rủi ro.
3. **Quá tải & nhiễu thông tin đa phương thức:** Bình luận bị trộn lẫn spam *"nhận xu"*, ảnh mờ/không liên quan, và phàn nàn về *shipper giao chậm* (không phải lỗi sản phẩm). Người mua không đủ thời gian tự đối chiếu từng ảnh mẫu với từng ảnh và bình luận thật.
4. **Hạn chế "hộp đen" của các phương pháp truyền thống:** Phân tích cảm xúc (*Sentiment Analysis*) chỉ biết khách *"khen hay chê"*, không đối chiếu trực tiếp với lời/ảnh quảng cáo và không chỉ ra bằng chứng sai lệch nằm ở đâu để người mua tin tưởng.

### 2. Phát biểu bài toán (Input → Output)
- **Đầu vào:** Cặp đa phương thức gồm:
  - *Phía Quảng cáo:* Ảnh quảng cáo đúng phân loại màu (`matched_ad_image`) + Văn bản quảng cáo (`ad_text`).
  - *Phía Phản hồi:* Ảnh thật khách chụp (`primary_review_image`) + Bình luận khách hàng (`clean_review_text`).
- **Đầu ra:**
  1. **Dự đoán đa nhiệm 3 nhãn:** Sai lệch hình ảnh (`visual_inconsistency`), Sai lệch mô tả (`textual_inconsistency`), và Không nhất quán tổng thể (`overall_inconsistency`).
  2. **Giải thích XAI hai chiều + Đồ thị tri thức:** Khoanh đỏ vùng ảnh bị lệch, tô đậm cụm từ mâu thuẫn, và tóm tắt rõ mâu thuẫn theo 5 khía cạnh thời trang.
  3. **Tổng hợp cấp sản phẩm:** Điểm tin cậy quảng cáo (**`Ad Trust Score`: 0–100**) kèm Top-3 review bằng chứng tiêu biểu.

---

## SLIDE 3–4: CƠ SỞ LÝ THUYẾT & CƠ SỞ TRI THỨC

### 1. Năm trụ cột lý thuyết nền tảng
1. **Lý thuyết Kỳ vọng – Phủ nhận (*Expectation–Disconfirmation Theory*, Oliver, 1980) & Suy luận Ngôn ngữ Tự nhiên (*NLI*):**
   - Định nghĩa sự không nhất quán là khoảng cách âm giữa kỳ vọng do quảng cáo tạo ra và thực tế nhận hàng; tiếp cận theo quan hệ **Khớp (*Entailment*) vs Mâu thuẫn (*Contradiction*)** thay vì chỉ phân loại cảm xúc.
2. **Kiến trúc Transformer & `PhoBERT` (*Vaswani et al., 2017; Nguyen & Nguyen, 2020*):**
   - Sử dụng cơ chế *Self-Attention* và mô hình ngôn ngữ tiếng Việt tiền huấn luyện `PhoBERT-base-v2` để hiểu sâu ngữ cảnh, phủ định và sắc thái bình luận TMĐT tiếng Việt.
3. **Vision Transformer (`ViT`) & Học tương phản Ảnh–Chữ (`CLIP / SigLIP`) (*Dosovitskiy et al., 2021; Radford et al., 2021; Zhai et al., 2023*):**
   - Cắt ảnh thành lưới các mảnh ảnh (*patches* `16×16` → 196 patch tokens) và căn chỉnh vào không gian ngữ nghĩa chung với văn bản, rất nhạy với màu sắc, kiểu dáng và chi tiết trang phục.
4. **Hợp nhất Đa phương thức (*Cross-Attention Fusion*) & Học đa nhiệm (*Multi-task Focal Loss*, Lin et al., 2017):**
   - Dùng `Cross-Attention` cho từng từ trong bình luận chú ý trực tiếp tới từng vùng ảnh tương ứng, kết hợp tầng đối chiếu độ lệch `[u, v, |u - v|, u * v]` và `Focal Loss` xử lý mất cân bằng lớp.
5. **XAI & Đánh giá Độ trung thực (*Faithfulness*):**
   - *Ảnh:* **ViT Grad-CAM** (*Selvaraju et al., 2017*) + **Deletion / Insertion AUC** (*Petsiuk et al., 2018*).
   - *Chữ:* **Integrated Gradients** (*Sundararajan et al., 2017*) + **Comprehensiveness / Sufficiency** (*DeYoung et al., 2020*).

### 2. Kiến trúc Cơ sở Tri thức (3 tầng)
- **Tầng 1 – Lý thuyết học thuật:** 5 trụ cột lý thuyết ở trên.
- **Tầng 2 – Tri thức miền Thời trang:** Taxonomy 5 khía cạnh (`Màu sắc`, `Chất liệu`, `Form/Size`, `Kiểu dáng`, `Lỗi gia công`), từ điển cặp thuộc tính đối lập + chuẩn hóa teencode TMĐT Việt, bộ luật gán nhãn (`ANNOTATION_GUIDELINE`), và luật chống rò rỉ theo `ShopId`.
- **Tầng 3 – Tri thức tiền huấn luyện:** `PhoBERT`, `SigLIP/CLIP ViT`, `OCR`, `Qwen2.5-VL`.
- *(Minh họa trong slide: chèn file `docs/so_do_co_so_tri_thuc.svg`.)*

---

## SLIDE 5: DỮ LIỆU THỰC TẾ & CHIẾN LƯỢC CHUẨN HÓA (ĐÃ TRIỂN KHAI)

- **Nguồn dữ liệu:** Tập con **Thời trang (`Fashion`)** của bộ benchmark **`ViMRHP`** (*Nguyen et al., Springer NLDB 2025*, 100% từ Shopee Việt Nam, ảnh đóng gói sẵn không chết link).
- **Quy mô thực tế đã xử lý trên máy:**
  - *Dữ liệu gốc:* **10.923 review** | **509 sản phẩm** | **375 shop** trải đều 6 tiểu mục (`ThoiTrangNu`, `ThoiTrangNam`, `GiayDepNu`, `GiayDepNam`, `PhuKienNu`, `DongHo`).
  - *Sau làm sạch & cân bằng:* **3.510 mẫu** (**502 sản phẩm**, **370 shop**), tỷ lệ **1 : 2** (1.170 ứng viên không nhất quán : 2.340 nhất quán) kèm **12.046 ảnh nguyên vẹn** (4.112 ảnh quảng cáo + 7.934 ảnh thật, 0 ảnh lỗi).
- **4 điểm kỹ thuật nổi bật ở khâu dữ liệu:**
  1. **Lọc nhiễu chặt chẽ:** Loại spam *"nhận xu"*, tách 3 dòng form Shopee (`Màu sắc / Chất liệu / Đúng với mô tả`) khỏi nội dung khách tự viết, tách `product_quality_rating` khỏi `delivery_rating` (loại lỗi giao hàng).
  2. **Chia tập chống rò rỉ theo `ShopId` (0% trùng shop):**
     - **Train:** 2.465 mẫu (260 shop / 354 sản phẩm) — gán nhãn *Silver* (VLM + kiểm định chéo 150 mẫu đo `Cohen's Kappa`).
     - **Val:** 540 mẫu (54 shop / 77 sản phẩm) — duyệt tay *Gold*.
     - **Test:** 505 mẫu (56 shop hoàn toàn mới / 71 sản phẩm) — gán tay 100% *Gold*.
  3. **Bù thiếu cột `Description` dài:** Kết hợp `product_name` (~18 từ) + `purchased_variant` + **OCR chữ trên ảnh quảng cáo** + **AI tự mô tả ảnh quảng cáo (`Visual Ad Caption`)** trên 502 sản phẩm.
  4. **Khớp đúng ảnh theo màu phân loại (`matched_ad_image`):** Dùng `SigLIP` chọn đúng tấm ảnh cùng màu khách mua trong ~8 ảnh quảng cáo để tránh so nhầm màu.

---

## SLIDE 6–7: KIẾN TRÚC MÔ HÌNH ĐỀ XUẤT & CHIẾN LƯỢC HUẤN LUYỆN

### 1. Kiến trúc `Cross-Modal Discrepancy Network`
- **Nhánh Ngôn ngữ (NLP):** `PhoBERT-base-v2` mã hóa cặp `(ad_text, clean_review_text)` → tầng so lệch văn bản `[u_T, v_T, |u_T - v_T|, u_T * v_T]` → đặc trưng lệch văn bản $d_T$.
- **Nhánh Thị giác (CV):** **Vision Transformer (`SigLIP / CLIP ViT-B/16`)** chia mỗi ảnh thành `196` patch tokens → dùng **Patch Cross-Attention** căn chỉnh từng bộ phận giữa ảnh thật và ảnh mẫu dù khác góc chụp + so lệch toàn cục → đặc trưng lệch thị giác $d_I$.
- **Cầu nối Chéo phương thức (`Cross-Attention` Ảnh ↔ Chữ):** Cho từng từ trong bình luận (*"cổ tay không ôm", "màu tối"*) chú ý trực tiếp vào 196 ô ảnh của ảnh quảng cáo và ảnh thật → đặc trưng chéo $d_C$.
- **Đầu ra Đa nhiệm (Multi-Task Heads):** Dự đoán song song 3 xác suất:
  - `visual_inconsistency` (từ $[d_I, d_C]$)
  - `textual_inconsistency` (từ $[d_T, d_C]$)
  - `overall_inconsistency` (từ $[d_I, d_T, d_C]$)

### 2. Chiến lược huấn luyện chống Overfit & Lệch lớp (trên GPU Colab T4 miễn phí)
- **Huấn luyện 2 pha (*Two-Stage Training*):**
  - *Pha 1 (3–4 epochs):* Đóng băng `PhoBERT` & `ViT-B/16`, chỉ train tầng đối chiếu & Heads (`lr = 3e-4`).
  - *Pha 2 (8–12 epochs):* Dùng **LoRA** (hoặc mở 2–4 tầng cuối) với Differential LR (`2e-5` cho backbone, `1e-4` cho fusion) + `Mixed Precision fp16`.
- **Hàm mất mát:** **Binary Focal Loss** đa nhiệm ($\mathcal{L} = \mathcal{L}_{\text{all}} + 0.5\mathcal{L}_{\text{vis}} + 0.5\mathcal{L}_{\text{txt}}$) xử lý lệch lớp 1:2.
- **Augmentation an toàn cho Thời trang:** Lật ngang, crop nhẹ; **KHÔNG dùng `ColorJitter` đổi màu** để bảo toàn nhãn sai lệch màu sắc.
- **Chống gian lận đánh giá:** Tối ưu ngưỡng quyết định $\tau$ trên tập **Val** theo `Macro-F1`, rồi khóa cố định chấm 1 lần duy nhất trên tập **Test (56 shop mới)**.

---

## SLIDE 8: XAI HAI CHIỀU & ĐỒ THỊ TRI THỨC (KNOWLEDGE-GUIDED XAI)

### 1. XAI Hai chiều trực quan & Kiểm chứng định lượng
- **Giải thích Hình ảnh (`ViT Grad-CAM` + `Patch Difference Map`):** Lấy gradient tại 196 patch tokens tầng cuối của ViT, nội suy lên ảnh gốc để **tô đỏ đúng vùng sai lệch** (cổ tay áo, form dáng, mảng màu xỉn, vết lỗi).
- **Giải thích Văn bản (`Integrated Gradients` – thư viện `Captum`):** Tính điểm đóng góp từng từ → **tô đậm cặp từ mâu thuẫn** giữa lời quảng cáo và bình luận.
- **Kiểm chứng độ trung thực (*Faithfulness*) trên 505 mẫu Test:**
  - *Ảnh:* **Deletion / Insertion AUC** (che dần vùng đỏ XAI chọn xem xác suất mô hình có giảm mạnh hơn che ngẫu nhiên không).
  - *Chữ:* **Comprehensiveness & Sufficiency** (xóa Top-20% từ XAI chọn xem xác suất giảm bao nhiêu).

### 2. Đồ thị Tri thức Thời trang (`Fashion Knowledge Graph` – `NetworkX`)
- **7 loại nút:** `Shop`, `Product`, `Variant`, `Review`, `AdClaim`, `ObservedAttr`, `Aspect` (5 khía cạnh chuẩn).
- **Cạnh cốt lõi:** `SELLS`, `HAS_VARIANT`, `CLAIMS`, `REVIEWS`, `BOUGHT`, `REPORTS`, `IN_ASPECT`, **`CONTRADICTS` (mâu thuẫn)**, **`CONFIRMS` (khớp)**, và cạnh trọng số từ mô hình (`VISUAL_MISMATCH`, `TEXT_MISMATCH`).
- **Tác dụng thực tế:** Biến kết quả XAI từ dạng "tô màu rời rạc" thành **giải thích ngữ nghĩa có cấu trúc** theo đường đi `Product → CLAIMS ← CONTRADICTS ← ObservedAttr ← Review`, đồng thời thống kê nhanh sản phẩm/gian hàng hay sai lệch ở khía cạnh nào nhất.
- *(Minh họa trong slide: chèn file `docs/do_thi_tri_thuc_kg.svg`.)*

---

## SLIDE 9: KẾ HOẠCH THỰC NGHIỆM & ĐÁNH GIÁ

1. **Thí nghiệm loại trừ (*Ablation Study*) — So sánh 4 mô hình trên tập Test (56 shop mới):**
   - `Model 1:` Chỉ Văn bản (`PhoBERT`)
   - `Model 2:` Chỉ Hình ảnh (`ViT-B/16`)
   - `Model 3:` Đa phương thức ghép đơn giản (`Simple Concatenation`)
   - `Model 4 (Đề xuất):` `Cross-Modal Discrepancy Network` (Cross-Attention + Multi-task Focal Loss)
   - *(Thí nghiệm phụ chứng minh giá trị làm giàu dữ liệu: `ad_text` chỉ có `product_name` vs có thêm `OCR + Visual Caption`.)*
2. **Độ đo chính:** **Macro-F1** (quan trọng nhất khi lệch lớp), **PR-AUC**, **ROC-AUC**, Precision/Recall từng nhánh (Ảnh / Chữ / Tổng thể).
3. **Phân tích chuyên sâu:**
   - Hiệu năng trên nhóm ca khó **"khách chấm 4–5 sao nhưng chê ngầm"**.
   - **Phân tích lỗi (*Error Analysis*):** Dùng heatmap XAI soi nguyên nhân các ca dự đoán sai (ảnh ngược sáng, chụp mờ, bình luận mỉa mai).

---

## SLIDE 10: SẢN PHẨM ĐẦU RA & HƯỚNG PHÁT TRIỂN MỞ RỘNG

### 1. Năm sản phẩm bàn giao khi hoàn thành đồ án
1. **Bộ dữ liệu đa phương thức tiếng Việt đã chuẩn hóa & gán nhãn** (3.510 mẫu / 12.046 ảnh / chia không trùng shop).
2. **Bộ mô hình đã huấn luyện** (mô hình chính + 3 baseline đối chứng).
3. **Kết quả thực nghiệm, kiểm chứng XAI (*Faithfulness*) & Đồ thị tri thức**.
4. **Ứng dụng Web Demo (`Streamlit`):**
   - *Chế độ 1:* Dán link / chọn trong **71 sản phẩm tập Test** → xem ngay **Điểm tin cậy quảng cáo (0–100)**, biểu đồ lỗi theo 5 khía cạnh và **Top-3 review bằng chứng**.
   - *Chế độ 2:* Tải lên tự do 1 cặp ảnh/chữ mới bất kỳ → nhận dự đoán, Heatmap ảnh & Highlight chữ trực tiếp.
5. **Mã nguồn trọn bộ, báo cáo khoa học & slide bảo vệ**.

### 2. Năm hướng phát triển mở rộng (Future Work)
1. **Tổng hợp đa phản hồi bằng *Multiple Instance Learning (MIL / Attention Pooling)*:** Tự học trọng số để giảm nhiễu từ review cảm tính khi chấm điểm cấp sản phẩm.
2. **Khai thác Đa ảnh & Video review (`CommentVideos`):** Mở rộng từ cặp 1–1 sang so khớp nhiều góc chụp và khung hình video.
3. **Triển khai thực tế dạng *Chrome Extension*:** Đọc trực tiếp trang Shopee đang mở trên trình duyệt người dùng (tránh rào cản anti-bot từ server) và hiển thị cảnh báo XAI ngay cạnh nút Mua hàng.
4. **Mở rộng đa ngành hàng (*Cross-Domain Generalization*):** Kiểm chứng trên 3 ngành còn lại trong `ViMRHP` (*Điện tử, Đồ gia dụng, Mỹ phẩm*).
5. **Kết hợp phát hiện Review ảo / Seeding:** Lọc review seeding (dựa trên trùng ảnh, văn bản rập khuôn, hành vi `user_hash`) trước khi tính điểm tin cậy quảng cáo.

---

## PHỤ LỤC: 7 CÂU HỎI THẦY HAY HỎI NHẤT KHI BẢO VỆ & CÁCH TRẢ LỜI CHUẨN

1. **Thầy hỏi:** *"Đề tài này khác gì với bài toán Phân tích cảm xúc (Sentiment Analysis) thông thường?"*
   - **Trả lời:** Sentiment chỉ biết khách *khen hay chê* (kể cả chê shipper giao chậm). Đề tài này là bài toán **đối chiếu mâu thuẫn đa phương thức** giữa *cam kết quảng cáo (Ảnh + Chữ)* và *thực tế nhận hàng (Ảnh + Chữ)*, phân tách rõ lỗi sản phẩm khỏi lỗi giao hàng, và bắt được cả những ca khách chấm 4–5★ nhưng phản ánh hàng khác mô tả.

2. **Thầy hỏi:** *"Bộ dữ liệu không có cột Mô tả chi tiết (`Description`) của shop thì có sao không?"*
   - **Trả lời:** Em thẳng thắn ghi nhận đây là giới hạn của bộ benchmark `ViMRHP`. Tuy nhiên trong ngành Thời trang Shopee, `ProductName` (~18 từ) đã chứa nhiều từ khóa chất liệu/form, kết hợp với **OCR chữ in trên ảnh quảng cáo** + **AI tự mô tả ảnh quảng cáo** và nhánh **ViT nhìn trực tiếp ảnh mẫu** đã bù được phần lớn thông tin quan trọng; em cũng thiết kế thí nghiệm Ablation chứng minh hiệu quả của bước làm giàu này.

3. **Thầy hỏi:** *"Dữ liệu Shopee 93% là 5 sao, mất cân bằng nặng thế thì huấn luyện kiểu gì?"*
   - **Trả lời:** Em xử lý ở cả 2 tầng: (a) **Tầng dữ liệu:** Giữ 100% nhóm ứng viên không nhất quán (gồm cả ~629 ca 4–5★ chê ngầm) và lấy mẫu phân tầng xuống nhóm nhất quán về tỷ lệ **1 : 2** (3.510 mẫu); (b) **Tầng mô hình:** Dùng **Binary Focal Loss**, chọn ngưỡng trên tập Val và đánh giá bằng **Macro-F1 & PR-AUC** thay vì Accuracy.

4. **Thầy hỏi:** *"Sao không đưa số sao (`Rating`) vào làm đầu vào cho mô hình đoán chính xác hơn?"*
   - **Trả lời:** Vì đưa `Rating` vào sẽ gây **rò rỉ thông tin (*Data Leakage*)** và khiến mô hình bị đánh lừa bởi *Rating Bias* (như ~629 ca khách vẫn bấm 4–5★ nhưng chê hàng mỏng/lệch màu, hoặc ca 1★ chỉ vì shipper giao chậm). Mô hình bắt buộc phải học từ **nội dung ảnh và văn bản**.

5. **Thầy hỏi:** *"Tại sao dùng `Vision Transformer (ViT)` và `Cross-Attention` thay vì CNN ghép thẳng?"*
   - **Trả lời:** `ViT` (`SigLIP/CLIP ViT-B/16`) chia ảnh thành 196 mảnh nhỏ giàu ngữ nghĩa màu sắc/kiểu dáng. Nhờ đó `Cross-Attention` cho phép từng từ trong bình luận (*"cổ tay không ôm"*) đối chiếu thẳng vào đúng vùng ảnh tương ứng dù góc chụp khác nhau, đồng thời xuất ra bản đồ nhiệt **ViT Grad-CAM** rất trực quan. Em cũng so sánh đối chứng với ghép đơn giản trong Ablation Study.

6. **Thầy hỏi:** *"Tập Train gán nhãn tự động (Silver) bằng VLM, làm sao tin được nhãn đó đúng?"*
   - **Trả lời:** Thứ nhất, **tập Test (505 mẫu / 56 shop mới) và tập Val (540 mẫu) đều do người gán/duyệt tay 100% (Gold)** nên kết quả đánh giá hoàn toàn trung thực. Thứ hai, em chọn ngẫu nhiên **150 mẫu Train Silver** gán tay đối chứng để tính và báo cáo hệ số đồng thuận **Cohen's Kappa** nhằm kiểm chứng chất lượng nhãn tự động.

7. **Thầy hỏi:** *"Làm sao chứng minh phần XAI của em thực sự đúng chứ không chỉ vẽ màu cho đẹp?"*
   - **Trả lời:** Ngoài trực quan hóa định tính và phân tích ca lỗi, em đánh giá XAI **định lượng bằng độ trung thực (*Faithfulness*)** trên toàn bộ 505 mẫu Test: dùng **Deletion / Insertion AUC** cho ảnh và **Comprehensiveness / Sufficiency** cho văn bản, so sánh trực tiếp với việc che/xóa ngẫu nhiên.
