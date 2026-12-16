# Cài Vietmap cho GoTogether

Làm xong, trang chi tiết quán sẽ có bản đồ thật và nút **Directions by motorbike** chỉ đường xe máy từ vị trí của bạn tới quán.

Code nằm ở nhánh **`khoidev`**, chưa có trên `main`. Bạn cần Node.js **22.13 trở lên** (kiểm tra bằng `node -v`).

> **Windows PowerShell:** nếu gõ `npm` bị lỗi "running scripts is disabled on this system", hãy gõ `npm.cmd` thay cho `npm` trong mọi lệnh bên dưới.

## 1. Lấy code

Nếu đã có repo, commit phần đang làm dở trước, rồi:

```
git fetch
git switch khoidev
git pull
```

Nếu chưa có:

```
git clone -b khoidev https://github.com/MoonT123/Gotogether
cd Gotogether
```

Sau đó, ở thư mục gốc của repo, cài thư viện. Đã cài từ trước vẫn phải chạy lại, vì có thêm thư viện bản đồ:

```
npm install
npm run install:all
```

## 2. Lấy hai key Vietmap

Vietmap dùng **hai key khác nhau**. Bạn tự đăng ký (miễn phí, không cần thẻ), hoặc nhắn Khôi để xin key chung.

Tự đăng ký:

1. Đăng ký và xác nhận email tại https://maps.vietmap.vn/console/.
2. Vietmap gửi email **Account Registration Information** có cả hai key. Bạn cũng xem được trong Console: **Consumers** → chọn key → **Detail**.

| Tên trong Console | Dùng để | Điền vào file |
|---|---|---|
| **default** | tìm đường | `server/.env` |
| **public tile** | vẽ bản đồ | `client/.env.local` |

## 3. Điền key

**`server/.env`**: nếu chưa có file này, sao chép `server/.env.example` thành `server/.env`. Nếu đã có thì giữ nguyên, chỉ thêm dòng:

```
VIETMAP_SERVICES_KEY=<key default>
```

**`client/.env.local`**: nếu chưa có file này, sao chép `client/.env.example` thành `client/.env.local`. Nếu đã có thì chỉ thêm dòng:

```
VITE_VIETMAP_TILEMAP_KEY=<key public tile>
```

Mỗi biến chỉ để một dòng trong file, không có dấu cách quanh dấu `=`.

## 4. Chạy và kiểm tra

Ở thư mục gốc của repo:

```
npm run dev
```

1. Mở **http://localhost:5173**. Phải dùng `localhost`, vì trình duyệt không cho lấy vị trí khi mở bằng địa chỉ IP như `http://192.168.x.x`.
2. Vào **Explore**, tìm "cà phê" và mở một quán. Bạn sẽ thấy bản đồ có ghim.
3. Bấm **Directions by motorbike** và cho phép truy cập vị trí. Bạn sẽ thấy đường đi màu đỏ, số km và số phút.

Sửa key xong phải tắt app (`Ctrl + C`) rồi chạy lại, vì key chỉ được đọc lúc khởi động.

## Khi gặp lỗi

| Bạn thấy | Cách xử lý |
|---|---|
| "The live map is unavailable…" và hình minh hoạ thay cho bản đồ | Kiểm tra `VITE_VIETMAP_TILEMAP_KEY`. Nếu vẫn lỗi, nhấn F12 → **Network**, tải lại trang và xem mã lỗi của các dòng `.pbf`: **401** là key sai, **423** là dán nhầm key `default` hoặc API **Tile** của key chưa bật trong Console |
| "Directions are unavailable right now" | Kiểm tra `VIETMAP_SERVICES_KEY` trong `server/.env`. Terminal của server có ghi lý do ở dòng `[directions]` |
| "Please allow location access…" | Bấm biểu tượng cạnh thanh địa chỉ, cho phép **Vị trí** rồi tải lại trang |
| "Too many direction requests…" | Mỗi phút chỉ tìm đường được 10 lần, đợi một phút |
| "No exact position for this place yet." | Không phải lỗi: 12 quán mẫu không có toạ độ, hãy mở quán khác |
| `http proxy error … ECONNREFUSED` ngay khi vừa chạy | Backend khởi động chậm hơn giao diện vài giây, đợi rồi tải lại trang |

## Giữ key an toàn

- **Không đưa key lên GitHub** (repo đang công khai) hay nhóm chat công khai. Git đã bỏ qua `server/.env` và `client/.env.local`. Đừng điền key vào các file `.env.example`, vì những file đó có trên GitHub.
- **Không đặt key `default` vào thư mục `client/`.** Mọi thứ trong client đều xem được từ trình duyệt.
- Ai mở trang web cũng thấy key `public tile`. Nếu tự đăng ký key, bạn nên giới hạn tên miền cho nó trong Console và nhớ thêm `localhost`.
