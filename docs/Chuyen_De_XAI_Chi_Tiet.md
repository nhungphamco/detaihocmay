# CHUYÊN ĐỀ CHI TIẾT: XAI (EXPLAINABLE AI) TỔNG QUAN & ỨNG DỤNG TRONG ĐỀ TÀI

**Đề tài:** Phát hiện sự không nhất quán giữa quảng cáo và phản hồi khách hàng trong thương mại điện tử bằng Học sâu Đa phương thức và XAI (`ViMRHP – Fashion`)

---

## PHẦN A: KIẾN THỨC TỔNG QUAN VỀ XAI (NÓI CHUNG)

### 1. Khái niệm XAI và Bài toán "Hộp đen" (*Black-box Problem*)

- **Vấn đề "Hộp đen":** Các mô hình Học sâu hiện đại (CNN, Transformer, Vision Transformer) có hàng chục đến hàng trăm triệu tham số liên kết phi tuyến. Dù đạt độ chính xác rất cao trên dữ liệu phức tạp (ảnh, văn bản), con người **không thể nhìn vào các ma trận trọng số để biết vì sao mô hình ra quyết định đó**.
- **Sự đánh đổi kinh điển (*Accuracy – Interpretability Trade-off*):**
  - Mô hình đơn giản (*Hồi quy tuyến tính, Cây quyết định nông*) rất dễ giải thích nhưng **không thể xử lý** trực tiếp hình ảnh và ngôn ngữ tự nhiên phức tạp.
  - Mô hình Học sâu (*PhoBERT, ViT*) xử lý cực tốt ảnh và chữ nhưng lại khó giải thích.
  - **XAI (*Explainable Artificial Intelligence*)** ra đời để phá vỡ sự đánh đổi này: giữ nguyên sức mạnh của Học sâu nhưng mở khóa cơ chế suy luận bên trong bằng các phương pháp giải thích phù hợp với nhận thức con người.
- **4 vai trò cốt lõi của XAI (*Arrieta et al., 2020*):**
  1. **Xây dựng niềm tin (*Trust*):** Người dùng cuối thấy rõ bằng chứng nên tin vào cảnh báo của hệ thống.
  2. **Gỡ lỗi mô hình (*Model Debugging*):** Phát hiện mô hình học vẹt "đường tắt" (*shortcut learning*, vd đoán lỗi dựa vào phông nền tối thay vì nhìn vào chiếc áo).
  3. **Kiểm soát thiên kiến (*Bias & Fairness*):** Đảm bảo mô hình không phân biệt đối xử hay dựa vào tín hiệu sai lệch (như thiên kiến theo shop hay theo số sao).
  4. **Tuân thủ minh bạch (*Accountability*):** Đặc biệt quan trọng khi ứng dụng trong kiểm duyệt gian hàng thương mại điện tử, y tế, tài chính.

---

### 2. Phân loại các phương pháp XAI theo 4 trục chuẩn học thuật

| Trục phân loại | Hai thái cực chính | Giải thích ngắn gọn & Ví dụ |
| :--- | :--- | :--- |
| **1. Thời điểm giải thích** | **Nội tại (*Intrinsic*)** vs **Hậu kiểm (*Post-hoc*)** | • *Intrinsic:* Khả năng giải thích nằm sẵn trong kiến trúc mô hình (*Cây quyết định, trọng số Attention, Đồ thị tri thức*).<br>• *Post-hoc:* Mô hình huấn luyện xong rồi mới áp dụng công cụ bên ngoài soi lại (*Grad-CAM, Integrated Gradients, LIME, SHAP*). |
| **2. Phạm vi giải thích** | **Cục bộ (*Local*)** vs **Toàn cục (*Global*)** | • *Local:* Giải thích quyết định cho **1 mẫu cụ thể** (*vì sao đánh giá #11401035041 bị báo không nhất quán?*).<br>• *Global:* Giải thích xu hướng chung của **toàn mô hình / toàn tập dữ liệu** (*khía cạnh nào gây sai lệch nhiều nhất trên sàn?*). |
| **3. Phụ thuộc kiến trúc** | **Không phụ thuộc (*Model-agnostic*)** vs **Đặc thù (*Model-specific*)** | • *Model-agnostic:* Coi mô hình là hộp đen hoàn toàn, chỉ thay đổi đầu vào để xem đầu ra (*LIME, KernelSHAP, Occlusion*).<br>• *Model-specific:* Truy cập trực tiếp gradient/layer bên trong mạng nơ-ron (*Grad-CAM, Integrated Gradients, Attention Rollout*). |
| **4. Cơ chế tính toán** | **Dựa trên Gradient** vs **Dựa trên Nhiễu (*Perturbation*)** | • *Gradient-based:* Dùng lan truyền ngược (nhanh, xác định, tận dụng đạo hàm).<br>• *Perturbation-based:* Che/xóa từng phần đầu vào rồi chạy lại mô hình nhiều lần (chậm nhưng dễ hiểu). |

---

### 3. So sánh các phương pháp XAI phổ biến nhất hiện nay

| Phương pháp | Phân loại | Nguyên lý cốt lõi | Ưu điểm | Nhược điểm |
| :--- | :--- | :--- | :--- | :--- |
| **LIME** *(Ribeiro et al., 2016)* | Post-hoc, Local, Model-agnostic, Perturbation | Tạo hàng nghìn bản nhiễu quanh mẫu $x$, khớp 1 mô hình tuyến tính đơn giản để xấp xỉ cục bộ. | Dùng được cho mọi mô hình, trực quan. | Chạy rất chậm trên mạng lớn; **không ổn định** (chạy 2 lần có thể ra 2 kết quả khác nhau do lấy mẫu ngẫu nhiên). |
| **SHAP / KernelSHAP** *(Lundberg & Lee, 2017)* | Post-hoc, Local/Global, Lý thuyết trò chơi | Tính giá trị *Shapley* đo đóng góp biên trung bình của mỗi đặc trưng qua mọi tổ hợp. | Nền tảng toán học chặt chẽ, công bằng. | Độ phức tạp hàm mũ; `KernelSHAP` quá chậm với ảnh và chuỗi token dài của Transformer. |
| **Grad-CAM** *(Selvaraju et al., 2017)* | Post-hoc, Local, Model-specific, Gradient | Nhân gradient của lớp dự đoán với bản đồ đặc trưng tầng cuối, qua `ReLU` để tạo bản đồ nhiệt 2D. | **Rất nhanh** (1 lượt backward), trực quan trên ảnh, ổn định 100%. | Độ phân giải phụ thuộc lưới đặc trưng cuối (`14×14` trên ViT); cần chỉnh `reshape` cho Vision Transformer. |
| **Integrated Gradients (IG)** *(Sundararajan et al., 2017)* | Post-hoc, Local, Model-specific, Gradient | Tích phân gradient dọc đường thẳng từ điểm gốc baseline $x'$ đến đầu vào $x$. | Khắc phục lỗi **bão hòa gradient**, thỏa mãn tiên đề *Completeness & Sensitivity*, rất mạnh cho Transformer/NLP. | Cần chọn điểm gốc baseline phù hợp (vd token `[PAD]`) và tốn ~30–50 lượt forward/backward mỗi mẫu. |
| **Attention Rollout** *(Abnar & Zuidema, 2020)* | Intrinsic, Local, Model-specific | Nhân dồn ma trận Self-Attention qua tất cả các tầng Transformer (có tính kết nối dư *residual*). | Không cần tính gradient, nắm bắt luồng thông tin đa tầng. | Đôi khi không phân biệt rõ lớp dự đoán (*class-agnostic*) bằng Grad-CAM. |

> **Tại sao đề tài chọn `ViT Grad-CAM` + `Integrated Gradients` thay vì `LIME / KernelSHAP`?**
> Vì mô hình của bạn là mạng đa phương thức lớn (`PhoBERT` + `ViT-B/16` + `Cross-Attention`). Nếu dùng `LIME` hoặc `KernelSHAP` sẽ phải chạy suy luận hàng nghìn lần cho mỗi mẫu (cực chậm trên Colab và kết quả dao động do ngẫu nhiên). Ngược lại, **`ViT Grad-CAM`** và **`Integrated Gradients`** khai thác trực tiếp gradient của PyTorch: **nhanh gấp 50–100 lần, kết quả cố định 100% (*deterministic*) và có cơ sở tiên đề toán học vững chắc.**

---

### 4. Ba tiêu chí đánh giá chất lượng một lời giải thích XAI

Một lời giải thích XAI tốt phải được kiểm chứng theo 3 góc độ (không được chỉ nhìn bằng mắt rồi khen đẹp):
1. **Độ trung thực (*Faithfulness / Fidelity* — Quan trọng nhất về mặt khoa học):** Lời giải thích có thực sự phản ánh đúng thứ mà mô hình đang dùng để ra quyết định hay không? Đo bằng các phép thử làm nhiễu có kiểm soát (*Deletion/Insertion AUC*, *Comprehensiveness/Sufficiency*).
2. **Độ ổn định (*Stability / Robustness*):** Khi ảnh hơi dịch nhẹ hoặc câu văn đổi 1 từ không quan trọng, bản đồ XAI có giữ nguyên sự nhất quán không?
3. **Độ hợp lý với con người (*Plausibility / Human-grounded*):** Khi hiển thị lên giao diện cho người mua hàng xem, họ có hiểu ngay lý do cảnh báo và thấy hợp lý hay không?

---

## PHẦN B: XAI ÁP DỤNG CHI TIẾT VÀO ĐỀ TÀI CỦA BẠN (NÓI RIÊNG)

Trong hệ thống **`Cross-Modal Discrepancy Network`**, XAI được thiết kế thành **kiến trúc 3 tầng đồng bộ** (từ mức chi tiết từng pixel/từ ngữ → mức liên kết Ảnh–Chữ & Khía cạnh → mức toàn sản phẩm).

### 1. Tầng 1 – XAI trên Nhánh Hình ảnh: `ViT Grad-CAM` & `Patch Difference Map`

#### a) Điểm khác biệt bắt buộc khi áp dụng Grad-CAM cho Vision Transformer (`ViT-B/16`)
- Ở mạng CNN truyền thống (`ResNet`), tầng tích chập cuối có dạng lưới 2D sẵn là `[C, H, W]` (vd `2048 × 7 × 7`).
- Ở **Vision Transformer (`SigLIP / CLIP ViT-B/16`)**, đầu ra của tầng Transformer cuối (`blocks[-1].norm1`) lại là một **chuỗi vector 1D** có kích thước `[1 + 196, 768]`, trong đó token đầu tiên là `[CLS]` và 196 token còn lại tương ứng với lưới ảnh `14 × 14` patches (`224 / 16 = 14`).
- **Cách biến đổi (`reshape_transform`):** Bỏ token `[CLS]`, lấy đúng 196 patch tokens và đưa lại về dạng không gian 2D `[768, 14, 14]` để tính bản đồ nhiệt.

#### b) Công thức toán học của `ViT Grad-CAM` trong đề tài
Gọi $A \in \mathbb{R}^{N \times D}$ ($N = 196$ patches, $D = 768$ chiều) là đầu ra tầng Transformer cuối của ảnh thật (hoặc ảnh quảng cáo), và $\hat{y}_{\text{vis}}$ là logit trước Sigmoid của nhánh **Sai lệch hình ảnh**:
1. Tính trọng số tầm quan trọng $\alpha_k$ của từng chiều đặc trưng $k \in \{1 \dots D\}$ bằng trung bình toàn cục gradient trên 196 patches:
   $$\alpha_k = \frac{1}{N} \sum_{i=1}^{N} \frac{\partial \hat{y}_{\text{vis}}}{\partial A_{i,k}}$$
2. Tính điểm kích hoạt cho từng mảnh ảnh $i \in \{1 \dots 196\}$ (chỉ giữ giá trị dương đẩy về phía *Sai lệch* qua `ReLU`):
   $$L_{\text{GradCAM}}(i) = \text{ReLU}\!\left(\sum_{k=1}^{D} \alpha_k \, A_{i,k}\right)$$
3. Đưa vector 196 giá trị về ma trận `14 × 14`, chuẩn hóa về `[0, 1]`, nội suy song tuyến (*bilinear interpolation*) lên kích thước ảnh gốc `224 × 224` và phủ màu nhiệt (*colormap Jet/Inferno*) lên bức ảnh.

#### c) Bổ trợ bằng `Patch-level Cosine Difference Map` (đặc thù cho bài toán đối chiếu 2 ảnh)
- Song song với `ViT Grad-CAM`, tại tầng **Patch Cross-Attention**, với mỗi mảnh ảnh $i$ của ảnh thật ($h^{(r)}_i$), ta có mảnh ảnh tương ứng đã căn chỉnh từ ảnh quảng cáo ($\tilde{h}^{(a)}_i$).
- Tính độ sai khác trực tiếp:
  $$\Delta_{\text{patch}}(i) = 1 - \cos\!\big(h^{(r)}_i,\; \tilde{h}^{(a)}_i\big)$$
- **Tác dụng:** `ViT Grad-CAM` cho biết **mô hình chú ý vùng nào để phán lỗi**, còn `Patch Difference Map` cho biết **vùng nào trên ảnh thật khác biệt lớn nhất so với ảnh mẫu** (vd cổ tay áo xòe, màu sắc xỉn hơn, vết bẩn). Kết hợp hai bản đồ giúp giải thích cực kỳ sắc nét.

---

### 2. Tầng 2 – XAI trên Nhánh Văn bản: `Integrated Gradients (IG)`

#### a) Vì sao dùng `Integrated Gradients` mà không dùng Gradient thường?
Khi mô hình dự đoán chắc chắn (vd xác suất `0.98`), hàm Sigmoid/LayerNorm bị bão hòa làm đạo hàm tại điểm đầu vào xấp xỉ `0`, khiến nhiều từ khóa rất quan trọng lại bị chấm điểm gần `0`. `Integrated Gradients` giải quyết triệt để lỗi này bằng cách **tích phân đạo hàm dọc toàn bộ đường đi từ câu rỗng đến câu đầu vào**.

#### b) Công thức toán học & Cách triển khai với `PhoBERT-base-v2` (Thư viện `Captum`)
Gọi $x \in \mathbb{R}^{L \times 768}$ là chuỗi vector nhúng (*word embeddings*) của cặp văn bản (`ad_text` và `clean_review_text`), $x'$ là **baseline** (chuỗi embedding của token `[PAD]`, giữ nguyên các token đặc biệt `[CLS]`, `[SEP]`), và $F_{\text{txt}}(\cdot)$ là nhánh dự đoán **Sai lệch mô tả**:
$$\text{IG}_j(x) = (x_j - x'_j) \times \int_{0}^{1} \frac{\partial F_{\text{txt}}\big(x' + \alpha (x - x')\big)}{\partial x_j}\, d\alpha \approx (x_j - x'_j) \times \frac{1}{m} \sum_{t=1}^{m} \frac{\partial F_{\text{txt}}\!\left(x' + \frac{t}{m}(x - x')\right)}{\partial x_j}$$
*(Thực nghiệm chọn $m = 30 \text{–} 50$ bước với `LayerIntegratedGradients` của thư viện `Captum` trên tầng `phobert.embeddings`.)*

#### c) Hậu xử lý đặc thù cho tiếng Việt (`PhoBERT` BPE Subwords)
- `PhoBERT` tách từ thành các mảnh subword (vd từ `"xuyên_nắng"` có thể tách thành `"xuyên@@"`, `"nắng"`).
- **Quy tắc gom điểm hiển thị:**
  1. Cộng tổng điểm attribution theo chiều embedding `768` để ra 1 số vô hướng $s_p$ cho mỗi token $p$.
  2. Cộng dồn điểm các subword thuộc cùng một từ tiếng Việt hoàn chỉnh.
  3. Chuẩn hóa theo chuẩn $L_2$ hoặc $\max(|s|)$ về khoảng `[-1, +1]`:
     - **Điểm dương ($> 0$, tô màu đỏ đậm):** Từ kéo mô hình về phía **Không nhất quán** *(vd: "mỏng", "xuyên qua áo", "không ôm giống ảnh", "nóng")*.
     - **Điểm âm ($< 0$, tô màu xanh nhạt):** Từ kéo mô hình về phía **Nhất quán** *(vd: "đẹp", "chuẩn form", "màu đúng")*.
- **Tính chất tiên đề bảo chứng (*Completeness*):** Tổng điểm quy gán của toàn bộ các từ luôn xấp xỉ đúng độ lệch xác suất dự đoán: $\sum_{p} s_p \approx F_{\text{txt}}(x) - F_{\text{txt}}(x')$.

---

### 3. Tầng 3 – XAI Nội tại (`Cross-Attention`) & Giải thích Ngữ nghĩa (`Knowledge-Guided XAI`)

Hai tầng trên giải thích sâu ở mức *pixel* và *từ vựng*, nhưng người mua hàng phổ thông vẫn cần hiểu **sự liên kết chéo Ảnh–Chữ** và **tóm tắt theo khía cạnh**:
1. **Trích xuất bản đồ `Cross-Attention` (Ảnh ↔ Chữ):**
   - Trong tầng `Cross-Attention`, ma trận trọng số $W_{\text{cross}} \in \mathbb{R}^{L_r \times 196}$ (trung bình qua các attention heads) cho biết trực tiếp mỗi từ thứ $t$ trong bình luận đang gán trọng số bao nhiêu cho mảnh ảnh thứ $i$.
   - *Ví dụ trực quan:* Khi bấm vào cụm từ *"cổ tay áo không ôm"* trên Web Demo, giao diện làm sáng đúng các mảnh ảnh ở vùng cổ tay trên ảnh mẫu và ảnh thật.
2. **Giải thích dẫn hướng bởi Đồ thị Tri thức (*Knowledge-Guided XAI*):**
   - Ánh xạ các từ có điểm IG cao nhất và vùng lỗi ảnh vào 5 nút `Aspect` của **Đồ thị Tri thức Thời trang (`NetworkX`)** → truy vấn đường đi `Product → CLAIMS ← CONTRADICTS ← ObservedAttr ← Review` để sinh ra bản tóm tắt có cấu trúc:
     > *"Cảnh báo không nhất quán (**94%**) ở **2 khía cạnh**: (1) **Chất liệu** – Quảng cáo 'vải nỉ dày' mâu thuẫn với thực tế 'mỏng xuyên nắng, mặc nóng'; (2) **Form/Size** – Ảnh mẫu 'cổ tay bo ôm' mâu thuẫn với ảnh thật 'cổ tay không ôm, mũ nhỏ'."*
3. **Giải thích Toàn cục & Cấp Sản phẩm (*Global / Product-level XAI*):**
   - Tổng hợp tất cả các mẫu của cùng 1 `product_id` thành **Điểm tin cậy quảng cáo (0–100)**, biểu đồ tỷ lệ lỗi theo 5 khía cạnh của sản phẩm đó, và trích ra **Top-3 review bằng chứng** có điểm không nhất quán cao nhất.

---

### 4. Quy trình Kiểm chứng Định lượng XAI (*Faithfulness Evaluation*) trên 505 mẫu Test

Đây là phần tạo sự khác biệt lớn cho đồ án, chứng minh bằng con số rằng lời giải thích XAI **trung thực** chứ không chỉ vẽ màu minh họa:

#### a) Đánh giá XAI Nhánh Ảnh: **Deletion AUC** & **Insertion AUC**
- **Cách đo `Deletion AUC` (càng THẤP càng tốt):**
  1. Sắp xếp 196 mảnh ảnh theo thứ tự điểm `ViT Grad-CAM` từ cao xuống thấp.
  2. Lần lượt che mờ (*Gaussian Blur*, tránh bôi đen cứng gây nhiễu biên *Out-of-Distribution*) $0\%, 10\%, 20\%, \dots, 100\%$ các mảnh ảnh quan trọng nhất.
  3. Chạy lại mô hình ở mỗi mốc để ghi nhận xác suất $\hat{y}_{\text{vis}}$ → vẽ đường cong xác suất theo % diện tích bị che và tính diện tích dưới đường cong (**Deletion AUC**).
  4. **Ý nghĩa:** Nếu vùng XAI chọn thực sự là bằng chứng quyết định, chỉ cần che 10–20% vùng đỏ là xác suất dự đoán sẽ **tụt dốc mạnh**, cho ra Deletion AUC **thấp hơn nhiều** so với việc che ngẫu nhiên (*Random Baseline*).
- **Cách đo `Insertion AUC` (càng CAO càng tốt):** Ngược lại, bắt đầu từ ảnh làm mờ toàn bộ rồi mở dần từng 10% các vùng có điểm `Grad-CAM` cao nhất → xác suất dự đoán phải **tăng vọt nhanh chóng** ngay ở 10–20% đầu tiên.

#### b) Đánh giá XAI Nhánh Văn bản: **Comprehensiveness** & **Sufficiency** *(ERASER Benchmark)*
Với mỗi mẫu văn bản $x$ bị dự đoán không nhất quán, gọi $r_k$ là tập **Top-$k\%$ từ** có điểm `Integrated Gradients` cao nhất ($k \in \{10\%, 20\%, 30\%\}$):
- **Độ bao quát (*Comprehensiveness* — càng CAO càng tốt):** Xóa bỏ các từ quan trọng $r_k$ khỏi câu và đo mức sụt giảm xác suất:
  $$\text{Comp}(k) = F_{\text{txt}}(x) - F_{\text{txt}}(x \setminus r_k)$$
  *(Xóa đúng từ mâu thuẫn đi thì mô hình phải giảm mạnh dự đoán lỗi).*
- **Độ đầy đủ (*Sufficiency* — càng THẤP càng tốt):** Chỉ giữ lại duy nhất các từ quan trọng $r_k$ (bỏ hết các từ còn lại) và đo độ chênh lệch so với câu đầy đủ:
  $$\text{Suff}(k) = F_{\text{txt}}(x) - F_{\text{txt}}(r_k)$$
  *(Chỉ cần giữ đúng vài từ khóa mâu thuẫn mà mô hình vẫn giữ nguyên xác suất dự đoán cao → Suff tiến gần 0).*

#### c) Bảng khung kết quả kiểm chứng XAI dự kiến đưa vào Chương 4 Báo cáo

| Phương pháp XAI | Nhánh Ảnh: Deletion AUC (↓) | Nhánh Ảnh: Insertion AUC (↑) | Nhánh Chữ: Comp@20% (↑) | Nhánh Chữ: Suff@20% (↓) |
| :--- | :---: | :---: | :---: | :---: |
| **Random Baseline** *(Che/xóa ngẫu nhiên)* | Cao *(kém)* | Thấp *(kém)* | Thấp *(kém)* | Cao *(kém)* |
| **Attention Rollout / Attention Weights** | Trung bình | Trung bình | Trung bình | Trung bình |
| **`ViT Grad-CAM` + `Integrated Gradients` *(Đề xuất)*** | **Thấp nhất *(tốt nhất)*** | **Cao nhất *(tốt nhất)*** | **Cao nhất *(tốt nhất)*** | **Thấp nhất *(tốt nhất)*** |

---

### 5. Hạn chế thực tế của XAI trong đề tài & Cách trình bày trong Phân tích lỗi (*Error Analysis*)

Để báo cáo có tính phản biện khoa học cao, cần chủ động phân tích **3 trường hợp XAI có thể gây hiểu lầm** và cách khắc phục:
1. **Ảnh review bị ngược sáng / ám vàng đèn phòng:** `ViT Grad-CAM` có thể tô đỏ vùng bóng tối vì tưởng sai màu → khắc phục bằng bước lọc chất lượng ảnh (`review_img_low_quality`) và phân tích rõ trong Error Analysis.
2. **Bình luận mỉa mai (*Sarcasm*):** Ví dụ *"vải mỏng mặc cực kỳ mát luôn nha shop cho 1 sao"* — `Integrated Gradients` đôi khi gán điểm âm (nhất quán) cho từ *"mát"* → cần phân tích trực tiếp để chỉ ra hướng cải tiến ngữ cảnh.
3. **Độ phân giải lưới `14×14` của `ViT-B/16`:** Với các lỗi rất nhỏ (như một sợi chỉ thừa bé xíu), heatmap `14×14` có thể hơi rộng hơn vị trí lỗi thực tế → có thể cải thiện trong tương lai bằng `ViT-B/14` (`DINOv2`) hoặc ảnh đầu vào `384×384` (`24×24 = 576` patches).
