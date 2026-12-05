# VNPT Inventory: Hệ thống quản lý kho thiết bị viễn thông

Đồ án thực tập tốt nghiệp, mô phỏng hệ thống quản lý kho thiết bị (ONT, Wi-Fi Mesh, Set-top box, Switch, Router, OLT, module quang, UPS) như vận hành thực tế tại một đơn vị viễn thông: **nhập, xuất, tồn tự động**, **quét mã QR / mã vạch bằng điện thoại**, **phê duyệt nhiều cấp**, **cảnh báo tự động**, **báo cáo nhập-xuất-tồn theo kỳ**, và **nhật ký kiểm toán** cho mọi biến động.

| Thành phần | Công nghệ |
|---|---|
| Backend | Java 17, Spring Boot 3.3, Spring Security (JWT), Spring Data JPA, PostgreSQL |
| Frontend | React 19, Ant Design 6, Recharts, html5-qrcode, ExcelJS |
| Triển khai | Docker, Railway (1 dịch vụ chứa cả giao diện lẫn API, kèm 1 CSDL Postgres) |

---

## 1. Chức năng nghiệp vụ

### Nguyên tắc: tự động là mặc định, thủ công chỉ cho ngoại lệ

```mermaid
flowchart LR
  NM[Nhà máy / NCC] -->|1. Báo trước lô hàng ASN: lô → thùng → serial| LO[Lô chờ nhận]
  LO -->|2. Xe đến: cổng kho / Thủ kho quét tem THÙNG| XK[Tự xếp kệ]
  XK -->|3. Đủ thùng: tự lập phiếu nhập| KHO[(Trong kho)]
  LO -.->|Thiếu thùng / serial trùng / model lạ| NL[Ngoại lệ - người xử lý]
  DV[Hệ thống lắp đặt] -->|Đơn lắp đặt| YC{Trong định mức & đủ hàng?}
  YC -->|Có: tự duyệt| XUAT[Thủ kho xuất - hệ thống gợi ý FIFO]
  YC -->|Không| TK[Trưởng kho duyệt tay]
  KHO -.->|Dưới tồn tối thiểu| NM
```

- Nhân viên kho **không gõ serial** cho hàng có báo trước: chỉ quét tem thùng (hoặc mã lô), hoặc để đầu đọc ở cổng kho tự quét. Khi đủ thùng, hệ thống tự chọn kệ theo nhóm thiết bị, tự lập phiếu nhập, ghi nhật ký.
- Hệ thống kiểm tra **ngay lúc nhận ASN**: serial trùng trong lô / đã có trong kho / đang ở lô khác, model chưa khai báo → ghi **Ngoại lệ**. Phần hàng hợp lệ vẫn nhập bình thường.
- Thùng không đến khi chốt lô → ngoại lệ THIẾU; thùng đến muộn chỉ cần quét → **tự lập phiếu nhập bổ sung** và đóng ngoại lệ.
- **Đơn lắp đặt** từ hệ thống dịch vụ → tự tạo yêu cầu cấp phát, **tự duyệt** nếu ≤ định mức (mặc định 10 thiết bị/đơn) và đủ hàng khả dụng (đã trừ phần đang giữ cho yêu cầu khác). Phiếu xuất tự chọn sẵn serial theo **nhập trước - xuất trước**.
- Trưởng kho bật/tắt từng quy tắc ở **Nhận hàng tự động → Tự động hóa**. Nhập kho thủ công (quét serial / file Excel) vẫn giữ cho hàng không có báo trước.

### Vòng đời thiết bị

```mermaid
flowchart LR
  NCC[Nhà cung cấp] -->|Phiếu nhập: tự động từ lô hàng hoặc thủ công| KHO[(Trong kho)]
  KTV[Kỹ thuật viên] -->|Yêu cầu cấp phát| TK[Trưởng kho duyệt]
  TK -->|Đã duyệt| TK2[Thủ kho xuất kho]
  KHO -->|Phiếu xuất| CP[Đã cấp phát]
  TK2 --> CP
  CP -->|Thu hồi - tốt| KHO
  CP -->|Thu hồi - hỏng| HONG[Hỏng - chờ xử lý]
  KHO -->|Báo hỏng| HONG
  HONG -->|Gửi bảo hành| BH[Đang bảo hành]
  BH -->|Sửa xong| KHO
  BH -->|Không sửa được| HONG
  HONG -->|Thanh lý| TL[Đã thanh lý]
```

Trạng thái thiết bị **chỉ thay đổi qua chứng từ**. Không ai sửa tay được trạng thái, và mọi thay đổi đều tự ghi nhật ký (từ trạng thái nào, sang trạng thái nào, số chứng từ, người thực hiện, thời gian).

### Những việc hệ thống làm tự động
- **Mã chứng từ và mã thiết bị tự sinh**, không trùng kể cả khi nhiều người thao tác cùng lúc: `PN-2026-0001` (nhập), `PX-` (xuất), `TH-` (thu hồi), `YC-` (yêu cầu), `KK-` (kiểm kê), `GBH-` / `NBH-` / `BHG-` / `TL-` (bảo hành, báo hỏng, thanh lý); `ONT-000125`, `SW-000012`…
- **Nhập kho hàng loạt**: tải file packing list (.xlsx/.csv) của nhà cung cấp. Hệ thống tự nhận diện cột và **kiểm tra toàn bộ file một lần**, báo lỗi theo từng dòng (trùng serial trong file, đã tồn tại trong kho, model sai…) trước khi lưu.
- **Quét mã**: dùng camera điện thoại (QR, CODE128, EAN), máy quét mã vạch USB/Bluetooth, hoặc dán nhiều serial cùng lúc.
- **Hạn bảo hành tự tính** bằng ngày nhập cộng số tháng bảo hành của model; đơn giá lấy từ danh mục.
- **In tem QR** dán lên thiết bị, **in phiếu nhập / xuất** theo mẫu 01-VT / 02-VT, in biên bản thu hồi, bảo hành, thanh lý.
- **Cảnh báo tự động lúc 7h sáng mỗi ngày** vào chuông thông báo của người phụ trách: thiết bị sắp hết bảo hành, model dưới định mức tồn tối thiểu, thiết bị hỏng tồn đọng, yêu cầu chờ duyệt quá 24 giờ.
- **Thông báo theo luồng phê duyệt**: kỹ thuật viên gửi yêu cầu thì Trưởng kho nhận thông báo; khi được duyệt thì Thủ kho và người yêu cầu nhận thông báo; khi xuất kho thì người yêu cầu được báo đến nhận.
- **Kiểm kê bằng quét**: hệ thống tự đối chiếu với sổ sách để ra KHỚP / THỪA / THIẾU và lập biên bản Excel.
- **Báo cáo nhập-xuất-tồn theo kỳ** tính từ nhật ký giao dịch (tồn đầu, nhập, thu hồi, xuất, biến động khác, tồn cuối, giá trị), xuất được Excel.

### Kiểm soát nghiệp vụ
- Không xuất được thiết bị không ở trạng thái "Trong kho"; không thu hồi được thiết bị chưa cấp phát.
- Xuất theo yêu cầu: chỉ được xuất đúng model và không vượt số lượng đã duyệt.
- **Hủy chứng từ** (chỉ Trưởng kho / Quản trị, bắt buộc ghi lý do): chỉ hủy được khi thiết bị chưa phát sinh nghiệp vụ sau đó. Chứng từ và nhật ký vẫn được giữ lại.
- Không xóa được nhà cung cấp / model đã có dữ liệu liên quan; có thể chuyển sang "Ngừng sử dụng".
- Người thực hiện được lấy từ tài khoản đăng nhập, không thể giả mạo.
- Đăng nhập sai 5 lần thì tài khoản bị khóa 5 phút. Mật khẩu tối thiểu 8 ký tự, gồm cả chữ và số. Không thể tự khóa hoặc tự hạ quyền chính mình, và hệ thống luôn còn ít nhất 1 quản trị viên.

### Phân quyền

| Chức năng | Quản trị | Trưởng kho | Thủ kho | Kỹ thuật viên |
|---|:-:|:-:|:-:|:-:|
| Xem thiết bị, tra cứu quét mã, nhật ký | ✓ | ✓ | ✓ | ✓ |
| Gửi yêu cầu cấp phát | ✓ | ✓ | ✓ | ✓ |
| Nhập / xuất / thu hồi / bảo hành / kiểm kê | ✓ | ✓ | ✓ | |
| Báo cáo nhập - xuất - tồn | ✓ | ✓ | ✓ | |
| Duyệt yêu cầu, hủy chứng từ, thanh lý | ✓ | ✓ | | |
| Danh mục model, nhà cung cấp | ✓ | ✓ | | |
| Tài khoản và phân quyền | ✓ | | | |

### Tài khoản dùng thử (tự tạo ở lần chạy đầu)

Mật khẩu chung: **`Vnpt@2026demo`** (đổi được bằng biến `DEMO_PASSWORD`)

| Tài khoản | Vai trò | Họ tên |
|---|---|---|
| `admin` | Quản trị hệ thống | Nguyễn Hoàng Nam |
| `truongkho` | Trưởng kho | Trần Minh Đức |
| `thukho`, `thukho2` | Thủ kho | Nguyễn Thị Lan, Phạm Văn Toàn |
| `kythuat01`, `kythuat02`, `kythuat03` | Kỹ thuật viên | Lê Văn Hùng, Đỗ Quốc Bảo, Hoàng Thị Mai |
| `kythuat04` | Kỹ thuật viên (**đã vô hiệu hóa**) | Vũ Đình Khánh |

Nếu trong CSDL đã có sẵn tài khoản `admin` thì hệ thống giữ nguyên mật khẩu cũ của tài khoản đó.

### Dữ liệu mô phỏng
Ở lần chạy đầu, hệ thống tự tạo dữ liệu **12 tháng vận hành** gồm 13 model, 6 nhà cung cấp và khoảng 2.000-3.000 thiết bị. Bước này chỉ chạy một lần và không động vào dữ liệu đang có. Khi dùng thật, đặt `SEED_DEMO=false`.

**Làm mới toàn bộ dữ liệu demo:** thêm biến `SEED_RESET=<một giá trị bất kỳ>` (ví dụ `2026-12-04`) trên Railway rồi để dịch vụ deploy lại. Hệ thống sẽ **XÓA TOÀN BỘ dữ liệu, kể cả tài khoản**, rồi tạo lại bộ demo. Việc xóa chỉ chạy **một lần** cho mỗi giá trị; các lần khởi động sau không xóa nữa. Muốn làm mới lần nữa thì đổi sang giá trị khác.

### Các tình huống có sẵn trong bộ demo

| Tình huống | Xem ở đâu | Đăng nhập |
|---|---|---|
| Yêu cầu **chờ duyệt** (1 yêu cầu đủ hàng, 1 yêu cầu **thiếu hàng** và đã chờ quá 24 giờ) | Yêu cầu cấp phát → Chờ duyệt | `truongkho` |
| Yêu cầu **đã duyệt, chờ xuất**: bấm "Xuất kho" để lập phiếu xuất theo yêu cầu | Yêu cầu cấp phát / Xuất kho | `thukho` |
| Yêu cầu **bị từ chối** có lý do; yêu cầu đã xuất kho kèm số phiếu | Yêu cầu cấp phát | `kythuat01` |
| **Dưới định mức**: ONT Wi-Fi 6 GW240 (nhà cung cấp chậm giao), UPS, Router (ngừng nhập), có thể **hết hàng** | Bảng điều khiển, Danh mục, chuông thông báo | bất kỳ |
| **Bảo hành trải đều**: có thiết bị đã hết hạn, sắp hết hạn trong 30/60/90 ngày, và còn hạn dài | Báo cáo → Bảo hành; lọc "Sắp hết bảo hành" | `thukho` |
| Thiết bị **hỏng còn hạn** (gửi bảo hành) và **hỏng hết hạn** (thanh lý); **đang bảo hành** tại hãng | Bảo hành - Hỏng - Thanh lý → "Thêm nhanh" | `thukho` / `truongkho` |
| **Hãng từ chối bảo hành** → chuyển sang chờ thanh lý | Hồ sơ thiết bị → Vòng đời | bất kỳ |
| **Model ngừng sử dụng** (Modem ADSL H108N): đã báo hỏng hàng loạt, một phần đã thanh lý | Danh mục; Danh sách thiết bị lọc model | bất kỳ |
| **Phiếu nhập bị hủy** (nhập nhầm nhà cung cấp) và **phiếu xuất bị hủy** (khách hủy hẹn) | Nhập kho / Xuất kho, trạng thái "Đã hủy" | bất kỳ |
| **Thu hồi** nhiều lý do, có thiết bị hỏng kèm mô tả lỗi | Thu hồi | `thukho` |
| **Kiểm kê**: một đợt khớp hoàn toàn, một đợt **lệch** (thiếu 2, thừa 2), một đợt **đang làm dở** (đã quét khoảng 60%, quét tiếp rồi chốt) | Kiểm kê | `thukho` |
| **Điều chuyển vị trí** kệ, có ghi nhật ký | Nhật ký giao dịch, lọc "Cập nhật" | bất kỳ |
| **Nhà cung cấp chưa có giao dịch** (xóa được) và nhà cung cấp đã có phiếu (không xóa được, có thông báo lý do) | Danh mục → Nhà cung cấp | `truongkho` |
| **Tài khoản đã vô hiệu hóa** (`kythuat04`, nhân viên nghỉ việc): đăng nhập sẽ bị chặn | Tài khoản; thử đăng nhập | `admin` |
| **Khóa đăng nhập**: nhập sai mật khẩu 5 lần, tài khoản bị khóa 5 phút | Màn đăng nhập | bất kỳ |
| **Phân quyền**: kỹ thuật viên không thấy menu kho; vào thẳng địa chỉ `#/phieu-nhap` sẽ bị chặn | Menu bên trái | `kythuat01` |
| **Lô hàng từ nhà máy đang trên đường** (`LH<ngày>-001`, 3 thùng): quét mã thùng `TH<ngày>-001-01`… hoặc mã lô để nhận, đủ thùng tự nhập kho | Nhận hàng tự động | `thukho` |
| **Lô có ngoại lệ** (`-002`): 1 serial đã có trong kho, 1 thùng model lạ `ONT-F680`, 1 thùng chưa đến | Nhận hàng tự động → Ngoại lệ / Chốt lô | `thukho` |
| **Lô đã tự nhập kho** (`-003`): cổng kho quét cả lô, hệ thống tự lập phiếu | Nhận hàng tự động, Phiếu nhập kho | bất kỳ |
| **Chuông thông báo** theo vai trò, có cả mục đã đọc và chưa đọc | Biểu tượng chuông | từng vai trò |

### Gợi ý trình tự demo khi bảo vệ (khoảng 10 phút)
0. **Luồng tự động** (mở 2 tab: ứng dụng Nhà máy và kho với `thukho`): Nhà máy → *Sản xuất* 60 ONT GW240 → *Xuất xưởng*, tick "giao thiếu 1 thùng" → gửi ASN → kho thấy lô mới (chuông + trang Nhận hàng) → Nhà máy *Giao đến kho* → "Xe đến cổng kho" → kho hiện từng thùng được nhận, xếp kệ → Thủ kho bấm *Chốt lô* (ghi ngoại lệ thiếu) → Nhà máy "Giao bù" → kho tự lập phiếu nhập bổ sung. Sau đó *Đơn lắp đặt*: gói nhỏ → tự duyệt; gói "Dự án chung cư" → chờ Trưởng kho. Thủ kho xuất theo yêu cầu → serial được chọn sẵn theo FIFO.
1. `kythuat01` (trên điện thoại): gửi yêu cầu cấp 5 ONT F670L → Trưởng kho nhận thông báo.
2. `truongkho`: duyệt yêu cầu → Thủ kho nhận thông báo.
3. `thukho`: Xuất kho → chọn yêu cầu vừa duyệt → quét serial (camera hoặc dán) → lưu → in phiếu xuất.
4. `thukho`: Thu hồi một thiết bị, đánh dấu "Hỏng" → Bảo hành → "Thêm nhanh" → gửi bảo hành.
5. `thukho`: Nhập kho → tải file mẫu → điền vài serial, cố ý để trùng một serial → bấm "Kiểm tra" để thấy dòng lỗi tô đỏ → sửa rồi lưu → in tem QR.
6. `thukho`: Kiểm kê → mở đợt đang làm dở → quét tiếp → chốt → xuất biên bản Excel.
7. `truongkho`: Báo cáo → Nhập-Xuất-Tồn "12 tháng" → xuất Excel; Bảng điều khiển → chỉ ra các cảnh báo.

---

## 2. Deploy lên Railway (đẩy lên GitHub là chạy)

Repo đã có sẵn `Dockerfile` và `railway.json`. Railway sẽ build **một image** chứa cả giao diện lẫn API.

1. **Đẩy code lên GitHub**, nhánh `main`.
2. Trên **Railway**, mở project có sẵn dịch vụ **Postgres**. (Nếu chưa có: *New → Database → PostgreSQL*.)
3. Tạo hoặc chọn dịch vụ ứng dụng: *New → GitHub Repo → chọn repo này*.
   - Vào **Settings → Source**: phần **Root Directory để trống**. Nếu trước đây đặt là `backend`, hãy xóa đi.
   - Railway tự nhận `Dockerfile` (Builder: Dockerfile).
4. Vào **Variables** của dịch vụ ứng dụng và thêm:

   | Biến | Giá trị |
   |---|---|
   | `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (chọn *Add Reference → Postgres → DATABASE_URL*) |
   | `JWT_SECRET` | chuỗi ngẫu nhiên dài ít nhất 32 ký tự |
   | `SEED_DEMO` | `true` để có dữ liệu demo; `false` khi dùng thật |
   | `INTEGRATION_API_KEY` | khóa cho API tích hợp (nhà máy, hệ thống lắp đặt). Không đặt thì dùng khóa demo `vnpt-factory-demo-2026` |

   Nếu dịch vụ cũ đã có các biến `SPRING_DATASOURCE_URL/USERNAME/PASSWORD` trỏ đúng CSDL thì có thể giữ nguyên; các biến này được ưu tiên hơn `DATABASE_URL`.
5. Vào **Settings → Networking → Generate Domain** để nhận địa chỉ dạng `https://xxx.up.railway.app`.
6. Lần deploy đầu mất khoảng 3-6 phút để build, cộng thêm khoảng 1 phút để tạo dữ liệu mô phỏng. Sau đó mở domain và đăng nhập bằng `admin / Vnpt@2026demo`.

Từ lần sau, mỗi lần push lên GitHub là Railway tự build và deploy lại; dữ liệu trong Postgres được giữ nguyên.

**Dùng trên điện thoại:** mở domain HTTPS bằng Chrome hoặc Safari. Camera quét mã chỉ hoạt động trên HTTPS, và domain Railway đã có sẵn HTTPS. Có thể chọn "Thêm vào màn hình chính" để dùng như một ứng dụng.

**Ứng dụng mô phỏng Nhà máy (thư mục `factory`) trên Netlify - site thứ hai:** *Add new site → Import from GitHub → cùng repo*, đặt **Base directory = `factory`** (file `factory/netlify.toml` đã cấu hình sẵn). Biến môi trường: `VITE_INVENTORY_URL=https://<domain-railway>` và `VITE_API_KEY=<giống INTEGRATION_API_KEY>`. Có thể đổi địa chỉ / khóa ngay trong ứng dụng (nút *Kết nối*). API tích hợp cho phép gọi từ mọi nguồn (CORS mở) vì đã được bảo vệ bằng khóa.

API tích hợp (header `X-API-Key`), xem thêm tại `/swagger-ui.html`:

| API | Mục đích |
|---|---|
| `POST /api/integration/asn` | Báo trước lô hàng: `{maLo, soDonHang, heThongNguon, nhaCungCap{ten, maSoThue}, ngayDuKien, thung:[{maThung, maModel, serials[]}]}`. Gửi lại cùng `maLo` không tạo trùng |
| `POST /api/integration/gate-scan` | Đầu đọc cổng kho gửi `{ma}` (mã thùng / mã lô / serial) |
| `GET /api/integration/lo-hang/{maLo}` | Trạng thái lô tại kho |
| `POST /api/integration/don-lap-dat` | Đơn lắp đặt `{maDon, khachHang, diaChi, goiCuoc, kyThuatVien, ngayHen, thietBi:[{maModel, soLuong}]}` → yêu cầu cấp phát |
| `GET /api/integration/don-lap-dat/{maDon}` | Trạng thái đơn |
| `GET /api/integration/models`, `/de-xuat-dat-hang` | Danh mục model; model dưới tồn tối thiểu cần sản xuất / đặt |

**Trường hợp vẫn muốn đặt giao diện trên Netlify/Vercel:** build thư mục `frontend` với biến `VITE_API_BASE_URL=https://<domain-railway>/api`, và đặt `CORS_ORIGINS=https://<domain-netlify>` cho backend.

---

## 3. Chạy trên máy cá nhân

### Cách A: Docker (dễ nhất)
```bash
docker compose up --build
```
Sau đó mở http://localhost:8080. Lệnh này tự dựng PostgreSQL, build giao diện và API.

### Cách B: Không dùng Docker
Yêu cầu: **Java 17+**, **Maven 3.9+**, **Node.js 20+**, **PostgreSQL** có CSDL `vnpt_inventory` (user/mật khẩu mặc định `postgres/postgres`).

- Windows: bấm đúp `start-dev.bat`
- macOS / Linux: `./start-dev.sh`

Hoặc chạy thủ công:
```bash
cd backend && mvn spring-boot:run          # API: http://localhost:8080
cd frontend && npm install && npm run dev  # Giao diện: http://localhost:5173 (tự chuyển /api sang 8080)
```
Kết nối CSDL khác bằng các biến `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER`, `PGPASSWORD`.

**Tài liệu API (Swagger):** `/swagger-ui.html`

---

## 4. Cấu trúc thư mục

```
├── Dockerfile, railway.json, docker-compose.yml, .env.example
├── backend/src/main/java/com/vnpt/inventory
│   ├── config/        Bảo mật, đọc DATABASE_URL của Railway, nâng cấp CSDL cũ
│   ├── security/      JWT, người dùng hiện tại, biểu thức phân quyền
│   ├── common/        Chuẩn hóa lỗi {status, message, errors[]}, phân trang
│   ├── model/         Entity: thiết bị, model, chứng từ, yêu cầu, kiểm kê, nhật ký, thông báo
│   ├── repository/
│   ├── service/       Nghiệp vụ: nhập/xuất/thu hồi/xử lý, yêu cầu, kiểm kê, báo cáo,
│   │                  sinh mã tự động, cảnh báo định kỳ, dữ liệu mô phỏng
│   └── controller/    REST API
├── factory/           Ứng dụng mô phỏng nhà máy + hệ thống lắp đặt (site Netlify thứ hai)
└── frontend/src
    ├── api/client.js  Gọi API + xử lý lỗi / hết phiên tập trung
    ├── context.jsx    Đăng nhập, điều hướng, thông báo giao diện
    ├── components/    Khung ứng dụng responsive, máy quét mã, hồ sơ thiết bị
    ├── pages/         14 màn hình nghiệp vụ (có Nhận hàng tự động)
    └── utils/         Định dạng, in chứng từ / tem QR, xuất nhập Excel
```

## 5. Tùy biến
- **Logo:** thay file `frontend/public/logo-vnpt.png` (nền trong suốt) cùng `favicon.png`, `icon-192.png`, `icon-512.png`.
- **Tên đơn vị trên chứng từ in:** sửa `ORG_NAME`, `ORG_SUB` trong `frontend/src/utils/format.js`.
- **Ẩn khung tài khoản dùng thử ở trang đăng nhập:** build frontend với biến `VITE_HIDE_DEMO=true`.
- **Giờ quét cảnh báo:** biến `ALERT_CRON` (mặc định `0 0 7 * * *`).
