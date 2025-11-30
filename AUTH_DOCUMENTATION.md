**Tổng Quan**

Đây là một project mẫu client Next.js (App Router) sử dụng NextAuth v5 để tích hợp OAuth 2.0 với một Authorization Server bên thứ ba (gọi tắt là "Provider" / "My Auth Service"). Mục tiêu của tài liệu này là giải thích cây thư mục liên quan tới xác thực, luồng xử lý (flow) khi người dùng truy cập route được bảo vệ, và cách cấu hình `.env` để khởi chạy một dự án mới từ mẫu này.

**Mục tiêu của code**: cung cấp một mẫu đơn giản nhưng thực tế để:
- Kết nối tới OAuth2/OIDC provider bên ngoài bằng `next-auth`.
- Sử dụng `middleware` để chặn route bảo mật và chuyển người dùng sang một trang trung gian (`/redirect`) để khởi động luồng đăng nhập.
- Lưu access/refresh tokens vào JWT token (NextAuth) và tự động refresh khi cần.

**Environment (.env)**

- `AUTH_SECRET`: Bí mật dùng để sign/encrypt session/JWT của NextAuth. Bắt buộc và phải là một chuỗi đủ mạnh (không chia sẻ công khai).
- `AUTH_URL` / `NEXTAUTH_URL`: URL của chính ứng dụng client (ví dụ `http://localhost:3000`). `NEXTAUTH_URL` là biến tiêu chuẩn NextAuth để xác định callback URLs.
- `MY_PROVIDER_URL`: URL base của Authorization Server (ví dụ `https://myaccount.s4h.edu.vn`).
- `MY_PROVIDER_CLIENT_ID`: Client ID do bên thứ ba (Provider) cung cấp cho ứng dụng của bạn.
- `MY_PROVIDER_CLIENT_SECRET`: Client Secret do bên thứ ba cung cấp.

Lưu ý quan trọng: `MY_PROVIDER_CLIENT_ID` và `MY_PROVIDER_CLIENT_SECRET` phải được cung cấp bởi bên thứ ba (Provider). Nếu bạn muốn khởi tạo một dự án mới từ mẫu này, bạn bắt buộc phải xin 2 biến này từ Provider để luồng OAuth hoạt động.

Ví dụ `.env` (không commit vào git):

```
AUTH_SECRET=some_long_random_secret
NEXTAUTH_URL=http://localhost:3000
MY_PROVIDER_URL=https://myaccount.example.com
MY_PROVIDER_CLIENT_ID=your-client-id-from-provider
MY_PROVIDER_CLIENT_SECRET=your-client-secret-from-provider
```

**Luồng xử lý (Auth Flow) — tóm tắt từng bước**

1. Người dùng truy cập một route được bảo vệ (ví dụ bắt đầu bằng `/auth`).
2. `middleware.js` kiểm tra cookies session (kiểm tra cookie tên `authjs.session-token`, `next-auth.session-token`, v.v.).
   - Nếu không có cookie session và route đang truy cập là protected -> redirect tới `/redirect` (kèm `callbackUrl` để quay lại sau login).
3. Trang `/redirect` là một trang client-side (React) có component `AutoRedirectContent`.
   - Component này đọc `callbackUrl` từ query string rồi gọi `signIn('my-provider', { callbackUrl })` (NextAuth client SDK).
   - `signIn` gọi endpoint NextAuth `/api/auth/signin` -> NextAuth server sẽ redirect người dùng tới Authorization Endpoint của Provider.
4. Người dùng thao tác trên trang Provider (đăng nhập, cấp quyền) -> Provider redirect về callback URL của NextAuth (ví dụ `/api/auth/callback/my-provider`).
5. NextAuth nhận callback, đổi code lấy access token / id token / refresh token từ Provider (theo cấu hình trong `auth.js`).
6. `callbacks.jwt` trong `auth.js` sẽ lưu các thông tin quan trọng (accessToken, idToken, refreshToken, expiresAt, thông tin user) vào `token` (JWT của NextAuth).
7. `callbacks.session` ánh xạ thông tin từ `token` vào `session` trả về client (ví dụ `session.user.id`, `session.accessToken`).
8. Ứng dụng có thể gọi API nội bộ `GET /api/auth/user` để lấy thông tin user hiện tại (endpoint dùng `auth()` để đọc session server-side và có thể sync với DB local).

**Các file chính và vai trò của chúng**

- `auth.js`: Cấu hình NextAuth chính. Khai báo provider `my-provider` (oauth type) sử dụng các biến môi trường `MY_PROVIDER_URL`, `MY_PROVIDER_CLIENT_ID`, `MY_PROVIDER_CLIENT_SECRET`. Định nghĩa `profile()` mapping user và hai callback quan trọng: `jwt` (lưu/refresh token) và `session` (ghi vào session trả về client). Có hàm `refreshAccessToken` dùng refresh token để lấy access token mới.
- `auth.config.js`: Một phần cấu hình dùng lại cho NextAuth. Chứa `authorized` callback giúp middleware/NextAuth redirect tới `/login` nếu chưa đăng nhập. (Ở project này middleware dùng riêng nhưng file này dành cho `NextAuth` / `auth()` server helpers.)
- `app/api/auth/[...nextauth]/route.js`: Exports `handlers` từ `auth.js` để NextAuth xử lý các route `/api/auth/*` (signin, callback, signout, session, v.v.).
- `middleware.js`: Bảo vệ route. Nếu user chưa có cookie session và truy cập route trong `PROTECTED_ROUTES` -> redirect tới `/redirect?callbackUrl=...`.
- `app/(public)/redirect/page.js`: Trang trung gian (bridge) — auto gọi `signIn('my-provider', { callbackUrl })` trên client để bắt đầu OAuth flow.
- `app/(public)/login/*`: Giao diện đăng nhập khi người dùng cần bấm nút để bắt đầu `signIn` (chỉ signIn khi user bấm nút; trang `redirect` tự động signIn).
- `components/AuthProvider.js` và `app/providers.js`: Bao bọc ứng dụng bằng `SessionProvider` (NextAuth client SDK) để component client có thể sử dụng `useSession`.
- `app/api/auth/user/route.js`: Endpoint trả về thông tin user hiện tại dựa trên session server-side và đồng bộ với DB nếu cần (`getCurrentUserWithSync`).

**Chi tiết kỹ thuật quan trọng**

- Provider config (trong `auth.js`):
  - `authorization.url`: `${MY_PROVIDER_URL}/api/oauth/authorize`
  - `token`: `${MY_PROVIDER_URL}/api/oauth/token`
  - `userinfo`: `${MY_PROVIDER_URL}/api/oauth/userinfo`
  - `clientId` / `clientSecret`: lấy từ `.env`
  - `profile(profile)`: mapping profile trả về từ Provider thành object `{ id, name, email, avt, role }`. Mục đích chính là đảm bảo `session.user.id` tồn tại.

- Callbacks:
  - `jwt({ token, account, user, profile })`: Lần đầu login sẽ lưu access_token, id_token, refresh_token, expiresAt vào token. Nếu token hết hạn sẽ gọi `refreshAccessToken(refreshToken)` để lấy token mới và cập nhật token. Nếu refresh thất bại, sẽ xóa các trường token và set `error`.
  - `session({ session, token })`: Đưa các giá trị từ token vào `session` trả về client (ví dụ `session.user.id`, `session.accessToken`, `session.idToken`).

- `refreshAccessToken(refreshToken)`: Gọi POST tới `${MY_PROVIDER_URL}/api/oauth/token` với `grant_type=refresh_token` để nhận access token mới. Hàm có retry logic (3 lần) cho lỗi network/server.

**Middleware**

- `middleware.js` kiểm cookie session (những tên cookie phổ biến của next-auth/authjs). Nếu không có và path nằm trong `PROTECTED_ROUTES` -> redirect tới `/redirect?callbackUrl=originalUrl`.
- `matcher` được đặt để match hầu hết route trừ `_next`/static/image/favicons.

**Trang redirect & login**

- `/redirect`: Tự động gọi `signIn('my-provider', { callbackUrl })`. Dùng để tránh vòng lặp redirect giữa middleware và provider callback.
- `/login`: Trang có nút để người dùng chủ động bắt đầu `signIn`. Thích hợp cho trường hợp bạn muốn hiển thị UI trước khi redirect.

**API: `/api/auth/user`**

- Server-side endpoint trả về thông tin user hiện tại. Nó gọi `await auth()` để lấy session server-side, kiểm tra login, gọi `getCurrentUserWithSync(session)` để kết hợp dữ liệu OAuth và DB nội bộ, rồi trả về thông tin.

**Hướng dẫn khởi tạo dự án mới (từ mẫu này)**

1. Clone repo hoặc copy code mẫu vào folder mới.
2. Tạo file `.env.local` ở root với các biến tối thiểu:

```
AUTH_SECRET=CHOOSE_A_STRONG_SECRET
NEXTAUTH_URL=http://localhost:3000
MY_PROVIDER_URL=https://<your-provider-base-url>
MY_PROVIDER_CLIENT_ID=<CLIENT_ID_FROM_PROVIDER>
MY_PROVIDER_CLIENT_SECRET=<CLIENT_SECRET_FROM_PROVIDER>
```

3. Đảm bảo trên bên Provider bạn đã cấu hình Redirect URI/callbacks trỏ về:
  - `https://your-client.example.com/api/auth/callback/my-provider`
  - hoặc `http://localhost:3000/api/auth/callback/my-provider` cho môi trường dev.

4. Cài phụ thuộc và chạy:

```powershell
cd path\to\project
npm install
npm run dev
```

5. Mở `http://localhost:3000` và thử truy cập một route bảo vệ (ví dụ `/auth`): middleware sẽ redirect bạn tới `/redirect`, trang đó sẽ gọi `signIn`, và quy trình OAuth bắt đầu.

**Kiểm tra và gỡ lỗi (debug tips)**

- Nếu không thấy cookie session sau khi login:
  - Kiểm tra `NEXTAUTH_URL` và callback URL đã khớp với cấu hình Provider.
  - Kiểm tra console logs của server (file `auth.js` có `console.log('[AUTH] Profile mapping:', ...)` để debug profile mapping).
- Nếu token refresh không thành công:
  - Kiểm tra `MY_PROVIDER_CLIENT_ID` và `MY_PROVIDER_CLIENT_SECRET` có đúng không.
  - Kiểm tra response từ `${MY_PROVIDER_URL}/api/oauth/token` (mã lỗi 4xx/5xx). `auth.js` có retry nhưng sẽ throw nếu 4xx.
- Kiểm tra cookie tên `authjs.session-token` hoặc `next-auth.session-token` trong trình duyệt.

**Ghi chú bảo mật**

- Tuyệt đối không commit `.env.local` chứa `MY_PROVIDER_CLIENT_SECRET` hoặc `AUTH_SECRET` lên VCS.
- Sử dụng biến môi trường an toàn trên production (platform secrets, Vault, v.v.).
- Giữ `AUTH_SECRET` đủ dài và ngẫu nhiên.

**Mở rộng ứng dụng**

- Đồng bộ user vào DB: `app/api/auth/user/route.js` đã minh họa cách gọi `getCurrentUserWithSync` — bạn có thể triển khai logic save/update user ở đây.
- Thêm role-based access control: `callbacks.session` đã lưu `session.user.role` — dùng trường này trong middleware hoặc trên server để xác thực quyền.
- Thêm logging và monitoring cho token refresh và failure cases.

---

Nếu bạn muốn, tôi có thể:
- Tạo một checklist `README_SETUP.md` nhỏ hơn để cấp cho bên infra/DevOps.
- Thêm script nhỏ để validate `.env` (kiểm tra các biến bắt buộc) và báo lỗi rõ ràng.

File liên quan đã đọc và dùng để viết tài liệu này:

- `auth.js`
- `auth.config.js`
- `middleware.js`
- `app/providers.js`
- `components/AuthProvider.js`
- `app/(public)/redirect/page.js`
- `app/(public)/login/client.js`
- `app/api/auth/[...nextauth]/route.js`
- `app/api/auth/user/route.js`

-- END OF DOCUMENT --
