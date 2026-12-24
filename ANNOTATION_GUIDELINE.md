# Hướng dẫn Gán nhãn Dữ liệu (Annotation Guideline)
**Đề tài:** Phát hiện sự không nhất quán giữa quảng cáo và phản hồi khách hàng trong thương mại điện tử (Ngành Thời trang – ViMRHP Fashion) bằng Học sâu Đa phương thức và XAI.

---

## 1. Quy tắc chung
- **Đối tượng so sánh:** So sánh giữa phía **Quảng cáo** (`product_name`, `purchased_variant_primary`, `ocr_ad_text`, `matched_ad_image`) và phía **Thực tế khách nhận** (`clean_review_text`, `primary_review_image`).
- **Không dựa vào số sao (`rating`) để quyết định nhãn:** Nhiều khách bấm 4–5 sao nhưng bình luận vẫn phản ánh sản phẩm mỏng hơn mô tả hoặc lệch màu → vẫn gán là **Không nhất quán (`1`)**. Ngược lại, khách chấm 1–2 sao chỉ vì *giao hàng chậm / shipper khó tính* trong khi hàng vẫn giống hình & mô tả → gán là **Nhất quán (`0`)**.

---

## 2. Định nghĩa các cột nhãn cần điền

### A. `visual_inconsistency` (Sai lệch Hình ảnh / Ngoại quan)
So sánh ảnh quảng cáo (`matched_ad_image`, đối chiếu đúng màu trong `purchased_variant_primary`) với ảnh thật khách chụp (`primary_review_image` và lời xác nhận ngoại quan nếu có):
- **`0` (Khớp hình ảnh):** Màu sắc, kiểu dáng, họa tiết, form cơ bản khớp với ảnh quảng cáo (chấp nhận sai khác nhẹ do ánh sáng điện thoại hoặc góc chụp kém).
- **`1` (Không nhất quán hình ảnh):**
  - Lệch màu rõ rệt (quảng cáo màu be sáng, ngoài màu vàng đậm/xỉn; giao sai màu).
  - Sai kiểu dáng/form dáng (quảng cáo tay ôm/dáng suông đứng, thực tế rũ/lệch form/khác chi tiết logo, khóa, cổ áo).
  - Sản phẩm có lỗi ngoại quan rõ rệt (rách, bung chỉ nặng, bẩn/ố, biến dạng).
- **`-1` (Không xác định được từ ảnh):** Ảnh review bị mờ/tối hoàn toàn, chụp gói hàng chưa mở, hoặc ảnh không liên quan đến sản phẩm.

### B. `textual_inconsistency` (Sai lệch Mô tả / Chất lượng)
So sánh cam kết trong `product_name` + `ocr_ad_text` + kỳ vọng mô tả với nội dung `clean_review_text`:
- **`0` (Nhất quán mô tả):** Khách hài lòng hoặc không nêu bất kỳ mâu thuẫn nào về chất liệu, độ dày, kích thước, công dụng sản phẩm.
- **`1` (Không nhất quán mô tả):**
  - Chất liệu/độ dày khác mô tả (quảng cáo *"dày dặn, cotton mát, co giãn"* nhưng khách phản ánh *"mỏng xuyên nắng, nóng, bí, vải thô cứng"*).
  - Kích thước/size sai lệch rõ rệt so với bảng size/mô tả (*"chật quá so với size", "mũ quá nhỏ", "form bé hơn mô tả"*).
  - Sai mẫu, thiếu phụ kiện đi kèm, chất lượng hoàn thiện kém (bung chỉ, dễ rách, hư khóa).

### C. `overall_inconsistency` (Nhãn tổng hợp — tự suy ra)
- **`1`** nếu `visual_inconsistency == 1` **HOẶC** `textual_inconsistency == 1`.
- **`0`** nếu cả hai đều không bằng `1`.

### D. `inconsistency_aspects` (Khía cạnh sai lệch — chọn 1 hoặc nhiều, ngăn cách bởi dấu `;`)
Chỉ điền khi `overall_inconsistency == 1`:
- `color`: Sai màu / lệch tông màu rõ rệt.
- `material`: Chất liệu / độ dày / cảm giác vải (mỏng, nóng, bí, xù lông, cứng).
- `size_fit`: Sai kích thước / form dáng (chật, rộng, ngắn, không ôm như ảnh).
- `design`: Sai kiểu dáng / họa tiết / logo / giao sai mẫu.
- `defect`: Lỗi gia công / hỏng hóc (chỉ thừa nhiều, bung chỉ, rách, hỏng khóa, bẩn).

---

## 3. Chiến lược Gán nhãn cho Đồ án (Gold + Silver)
1. **Tập Test (`annotation_test_gold.csv` – 505 mẫu, 56 shop độc lập):** Gán nhãn thủ công **100%** → đặt `label_source = gold_human`.
2. **Tập Validation (`annotation_val_gold.csv` – 540 mẫu, 54 shop độc lập):** Gán nhãn/kiểm duyệt thủ công **100%** → đặt `label_source = gold_human`.
3. **Tập Train (`2.465 mẫu`, 260 shop độc lập):** Dùng pipeline bán tự động (VLM/LLM áp dụng đúng bộ quy tắc trên + kiểm tra chéo ngẫu nhiên 150 mẫu để báo cáo độ chính xác) → đặt `label_source = silver_auto`.
