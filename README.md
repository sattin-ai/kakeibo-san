# 家計簿システム

## 目的
LINE Messaging APIとGoogle Apps Script (GAS)を連携させた家計簿システムを作成すること。

## 構成
1. LINEで「カテゴリー 内容 金額」を送信（例：食費 コンビニ 1000）
2. GASがそのメッセージを受け取り、スプレッドシートの最終行に「日付・カテゴリー・内容・金額」を追記する。
3. GitHubでコードを公開するため、機密情報は直接書かず、GASの「スクリプトプロパティ」を使用する。

## 仕様
- プログラミング言語: Google Apps Script (JavaScript)
- 受付カテゴリー: 食費, 医療費, 交通費, 雑費, おこづかい, その他
  (これ以外はエラーメッセージを返す)

## セキュリティ
- LINE_ACCESS_TOKEN
- LINE_CHANNEL_SECRET
- SPREADSHEET_ID
- これらは PropertiesService.getScriptProperties().getProperty() で取得する。