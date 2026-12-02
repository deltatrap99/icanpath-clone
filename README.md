# ICan Path, bản clone

Bản clone giao diện website https://icanpath.duckmind.ai/#/ và các luồng trong video tham chiếu. Trang chủ `/` là bản nhận diện ICANPath hiện hành với linh vật Peri. Bản nhận diện cũ có con cáo đã được gỡ khỏi route `/`, và `/option-2/` chuyển hướng về `/`. Giữ nguyên HTML tạo từ JavaScript, CSS, font Nunito, hình linh vật và các bố cục responsive từ website gốc. Phần dịch vụ được dựng độc lập bằng JavaScript chạy trên trình duyệt.

## Chạy trên máy

Yêu cầu Node.js 20 trở lên. Không cần cài package.

```sh
npm run dev
```

Mở http://localhost:4173. Đóng gói bản tĩnh bằng `npm run build`, kiểm tra bằng `npm run check`, và chạy bản đã đóng gói bằng `npm start`.

Khi triển khai trên Vercel, cấu hình trong `vercel.json` sẽ chạy lệnh build và xuất bản thư mục `dist`. Repository GitHub dùng nhánh `main` cho bản production, còn các nhánh khác có thể tạo bản xem trước qua kết nối Git của Vercel.

## Nhận diện ICANPath

Trang `/` dùng phương án ICANPath Open Horizons theo bảng nhận diện được cung cấp. Hệ hình ảnh dùng con đường đi lên qua các cột mốc, với Peri đồng hành qua ba giai đoạn Hiểu mình, Rèn kỹ năng và Mở tương lai. Nền tảng hiện dùng logo ICAN gốc trong `src/option-2/assets/ican-logo.png`, giữ nguyên hình dáng, màu sắc và tỷ lệ của thương hiệu. Biểu tượng ứng dụng trong `ican-icon.svg` dùng hình con người và tia sáng của ICAN. Màu giao diện là `#3155D9`, đi cùng điểm nhấn san hô và nền xanh nhạt. Logo ICAN được dùng trên cả hai phương án, gồm trang chủ, khai báo thông tin, bài đánh giá, báo cáo, bài học và khu GE.

Mã học sinh dùng thử là `E8YYZD`, áp dụng cho khối 3 đến khối 11.

`src/option-2/identity.js` cung cấp giao diện trang chủ và các điểm tích hợp nhận diện, `identity.css` chỉ áp dụng cho body có lớp `identity-option2`. Các tài nguyên nằm trong `src/option-2/assets/`, hướng dẫn sử dụng nhận diện được lưu trong `docs/brand-guidelines.md`.

Nhân vật Peri dùng năm tư thế gốc từ bộ hình được cung cấp, xuất hiện ở trang chủ, khai báo thông tin, năm chặng đánh giá, phần luyện nói và báo cáo. `src/option-2/peri.js` chọn tư thế theo hoạt động, còn `peri.css` bố trí nhân vật trên desktop và điện thoại. Các ảnh PNG gốc trong `src/option-2/assets/peri/` được giữ nguyên, không cần tải từ Drive khi chạy website.

Báo cáo option 2 có bốn thẻ nhìn lại kỹ năng cùng nhận xét khích lệ và gợi ý luyện tập. Hành trình Peri nối các bài học thành từng chặng, cho phép học sinh tự đánh dấu hoàn thành ở cuối bài học và quay lại đúng vị trí trên lộ trình. Tiến độ được lưu riêng theo báo cáo, độc lập với điểm kiểm tra. Các module `reflection.js`, `journey.js` và `journey-state.js` phụ trách giao diện và tiến độ này.

Phần bài học option 2 có Peri đồng hành trong từ vựng, ngữ pháp và mục tiêu luyện tập. Toàn bộ 16 từ có IPA Anh-Mỹ, loại từ, nghĩa và ví dụ kèm bản dịch. Người học có thể nghe riêng từng từ, nghe câu ví dụ và tra từ trên Cambridge Dictionary. Ngữ pháp có mẫu câu và 12 ví dụ gốc được giữ nguyên, mỗi ví dụ có bản nghe cục bộ. Tài liệu nguồn là `docs/vocabulary-sources.md`, kiểm tra dữ liệu và âm thanh chạy qua `scripts/check-lessons.mjs`.

## Không gian nhà trường

Trang có tab **Nhà trường** tại `/#/school-portal`. Tài khoản trải nghiệm là `chuyenhungyen`, mật khẩu `demo123`. Bộ dữ liệu minh họa của THPT Chuyên Hưng Yên gồm 288 học sinh thuộc chín lớp của khối 10, 11 và 12. Lớp **10 Lí** có 32 học sinh, **Bồ Quốc Tuấn** dẫn đầu với 96,8 điểm tổng thể. Khối 12 chỉ thuộc bộ dữ liệu báo cáo minh họa, phạm vi bài kiểm tra hiện có vẫn là lớp 3 đến lớp 11.

Các bộ lọc khối, lớp và kỹ năng cập nhật đồng bộ số liệu, phân bố CEFR, phổ điểm và thứ hạng. Người dùng có thể chọn cột CEFR để lọc danh sách, tìm tên không dấu, phân trang và mở kết quả bốn kỹ năng của từng học sinh. Điểm bằng nhau có cùng thứ hạng. Phiên nhà trường lưu riêng trong `sessionStorage`, không thay đổi phiên học sinh hay nhân viên GE. Đây là luồng đăng nhập và dữ liệu minh họa phía trình duyệt, không phải hệ thống xác thực máy chủ cho hồ sơ học sinh thật.

Trong mục **Tài khoản giáo viên**, tài khoản nhà trường cấp, sửa lớp phụ trách, đặt lại mật khẩu và thu hồi tài khoản giáo viên. Một giáo viên có thể phụ trách nhiều lớp. Giáo viên đăng nhập cùng đường dẫn Nhà trường và thấy báo cáo gộp của tất cả lớp được giao, kèm bộ chọn để xem từng lớp, còn các lớp khác bị chặn. Bộ lọc kỹ năng, danh sách học sinh gặp lỗi và báo cáo cá nhân đều lấy dữ liệu trong các lớp đã gán. Chín tài khoản `gv01` đến `gv09` được gán sẵn theo thứ tự 10 Lí, 10 Toán, 10 Anh, 11 Lí, 11 Toán, 11 Anh, 12 Lí, 12 Toán và 12 Anh.

Mật khẩu giáo viên không bao giờ nằm trong mã trang hay trong dữ liệu lưu. Hệ thống chỉ giữ giá trị băm, và mật khẩu mới chỉ hiện đúng một lần khi cấp hoặc đặt lại. Muốn đăng nhập các tài khoản `gv01` đến `gv09`, hãy đăng nhập tài khoản nhà trường, mở **Tài khoản giáo viên** rồi chọn **Đặt lại mật khẩu**. Tên lớp được so khớp không phân biệt hoa thường và khoảng trắng, nên `6A1` và `6a1` là một lớp. Giá trị băm trong trình duyệt không phải là bảo mật thật, hệ thống thật cần kiểm tra mật khẩu ở máy chủ.

### Tài khoản cổng trường cho trường có bài làm thật

Quản trị viên mở **Trường** rồi chọn **Cấp và quản lý tài khoản cổng trường** để cấp, cập nhật lớp, đặt lại mật khẩu hoặc thu hồi tài khoản nhà trường và giáo viên. Danh sách lớp lấy từ bài làm đã lưu của chính trường đó, hoặc chọn trường minh họa THPT Chuyên Hưng Yên. Tài khoản của một trường thật xem báo cáo từ các bài làm đã hoàn thành trên trình duyệt này, gồm cả bài làm mới. Với trường thật, phần phân tích lỗi chưa có minh chứng từng hoạt động nên các mục này hiện trống. API nằm ở `/api/admin/portal-accounts` trong `src/demo-staff.js`, logic tài khoản ở `src/portal-accounts.js`, và `scripts/check-portal-accounts.mjs` kiểm tra luồng này.

Các module `school-service.js`, `school-charts.js`, `school-rankings.js` và `school-portal.js` quản lý dữ liệu, biểu đồ, bảng xếp hạng và màn hình. `scripts/check-school-portal.mjs` kiểm tra phiên đăng nhập, phạm vi trường, tổng hợp số liệu, tìm kiếm, phân trang và thứ hạng.

Báo cáo kỹ năng có thêm phần so sánh Nghe, Đọc, Nói và Viết, năng lực thành phần, tỷ lệ lỗi, minh chứng mở rộng và gợi ý hoạt động cùng Peri. Bộ lọc khối, lớp và kỹ năng đồng bộ với phổ điểm và thứ hạng. Các module `school-evidence.js`, `school-analysis.js` và `school-insights.js` tách bài làm minh họa, phép tổng hợp và giao diện. Phần lỗi dùng 12 hoạt động mẫu riêng, không suy đoán từ điểm kỹ năng, không thay đổi bài làm hay kết quả đánh giá hiện có. Nghe và Đọc phân loại từ lựa chọn trong câu hỏi mẫu, Nói và Viết dùng phiếu quan sát mẫu. Mẫu số chỉ gồm học sinh có minh chứng hợp lệ ở cùng hoạt động, mỗi học sinh được tính một lần cho mỗi tiêu chí. `scripts/check-school-analysis.mjs` kiểm tra mẫu số, dữ liệu thiếu, lượt trả lời trùng, phạm vi nhóm và tính độc lập với điểm.

Thầy cô có thể chọn từng lỗi để mở danh sách đúng các học sinh được tính trong tỷ lệ đó, tìm theo tên không dấu hoặc lớp và phân trang. Mỗi học sinh có báo cáo riêng theo mã, gồm bốn kỹ năng, kết quả từng hoạt động, minh chứng mẫu và gợi ý luyện tập cùng Peri. Tiêu chí liên quan đến lỗi được mở sẵn, đường quay lại giữ phạm vi, từ khóa và trang danh sách. Báo cáo cá nhân cũng mở được từ kết quả nhanh của bảng xếp hạng. Các tham số `error`, `student`, `search` và `page` nằm trong hash route của nhà trường, không dùng đường dẫn kết quả mẫu chung để thay thế báo cáo của từng em. `school-error-students.js`, `school-student-report.js` và `school-student-records.css` quản lý giao diện này, còn `scripts/check-school-records.mjs` kiểm tra tập học sinh theo lỗi, bài thiếu minh chứng, học sinh trùng tên, kết quả cá nhân, phạm vi được xem và trạng thái đường quay lại.

## Dùng thử

| Luồng | Đường dẫn / tài khoản |
| --- | --- |
| Trang chủ | `/#/` |
| Học sinh, khối 3–11 | `/#/join/E8YYZD` · mã `E8YYZD` |
| Mã bổ sung | `DEMO01` (khối 6–9), `K7P2QX` (khối 3–5) |
| Báo cáo mẫu | `/#/r/demo-result` |
| Nhà trường | `/#/school-portal` · user `chuyenhungyen` · password `demo123` |
| Nhân viên | `/#/staff` · user `GE Demo` hoặc `staff` · password `demo123` |
| Quản trị | `/#/staff` · user `admin` · mật khẩu do chủ dự án giữ (xem bên dưới) |
| Báo cáo trường | `/#/school/demo-school` |

Luồng học sinh gồm bốn bước nhập thông tin, năm phần kiểm tra có đồng hồ riêng, nghe âm thanh, ghi âm micro, nhập bài viết, kết quả, biểu đồ, QR và bài học gợi ý. Luồng GE gồm tổng quan, trường, đợt kiểm tra, báo cáo trường và xuất CSV; tài khoản admin thêm quản lý người dùng, tìm học sinh và nhật ký.

## Dữ liệu và phạm vi

Dữ liệu mẫu và các thay đổi được lưu trong localStorage của trình duyệt (key `icanpath_clone_v1`). Không kết nối tới máy chủ hay tài khoản gốc. Mật khẩu được người dùng cấp để khảo sát website gốc không nằm trong source.

Điểm trắc nghiệm dựa trên đáp án trong ngân hàng câu hỏi demo. Nhận xét Nói/Viết và phát âm chỉ minh họa, không gọi dịch vụ AI thật. Ghi âm được xử lý trên thiết bị. Link báo cáo cá nhân hoạt động trên trình duyệt đang lưu dữ liệu; báo cáo mẫu hoạt động ở mọi trình duyệt. Để đồng bộ nhiều thiết bị cần bổ sung backend, database và dịch vụ chấm bài thật.

`src/app.js` giữ giao diện từ website gốc. `src/demo-core.js`, `src/demo-assessment.js`, `src/demo-staff.js` cung cấp lớp dịch vụ độc lập. `docs/research` lưu khảo sát/đặc tả; `docs/design-references` chứa ảnh đối chiếu và khung hình video. Build chỉ đưa `src/` vào `dist/`.

## Quy tắc nội dung

Nội dung hiển thị đã được biên tập thành câu đầy đủ, rõ ý, sử dụng dấu phẩy và từ nối để liệt kê thông tin. Các nguyên tắc được lưu trong AGENTS.md để những lần cập nhật sau tiếp tục áp dụng thống nhất. Khi mở báo cáo đã lưu, phần nhận xét sẽ được cập nhật theo cách viết mới, đồng thời giữ nguyên điểm số và dữ liệu bài làm.

## Vai đăng nhập và bảng kết quả chi tiết

- Mỗi trình duyệt chỉ giữ một vai đăng nhập tại một thời điểm, kể cả khi mở nhiều tab (trạng thái đăng nhập lưu chung trong `localStorage`, vai học sinh tự hết hiệu lực sau 2 giờ) (học sinh, nhà trường hoặc giáo viên, nhân viên GE). Khi vào khu vực của vai khác, trang `src/role-guard.js` yêu cầu đăng xuất vai hiện tại trước. Đây là lớp chặn ở trình duyệt cho bản demo, hệ thống thật cần chặn ở máy chủ.
- Sau khi làm bài, trang kết quả chỉ cho xem phần tóm tắt đến trình độ tổng thể. Báo cáo đầy đủ mở ra bằng một trong hai cách (`src/detail-request.js`): nhập số điện thoại để nhận mã xác thực qua SMS hoặc Zalo ZNS rồi nhập mã, hoặc chọn nhận qua giáo viên để thầy cô gửi lại sau. Popup mời xem báo cáo tự hiện một lần cho mỗi báo cáo, thẻ "Báo cáo đầy đủ" dưới phần tóm tắt dùng để mở lại.
- Mã xác thực hết hạn sau 5 phút, cho nhập tối đa 5 lần và chỉ gửi lại sau 30 giây. Bản demo không gửi tin nhắn thật nên mọi mã xác thực đều là `123456` (hằng `DEMO_CODE` trong `src/detail-request.js`, đặt thành `null` khi nối với nhà cung cấp SMS thật). Chỉ số điện thoại đã che bớt được lưu trong `ICanDemo.db.detail_requests`, việc gửi và kiểm tra mã thật cần làm ở máy chủ.
- Trước khi làm bài, phụ huynh/ học sinh nhập mã tham gia rồi khai báo email và số điện thoại phụ huynh (cả hai đều bắt buộc). Số điện thoại giúp hệ thống đối chiếu chính xác khi trả kết quả cho đúng học sinh/ phụ huynh, và hiện ở cột "SĐT phụ huynh" trong danh sách học sinh của khu nhân viên GE. Đường dẫn báo cáo chỉ mang số đã che bớt (`091 *** 678`), khi nhận mã xác thực có thể chọn số đã khai báo hoặc nhập số khác.

## Quản lý trường trong khu quản trị

- **Nhân viên GE phụ trách:** khi tạo trường có thể gắn với một tài khoản nhân viên GE, quản trị viên đổi lại được ngay trong bảng "Danh sách trường". Đợt kiểm tra mới của trường mang tên nhân viên này.
- **Danh sách lớp của trường:** thẻ "Danh sách lớp của trường" (chỉ quản trị viên) tạo khối rồi tạo các lớp trong khối kèm tên giáo viên phụ trách. Tên lớp phải bắt đầu bằng số khối, ví dụ `6A1` cho khối 6, và không trùng nhau khi bỏ qua chữ hoa, chữ thường. Lớp đang nằm trong một đợt kiểm tra thì chưa xóa được.
- **Tài khoản giáo viên theo lớp:** khi trường đã có danh sách lớp, tài khoản giáo viên chỉ chọn được các lớp trong danh sách này (hoặc cả một khối). Trường chưa có danh sách thì vẫn dùng các lớp lấy từ bài đã làm.
- **Tra cứu tài khoản:** mục "Tất cả tài khoản đã cấp" liệt kê mọi tài khoản nhà trường và giáo viên của mọi trường, kể cả tài khoản đã thu hồi, có ô tìm kiếm và bộ lọc trạng thái. Mật khẩu không lưu dạng đọc được, quên mật khẩu thì bấm "Đặt lại mật khẩu".
- **Đợt kiểm tra:** tạo đợt từ ngày đến ngày (học sinh chỉ vào được trong khoảng này), chọn từng lớp tham gia và gắn với một tài khoản giáo viên. Chọn tài khoản giáo viên thì các lớp của tài khoản tự được chọn, và chỉ chọn được lớp thuộc tài khoản đó. Học sinh vào bằng mã đợt sẽ chọn lớp trong danh sách của đợt. Đợt tạo trước đây chỉ có một ngày và không bị giới hạn khoảng thời gian.
- **Tải danh sách trường:** nút "Tải danh sách trường (CSV)" xuất mỗi đợt một dòng gồm School ID, tên trường, tỉnh/thành phố, nhân viên GE phụ trách, mã đợt, từ ngày, đến ngày, khối, lớp, trạng thái, số học sinh tham gia, hoàn thành, đang làm bài và link báo cáo trường. File không chứa họ tên hay thông tin liên hệ của học sinh.
- Dưới ô nhập mã tham gia ở trang chủ có ô tick bắt buộc: "Tôi đồng ý tham gia/ cho phép học sinh do tôi đại diện tham gia bài đánh giá năng lực này, và đồng ý với Điều khoản sử dụng cùng Chính sách xử lý dữ liệu cá nhân của ICAN." Ai vào bằng đường dẫn hoặc mã QR của đợt sẽ thấy ô tick này ở cuối bước 1 của form khai báo, tick một lần là không bị hỏi lại trong phiên đó.

## Trong bài kiểm tra và sau khi có kết quả

- **Đồng hồ từng phần:** mỗi phần có màn giới thiệu, và giờ của phần đó chỉ bắt đầu chạy khi bấm "Bắt đầu phần này" (`POST /api/session/start-section`). Trước đó máy chủ không gửi câu hỏi và không nhận câu trả lời, tải lại trang cũng không làm giờ chạy lại.
- **Kiểm tra micro:** bước cuối của form khai báo có thẻ "Kiểm tra micro", nói thử vài giây để xem thanh âm lượng. Thẻ chỉ cảnh báo (bị chặn quyền, chưa có micro, trình duyệt không hỗ trợ), không chặn làm bài vì phần Nói vẫn bỏ qua được.
- **Chọn lớp:** đợt tạo theo lớp thì chọn trong các lớp của đợt. Đợt tạo theo khối mà trường đã có danh sách lớp thì chọn trong danh sách lớp của khối đã chọn. Chỉ khi trường chưa có danh sách lớp mới gõ tay.
- **Báo cáo thiếu kỹ năng:** khi một kỹ năng chưa có kết quả (ví dụ bỏ qua phần Nói), trang xem trước và báo cáo đầy đủ có ghi chú "Báo cáo dựa trên 3 kỹ năng…" và trình độ tổng thể chỉ mang tính tham khảo.
- **Đăng ký nhận tư vấn:** mỗi sản phẩm gợi ý có nút "Đăng ký nhận tư vấn" (`POST /api/results/consult`). Có thể dùng số đã khai báo hoặc nhập số khác, ô đồng ý không tick sẵn và tách khỏi việc làm bài. Nhân viên GE xem danh sách trong thẻ "Đăng ký nhận tư vấn" ở trang chi tiết đợt, và dữ liệu này bị xóa cùng học sinh khi xóa học sinh, đợt hoặc trường.

## Tải danh sách lớp và đợt kiểm tra của nhà trường

- **Tải danh sách lớp kèm giáo viên (Admin):** trong thẻ "Danh sách lớp của trường" có mục "Tải danh sách lớp kèm giáo viên (CSV)" và nút "Tải file mẫu". Tệp có các cột Khối, Lớp, Giáo viên phụ trách, Tên đăng nhập (tên cột nhận cả có dấu và không dấu, dấu phân cách có thể là dấu phẩy, chấm phẩy hoặc tab). Giáo viên phụ trách nhiều lớp thì dùng cùng một tên đăng nhập ở các dòng, hệ thống chỉ tạo một tài khoản. Để trống tên đăng nhập thì chỉ tạo lớp. Tối đa 500 dòng mỗi lần, Excel cần lưu thành CSV UTF-8.
- **Kiểm tra trước, tạo sau:** tệp được kiểm tra trước và báo từng dòng lỗi (khối ngoài lớp 3 đến 11, tên lớp không bắt đầu bằng số khối, lớp trùng trong tệp, tên đăng nhập sai định dạng hoặc đã dùng cho tài khoản khác). Chỉ tệp không còn lỗi mới tạo được, và việc tạo là tất cả hoặc không gì cả. Lớp đã có thì cập nhật giáo viên, tài khoản giáo viên đã có thì được thêm lớp và không đổi mật khẩu.
- **Mật khẩu:** tài khoản mới có mật khẩu hiển thị một lần kèm nút "Tải file tên đăng nhập và mật khẩu", hệ thống chỉ lưu dạng băm.
- **Đợt kiểm tra cho nhà trường:** tài khoản nhà trường có mục "Đợt kiểm tra" (`#/school-portal?view=campaigns`), chỉ xem, liệt kê đợt của trường mình với thời gian, lớp tham gia, giáo viên, mã tham gia (kèm nút sao chép mã và link vào làm bài), số học sinh hoàn thành và trạng thái. Giáo viên cũng có mục này nhưng chỉ thấy các đợt có lớp mình phụ trách, với số học sinh tính riêng cho các lớp đó. Bấm vào dòng hoặc nút "Chi tiết" để mở một đợt (`#/school-portal?view=campaign&id=…`).
- **Danh sách học sinh của đợt và bộ lọc:** quản trị viên, nhân viên GE, nhà trường và giáo viên đều có ô tìm theo họ tên (không phân biệt dấu và chữ hoa), số điện thoại phụ huynh (gõ cách, dấu chấm hay +84 đều được) hoặc lớp, cùng bộ lọc trạng thái (hoàn thành hoặc đang làm bài) và lớp. Mã nguồn dùng chung nằm ở `src/student-filter.js`. Tài khoản nhà trường thấy mọi lớp của đợt, giáo viên chỉ thấy học sinh của lớp mình. Danh sách đợt kiểm tra trong màn hình GE lọc được theo trường và theo trạng thái (đang mở, chưa bắt đầu, đã kết thúc, đã đóng).
- **Thanh mục của khu vực nhà trường:** các trang báo cáo, đợt kiểm tra và tài khoản giáo viên có chung một hàng thẻ điều hướng, mỗi thẻ có biểu tượng, tên mục và một dòng nói rõ mục đó mở ra gì, thẻ của trang đang xem được tô đậm. Giáo viên thấy ba thẻ, nhà trường thấy bốn thẻ. Năm học và đợt đánh giá gần nhất nằm ở dòng thông tin riêng phía trên.
- **Xuất báo cáo của nhà trường và giáo viên:** trang báo cáo có thẻ "Xuất báo cáo" với hai nút, "Xuất PDF" mở hộp thoại in của trình duyệt để lưu thành PDF, và "Tải file HTML" tạo một file mở được độc lập, giữ nguyên biểu đồ và số liệu. Cả hai xuất theo phạm vi đang chọn (toàn trường, khối hoặc lớp) và bỏ các nút lọc.
- **Nhập tên lớp khi cấp tài khoản giáo viên:** ngoài các ô chọn lớp có sẵn, nhà trường gõ được tên lớp, ngăn cách bằng dấu phẩy, cả khi cấp mới lẫn khi bấm "Sửa lớp". Tên lớp phải bắt đầu bằng số khối từ 3 đến 12 và dài tối đa 20 ký tự, ví dụ `10A1` hoặc `10 Toán 1`. Chữ hoa, chữ thường, dấu và khoảng trắng không tạo ra lớp thứ hai: `10 Toán 1`, `10 toan 1` và `10TOAN1` là một lớp, lớp đã có thì giữ cách viết cũ. Lớp chưa có sẽ được thêm vào danh sách lớp của trường để học sinh và đợt kiểm tra dùng được. Màn hình quản trị vẫn chỉ cho chọn lớp trong danh sách.
- **Cấp hoặc đặt lại mật khẩu giáo viên:** khung "Đã cấp tài khoản" có một nút sao chép cả tên đăng nhập, mật khẩu và trang đăng nhập để dán thẳng vào tin nhắn. Mật khẩu vẫn chỉ hiện một lần.
- **Link công khai:** trong trang chi tiết đợt, nhà trường lấy được link báo cáo công khai của cả trường và của từng lớp, giáo viên lấy link của từng lớp mình phụ trách (báo cáo tổng hợp, không có họ tên học sinh, link giữ nguyên mỗi lần lấy lại). Cả hai vai trò còn sao chép hoặc tải CSV link kết quả của những học sinh đã hoàn thành trong danh sách đang lọc, mỗi học sinh một link và chỉ gồm học sinh thuộc phạm vi của tài khoản.

## Lộ trình học theo trình độ và sửa thông tin trong khu quản trị

- **Lộ trình theo trình độ:** bản copy dùng đúng kho 36 chặng của trang thật, gồm Beginners (16 chặng: 4 Pre-A1, 12 A1) rồi Intermediate (20 chặng: 4 B1, 16 B2). C1 chưa có chặng riêng nên dùng các chặng B2 cuối kho. Nội dung bài học của từng chặng nằm ở `src/units/<mã>.json` (chép từ trang thật, không có file âm thanh nên nghe mẫu dùng giọng đọc của trình duyệt), danh mục chặng ở `src/units-index.js`.
- **Cách chọn chặng:** lấy kỹ năng yếu nhất, rồi đưa ra 4 chặng liền nhau theo điểm của kỹ năng đó. Dưới 2,5 điểm thuộc nhóm Beginners, từ 2,5 thuộc nhóm Intermediate. Kết quả có độ tin cậy cao ("luyện tập") có thể ngắn hơn 4 chặng khi đã gần cuối kho, kết quả có độ tin cậy thấp ("xác nhận", ví dụ thiếu phần Nói) luôn đủ 4 chặng. Các mốc này được suy ra từ các kết quả quan sát trên trang thật, không phải công thức chính thức, nên có thể lệch vài chặng ở những điểm số chưa quan sát được.
- **Sửa thông tin trường (Admin):** nút "Sửa thông tin" trong bảng trường sửa tên, tỉnh/thành phố, xã/phường, loại hình, trường chuyên và chương trình. School ID giữ nguyên, tên mới được cập nhật cho các đợt và báo cáo của trường, mọi thay đổi ghi vào nhật ký.
- **Sửa tài khoản nhà trường và giáo viên (Admin):** nút "Sửa" trong danh sách tài khoản sửa tên hiển thị và với giáo viên là các lớp phụ trách. Tên đăng nhập và mật khẩu giữ nguyên.

## Mật khẩu của tài khoản admin

Tài khoản `admin` có mật khẩu riêng, không dùng `demo123` như các tài khoản demo khác (`staff`, `GE Demo`, nhà trường). Mã nguồn chỉ chứa giá trị băm PBKDF2-SHA256 có muối trong `src/admin-secret.js`, không thể đổi ngược ra mật khẩu, và mật khẩu không nằm ở bất kỳ file nào trong dự án. Người dựng lại dự án hỏi chủ dự án mật khẩu này, hoặc tự đặt mật khẩu của mình:

```bash
node scripts/set-admin-password.mjs --generate
```

Lệnh trên tạo mật khẩu mạnh, in ra một lần và ghi lại giá trị băm mới. Muốn dùng mật khẩu riêng thì đưa mật khẩu (từ 12 ký tự) làm tham số thay cho `--generate`. Xóa `src/admin-secret.js` thì admin quay về `demo123`. Đăng nhập admin cần mở trang bằng https hoặc localhost, vì trình duyệt chỉ cho tính băm ở các trang đó.
