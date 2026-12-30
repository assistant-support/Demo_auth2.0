# Mèo và Cá học tiếng Trung

Web học tiếng Trung HSK 3.0 cấp 1 đến 5 cho hai người. Next.js, cài được lên màn hình điện thoại.

## Chạy trên máy

```
npm install
npm run dev
```

Mở http://localhost:3000. Chưa đặt mật khẩu thì chạm vào Mèo hoặc Cá là vào. Tiến độ ghi thẳng vào `data/meo.json` và `data/ca.json`.
Muốn có mật khẩu: `npm run setup`.

## Cập nhật từ bản cũ

Giải nén đè lên thư mục cũ rồi chạy `npm install`. File zip không có `data/` và `.env.local`, nên tiến độ và mật khẩu của bạn được giữ nguyên. Muốn chắc hơn thì chép riêng thư mục `data/` ra chỗ khác trước.

## Lưu vào file hay MongoDB

Web tự chọn: có `MONGODB_URI` thì dùng MongoDB, không có thì ghi vào `data/*.json`.

| Chạy ở đâu | Lưu file | MongoDB |
| --- | --- | --- |
| Máy tính ở nhà, cả hai cùng mạng | Dùng tốt | Không cần |
| VPS hoặc máy bật cả ngày | Dùng tốt, nhớ sao lưu `data/` | Tùy |
| Vercel | Không lưu được, mỗi máy giữ riêng, không thấy nhau | Bắt buộc |

MongoDB không làm web chậm đi: màn hình đọc từ bộ nhớ của máy, còn máy chủ chỉ nhận và gửi phần vừa thay đổi ở phía sau. Đang lưu file mà muốn chuyển sang MongoDB: vào Cài đặt, bấm Lưu ra file ở bản cũ, rồi Nhập từ file ở bản mới, làm cho từng tài khoản.

## Nối MongoDB

```
npm install
npm run setup
```

Lệnh này hỏi mật khẩu cho Mèo và Cá, rồi hỏi chuỗi MongoDB. Dán chuỗi vào, nó thử đọc và ghi luôn; lỗi gì thì báo cách sửa. Nếu trong `data/` đang có tiến độ thì nó hỏi có chép lên MongoDB không. Kết quả nằm trong `.env.local`, file này chỉ ở máy bạn, không đẩy lên GitHub. Muốn thử lại kết nối hoặc chép tiếp: `npm run db`.

Trên Atlas cần hai việc: mục Database Access có một user với mật khẩu chỉ gồm chữ và số, mục Network Access có dòng `0.0.0.0/0` (Vercel không có IP cố định). Đừng gửi chuỗi kết nối cho ai, kể cả dán vào khung chat; lỡ gửi rồi thì đổi mật khẩu.

## Đưa lên Vercel

Vercel không cho ghi file, nên bản trên mạng lưu tiến độ vào MongoDB.

1. Làm mục Nối MongoDB ở trên cho tới khi báo "được".
2. Đẩy thư mục này lên một repo GitHub để chế độ private, rồi Import vào Vercel.
3. Trong Settings, Environment Variables, dán nội dung file `.env.local` vào (Vercel tự tách từng dòng).
4. Deploy. Mở địa chỉ trên điện thoại, chọn Thêm vào màn hình chính.

## Muốn có file APK

Deploy xong, dán địa chỉ web vào https://www.pwabuilder.com và chọn Android. APK này chạy bằng Chrome trong máy nên vẫn nhận được giọng nói. APK kiểu WebView (Capacitor, Cordova) thì không.

## Giọng vùng miền và chấm phát âm bằng Azure (tùy chọn)

Tạo tài nguyên Speech trên Azure, thêm `AZURE_SPEECH_KEY` và `AZURE_SPEECH_REGION`. Web sẽ tự lấy danh sách giọng tiếng Trung của vùng đó, và lấy điểm phát âm của Azure tính trung bình với bộ chấm trong máy. Không có khóa thì web dùng giọng đọc của trình duyệt và bộ chấm trong máy.

## Sửa dữ liệu

Tất cả nằm trong `public/data`:

- `words.json`: `[chữ, pinyin, nghĩa, cấp, từ loại, bài]`, số cuối mỗi âm là thanh điệu, 5 là thanh nhẹ.
- `lessons-1.json` đến `lessons-5.json`: mỗi dòng một bài. `d` hội thoại, `r` bài khóa, `g` ngữ pháp, `dq` và `rq` câu hỏi (đáp án đúng đứng đầu), `s` đề nói, `w` đề viết. Câu viết dạng `từ/từ/dấu`; từ có âm đọc riêng thì ghi `得:dei3`.
- Thêm từ mới thì thêm cả vào `words` của một bài. File âm thanh đặt tên theo mã Unicode của chữ; thiếu thì web dùng giọng đọc máy.

- `bank-1.json` đến `bank-5.json`: kho câu của đề luyện thi. `p` câu và tranh, `e` hội thoại và tranh, `a` cặp hỏi đáp, `v` hội thoại có câu hỏi, `t` đoạn văn có câu hỏi, `i` điền câu vào đoạn, `c` điền từ vào đoạn, `o` xếp câu, `m` từ và tranh, `y` tranh để nói, `k` câu hỏi nói, `z` đề viết, `b` bốn tranh. Đáp án đúng luôn đứng đầu. Thêm câu vào đây thì ba đề đánh số cũng đổi theo.
- `pool-1.json` đến `pool-5.json`: câu để luyện từ đã học, dạng `[câu, nghĩa, bài, cấu trúc]`.

Sửa xong đổi chuỗi trong `lib/version.js` để máy đã cache tải lại.

## Kiểm tra trình độ và lộ trình

- Lần đầu vào, mỗi tài khoản làm bài kiểm tra: từ HSK 1 trở lên, mỗi bài hai từ, thêm bốn cấu trúc, nghe, đọc, viết. Đúng từ 80% thì lên cấp sau. Cuối cùng đọc 15 từ và câu để chấm phát âm.
- Cấp đã vững: bài không sai câu nào được ghi là biết sẵn, bài có câu sai vào phần Ôn gốc. Cấp kế tiếp: bài biết phần lớn thì chỉ cần qua bài kiểm tra của bài đó.
- Từ của bài biết sẵn vẫn vào sổ, hẹn hỏi lại rải trong năm tuần. Tiến độ và xếp hạng hai người chỉ tính bài học được trong web.
- Mốc 80% và cách chia nằm trong `conclude` ở `lib/level.js`.

## Chấm phát âm

Chạy ngay trong trình duyệt, giọng nói không gửi đi đâu. File ở `public/ear`, tải một lần khoảng 9 MB rồi dùng được cả khi mất mạng.

- `enc.onnx`, `dec.onnx`, `joi.onnx`: mô hình nhận âm tiếng Trung zipformer 3M của k2-fsa. Dùng để biết từng âm tiết nằm ở đâu trong bản ghi.
- `head.onnx`: lớp chấm huấn luyện thêm cho web này, cho xác suất của 22 âm đầu, 39 vần và 5 thanh ở từng âm tiết.
- Ngưỡng báo lỗi nằm trong hàm `read` ở `lib/ear.js`. Tăng số thì máy khó tính hơn, giảm thì dễ hơn.
- Muốn thêm một người chấm nữa thì nối Azure theo mục dưới, điểm hiện ra là trung bình của hai bên.

## Luyện từ đã học chọn câu thế nào

- Chỉ lấy câu mà mọi từ đều có trong sổ tay của người học. Đáp án nhiễu cũng vậy.
- Khoảng 3/5 số câu từ vựng dành cho từ mới (học trong 7 ngày hoặc còn yếu), mỗi từ gặp hai lần ở hai kỹ năng, cách nhau ít nhất bốn câu. Phần còn lại là từ cũ có xác suất nhớ thấp nhất theo thuật toán FSRS. Khoảng 1/5 số câu là cấu trúc của các bài đã học.
- Trả lời sai thì gặp lại sau ba câu và ở cuối buổi, rồi hôm sau. Trả lời đúng thì lịch ôn giãn ra.
- Tỉ lệ nằm trong hàm `session` ở `lib/learned.js`. Cấu trúc đề nằm trong `HSK` ở `lib/hsk.js`.

## Cách lưu và cache

- Bài học: tải một lần, giữ trong Cache Storage, chỉ tải lại khi `DATA_VERSION` đổi.
- Tiến độ: đọc ngay từ máy, sau đó chỉ trao đổi phần thay đổi với máy chủ (`rev`). Mất mạng vẫn học được, có mạng tự gửi.
- Sổ tay, bài đạt và điểm của Mèo và Cá nằm ở hai kho riêng. Mỗi người chỉ ghi được kho của mình, và xem được bản tóm tắt của người kia.

## Nguồn

《HSK 考试大纲》 2025 qua ofou/hsk (MIT). Nghĩa Việt và âm thanh từ: krmanik/HSK-3.0 (CC BY-SA 4.0). CVDICT, Phong Phan (CC BY-SA 4.0). Câu thêm: Tatoeba (CC BY). Hanzi Writer (MIT), Make Me a Hanzi (Arphic PL, bảng tách bộ phận chữ LGPL). Cấu trúc đề: tài liệu 《新版HSK（1-6级）考试结构与样题示例》 của CTI. LXGW WenKai và Nunito (OFL). Bài khóa và câu hỏi trong đề do Claude soạn, không phải đề thật. Mô hình nhận âm: k2-fsa/sherpa-onnx (Apache 2.0), chạy bằng ONNX Runtime Web (MIT). Lớp chấm phát âm huấn luyện trên bản ghi của Chen Wang và Yue Tan, audio-cmn (CC BY-SA 4.0). Dùng cho cá nhân; muốn công bố rộng thì kiểm tra lại giấy phép của phần âm thanh.
