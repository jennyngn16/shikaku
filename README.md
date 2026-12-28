# Học Tsukanshi

Web học thi tsukanshi (通関士) qua truyện ngắn công sở: đọc truyện, làm đề, tra luật song ngữ, lưu từ vựng.

Web tĩnh, mở `index.html` qua GitHub Pages (nhánh `main`, thư mục gốc).

Nội dung hiện là bản mẫu: truyện và câu hỏi tự soạn theo dạng đề. 通関業法, 通関業法施行令 và 通関業法施行規則 đã có đủ bản gốc và bản dịch; 関税法 mới có một điều mẫu.

## Sửa nội dung

Luật 通関業法 nằm trong ba file (Nghị định và Thông tư tương tự, với `src/sekorei.*.txt` và `src/kisoku.*.txt`):

- `src/tsukangyoho.ja.txt`: bản gốc.
- `src/tsukangyoho.vi.txt`: bản dịch. Sửa xong thì chạy `python3 src/pair.py` để ghép lại từng đoạn.
- `src/tsukangyoho.map.txt`: từ Nhật và cách dịch tương ứng trong bản dịch, dùng khi bấm vào từ. Đổi thuật ngữ trong bản dịch thì đổi ở đây nữa.

Sửa các file trong `src/` (truyện, câu hỏi, luật, từ điển), rồi chạy:

```
npm install
npm run build
```

Lệnh này tạo lại các file trong `data/`.
