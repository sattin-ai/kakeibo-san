# 家計簿システム

## 目的
LINE Messaging APIとGoogle Apps Script (GAS)を連携させた家計簿システムを作成すること。

## 構成
1. LINEで「カテゴリー 内容 金額」を送信（例：食費 コンビニ 1000）
2. GASがそのメッセージを受け取り、月別シートに「日付・カテゴリー・内容・金額」を追記する。
3. 記録後、LINEに「✅ 記録しました！」と返信する。
4. 毎週日曜の朝8時に、その月のカテゴリー別合計をLINEに自動送信する。
5. GitHubでコードを公開するため、機密情報は直接書かず、GASの「スクリプトプロパティ」を使用する。

## 仕様
- プログラミング言語: Google Apps Script (JavaScript)
- 受付カテゴリー: 食費, 医療費, 交通費, 雑費, おこづかい, その他
  (これ以外はエラーメッセージを返す)
- スプレッドシートは月ごとにシートを分けて管理（例：2026年3月）
- 翌月になると自動的に新しいシートに記録される

## 週次レポート
- 毎週日曜 朝8時に自動送信
- その月のカテゴリー別合計と総合計を通知

## セキュリティ
- LINE_ACCESS_TOKEN
- LINE_CHANNEL_SECRET
- SPREADSHEET_ID
- LINE_USER_ID（初回メッセージ送信時に自動保存）
- これらは PropertiesService.getScriptProperties().getProperty() で取得する。
