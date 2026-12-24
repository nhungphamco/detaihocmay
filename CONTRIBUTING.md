# 🤝 Hướng dẫn Cộng tác Chuẩn Git Flow (CONTRIBUTING)

Tài liệu này quy định quy trình làm việc nhóm bằng **Git Flow** để đảm bảo mã nguồn, dữ liệu và notebook trong dự án luôn sạch sẽ, dễ theo dõi và không xung đột.

---

## 1. Chiến lược Nhánh (Branching Model)

| Nhánh | Tách từ | Merge vào | Mục đích |
| :--- | :---: | :---: | :--- |
| `main` | — | — | Phiên bản ổn định, đã kiểm thử kỹ (dùng cho demo/bảo vệ đồ án). |
| `develop` | `main` | `main` (qua `release/*` hoặc PR) | Nhánh phát triển chính, tích hợp tất cả tính năng đã hoàn thành. |
| `feature/<tên>` | `develop` | `develop` | Phát triển tính năng mới hoặc thử nghiệm mô hình/XAI mới. |
| `fix/<tên>` | `develop` | `develop` | Sửa lỗi trong quá trình phát triển. |
| `docs/<tên>` | `develop` | `develop` | Cập nhật tài liệu, báo cáo, slide thuyết trình. |
| `hotfix/<tên>` | `main` | `main` & `develop` | Sửa lỗi khẩn cấp ngay trên bản phát hành. |

---

## 2. Quy trình 6 Bước Khi Nhận Một Nhiệm vụ Mới

### Bước 1: Cập nhật nhánh `develop` mới nhất
```bash
git checkout develop
git pull origin develop
```

### Bước 2: Tạo nhánh làm việc riêng theo quy ước
```bash
# Ví dụ thêm tính năng mới:
git checkout -b feature/improve-visual-xai

# Ví dụ sửa lỗi:
git checkout -b fix/spam-filter-vietnamese
```

### Bước 3: Chỉnh sửa code & kiểm tra trước khi commit
- Nếu sửa Web Demo (`inconsistency_xai_web/`):
  ```bash
  node --check inconsistency_xai_web/server.mjs
  node inconsistency_xai_web/server.mjs
  ```
  Mở `http://127.0.0.1:8770` kiểm tra giao diện không có lỗi Console.
- Nếu sửa Notebook 05: ưu tiên sửa trong `scripts/build_mcr_sancl_inconsistency_notebook.mjs`, sau đó chạy sinh lại cả 2 bản Colab & Kaggle:
  ```bash
  node scripts/build_mcr_sancl_inconsistency_notebook.mjs
  node scripts/build_kaggle_notebook.mjs
  ```

### Bước 4: Commit theo chuẩn Conventional Commits
Cấu trúc: `<type>(<scope>): <mô tả ngắn gọn bằng tiếng Việt hoặc tiếng Anh>`

Các `type` chuẩn:
- `feat`: Thêm tính năng mới *(vd: `feat(web): thêm tab tư vấn mua hàng tổng hợp theo sản phẩm`)*
- `fix`: Sửa lỗi *(vd: `fix(colab): xử lý tràn số FP16 gây NaN trên GPU T4`)*
- `docs`: Cập nhật tài liệu, README *(vd: `docs: bổ sung hướng dẫn chạy Kaggle GPU`)*
- `refactor`: Tối ưu lại cấu trúc code nhưng không đổi hành vi
- `data`: Cập nhật script xử lý dữ liệu hoặc báo cáo thống kê

```bash
git status
git add <các-file-liên-quan>
git commit -m "feat(xai): nâng cấp bản đồ nhiệt 14x14 và khung phóng to vùng lỗi"
```

### Bước 5: Đẩy nhánh lên GitHub & Tạo Pull Request (PR)
```bash
git push -u origin feature/improve-visual-xai
```
Sau đó vào GitHub repo (`https://github.com/nhungphamco/detaihocmay`) → bấm **Compare & pull request**:
- **Base branch:** `develop`
- **Compare branch:** `feature/<tên-nhánh-của-bạn>`
- Mô tả ngắn gọn: *Đã làm gì? Đã test ra sao? (Đính kèm ảnh chụp màn hình nếu có thay đổi UI/XAI).*

### Bước 6: Sau khi PR được Review & Merge vào `develop`
```bash
git checkout develop
git pull origin develop
git branch -d feature/improve-visual-xai
```

---

## 3. Quy tắc Đóng gói Phát hành (`develop` → `main`)

Khi cả nhóm hoàn thành một mốc lớn (ví dụ: hoàn thiện bản Demo bảo vệ giữa kỳ/cuối kỳ):
1. Tạo nhánh release từ `develop` (hoặc mở PR từ `develop` sang `main`):
   ```bash
   git checkout develop
   git pull origin develop
   git checkout -b release/v1.0.0
   # Kiểm thử toàn bộ lần cuối
   git checkout main
   git merge --no-ff release/v1.0.0 -m "chore(release): phát hành v1.0.0"
   git tag -a v1.0.0 -m "Phiên bản v1.0.0 — MCR-SANCL-ViT + XAI 2 tầng"
   git push origin main --tags
   git checkout develop
   git merge --no-ff release/v1.0.0
   git push origin develop
   ```

---

## 4. Những Lưu ý Bắt buộc (Tránh làm hỏng Repo)

1. **KHÔNG đẩy file nặng lên GitHub:** Không dùng `git add -f` cho `.venv/`, `Fashion.zip`, `data/images/`, `*.pt`, `*.exe` (đã có trong `.gitignore`).
2. **KHÔNG hard-code API Key / Token:** Không ghi Gemini API key, Hugging Face token hay mật khẩu trực tiếp trong code hoặc notebook; luôn dùng biến môi trường hoặc nhập lúc chạy.
3. **Không sửa trực tiếp trên `main`:** Mọi thay đổi phải đi qua nhánh con (`feature/*`, `fix/*`) → Pull Request vào `develop`.
