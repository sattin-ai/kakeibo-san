const LINE_REPLY_URL = 'https://api.line.me/v2/bot/message/reply';
const LINE_PUSH_URL = 'https://api.line.me/v2/bot/message/push';
const VALID_CATEGORIES = ['食費', '医療費', '交通費', '雑費', 'おこづかい', 'その他'];

function doPost(e) {
  const scriptProperties = PropertiesService.getScriptProperties();
  const SPREADSHEET_ID = scriptProperties.getProperty('SPREADSHEET_ID');
  const LINE_ACCESS_TOKEN = scriptProperties.getProperty('LINE_ACCESS_TOKEN');

  const data = JSON.parse(e.postData.contents);
  const event = data.events[0];
  const replyToken = event.replyToken;
  const userId = event.source.userId;
  const userMessage = event.message.text;

  // LINE_USER_IDを自動保存（初回のみ）
  if (!scriptProperties.getProperty('LINE_USER_ID')) {
    scriptProperties.setProperty('LINE_USER_ID', userId);
  }

  const parts = userMessage.split(' ');

  // フォーマットチェック
  if (parts.length !== 3) {
    replyToLine(replyToken, LINE_ACCESS_TOKEN, '形式が正しくありません。\n例: 食費 コンビニ 1000');
    return ContentService.createTextOutput('ok');
  }

  const [category, content, amountStr] = parts;
  const amount = parseInt(amountStr);

  // カテゴリーチェック
  if (!VALID_CATEGORIES.includes(category)) {
    replyToLine(replyToken, LINE_ACCESS_TOKEN,
      `カテゴリーが正しくありません。\n使えるカテゴリー:\n${VALID_CATEGORIES.join(', ')}`);
    return ContentService.createTextOutput('ok');
  }

  // 金額チェック
  if (isNaN(amount)) {
    replyToLine(replyToken, LINE_ACCESS_TOKEN, '金額は数字で入力してください。\n例: 食費 コンビニ 1000');
    return ContentService.createTextOutput('ok');
  }

  // 月別シートに記録
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheetName = getMonthSheetName();
  const sheet = getOrCreateSheet(ss, sheetName);

  // 重複チェック（同じカテゴリー・内容・金額が1分以内に登録済みか）
  const rows = sheet.getDataRange().getValues();
  const now = new Date();
  const isDuplicate = rows.some(row =>
    row[1] === category && row[2] === content && row[3] == amount &&
    Math.abs(new Date(row[0]) - now) < 60000
  );

  if (isDuplicate) {
    replyToLine(replyToken, LINE_ACCESS_TOKEN, 'このデータは既に登録されています。');
    return ContentService.createTextOutput('ok');
  }

  sheet.appendRow([now, category, content, amount]);
  replyToLine(replyToken, LINE_ACCESS_TOKEN,
    `✅ 記録しました！\n${category} / ${content} / ${amount.toLocaleString()}円`);

  return ContentService.createTextOutput('ok');
}

// 月別シート名を返す（例：2026年3月）
function getMonthSheetName() {
  const now = new Date();
  return `${now.getFullYear()}年${now.getMonth() + 1}月`;
}

// シートがなければ新規作成してヘッダーを追加
function getOrCreateSheet(ss, sheetName) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(['日付', 'カテゴリー', '内容', '金額']);
    sheet.getRange(1, 1, 1, 4).setFontWeight('bold');
  }
  return sheet;
}

// 週次レポートをLINEに送信（毎週日曜8時に自動実行）
function sendWeeklyReport() {
  const scriptProperties = PropertiesService.getScriptProperties();
  const SPREADSHEET_ID = scriptProperties.getProperty('SPREADSHEET_ID');
  const LINE_ACCESS_TOKEN = scriptProperties.getProperty('LINE_ACCESS_TOKEN');
  const LINE_USER_ID = scriptProperties.getProperty('LINE_USER_ID');

  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheetName = getMonthSheetName();
  const sheet = ss.getSheetByName(sheetName);

  const now = new Date();
  const monthName = `${now.getMonth() + 1}月`;

  if (!sheet) {
    pushToLine(LINE_ACCESS_TOKEN, LINE_USER_ID, `【${monthName}の合計】\nまだデータがありません。`);
    return;
  }

  const rows = sheet.getDataRange().getValues();
  const dataRows = rows.slice(1); // ヘッダーを除く

  if (dataRows.length === 0) {
    pushToLine(LINE_ACCESS_TOKEN, LINE_USER_ID, `【${monthName}の合計】\nまだデータがありません。`);
    return;
  }

  // カテゴリーごとに集計
  const totals = {};
  let grandTotal = 0;
  dataRows.forEach(row => {
    const category = row[1];
    const amount = parseInt(row[3]);
    if (!isNaN(amount)) {
      totals[category] = (totals[category] || 0) + amount;
      grandTotal += amount;
    }
  });

  let message = `【${monthName}の合計】\n`;
  for (const [cat, total] of Object.entries(totals)) {
    message += `${cat}　${total.toLocaleString()}円\n`;
  }
  message += `──────────\n合計　${grandTotal.toLocaleString()}円`;

  pushToLine(LINE_ACCESS_TOKEN, LINE_USER_ID, message);
}

// LINEに返信
function replyToLine(replyToken, token, message) {
  UrlFetchApp.fetch(LINE_REPLY_URL, {
    method: 'post',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    payload: JSON.stringify({
      replyToken: replyToken,
      messages: [{ type: 'text', text: message }]
    })
  });
}

// LINEにプッシュ通知
function pushToLine(token, userId, message) {
  UrlFetchApp.fetch(LINE_PUSH_URL, {
    method: 'post',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    payload: JSON.stringify({
      to: userId,
      messages: [{ type: 'text', text: message }]
    })
  });
}
