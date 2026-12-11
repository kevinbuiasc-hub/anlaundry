/**
 * An Laundry - Booking form endpoint
 * Run setupAnLaundryBooking() once in the Apps Script editor.
 * Then deploy as Web app: Execute as Me; access Anyone.
 */
const CONFIG = {
  notificationEmail: "kevinbuiasc@gmail.com",
  spreadsheetTitle: "An Laundry - Đặt lịch giao nhận tận nơi",
  sheetName: "Đặt lịch",
  propertyKey: "AN_LAUNDRY_BOOKING_SPREADSHEET_ID"
};

const HEADERS = [
  "Ngày đặt", "Họ tên khách hàng", "Số điện thoại",
  "Địa chỉ nhận đồ", "Địa chỉ giao đồ", "Ngày nhận đồ",
  "Khung giờ nhận", "Dịch vụ", "Ghi chú", "Trạng thái"
];

function setupAnLaundryBooking() {
  const properties = PropertiesService.getScriptProperties();
  let spreadsheetId = properties.getProperty(CONFIG.propertyKey);
  let spreadsheet;

  if (spreadsheetId) {
    spreadsheet = SpreadsheetApp.openById(spreadsheetId);
  } else {
    spreadsheet = SpreadsheetApp.create(CONFIG.spreadsheetTitle);
    properties.setProperty(CONFIG.propertyKey, spreadsheet.getId());
  }

  let sheet = spreadsheet.getSheetByName(CONFIG.sheetName);
  if (!sheet) sheet = spreadsheet.insertSheet(CONFIG.sheetName);
  if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length)
      .setBackground("#033954").setFontColor("#FFFFFF").setFontWeight("bold");
    sheet.setColumnWidths(1, HEADERS.length, 165);
    sheet.setColumnWidth(4, 280);
    sheet.setColumnWidth(5, 280);
    sheet.setColumnWidth(9, 280);
  }

  const statusRule = SpreadsheetApp.newDataValidation()
    .requireValueInList(["Chưa nhận", "Đã nhận", "Đã giao"], true)
    .setAllowInvalid(false)
    .build();
  const statusRange = sheet.getRange(2, 10, Math.max(sheet.getMaxRows() - 1, 1), 1);
  statusRange.setDataValidation(statusRule);

  MailApp.sendEmail({
    to: CONFIG.notificationEmail,
    subject: "An Laundry - Kết nối hệ thống đặt lịch thành công",
    body: "Google Sheets đã được tạo/kết nối thành công. Link quản lý đơn hàng: " + spreadsheet.getUrl()
  });

  Logger.log("Google Sheets: " + spreadsheet.getUrl());
  return spreadsheet.getUrl();
}

function doPost(e) {
  try {
    const data = (e && e.parameter) ? e.parameter : {};
    if (data.website) return resultPage_(true, "OK");
    const required = ["customerName", "phone", "pickupAddress", "deliveryAddress", "pickupDate", "pickupTime", "service"];
    required.forEach(key => {
      if (!String(data[key] || "").trim()) throw new Error("Vui lòng điền đầy đủ các thông tin bắt buộc.");
    });

    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const spreadsheetId = PropertiesService.getScriptProperties().getProperty(CONFIG.propertyKey);
      if (!spreadsheetId) throw new Error("Hệ thống chưa được khởi tạo. Vui lòng liên hệ An Laundry.");
      const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(CONFIG.sheetName);
      const timestamp = new Date();
      const row = [
        timestamp,
        clean_(data.customerName, 100),
        clean_(data.phone, 20),
        clean_(data.pickupAddress, 500),
        clean_(data.deliveryAddress, 500),
        clean_(data.pickupDate, 20),
        clean_(data.pickupTime, 30),
        clean_(data.service, 100),
        clean_(data.note, 1000),
        "Chưa nhận"
      ];
      sheet.appendRow(row);
      sheet.getRange(sheet.getLastRow(), 1).setNumberFormat("dd/MM/yyyy HH:mm:ss");

      const emailBody = [
        "An Laundry vừa nhận được yêu cầu đặt lịch giao nhận tận nơi.",
        "",
        "Khách hàng: " + row[1],
        "Điện thoại: " + row[2],
        "Địa chỉ nhận đồ: " + row[3],
        "Địa chỉ giao đồ: " + row[4],
        "Ngày nhận: " + row[5],
        "Khung giờ: " + row[6],
        "Dịch vụ: " + row[7],
        "Ghi chú: " + row[8],
        "Trạng thái: Chưa nhận",
        "",
        "Mở Google Sheets để xem và cập nhật trạng thái."
      ].join("\n");
      MailApp.sendEmail({
        to: CONFIG.notificationEmail,
        subject: "【An Laundry】Có yêu cầu đặt lịch giao nhận mới",
        body: emailBody
      });
    } finally {
      lock.releaseLock();
    }
    return resultPage_(true, "Yêu cầu đã được ghi nhận.");
  } catch (error) {
    return resultPage_(false, error && error.message ? error.message : "Có lỗi xảy ra.");
  }
}

function clean_(value, maxLength) {
  const text = String(value || "").replace(/[<>]/g, "").trim().slice(0, maxLength);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function resultPage_(ok, message) {
  const payload = JSON.stringify({ type: "anlaundry-booking-result", ok: ok, message: message });
  return HtmlService.createHtmlOutput(
    '<!doctype html><html><head><meta charset="utf-8"></head><body><script>' +
    'window.top.postMessage(' + payload + ', "*");' +
    '</script></body></html>'
  ).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
