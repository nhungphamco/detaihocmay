# TÀI LIỆU CƠ SỞ TRI THỨC & KẾ HOẠCH TRIỂN KHAI CHI TIẾT ĐỀ TÀI

**Tên đề tài:** Phát hiện sự không nhất quán giữa quảng cáo và phản hồi khách hàng trong thương mại điện tử bằng Học sâu Đa phương thức và Trí tuệ nhân tạo có thể giải thích (XAI)
**Phạm vi dữ liệu:** Ngành Thời trang – Thương mại điện tử Việt Nam (`ViMRHP – Fashion`, nguồn Shopee Việt Nam)
**Mục đích tài liệu:** Làm cơ sở tri thức nền tảng, cẩm nang nắm vững toàn bộ kế hoạch kỹ thuật và tài liệu chuẩn bị thuyết trình trước giảng viên hướng dẫn.

---

## PHẦN 1: BÀI TOÁN NÀY RA ĐỜI ĐỂ GIẢI QUYẾT VẤN ĐỀ THỰC TẾ GÌ?

### 1.1. Bốn vấn đề thực tế nổi cộm trên sàn thương mại điện tử Việt Nam

Khi mua sắm trực tuyến tại Việt Nam (đặc biệt ở ngành **Thời trang** trên các sàn như Shopee, Lazada, Tiki), người mua không thể chạm vào chất liệu hay thử trực tiếp sản phẩm. Mọi quyết định mua hàng đều dựa vào hai nguồn thông tin: **thông tin quảng cáo do gian hàng đăng tải** (tên sản phẩm, ảnh mẫu, mô tả) và **phản hồi của những người đã mua trước đó** (bình luận, ảnh thật chụp khi nhận hàng). Từ đó phát sinh 4 vấn đề lớn:

1. **Vấn nạn "ảnh mạng khác ảnh thật" và quảng cáo phóng đại:** Nhiều gian hàng sử dụng ảnh studio chỉnh màu, chỉnh sáng quá mức hoặc ghi các cam kết phóng đại trong tên sản phẩm và ảnh quảng cáo (ví dụ: *"vải nỉ dày dặn"*, *"cotton 100% mát mịn"*, *"form chuẩn tôn dáng"*). Khi khách nhận hàng thực tế, sản phẩm lại bị lệch màu rõ rệt, vải mỏng xuyên sáng, cổ tay không ôm như hình, hoặc có lỗi gia công (bung chỉ, rách, bẩn).
2. **Điểm mù của hệ thống điểm sao trung bình (*Rating Bias*):** Người mua thường nhìn vào điểm trung bình `4.8 – 4.9★` để đánh giá độ uy tín. Tuy nhiên, kết quả thống kê trực tiếp trên chính bộ dữ liệu thực tế `ViMRHP – Fashion` (10.923 đánh giá từ Shopee Việt Nam) cho thấy **93.41% đánh giá là 5 sao**, trong khi chỉ có **2.89% (318 đánh giá) là 1–3 sao**. Đáng chú ý, qua rà soát sâu nội dung bình luận, có tới **~629 đánh giá 4–5 sao** dù khách vẫn chấm điểm cao (do ngại gian hàng nhắn tin làm phiền, hoặc chấm 5 sao để nhận xu) nhưng nội dung chữ và ảnh thật lại phơi bày rõ sự không nhất quán (*"áo hơi mỏng so với ảnh"*, *"màu ngoài tối hơn hình"*). Nếu chỉ dựa vào số sao, người mua sẽ bị đánh lừa.
3. **Quá tải thông tin đa phương thức và nhiễu đánh giá:** Một sản phẩm bán chạy thường có hàng trăm đến hàng nghìn đánh giá, trộn lẫn rất nhiều nhiễu như: bình luận spam nhận xu (*"hình ảnh chỉ mang tính chất nhận xu"*), ảnh chụp mờ/tối/không liên quan, và các đánh giá 1–2 sao chỉ vì *shipper giao hàng chậm* (trong khi bản thân sản phẩm vẫn giống quảng cáo). Người mua không đủ thời gian tự đối chiếu từng ảnh quảng cáo với từng ảnh và bình luận thực tế.
4. **Tính "hộp đen" của các công cụ phân tích cảm xúc truyền thống:** Các hệ thống *Sentiment Analysis* truyền thống chỉ trả lời được câu hỏi khách *"khen hay chê"* trên văn bản đơn lẻ, chứ không đối chiếu trực tiếp giữa nội dung quảng cáo và phản hồi thực tế, không kết hợp hình ảnh, và không giải thích được **vì sao bị cảnh báo** (lệch ở vùng ảnh nào, mâu thuẫn ở câu chữ nào).

### 1.2. Sự khác biệt bản chất của bài toán đề xuất

| Tiêu chí so sánh | Phân tích cảm xúc truyền thống (*Sentiment Analysis*) | Phát hiện không nhất quán đa phương thức + XAI *(Đề tài này)* |
| :--- | :--- | :--- |
| **Đầu vào** | Chỉ đọc 1 bình luận văn bản đơn lẻ | Đối chiếu cặp **2 phía, 2 phương thức**: `(Ảnh + Chữ quảng cáo)` ↔ `(Ảnh thật + Bình luận)` |
| **Câu hỏi giải quyết** | Khách hàng đang vui (tích cực) hay bực (tiêu cực)? | Sản phẩm thực tế có **mâu thuẫn** với cam kết quảng cáo hay không? |
| **Xử lý lỗi giao hàng** | Dễ xếp nhầm chê shipper thành sản phẩm kém | Tách riêng lỗi giao hàng khỏi lỗi sản phẩm nhờ `DetailRating` và quy tắc ngữ nghĩa |
| **Xử lý ca 4–5★ chê ngầm** | Dễ bỏ sót hoặc bị nhiễu theo số sao | Không dùng số sao làm đầu vào → bắt trúng mâu thuẫn từ nội dung chữ & ảnh |
| **Tính minh bạch** | Hộp đen (chỉ ra nhãn 0/1) | Giải thích hai chiều (**khoanh đỏ ảnh + tô đậm chữ**) + tóm tắt theo **Đồ thị tri thức** |

### 1.3. Phát biểu bài toán chính thức (Input → Output)

- **Đầu vào (Input):** Với mỗi mẫu đánh giá thuộc một sản phẩm, đầu vào gồm 4 thành phần:
  1. `ad_text`: Văn bản quảng cáo của shop (tên sản phẩm + phân loại + chữ OCR trên ảnh + mô tả ảnh quảng cáo).
  2. `matched_ad_image`: Ảnh quảng cáo khớp đúng phân loại màu khách đã mua.
  3. `clean_review_text`: Nội dung bình luận tiếng Việt đã làm sạch của khách hàng.
  4. `primary_review_image`: Ảnh thật rõ nét nhất do khách hàng chụp khi nhận hàng.
- **Đầu ra (Output):**
  1. **Dự đoán đa nhiệm (Multi-task):** Xác suất **Sai lệch hình ảnh** (`visual_inconsistency`), **Sai lệch mô tả** (`textual_inconsistency`), và **Không nhất quán tổng thể** (`overall_inconsistency`).
  2. **Giải thích XAI hai chiều & Đồ thị tri thức:** Bản đồ nhiệt tô đỏ vùng sai lệch trên ảnh, đánh dấu các cụm từ mâu thuẫn trong văn bản, và câu tóm tắt có cấu trúc theo 5 khía cạnh thời trang.
  3. **Tổng hợp cấp sản phẩm:** Gom kết quả nhiều đánh giá của cùng một sản phẩm để tính **Điểm tin cậy quảng cáo (`Ad Trust Score`: thang 0–100)** cùng **Top-3 đánh giá bằng chứng** rõ ràng nhất.

> **Giá trị ứng dụng thực tiễn:** Người mua kiểm tra nhanh độ đáng tin của quảng cáo chỉ trong vài giây trước khi đặt hàng; sàn thương mại điện tử có công cụ tự động rà soát và cảnh báo các gian hàng đăng ảnh/thông tin sai sự thật.

---

## PHẦN 2: CƠ SỞ LÝ THUYẾT & CƠ SỞ TRI THỨC CỦA ĐỀ TÀI GỒM NHỮNG GÌ?

Cơ sở tri thức của đề tài được xây dựng theo **kiến trúc 3 tầng** (minh họa trực quan tại file `docs/so_do_co_so_tri_thuc.svg`), kết nối chặt chẽ giữa lý thuyết học thuật, tri thức chuyên biệt ngành Thời trang và tri thức từ các mô hình tiền huấn luyện.

### 2.1. Tầng 1 – Cơ sở Lý thuyết Học thuật (6 trụ cột cần nắm vững)

1. **Lý thuyết Kỳ vọng – Phủ nhận (*Expectation–Disconfirmation Theory – EDT*, Oliver, 1980):**
   - *Bản chất:* Sự hài lòng hay thất vọng của người tiêu dùng không chỉ phụ thuộc vào bản thân sản phẩm, mà phụ thuộc vào **độ chênh lệch** giữa *kỳ vọng ban đầu* (do quảng cáo tạo ra) và *trải nghiệm thực tế* sau khi nhận hàng. Khi thực tế thấp hơn kỳ vọng gọi là *phủ nhận âm (Negative Disconfirmation)* — đây chính là cơ sở học thuật định nghĩa khái niệm **"sự không nhất quán"** trong đề tài.
2. **Suy luận Ngôn ngữ Tự nhiên (*Natural Language Inference – NLI*):**
   - *Bản chất:* Cho hai đoạn văn bản là *Tiền đề (Premise – lời quảng cáo)* và *Giả thuyết (Hypothesis – phản hồi khách)*, bài toán NLI xác định mối quan hệ giữa chúng là **Khớp (*Entailment*)**, **Trung lập (*Neutral*)**, hay **Mâu thuẫn (*Contradiction*)**. Áp dụng góc nhìn NLI giúp mô hình học cách so sánh ngữ nghĩa hai chiều thay vì chỉ tìm từ tích cực/tiêu cực.
3. **Kiến trúc Transformer & Mô hình ngôn ngữ tiếng Việt `PhoBERT` (*Vaswani et al., 2017; Nguyen & Nguyen, 2020*):**
   - *Cơ chế cốt lõi:* **Self-Attention** cho phép mỗi từ trong câu tính trọng số liên kết với tất cả các từ còn lại thông qua bộ ba ma trận Truy vấn (*Query – Q*), Khóa (*Key – K*) và Giá trị (*Value – V*): `Attention(Q, K, V) = softmax(Q * K^T / sqrt(d_k)) * V`.
   - *Vì sao chọn `PhoBERT-base-v2`:* Được tiền huấn luyện trên kho văn bản tiếng Việt cực lớn bằng phương pháp *Masked Language Modeling* (kiến trúc RoBERTa) kết hợp tách từ tiếng Việt (*Word Segmentation*), nên hiểu rất tốt cấu trúc phủ định (*"không ôm giống ảnh"*, *"không được dày như mô tả"*) và ngữ cảnh bình luận tiếng Việt.
4. **Vision Transformer (`ViT`) & Học tương phản Ảnh – Văn bản (`CLIP` / `SigLIP`) (*Dosovitskiy et al., 2021; Radford et al., 2021; Zhai et al., 2023*):**
   - *Cách `ViT` nhìn ảnh:* Thay vì trượt bộ lọc tích chập như CNN truyền thống, `ViT-B/16` cắt bức ảnh `224×224` thành lưới `14×14 = 196` mảnh vuông nhỏ (`16×16` pixel, gọi là *patch tokens*), cộng thêm mã hóa vị trí rồi đưa qua 12 tầng Transformer Self-Attention giống hệt xử lý câu chữ.
   - *Vì sao chọn `SigLIP / CLIP ViT-B/16` thay vì ViT thuần trên ImageNet:* `ViT` thuần chỉ học phân loại 1.000 nhãn đồ vật chung chung. Trong khi đó, `CLIP` (dùng *InfoNCE Contrastive Loss*) và `SigLIP` (cải tiến bằng *Sigmoid Pairwise Loss*) được tiền huấn luyện trên hàng trăm triệu cặp Ảnh–Chữ, giúp không gian đặc trưng cực kỳ nhạy với **màu sắc, kiểu dáng, họa tiết, bề mặt chất liệu** và sẵn sàng tương tác chéo với ngôn ngữ.
5. **Hợp nhất Đa phương thức (*Cross-Attention Fusion*), Tầng so lệch & Học đa nhiệm với `Focal Loss` (*Reimers & Gurevych, 2019; Lin et al., 2017*):**
   - *Cross-Attention:* Nếu *Self-Attention* so các từ trong cùng 1 câu với nhau, thì *Cross-Attention* lấy **Chữ làm Query ($Q$)** truy vấn vào **196 mảnh ảnh làm Key/Value ($K, V$)** (và ngược lại). Nhờ đó, từng cụm từ chê (*"cổ tay áo không ôm"*) tự động "nhìn" thẳng vào đúng vùng cổ tay trên bức ảnh và bỏ qua phông nền thừa.
   - *Vector đối chiếu độ lệch:* Ghép `[u, v, |u - v|, u * v]` giúp mạng nơ-ron nhận trực tiếp tín hiệu **khác biệt** (`|u - v|`) và **tương đồng** (`u * v`) giữa quảng cáo ($u$) và thực tế ($v$).
   - *Binary Focal Loss:* Công thức `FL(p_t) = -alpha_t * (1 - p_t)^gamma * log(p_t)` tự động giảm trọng số các mẫu dễ đoán (review 5★ rõ ràng) và ép mô hình dồn sức học kỹ các mẫu khó và lớp thiểu số (lớp Không nhất quán).
6. **Trí tuệ nhân tạo có thể giải thích (*XAI*) & Đánh giá Độ trung thực (*Faithfulness*):**
   - **ViT Grad-CAM (*Selvaraju et al., 2017*):** Tính đạo hàm (gradient) của xác suất sai lệch ảnh theo 196 mảnh ảnh ở tầng Transformer cuối của ViT, sắp xếp lại thành lưới `14×14` và phóng lên ảnh gốc để tô đỏ đúng vùng ảnh gây ra quyết định cảnh báo.
   - **Integrated Gradients (*Sundararajan et al., 2017*):** Tính tích phân gradient dọc đường đi từ câu rỗng (baseline `[PAD]`) tới câu đầu vào để đo chính xác mức đóng góp của từng từ, tránh lỗi bão hòa gradient của phương pháp thông thường.
   - **Kiểm chứng định lượng (*Faithfulness*):** Dùng **Deletion / Insertion AUC** (*Petsiuk et al., 2018*) cho ảnh và **Comprehensiveness / Sufficiency** (*DeYoung et al., 2020*) cho văn bản — kiểm chứng xem nếu che/xóa đúng vùng ảnh hoặc từ khóa có điểm XAI cao nhất thì xác suất dự đoán của mô hình có sụt giảm mạnh hơn hẳn so với che/xóa ngẫu nhiên hay không.

### 2.2. Tầng 2 – Cơ sở Tri thức Miền Thời trang (*Domain Knowledge Base*)

Đây là tri thức nghiệp vụ đặc thù được mã hóa trực tiếp vào quy trình xử lý, gán nhãn và giải thích:
- **Bảng phân loại 5 khía cạnh Thời trang (*Fashion Aspect Taxonomy*):**
  1. `color` (Màu sắc: sai màu, lệch tông, nhạt/xỉn hơn ảnh).
  2. `material` (Chất liệu & độ dày: mỏng xuyên sáng, nóng, bí, thô cứng, xù lông).
  3. `size_fit` (Kích thước & Form dáng: chật/rộng quá mức, không ôm như ảnh, ngắn/dài sai mô tả).
  4. `design` (Kiểu dáng & Họa tiết: khác cổ áo, khác logo/hình in, giao sai mẫu).
  5. `defect` (Lỗi gia công: chỉ thừa nhiều, bung chỉ, rách, hư khóa kéo, vết bẩn/ố).
- **Từ điển đối lập & Chuẩn hóa Teencode TMĐT Việt Nam:** Ánh xạ viết tắt phổ biến (`k/ko/kh → không`, `đc/dc → được`, `sz → size`, `from/fom → form`, `nhma → nhưng mà`, `vs → với`, `sp → sản phẩm`) và bộ cặp khái niệm đối lập (*"vải dày"* ↔ *"mỏng xuyên nắng"*, *"cotton mát"* ↔ *"mặc nóng bí"*).
- **Bộ quy tắc gán nhãn (`ANNOTATION_GUIDELINE.md`):** Quy định rạch ròi ranh giới giữa *lỗi sản phẩm* vs *lỗi vận chuyển*, giữa *chụp ảnh thiếu sáng thông thường* vs *lệch màu/lệch form thực sự*.
- **Tri thức lọc nhiễu & chống rò rỉ dữ liệu:** Lọc review spam nhận xu, tách 3 dòng template Shopee khỏi bình luận tự viết, và chia tập theo `ShopId` để đảm bảo đánh giá khách quan.

### 2.3. Tầng 3 – Tri thức Tham số Tiền huấn luyện (*Pretrained Parametric Knowledge*)

Tận dụng tri thức đã học sẵn từ dữ liệu quy mô lớn của 4 họ mô hình: `PhoBERT-base-v2` (tiếng Việt), `SigLIP / CLIP ViT-B/16` (Thị giác–Ngôn ngữ), `OCR` (nhận dạng chữ in trên ảnh), và `Qwen2.5-VL-3B-Instruct` (VLM hỗ trợ mô tả ảnh quảng cáo và tạo nhãn *Silver*).

---

## PHẦN 3: BỘ DỮ LIỆU THỰC TẾ NHƯ THẾ NÀO VÀ ĐÃ ĐƯỢC XỬ LÝ RA SAO?

### 3.1. Nguồn dữ liệu & Quy mô thực tế đã chuẩn hóa trên máy

Đề tài sử dụng phân tập **Thời trang (`Fashion`)** của bộ benchmark **`ViMRHP`** (*Nguyen et al., Springer NLDB 2025*), thu thập 100% từ **Shopee Việt Nam** với toàn bộ ảnh sản phẩm và ảnh phản hồi được đóng gói cục bộ (không lo hỏng liên kết).

| Hạng mục thống kê | Dữ liệu thô gốc (`ViMRHP-Fashion`) | Tập sạch toàn bộ (`fashion_all_clean`) | Tập cân bằng chính (`fashion_balanced`) |
| :--- | :---: | :---: | :---: |
| **Tổng số đánh giá (mẫu)** | 10.923 *(đã khử trùng)* | 10.309 | **3.510** |
| **Số sản phẩm duy nhất** | 509 | 505 | **502** |
| **Số gian hàng duy nhất (`ShopId`)** | 375 | 373 | **370** |
| **Tổng số ảnh cục bộ** | — *(6.73 GB nén)* | — | **12.046 ảnh** *(2.45 GB, 0 lỗi)* |
| **Ảnh quảng cáo / Ảnh khách chụp** | TB 8.36 / 2.22 ảnh | 100% có đủ 2 phía ảnh | **4.112 ảnh QC + 7.934 ảnh thật** |
| **6 tiểu mục Thời trang** | Thời trang nữ, Thời trang nam, Giày dép nữ, Giày dép nam, Phụ kiện nữ, Đồng hồ | Trải đều cả 6 nhóm | Trải đều cả 6 nhóm |

### 3.2. Năm bước xử lý dữ liệu ăn điểm về tính khoa học

1. **Làm sạch nhiễu & Tách cấu trúc đặc thù Shopee (Đã hoàn thành):**
   - Loại bỏ 153 mẫu thiếu ảnh, 395 bình luận quá ngắn (< 6 từ) và 66 bình luận spam *"nhận xu"* thuần túy.
   - Tách 3 dòng template mặc định của Shopee (`Màu sắc:`, `Chất liệu:`, `Đúng với mô tả:`) ra cột riêng `structured_tags`, giữ lại đúng phần bình luận tự nhiên của khách trong `clean_review_text`.
   - Tách trường `DetailRating` thành 3 cột số độc lập (`product_quality_rating`, `seller_rating`, `delivery_rating`) để nhận diện và loại trừ trường hợp khách chỉ chê giao hàng chậm.
   - Ẩn danh người dùng bằng mã băm `SHA-256` (`user_hash`).
2. **Xử lý mất cân bằng dữ liệu cực đoan (Đã hoàn thành):**
   - Giữ lại **100% nhóm ứng viên có dấu hiệu không nhất quán** (**1.170 mẫu**, bao gồm tất cả đánh giá 1–3★ và ~629 đánh giá 4–5★ có chê ngầm trong văn bản/thẻ).
   - Lấy mẫu phân tầng có kiểm soát (Stratified Undersampling theo tiểu mục và xoay vòng theo sản phẩm) từ nhóm nhất quán lấy **2.340 mẫu** → tạo tỷ lệ cân đối **1 : 2** (33.3% : 66.7%).
3. **Chia tập chống rò rỉ dữ liệu theo `ShopId` (Đã hoàn thành — 0% trùng shop):**

| Tập dữ liệu | Số mẫu | Số shop độc lập | Số sản phẩm | Tỷ lệ ứng viên không nhất quán | Chiến lược nhãn |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Train** | 2.465 *(70%)* | **260** | 354 | 33.10% | **Silver** (VLM + kiểm tra chéo 150 mẫu) |
| **Validation** | 540 *(15%)* | **54** | 77 | 31.67% | **Gold** (Duyệt/gán tay 100%) |
| **Test** | 505 *(15%)* | **56** | 71 | 36.24% | **Gold** (Gán tay 100% độc lập) |

> **Tại sao phải chia theo `ShopId`?** Các gian hàng thời trang thường dùng chung khuôn mẫu viết tiêu đề và cùng phong cách chụp ảnh. Chia theo `ShopId` đảm bảo 100% sản phẩm và gian hàng ở tập Test là **hoàn toàn mới (unseen shops)**, tránh việc mô hình học vẹt phong cách shop cũ.

4. **Khắc phục việc bộ dữ liệu gốc thiếu cột `Description` dài & Khớp đúng màu phân loại (Notebook 01 trên Colab):**
   - Trong dữ liệu gốc, mỗi sản phẩm có ~8 ảnh quảng cáo đủ màu nhưng chưa gán 1–1 màu nào ứng với ảnh nào. Hệ thống dùng **`SigLIP`** đối chiếu phân loại khách mua (`purchased_variant_primary`, vd `"Đen, Size 40/41"`) với ~8 ảnh quảng cáo để tự động chọn đúng `matched_ad_image`.
   - Để bù phần mô tả dài, hệ thống dùng **`Qwen2.5-VL-3B-Instruct`** trên 502 sản phẩm duy nhất để làm 2 việc cùng lúc: **(a) OCR đọc toàn bộ chữ in trên ảnh quảng cáo** (chất liệu, bảng size, chống trơn...) và **(b) Tự mô tả trực quan ảnh quảng cáo (`ad_visual_caption`)** về màu sắc, form dáng, chất liệu nhìn thấy — đảm bảo dù ảnh quảng cáo không có chữ nào thì 100% sản phẩm vẫn có `ad_text` đầy đủ, sạch rác SEO.
5. **Quy trình Gán nhãn Gold + Silver kết hợp kiểm định chất lượng:**
   - Tập **Train (2.465 mẫu):** Gán nhãn tự động (*Silver*) bằng `Qwen2.5-VL-3B` theo đúng quy tắc `ANNOTATION_GUIDELINE.md` (không đưa `rating` vào prompt). Sau đó chọn ngẫu nhiên **150 mẫu** gán tay đối chứng để tính hệ số đồng thuận **Cohen's Kappa ($\kappa$)** nhằm báo cáo độ tin cậy nhãn tự động.
   - Tập **Val (540 mẫu) & Test (505 mẫu):** AI chỉ sinh nhãn gợi ý (`ai_suggested_*`), sau đó **con người tự xem ảnh và duyệt/sửa tay 100%** để tạo bộ nhãn chuẩn **Gold**.

---

## PHẦN 4: HỆ THỐNG XỬ LÝ ẢNH – CHỮ VÀ HUẤN LUYỆN MÔ HÌNH RA SAO?

Để dễ hình dung, ta theo dõi 1 ví dụ thật trong bộ dữ liệu: **Áo khoác nỉ logo mèo màu Đen** (8 ảnh quảng cáo) — khách mua phân loại *Đen, Freesize* và phản hồi (2★, 5 ảnh thật): *"Nhìn ảnh khá đẹp nhưng lúc giao về mặc không thoải mái, áo khá mỏng để ra nắng xuyên qua áo luôn. Phần cổ tay áo không ôm giống ảnh. Mũ còn hơi nhỏ"*.

### 4.1. Luồng xử lý 4 hướng trong hệ thống

1. **Hướng 1 – Tiền xử lý & Mã hóa Văn bản (`PhoBERT-base-v2`):**
   - Chuẩn hóa teencode (`nhma → nhưng mà`, `k đc → không được`, `vs → với`), tách từ tiếng Việt (`VnCoreNLP` / `underthesea`).
   - Mã hóa riêng `ad_text` (độ dài tối đa 96 tokens) và `clean_review_text` (128 tokens) qua `PhoBERT-base-v2` (chia sẻ trọng số) để thu được chuỗi token và vector câu $u_T, v_T$.
   - Tính đặc trưng lệch văn bản $d_T = \text{MLP}([u_T, v_T, |u_T - v_T|, u_T \odot v_T])$ → phát hiện mâu thuẫn ngữ nghĩa (*"vải nỉ dày"* ↔ *"mỏng xuyên nắng"*).
2. **Hướng 2 – Tiền xử lý & Mã hóa Hình ảnh (`Vision Transformer – SigLIP/CLIP ViT-B/16`):**
   - Chọn ảnh review rõ nhất bằng phương sai Laplacian & độ sáng; resize cặp `(matched_ad_image, primary_review_image)` về `224×224`.
   - **Nguyên tắc Augmentation bắt buộc:** Trên tập Train chỉ áp dụng lật ngang (`RandomHorizontalFlip`), cắt nhẹ (`RandomResizedCrop 0.85–1.0`), xoay nhẹ `±10°`. **Tuyệt đối không dùng `ColorJitter` đổi màu/hue** vì sẽ làm sai lệch màu ảnh và phá hỏng nhãn `visual_inconsistency`.
   - Đưa 2 ảnh qua `ViT-B/16` thu về 196 patch tokens cho mỗi ảnh. Áp dụng **Patch Cross-Attention** giữa ảnh thật và ảnh mẫu để căn chỉnh từng bộ phận tương ứng (cổ tay áo thật ↔ cổ tay áo mẫu, mũ thật ↔ mũ mẫu) dù góc chụp khác nhau, rồi tính đặc trưng lệch thị giác $d_I$.
3. **Hướng 3 – Kết hợp Chéo phương thức (`Cross-Attention` Ảnh ↔ Chữ):**
   - Cho chuỗi từ trong bình luận đóng vai trò truy vấn ($Q$) chú ý chéo sang 196 mảnh ảnh của ảnh quảng cáo và ảnh thật ($K, V$) → mô hình liên kết trực tiếp cụm từ *"cổ tay áo không ôm"* với đúng vùng cổ tay trên hai bức ảnh → thu đặc trưng chéo $d_C$.
4. **Hướng 4 – Phân loại Đa nhiệm (`Multi-Task Heads`):**
   - Từ 3 vector đặc trưng ($d_I, d_T, d_C$), mô hình dự đoán đồng thời 3 xác suất qua hàm Sigmoid:
     - Nhánh Hình ảnh: $\hat{y}_{\text{vis}}$ từ $[d_I, d_C]$ → ví dụ `0.91` (lệch cổ tay & mũ).
     - Nhánh Văn bản: $\hat{y}_{\text{txt}}$ từ $[d_T, d_C]$ → ví dụ `0.95` (vải mỏng xuyên nắng).
     - Nhánh Tổng thể: $\hat{y}_{\text{all}}$ từ $[d_I, d_T, d_C]$ → ví dụ `0.94` (Không nhất quán).

### 4.2. Chiến lược Huấn luyện Chống Overfit (Chạy mượt trên Google Colab T4 miễn phí)

Vì `PhoBERT` (~135M tham số) + `ViT-B/16` (~86M tham số) lớn hơn nhiều so với 2.465 mẫu Train, quy trình huấn luyện được thiết kế theo **2 pha (Two-Stage Training)**:

- **Pha 1 – Làm nóng tầng đối chiếu (3–4 epochs):** Đóng băng 100% trọng số `PhoBERT` và `ViT-B/16`; chỉ huấn luyện các tầng chiếu, `Cross-Attention` và `MLP Heads` (`AdamW`, `lr = 3e-4`, `weight_decay = 0.01`) để không làm nhiễu trọng số tiền huấn luyện.
- **Pha 2 – Fine-tune có chọn lọc (8–12 epochs):** Áp dụng **LoRA** (`r = 8, alpha = 16`) hoặc mở băng 2–4 tầng Transformer cuối của cả 2 backbone với Differential Learning Rate (`2e-5` cho backbone, `1e-4` cho tầng Fusion), lịch học `Cosine Annealing` (warmup 10%), `batch_size = 16`, bật `Mixed Precision fp16`.
- **Hàm mất mát đa nhiệm với Binary Focal Loss:** `L = L_all + 0.5 * L_vis + 0.5 * L_txt` (với `gamma = 2.0`, `alpha = 0.65` cho lớp Không nhất quán).
- **Early Stopping & Threshold Tuning:** Theo dõi `Macro-F1` trên tập **Val (540 mẫu)**; dừng khi 4 epochs không cải thiện; quét ngưỡng quyết định tối ưu trên **Val** rồi mới khóa cố định chấm duy nhất 1 lần trên tập **Test (505 mẫu)**.
- **Thời gian thực thi dự kiến trên Google Colab T4 miễn phí:** Mô hình chính mất **~20–30 phút**; tổng cả 4 mô hình (chính + 3 baseline) và chạy XAI chỉ khoảng **1.5 – 2 giờ GPU** — không cần GPU trên máy cá nhân.

---

## PHẦN 5: TẦNG GIẢI THÍCH XAI & ĐỒ THỊ TRI THỨC HOẠT ĐỘNG NHƯ THẾ NÀO?

### 5.1. Giải thích XAI hai chiều (Trực quan + Kiểm chứng Định lượng)

1. **Giải thích Hình ảnh (`ViT Grad-CAM` + `Patch Difference Map`):**
   - Lấy gradient của đầu ra $\hat{y}_{\text{vis}}$ theo 196 mảnh ảnh tầng cuối của `ViT`, qua ReLU, đưa về lưới `14×14` và phủ màu lên ảnh gốc. Vùng sai lệch (cổ tay áo rộng, mũ nhỏ, mảng màu xỉn) sẽ sáng đỏ rõ rệt.
2. **Giải thích Văn bản (`Integrated Gradients` với thư viện `Captum`):**
   - Nội suy 30–50 bước từ baseline `[PAD]` đến embedding của `ad_text` và `clean_review_text` để gán điểm quan trọng cho từng từ → tô đậm các cụm từ mâu thuẫn (*"mỏng"*, *"xuyên qua áo"*, *"không ôm giống ảnh"*).
3. **Đánh giá XAI định lượng (*Faithfulness*) trên toàn bộ 505 mẫu Test:**
   - *Cho ảnh (`Deletion / Insertion AUC`):* Lần lượt che mờ 10%, 20%... các vùng có điểm Grad-CAM cao nhất. Nếu xác suất dự đoán tụt dốc nhanh hơn nhiều so với che ngẫu nhiên (Deletion AUC thấp), chứng tỏ XAI đã chỉ đúng vùng ảnh mà mô hình thực sự dựa vào.
   - *Cho chữ (`Comprehensiveness / Sufficiency`):* Xóa Top-20% từ có điểm IG cao nhất và đo mức giảm xác suất dự đoán.

### 5.2. Đồ thị Tri thức Thời trang (*Fashion Knowledge Graph*)

Đồ thị Tri thức được xây dựng bằng `NetworkX` (minh họa trực quan tại `docs/do_thi_tri_thuc_kg.svg`), mô hình hóa toàn bộ bối cảnh gian hàng – sản phẩm – cam kết – phản hồi theo chuẩn bộ ba `(Head, Relation, Tail)`:

- **7 loại nút (Entities):** `Shop`, `Product`, `Variant`, `Review`, `AdClaim`, `ObservedAttr`, `Aspect` (5 khía cạnh thời trang chuẩn).
- **Các loại cạnh (Relations):**
  - *Cấu trúc quảng cáo:* `Shop --SELLS--> Product`, `Product --HAS_VARIANT--> Variant`, `Product --CLAIMS--> AdClaim`, `AdClaim --IN_ASPECT--> Aspect`.
  - *Phản hồi khách hàng:* `Review --REVIEWS--> Product`, `Review --BOUGHT--> Variant`, `Review --REPORTS--> ObservedAttr`, `ObservedAttr --IN_ASPECT--> Aspect`.
  - *Tri thức mâu thuẫn & kết quả mô hình:* `ObservedAttr --CONTRADICTS--> AdClaim` (mâu thuẫn), `ObservedAttr --CONFIRMS--> AdClaim` (khớp), `Review --VISUAL_MISMATCH (score)--> Product`, `Review --TEXT_MISMATCH (score)--> Product`.
- **3 giá trị thực tiễn của Đồ thị Tri thức trong hệ thống:**
  1. **Hỗ trợ chuẩn hóa & kiểm tra chéo nhãn:** Cung cấp tri thức đối lập có cấu trúc theo 5 khía cạnh.
  2. **Giải thích XAI có cấu trúc (*Knowledge-Guided XAI*):** Thay vì chỉ tô màu vài từ rời rạc, truy vấn đường đi `Product → CLAIMS ← CONTRADICTS ← ObservedAttr ← Review` giúp xuất ra câu giải thích mạch lạc: *"Không nhất quán (94%) ở 2 khía cạnh: **Chất liệu** ('vải nỉ dày' ↔ 'mỏng xuyên nắng') và **Form/Size** ('cổ tay bo ôm' ↔ 'cổ tay không ôm, mũ nhỏ')"*.
  3. **Truy vết cấp Sản phẩm & Gian hàng:** Gom các cạnh `CONTRADICTS` nối vào 1 `Product` hoặc 1 `Shop` để biết sản phẩm hay bị tố sai lệch ở khía cạnh nào nhất và gian hàng nào vi phạm quảng cáo nhiều lần.

---

## PHẦN 6: KẾ HOẠCH THỰC NGHIỆM & ĐÁNH GIÁ KHOA HỌC

### 6.1. Bảng thí nghiệm đối chứng (*Ablation Study*)

Tất cả các mô hình được huấn luyện trên cùng tập Train (260 shop), tinh chỉnh trên cùng tập Val (54 shop) và đánh giá trên cùng tập Test (**505 mẫu / 56 shop hoàn toàn mới**):

| Ký hiệu | Mô hình thử nghiệm | Mục đích chứng minh |
| :---: | :--- | :--- |
| **M1** | Text-only (`PhoBERT-base-v2`) | Đo hiệu quả khi chỉ đọc chữ (thiếu bằng chứng ảnh) |
| **M2** | Image-only (`SigLIP / CLIP ViT-B/16`) | Đo hiệu quả khi chỉ nhìn ảnh (thiếu ngữ cảnh chất liệu/size) |
| **M3** | Simple Multimodal Concatenation (`PhoBERT + ViT` ghép thẳng) | Đối chứng để thấy giá trị của cơ chế `Cross-Attention` |
| **M4** | **`Cross-Modal Discrepancy Network` (Đề xuất)** | Chứng minh sức mạnh của `Cross-Attention` + đối chiếu `[u, v, \|u-v\|, u*v]` + Đa nhiệm |
| **M4-noOCR** | Mô hình M4 nhưng `ad_text` **chỉ dùng `product_name`** | Chứng minh hiệu quả thực tế của bước làm giàu bằng `OCR + Visual Caption` |

### 6.2. Hệ thống độ đo & Phân tích chuyên sâu

- **Độ đo phân loại (không dùng Accuracy đơn thuần do lệch lớp 1:2):** **Macro-F1** (chính), **PR-AUC**, **ROC-AUC**, Precision & Recall riêng cho từng nhánh (`visual`, `textual`, `overall`).
- **Thí nghiệm chuyên biệt trên nhóm "4–5★ nhưng chê ngầm":** Đo tỷ lệ Recall trên nhóm mẫu có `rating >= 4` nhưng nhãn thật là `Không nhất quán (1)` để chứng minh hệ thống khắc phục được điểm mù của đánh giá sao.
- **Phân tích lỗi (*Error Analysis*):** Trích 6–8 ca dự đoán sai tiêu biểu (như ảnh khách chụp ngược sáng, góc quá xa, hoặc bình luận mỉa mai) và dùng heatmap XAI giải thích nguyên nhân để rút ra hạn chế khách quan.

---

## PHẦN 7: SẢN PHẨM ĐẦU RA, KẾ HOẠCH 6 GIAI ĐOẠN & HƯỚNG PHÁT TRIỂN MỞ RỘNG

### 7.1. Năm sản phẩm bàn giao hoàn chỉnh

1. **Bộ dữ liệu đa phương thức tiếng Việt đã chuẩn hóa & gán nhãn** (3.510 mẫu / 12.046 ảnh / chia không trùng shop).
2. **Bộ mô hình đã huấn luyện** (checkpoint PyTorch của mô hình đề xuất + 3 mô hình baseline).
3. **Bộ kết quả thực nghiệm, kiểm chứng định lượng XAI & Đồ thị tri thức**.
4. **Ứng dụng Web Demo (`Streamlit`):** Thiết kế **2 chế độ hoạt động** đảm bảo chạy mượt 100% lúc bảo vệ (không bị rào cản anti-bot của Shopee làm treo demo):
   - *Chế độ 1 (Tra cứu theo Link/Sản phẩm tập Test):* Dán link hoặc chọn trong **71 sản phẩm thật thuộc 56 shop mới** → xem ngay **Điểm tin cậy quảng cáo (0–100)**, biểu đồ tỷ lệ lệch theo 5 khía cạnh và **Top-3 đánh giá bằng chứng** kèm Heatmap & Highlight.
   - *Chế độ 2 (Kiểm tra tự do bất kỳ sản phẩm mới nào):* Tải lên 1 ảnh + lời quảng cáo và 1 ảnh thật + bình luận bất kỳ → trả ngay dự đoán, ảnh khoanh đỏ XAI, chữ tô đậm và tóm tắt Đồ thị tri thức.
5. **Mã nguồn trọn bộ, Sơ đồ kỹ thuật, Báo cáo khoa học & Slide bảo vệ**.

### 7.2. Lộ trình hành động 6 Giai đoạn (Kế hoạch 6 tuần)

| Giai đoạn | Thời gian | Nội dung thực hiện chính | Trạng thái |
| :--- | :---: | :--- | :---: |
| **GĐ 0: Dữ liệu thô & Chia tập** | Tuần 1 | Kết nối `ViMRHP-Fashion`, lọc rác, cân bằng 3.510 mẫu, chia theo `ShopId`, tải & kiểm chứng 12.046 ảnh. | **Đã xong 100%** |
| **GĐ 1: Làm giàu dữ liệu** | Tuần 1 | Chạy Notebook Colab (`01_enrich_and_silver_label_colab.ipynb`): chuẩn hóa teencode, `SigLIP` khớp màu, `Qwen2.5-VL` đọc OCR & mô tả ảnh quảng cáo. | **Đã viết sẵn code** |
| **GĐ 2: Gán nhãn Gold + Silver** | Tuần 2 | Chạy nhãn *Silver* cho Train (2.465), kiểm tra chéo 150 mẫu (`Cohen's Kappa`), duyệt/gán tay 100% tập Test (505) & Val (540) qua Web tool xem ảnh cục bộ. | Kế tiếp |
| **GĐ 3: Huấn luyện & Ablation** | Tuần 3–4 | Train 4 mô hình (M1 → M4 + M4-noOCR) trên Colab T4, tối ưu ngưỡng trên Val, chấm kết quả trên Test. | Sắp tới |
| **GĐ 4: XAI & Đồ thị Tri thức** | Tuần 5 | Triển khai `ViT Grad-CAM`, `Integrated Gradients`, đo `Faithfulness` định lượng, xây dựng `Fashion KG` trên `NetworkX` và phân tích lỗi. | Sắp tới |
| **GĐ 5: Demo & Báo cáo** | Tuần 6 | Tính `Ad Trust Score`, dựng Web Demo `Streamlit`, hoàn thiện báo cáo & slide bảo vệ. | Sắp tới |

### 7.3. Năm hướng phát triển mở rộng (Future Work)

1. **Tổng hợp cấp sản phẩm bằng *Multiple Instance Learning (MIL / Attention Pooling)*:** Huấn luyện mô hình tự học trọng số chú ý cho từng review để tự động giảm ảnh hưởng của các đánh giá cảm tính hoặc chủ quan.
2. **Khai thác Đa ảnh & Video đánh giá (`CommentVideos`):** Mở rộng từ so sánh cặp ảnh 1–1 sang so khớp tập nhiều ảnh (*Set-to-Set*) và trích khung hình từ video quay thực tế có sẵn trong bộ dữ liệu.
3. **Triển khai thực tế dưới dạng *Chrome Extension*:** Tiện ích trình duyệt đọc trực tiếp trang Shopee người dùng đang mở (không dùng server đi cào nên không bị chặn anti-bot) và hiện cảnh báo XAI ngay bên cạnh nút Mua hàng.
4. **Mở rộng đa ngành hàng (*Cross-Domain Generalization*):** Kiểm chứng và thích nghi mô hình sang 3 lĩnh vực còn lại có sẵn trong `ViMRHP` (*Điện tử, Đồ gia dụng, Mỹ phẩm – Sức khỏe*).
5. **Tích hợp chống Review ảo / Seeding:** Kết hợp phát hiện tài khoản seeding (ảnh trùng lặp, văn bản rập khuôn, hành vi `user_hash`) trước khi tính Điểm tin cậy quảng cáo.

---

## PHỤ LỤC: BỘ 7 CÂU HỎI PHẢN BIỆN TRỌNG TÂM & KỊCH BẢN TRẢ LỜI

1. **Câu hỏi 1: *"Đề tài của em khác gì bài toán Phân tích cảm xúc (Sentiment Analysis) thông thường?"***
   - *Cách trả lời:* Thưa thầy, phân tích cảm xúc chỉ đọc một câu bình luận đơn lẻ để xem khách khen hay chê, rất dễ nhầm khi khách chê shipper giao chậm thành sản phẩm kém. Đề tài của em là bài toán **đối chiếu mâu thuẫn đa phương thức** giữa hai phía *Quảng cáo (Ảnh + Chữ)* và *Thực tế khách nhận (Ảnh + Chữ)*, tách bạch lỗi giao hàng khỏi chất lượng sản phẩm, phân rõ sai lệch hình ảnh hay sai lệch mô tả, và bắt được cả những ca khách vẫn chấm 4–5 sao nhưng chê ngầm hàng khác quảng cáo.

2. **Câu hỏi 2: *"Bộ dữ liệu gốc không có cột Mô tả chi tiết (`Description`) của shop thì có làm giảm độ chính xác không?"***
   - *Cách trả lời:* Thưa thầy, em thẳng thắn ghi nhận đây là giới hạn khách quan của bộ benchmark `ViMRHP` (nhưng bù lại bộ này có sẵn ảnh đóng gói cục bộ không chết link và đã được công bố tại Springer 2025). Trong ngành Thời trang Shopee, `ProductName` dài trung bình ~18 từ đã chứa nhiều từ khóa chất liệu/kiểu dáng, kết hợp với việc em dùng **OCR đọc chữ in trên ảnh quảng cáo**, **AI mô tả trực quan ảnh quảng cáo**, và nhánh **ViT nhìn thẳng vào ảnh mẫu** đã bù được phần lớn khoảng trống thông tin. Em cũng thiết kế thí nghiệm đối chứng (`M4` vs `M4-noOCR`) để đo cụ thể mức cải thiện của bước làm giàu này.

3. **Câu hỏi 3: *"Dữ liệu Shopee tới 93% là 5 sao, mất cân bằng nặng như vậy thì mô hình học kiểu gì?"***
   - *Cách trả lời:* Em xử lý ở cả hai tầng. Ở **tầng dữ liệu**, em giữ 100% các ứng viên không nhất quán (1.170 mẫu, bao gồm cả ~629 ca 4–5 sao chê ngầm) và lấy mẫu phân tầng xuống từ nhóm nhất quán để đưa về tỷ lệ cân đối **1 : 2** (3.510 mẫu). Ở **tầng mô hình**, em dùng **Binary Focal Loss** để phạt nặng lỗi trên lớp thiểu số, tối ưu ngưỡng quyết định trên tập Val, và đánh giá bằng **Macro-F1 & PR-AUC** thay vì Accuracy.

4. **Câu hỏi 4: *"Sao không đưa số sao (`Rating`) làm một đặc trưng đầu vào để mô hình đoán chính xác hơn?"***
   - *Cách trả lời:* Em cố ý loại `Rating` khỏi đầu vào mô hình để tránh **rò rỉ thông tin (*Data Leakage*)** và tránh **thiên kiến điểm sao (*Rating Bias*)**. Nếu đưa số sao vào, mô hình sẽ lười đọc ảnh/chữ mà đoán theo số sao — khi đó nó sẽ bỏ sót toàn bộ nhóm khách bấm 4–5 sao nhưng vẫn chê hàng mỏng/lệch màu, và đoán oan các ca khách bấm 1 sao chỉ vì giao hàng chậm.

5. **Câu hỏi 5: *"Tại sao em chọn Vision Transformer (`ViT`) và `Cross-Attention` mà không dùng CNN ghép nối đơn giản?"***
   - *Cách trả lời:* Thứ nhất, `ViT-B/16` trong họ `SigLIP/CLIP` được tiền huấn luyện trên hàng trăm triệu cặp Ảnh–Chữ nên nhạy với màu sắc và kiểu dáng thời trang hơn CNN ImageNet. Thứ hai, `ViT` giữ nguyên 196 mảnh ảnh chi tiết, cho phép `Cross-Attention` nối trực tiếp từng từ trong bình luận (như *"cổ tay áo không ôm"*) với đúng vùng ảnh tương ứng dù góc chụp khác nhau, đồng thời xuất ra bản đồ nhiệt `ViT Grad-CAM` rất rõ nét. Em cũng có mô hình đối chứng ghép đơn giản (`M3`) trong Ablation Study để chứng minh bằng số liệu.

6. **Câu hỏi 6: *"Tập Train gán nhãn tự động (`Silver`) bằng AI, làm sao đảm bảo mô hình không học sai theo nhãn rác?"***
   - *Cách trả lời:* Thứ nhất, tập **Test (505 mẫu / 56 shop mới)** và tập **Validation (540 mẫu)** đều do người gán/duyệt tay 100% (*Gold*) nên thước đo đánh giá hoàn toàn trung thực. Thứ hai, để kiểm soát chất lượng nhãn *Silver* trên tập Train, em áp dụng prompt chặt chẽ theo đúng `ANNOTATION_GUIDELINE` và bốc ngẫu nhiên **150 mẫu Train** gán tay đối chứng để tính hệ số đồng thuận **Cohen's Kappa**, đảm bảo độ tin cậy nhãn tự động đạt chuẩn trước khi huấn luyện.

7. **Câu hỏi 7: *"Phần XAI của em làm sao chứng minh là đúng với suy luận của mô hình chứ không phải chỉ vẽ màu minh họa?"***
   - *Cách trả lời:* Ngoài việc trực quan hóa và phân tích các ca đúng/sai, em đánh giá XAI **định lượng theo tiêu chí Độ trung thực (*Faithfulness*)** trên toàn bộ 505 mẫu Test: dùng **Deletion / Insertion AUC** cho nhánh ảnh (che dần vùng đỏ Grad-CAM xem xác suất có tụt nhanh hơn che ngẫu nhiên không) và **Comprehensiveness / Sufficiency** cho nhánh văn bản. Nếu xác suất sụt giảm mạnh hơn rõ rệt so với baseline ngẫu nhiên thì chứng tỏ XAI thực sự phản ánh đúng lý do mô hình ra quyết định.
