function doPost(e) {
  const scriptProperties = PropertiesService.getScriptProperties();
  const SPREADSHEET_ID = scriptProperties.getProperty('SPREADSHEET_ID');

  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getActiveSheet();
  const data = JSON.parse(e.postData.contents);
  const userMessage = data.events[0].message.text;
  const [category, content, amount] = userMessage.split(' ');

  // 重複チェック
  const rows = sheet.getDataRange().getValues();
  const isDuplicate = rows.some(row => row[1] === category && row[2] === content && row[3] == amount);

  if (isDuplicate) {
    return ContentService.createTextOutput(JSON.stringify({
      success: false,
      message: 'このデータは既に存在します。'
    }));
  }

  // データの追加
  const date = new Date();
  sheet.appendRow([date, category, content, amount]);
  return ContentService.createTextOutput(JSON.stringify({content: 'post ok'})).setMimeType(ContentService.MimeType.JSON);
}