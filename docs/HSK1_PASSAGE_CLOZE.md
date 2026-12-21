# HSK 1: đoạn văn điền từ

Trang `/hsk/1/gap-fill` thay thẻ kho từ vựng trên trang HSK 1 bằng 40 đoạn đọc
nguyên gốc, chia thành tám chặng. Mỗi đoạn dài 150–220 chữ Hán, có tám ô
trống và ngân hàng mười từ. Người học chọn ô rồi chọn từ, hoặc nhập chữ Hán.

- Nguồn duy trì: `src/lib/hsk/passage-cloze-data.json`. Nội dung có hỗ trợ AI,
  đang chờ giáo viên duyệt; không phải ngân hàng đề thi chính thức.
- Đáp án liên kết ID của kho HSK 1; nghĩa/pinyin dùng bản ngữ cảnh của khóa
  riêng. Các cách điền tương đương được ghi trong `accepted`, không tự đổi
  đáp án bằng AI khi chấm. Cần xem lại ngữ cảnh khi bổ sung biến thể.
- Nhấn nút kiểm tra để lưu từng ô qua API học tập hiện có. Enter trong ô
  chỉ phục vụ nhập liệu, không tự nộp khi người học đang chọn chữ bằng IME.
- Kết quả đã kiểm tra được khôi phục theo hồ sơ. URL giữ số đoạn đang mở.
  Câu chưa kiểm tra chỉ ở trong phiên mở đoạn; điều hướng có thể bỏ câu chưa nộp.
- Làm lại xóa trạng thái hiển thị của đoạn; không xóa lịch sử đã lưu. Chỉ
  các đáp án thay đổi hoặc chưa xác nhận được gửi lại; thử lại sau lỗi mạng
  giữ mã lượt làm để không lưu trùng.
- Khi đổi câu hỏi hay đáp án đáng kể, tạo ID/revision mới. Không đổi phiên
  bản chung để thêm nội dung, không chuyển tiến độ từ bài từ vựng cũ.

Chạy `npm run test:passage-cloze` để kiểm tra dữ liệu và mô phỏng vòng đời
player. Mô phỏng IME không thay thế kiểm tra bàn phím tiếng Trung thật.
Chạy `npm run test:passage-cloze-api` chỉ với máy chủ riêng tại
`http://127.0.0.2:3002` và DB `.cache/original-hsk1/qa-cloze.db`, qua các biến
`STUDY_TEST_ORIGIN` và `STUDY_TEST_DATABASE_PATH`. Test từ chối DB người học.

Giữ nguyên kho từ vựng dùng chung, tài nguyên, thông báo giấy phép và dữ liệu cá nhân.
