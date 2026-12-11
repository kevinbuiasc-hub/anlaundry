# An Laundry - Booking form + Google Sheets

## Files
- `dat-lich/index.html`: customer-facing pickup and delivery booking form.
- `google-apps-script/Code.gs`: Google Apps Script endpoint. It creates the Google Sheet, appends booking rows, and emails new booking details.

## One-time Google setup
1. Sign in to the Google account that should own the booking spreadsheet.
2. Open [Google Apps Script](https://script.google.com/) and create a new project.
3. Copy the complete contents of `google-apps-script/Code.gs` into the Apps Script editor.
4. Run `setupAnLaundryBooking` once. Review and grant the requested Google Sheets and email permissions.
5. In the execution log, open the created Google Sheets URL. The sheet has these 10 columns, in order:
   - Ngày đặt
   - Họ tên khách hàng
   - Số điện thoại
   - Địa chỉ nhận đồ
   - Địa chỉ giao đồ
   - Ngày nhận đồ
   - Khung giờ nhận
   - Dịch vụ
   - Ghi chú
   - Trạng thái
6. Deploy > New deployment > Web app. Set **Execute as: Me** and **Who has access: Anyone**. Deploy and copy the Web app URL ending in `/exec`.
7. In `dat-lich/index.html`, replace `PASTE_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE` with that URL. Commit and publish the site.
8. Submit a test booking and confirm that a row appears in Sheets and the notification arrives at `kevinbuiasc@gmail.com`.

## Order status
New rows default to `Chưa nhận`. The status column's dropdown permits only:
- Chưa nhận
- Đã nhận
- Đã giao

No order code is generated.

## Important
The Apps Script web app is public so the website can submit bookings. The script runs under the deploying Google account, not the visitor's account. Keep the spreadsheet private; do not share it publicly. Review the Apps Script deployment access if the service setup changes.
