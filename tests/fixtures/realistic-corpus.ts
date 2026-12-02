// Fictional business documents shaped like real ones (minutes, e-mail, reports, chat logs).
// Written before measuring and not tuned against the rules. Every company, person, address,
// number and credential is invented; do not add real client data.
// ⟦CATEGORY:text⟧ marks a span that must be masked. ⟦MAYBE:text⟧ marks a span that may or may
// not be masked depending on policy (ticket numbers, product versions); it is neither a miss
// nor a false positive.

export interface RealisticDoc { kind: string; title: string; text: string }

export const realisticCorpus: RealisticDoc[] = [
  {
    kind: '議事録', title: '定例会議の議事録',
    text: `【議事録】⟦PROJECT:ミネルヴァ⟧導入プロジェクト 第5回定例
日時：2026年11月20日（金）14:00〜15:30
場所：本社 7F 第2会議室 ／ Teams併用
出席者：
　⟦ORG:株式会社サンプル商事⟧ ⟦PERSON:鈴木 一郎⟧、⟦PERSON:小野寺 美香⟧
　⟦ORG:北斗電子工業⟧ ⟦PERSON:榊原⟧、⟦PERSON:真壁⟧（敬称略）
　当社 ⟦PERSON:高橋⟧（PM）、⟦PERSON:中村⟧、⟦PERSON:東海林⟧
欠席：⟦PERSON:田中⟧部長

1. 前回議事録の確認
　・異議なし。
2. 進捗報告（⟦PERSON:中村⟧）
　・⟦SYSTEM:HANAMIZUKI⟧（販売管理）とのデータ連携は結合テスト中。
　・検証環境 ⟦HOST:stg-app01.sample.internal⟧（⟦IP:10.20.3.15⟧）で性能試験を実施。
3. 課題
　・⟦PERSON:榊原⟧様より、帳票の文字化けについて指摘あり。⟦MAYBE:#1234⟧で管理。
　・⟦PERSON:鈴木⟧様：移行判定は12月第2週を希望。
4. 次回
　・12月4日 同時刻。会場は⟦ORG:北斗電子工業⟧様 ⟦FACILITY:川崎事業所⟧。
以上（記録：⟦PERSON:東海林⟧）`,
  },
  {
    kind: '社外メール', title: '取引先への見積送付メール',
    text: `⟦ORG:株式会社サンプル商事⟧
購買部　⟦PERSON:鈴木⟧様

いつも大変お世話になっております。
⟦ORG:ミライ精工株式会社⟧営業部の⟦PERSON:片桐⟧でございます。

先日はお忙しいところお時間をいただき、誠にありがとうございました。
お打ち合わせでご依頼いただいた「⟦PRODUCT:スマートロガー⟧ ⟦MAYBE:SL-300⟧」のお見積書を添付にてお送りいたします。
ご不明な点がございましたら、弊社⟦PERSON:佐伯⟧（技術担当）までお問い合わせください。

何卒よろしくお願い申し上げます。

――――――――――――――――
⟦ORG:ミライ精工株式会社⟧
営業部 第一営業課　⟦PERSON:片桐 健太⟧
〒⟦POSTAL:220-0012⟧ ⟦LOCATION:神奈川県横浜市西区みなとみらい２－３－５⟧
TEL：⟦PHONE:045-123-4567⟧　携帯：⟦PHONE:090-1234-5678⟧
Mail：⟦EMAIL:k.katagiri@mirai-seiko.example.jp⟧
⟦URL:https://www.mirai-seiko.example.jp/⟧
――――――――――――――――`,
  },
  {
    kind: '社外メール', title: '返信と引用付きのメール',
    text: `From: ⟦PERSON:鈴木 一郎⟧ <⟦EMAIL:ichiro.suzuki@sample-shoji.example.co.jp⟧>
To: ⟦PERSON:片桐 健太⟧ <⟦EMAIL:k.katagiri@mirai-seiko.example.jp⟧>
Cc: ⟦PERSON:小野寺 美香⟧ <⟦EMAIL:m.onodera@sample-shoji.example.co.jp⟧>
Subject: RE: お見積書送付の件

⟦PERSON:片桐⟧様

お世話になっております。⟦PERSON:鈴木⟧です。
お見積りありがとうございます。社内で確認のうえ、来週中にご連絡します。
なお、納品先は弊社 ⟦FACILITY:厚木物流センター⟧（⟦LOCATION:厚木市森の里青山5-1⟧）でお願いします。

---
⟦ORG:株式会社サンプル商事⟧ ⟦PERSON:鈴木 一郎⟧`,
  },
  {
    kind: '社内メール', title: '人事異動の連絡',
    text: `各位

人事部の⟦PERSON:早瀬⟧です。
12月1日付で以下の人事異動がありますのでお知らせします。

・⟦PERSON:三島 隆之⟧（営業本部 第二営業部 → ⟦FACILITY:福岡支店⟧ 支店長）
・⟦PERSON:大河内 さやか⟧（経営企画室 → 人事部）
・⟦PERSON:岡部⟧ 課長（情報システム部）は退職されます。

引き継ぎ先は⟦PERSON:宮下⟧さんです。
社員番号 ⟦OTHER:E20419⟧ の⟦PERSON:岡部⟧さんのアカウントは12/1に停止します。
不明点は内線⟦MAYBE:4512⟧まで。`,
  },
  {
    kind: '報告書', title: '障害報告書',
    text: `障害報告書（第一報）

1. 概要
2026年11月18日 9:12頃、受注システム「⟦SYSTEM:ORCA⟧」で注文データが登録できない障害が発生した。
影響範囲は⟦FACILITY:大阪支店⟧および⟦FACILITY:名古屋営業所⟧の受注業務。

2. 原因
DBサーバ ⟦HOST:db-prod-02⟧（⟦IP:192.168.40.12⟧）のディスク容量が枯渇したため。
監視アラートは ⟦EMAIL:ops-alert@corp.example.com⟧ 宛に送信されていたが、担当の⟦PERSON:西園寺⟧が休暇中で確認が遅れた。

3. 対応
⟦PERSON:村井⟧主任がログを退避し、10:40に復旧。
復旧手順は社内Wiki（⟦URL:https://wiki.corp.example.com/ops/orca-recovery⟧）に記載。

4. 再発防止
アラートの通知先に⟦PERSON:村井⟧、⟦PERSON:西園寺⟧の両名を追加する。

報告者：情報システム部 ⟦PERSON:村井 聡⟧`,
  },
  {
    kind: 'チャット', title: 'チームチャットのログ',
    text: `[9:02] ⟦PERSON:tanaka⟧: おはようございます！今日ちょっと遅れます🙏
[9:05] ⟦PERSON:佐藤 美咲⟧: 了解です〜
[9:31] ⟦PERSON:佐藤 美咲⟧: @⟦PERSON:高橋⟧ さん ⟦ORG:サンプル商事⟧さんの件、資料どこでしたっけ
[9:33] ⟦PERSON:高橋 亮⟧: 共有フォルダの ⟦MAYBE:\\\\fs01\\sales\\2026⟧ に置いてます
[9:34] ⟦PERSON:高橋 亮⟧: あと⟦PERSON:鈴木⟧さんに電話したら折り返しほしいって。⟦PHONE:03-5555-0123⟧
[9:40] ⟦PERSON:佐藤 美咲⟧: 了解！⟦PERSON:けんた⟧くんにも共有しときます
[10:15] ⟦PERSON:tanaka⟧: 着きました。検証用アカウントは user: ⟦OTHER:test_admin⟧ / pass: ⟦OTHER:Hanami#2026⟧ でログインできます
[10:16] ⟦PERSON:高橋 亮⟧: チャットにパスワード貼らないで〜😅`,
  },
  {
    kind: '報告書', title: '営業日報',
    text: `営業日報　2026/11/25　⟦PERSON:片桐⟧

■訪問先
・⟦ORG:有限会社まるやま酒店⟧（⟦PERSON:丸山⟧社長）：年末商戦向けの追加発注を打診。好感触。
・⟦ORG:ひかり歯科クリニック⟧：院長の⟦PERSON:柏木⟧先生に新機種をデモ。来月再訪。
・⟦ORG:グリーンファーム⟧様：担当が⟦PERSON:森⟧さんから⟦PERSON:長谷部⟧さんに交代。

■所感
競合の⟦ORG:トーヨー計器⟧が値下げ攻勢をかけている。
⟦ORG:まるやま酒店⟧さんは価格より保守対応を重視。

■明日の予定
10時 ⟦ORG:北斗電子工業⟧（⟦FACILITY:川崎事業所⟧）、15時 社内会議`,
  },
  {
    kind: '契約・申込', title: '申込書の転記',
    text: `お申込内容
お名前：⟦PERSON:如月 遥⟧（⟦PERSON:キサラギ ハルカ⟧）
生年月日：⟦OTHER:1988年4月12日⟧
ご住所：〒⟦POSTAL:150-0001⟧ ⟦LOCATION:東京都渋谷区神宮前６丁目１２番８号⟧ ⟦FACILITY:ハーモニー神宮前⟧ 502
電話番号：⟦PHONE:080-9876-5432⟧
メール：⟦EMAIL:haruka.k@example.ne.jp⟧
お支払い：クレジットカード ⟦CREDIT_CARD:4111 1111 1111 1111⟧
振込先：⟦ORG:みずなみ銀行⟧ ⟦FACILITY:渋谷支店⟧ 普通 ⟦OTHER:7654321⟧
勤務先：⟦ORG:株式会社オーロラデザイン⟧`,
  },
  {
    kind: '議事録', title: '社内打ち合わせメモ(箇条書き)',
    text: `11/27 打ち合わせメモ
参加：⟦PERSON:高橋⟧、⟦PERSON:中村⟧、⟦PERSON:東海林⟧、⟦PERSON:佐藤⟧（美）
- ⟦ORG:サンプル商事⟧向け提案、価格は⟦PERSON:田中⟧部長判断待ち
- ⟦PERSON:東海林⟧さん→⟦ORG:北斗⟧の⟦PERSON:真壁⟧さんに仕様確認
- ⟦PROJECT:ミネルヴァ⟧の本番切替は1/10予定。⟦SYSTEM:HANAMIZUKI⟧側の改修が間に合うか要確認
- 次回は12/4（⟦PERSON:中村⟧さん欠席）`,
  },
  {
    kind: '社外メール', title: '英語混じりの海外取引先メール',
    text: `Dear Mr. ⟦PERSON:Johnson⟧,

Thank you for your email. Ms. ⟦PERSON:Tanaka⟧ from our Tokyo office will join the call.
Please find the NDA between ⟦ORG:Northwind Traders Inc.⟧ and ⟦ORG:Sample Shoji Co., Ltd.⟧ attached.

Best regards,
⟦PERSON:Ichiro Suzuki⟧
⟦ORG:Sample Shoji Co., Ltd.⟧
⟦EMAIL:ichiro.suzuki@sample-shoji.example.co.jp⟧`,
  },
  {
    kind: '署名・名刺', title: '署名のいろいろな書き方',
    text: `--
⟦ORG:合同会社ルミナス⟧
代表社員 ⟦PERSON:久我 正臣⟧（⟦PERSON:Masaomi Kuga⟧）
TEL ⟦PHONE:03(6789)1234⟧ / FAX ⟦PHONE:03-6789-1235⟧
⟦EMAIL:kuga@luminous.example.com⟧

━━━━━━━━━━━━━━━━━━
⟦ORG:Ｓａｍｐｌｅ Ｓｈｏｊｉ株式会社⟧ 情報システム部
部長　⟦PERSON:五十嵐 透⟧
ＴＥＬ：⟦PHONE:０３－１１１１－２２２２⟧（内線：⟦MAYBE:３０１⟧）
Ｍａｉｌ：⟦EMAIL:ｔ．ｉｇａｒａｓｈｉ＠ｓａｍｐｌｅ．ｅｘａｍｐｌｅ．ｃｏｍ⟧
━━━━━━━━━━━━━━━━━━

⟦PERSON:Hiroshi Nakamura⟧ | Senior Engineer
⟦ORG:Bluebird Systems K.K.⟧
Mobile: ⟦PHONE:+81-90-2222-3333⟧`,
  },
  {
    kind: '対応記録', title: 'コールセンターの対応記録',
    text: `受付日時：2026/11/26 13:45
顧客名：⟦PERSON:ﾀｶﾊｼ ﾐﾂｺ⟧ 様
会員番号：⟦OTHER:M-00482913⟧
連絡先：⟦PHONE:09011112222⟧
住所：⟦LOCATION:埼玉県さいたま市浦和区高砂三丁目15番1号⟧
内容：先月購入した炊飯器の不具合。⟦PERSON:高橋⟧様のご主人がお電話口。
対応：交換で合意。配送は⟦ORG:ヤマビコ運輸⟧に手配済み（伝票番号 ⟦MAYBE:4417-2290-8813⟧）。
担当：⟦PERSON:小松⟧（SV確認：⟦PERSON:平山⟧）`,
  },
  {
    kind: '請求・見積', title: '請求書の本文',
    text: `請求書
⟦ORG:株式会社みらいフードサービス⟧　御中
請求番号：INV-2026-1123
登録番号：⟦CORPORATE_ID:T6012345678901⟧
件名：11月分 システム保守費用
金額：￥330,000（税込）
お支払期限：2026年12月31日
お振込先：⟦ORG:さくら信用金庫⟧ ⟦FACILITY:本店営業部⟧ 普通預金 口座番号 ⟦OTHER:0012345⟧ 口座名義 ⟦OTHER:カ）ブルーバードシステムズ⟧
発行元：⟦ORG:ブルーバードシステムズ株式会社⟧ 経理部 ⟦PERSON:浜崎⟧`,
  },
  {
    kind: '契約書', title: '業務委託契約書の前文と署名欄',
    text: `業務委託契約書

⟦ORG:株式会社サンプル商事⟧（以下「甲」という。）と⟦ORG:ブルーバードシステムズ株式会社⟧（以下「乙」という。）は、甲の基幹システム（⟦SYSTEM:HANAMIZUKI⟧）の保守業務の委託に関し、次のとおり契約を締結する。

第1条（目的）甲は乙に対し、別紙に定める業務を委託し、乙はこれを受託する。

甲：⟦LOCATION:東京都千代田区内神田二丁目4番6号⟧
　　⟦ORG:株式会社サンプル商事⟧
　　代表取締役社長　⟦PERSON:鈴木 正⟧
乙：⟦LOCATION:大阪府大阪市中央区本町1-8-12⟧
　　⟦ORG:ブルーバードシステムズ株式会社⟧
　　代表取締役　⟦PERSON:藤堂 和彦⟧`,
  },
  {
    kind: '面談記録', title: '1on1の面談メモ',
    text: `1on1メモ（11/28）⟦PERSON:大樹⟧さん × ⟦PERSON:桐島⟧
・最近は⟦PROJECT:ミネルヴァ⟧の移行作業が中心。残業が月40hを超えている。
・⟦PERSON:佐々木⟧さんとの役割分担が曖昧で、⟦PERSON:大樹⟧さんに負荷が集中。
・本人の希望：来期は⟦FACILITY:札幌オフィス⟧へ異動したい（家族の事情）。
・⟦PERSON:桐島⟧からは、まず⟦PERSON:佐々木⟧さん・⟦PERSON:野々村⟧さんと3人で分担を見直すよう提案。`,
  },
  {
    kind: 'チャット', title: 'メンションと英字表記の多いチャット',
    text: `#proj-minerva
⟦PERSON:Taro Yamada⟧  10:02
@⟦PERSON:Kenji Ito⟧ 本番DBの接続先変わりました。⟦HOST:minerva-db.prod.corp⟧ です
⟦PERSON:Kenji Ito⟧  10:05
ありがとうございます！⟦PERSON:yamada⟧さん、踏み台は今まで通り ⟦IP:203.0.113.25⟧ ですか？
⟦PERSON:Taro Yamada⟧  10:06
そうです。鍵は⟦PERSON:伊藤⟧さんに渡したものを使ってください
⟦PERSON:Hanako Sato⟧  10:30
⟦ORG:サンプル商事⟧の⟦PERSON:小野寺⟧さんから仕様変更の依頼来てます。スレ立てますね`,
  },
  {
    kind: '手順書', title: 'サーバ構築手順と設定ファイル',
    text: `## 接続手順
1. ssh ⟦OTHER:deploy⟧@⟦HOST:app-web01.corp⟧ でログイン
2. 管理画面 ⟦URL:https://admin.minerva.example.com/login⟧ に ID ⟦OTHER:admin⟧ でログイン
3. IPv6 環境では ⟦IP:2001:db8:10::25⟧ を使用

## .env
DB_HOST=⟦IP:10.0.5.21⟧
DB_USER=⟦OTHER:minerva_app⟧
DB_PASSWORD=⟦OTHER:p4ssW0rd-minerva⟧
DATABASE_URL=⟦URL:postgres://minerva_app:p4ssW0rd-minerva@10.0.5.21:5432/minerva⟧
AWS_ACCESS_KEY_ID=⟦OTHER:AKIAZ7EXAMPLE2QWERTY⟧
SLACK_TOKEN=⟦OTHER:xoxb-1234567890-abcdefghij⟧`,
  },
  {
    kind: '表・CSV', title: '名簿のCSV',
    text: `氏名,所属,メール,電話
⟦PERSON:青木 陽介⟧,営業部,⟦EMAIL:y.aoki@example.co.jp⟧,⟦PHONE:03-1234-0001⟧
⟦PERSON:乙部 千尋⟧,開発部,⟦EMAIL:c.otobe@example.co.jp⟧,⟦PHONE:03-1234-0002⟧
⟦PERSON:鷲尾 匠⟧,開発部,⟦EMAIL:t.washio@example.co.jp⟧,⟦PHONE:03-1234-0003⟧
⟦PERSON:林 ゆかり⟧,総務部,⟦EMAIL:y.hayashi@example.co.jp⟧,⟦PHONE:03-1234-0004⟧`,
  },
  {
    kind: '表・CSV', title: 'タブ区切りの顧客一覧',
    text: `顧客名	担当	住所
⟦ORG:株式会社つばさ製作所⟧	⟦PERSON:原⟧	⟦LOCATION:愛知県豊田市元町2-17⟧
⟦ORG:まほろば観光㈱⟧	⟦PERSON:真鍋⟧	⟦LOCATION:奈良県奈良市三条町５０６⟧
⟦ORG:Ｍ＆Ｋトレーディング⟧	⟦PERSON:吉井⟧	⟦LOCATION:福岡市博多区博多駅前3-4-1⟧`,
  },
  {
    kind: '議事録', title: '発言者つきの議事録',
    text: `■議事
⟦PERSON:鈴木⟧：移行は年明けでよいか。
⟦PERSON:片桐⟧：はい。データ移行のリハーサルを12/15に実施します。
【⟦PERSON:小野寺⟧】帳票の確認は誰が？
⟦PERSON:片桐⟧）弊社の⟦PERSON:佐伯⟧が担当します。
⟦PERSON:高橋⟧（PM）：では12/15のリハーサル結果を見て最終判断としましょう。
＜決定事項＞ 本番移行は1/10、判定会議は1/6（⟦PERSON:鈴木⟧様・⟦PERSON:高橋⟧出席）`,
  },
  {
    kind: '人事書類', title: '入社手続きの書類',
    text: `入社手続き書類チェックリスト（⟦PERSON:新庄 舞⟧）
・個人番号（マイナンバー）：⟦MYNUMBER:1234 5678 9018⟧
・基礎年金番号：⟦OTHER:1234-567890⟧
・運転免許証番号：⟦OTHER:301234567890⟧
・緊急連絡先：⟦PERSON:新庄 誠⟧（父）⟦PHONE:0466-22-3344⟧
・前職：⟦ORG:株式会社つばさ製作所⟧
・通勤経路：⟦MAYBE:藤沢駅⟧〜⟦MAYBE:品川駅⟧`,
  },
  {
    kind: '報告書', title: '出張報告書',
    text: `出張報告書
出張者：⟦PERSON:三島 隆之⟧、⟦PERSON:片桐 健太⟧
期間：2026年11月10日〜11日
訪問先：⟦ORG:株式会社つばさ製作所⟧ ⟦FACILITY:豊田第二工場⟧
宿泊：⟦FACILITY:ホテルグランヴェール豊田⟧
面談者：生産技術部 ⟦PERSON:原⟧部長、⟦PERSON:乙部⟧係長
内容：ライン増設に伴う⟦PRODUCT:スマートロガー⟧の追加導入（30台）を提案。
⟦PERSON:原⟧部長より、⟦ORG:トーヨー計器⟧製との比較資料を求められた。`,
  },
  {
    kind: '社内メール', title: '旧字体と敬称の揺れ',
    text: `⟦PERSON:髙橋⟧さん、⟦PERSON:山﨑⟧さん

お疲れさまです。⟦PERSON:渡邊⟧です。
⟦ORG:北斗電子工業⟧の⟦PERSON:榊原⟧さまから、検収書の再発行依頼がありました。
宛名を「⟦ORG:北斗電子工業株式会社⟧ 御中」に直して、⟦PERSON:真壁⟧殿宛てで送付してください。
⟦PERSON:よしこ⟧さん（経理）にも共有済みです。`,
  },
  {
    kind: '体制表', title: 'プロジェクト体制表(ラベル付き)',
    text: `プロジェクト体制
責任者：⟦PERSON:山田 太郎⟧（営業本部）
　メール：⟦EMAIL:taro.yamada@example.co.jp⟧ / 携帯：⟦PHONE:090-1234-5678⟧
副責任者：⟦PERSON:佐藤 花子⟧（企画部）
取引先：⟦ORG:株式会社サンプル商事⟧ ⟦PERSON:鈴木 一郎⟧ 様
　住所：⟦LOCATION:東京都千代田区丸の内1-2-3⟧ ⟦FACILITY:サンプルビル⟧5階
委託先：⟦ORG:ブルーバードシステムズ株式会社⟧ ⟦PERSON:藤堂⟧様`,
  },
];

// Realistic text that names nobody; every candidate here is a false positive.
export const realisticNegative: string[] = [
  `お疲れ様です。明日の朝会は10時からに変更になりました。資料は前日までに共有フォルダへ置いてください。`,
  `本日の議題：1. 前回の振り返り 2. 来期の予算方針 3. その他`,
  `お問い合わせいただいた件、担当部署に確認のうえ折り返しご連絡いたします。`,
  `システムの更新に伴い、11月30日（日）2:00〜6:00はサービスを停止します。`,
  `営業部と開発部の合同会議を開催します。各部長は出席をお願いします。`,
  `先方からの回答待ちです。来週中には結論が出る見込みです。`,
  `新しい受付フローについて、現場の意見を聞きながら改善していきます。`,
  `会議室の予約は総務までお願いします。駐車場は台数に限りがあります。`,
  `本件、上長の承認が下りましたので進めてください。`,
  `取引先との打ち合わせで、価格改定の背景を丁寧に説明しました。`,
  `皆さんの協力のおかげで、目標を達成できました。ありがとうございました。`,
  `添付の資料をご確認のうえ、ご意見があれば今週中にお知らせください。`,
  `原因は設定ファイルの記述ミスでした。原価の見直しも並行して進めます。`,
  `東口の改札を出て右手、徒歩3分です。南側の入口からお入りください。`,
  `森の中のキャンプ場で研修を行います。林道は狭いので注意してください。`,
  `千葉駅と上野駅の間で人身事故があり、到着が遅れます。`,
  `石川県と福井県の出張は来月にまとめて行います。`,
  `資金繰りの見通しについて、財務担当から説明がありました。`,
  `価格表 Ver.3.2 を更新しました。型番 AB-1200 は販売終了です。`,
  `ご担当者様各位　年末年始の営業日についてのご案内`,
  `会議の結果、見積金額は据え置きとし、納期を2週間延長することになりました。`,
  `経理部より：12月の締め日は25日です。領収書の原本を提出してください。`,
  `新任の部長と課長を紹介します。詳細は社内報をご覧ください。`,
  `サーバの再起動は夜間に行います。影響がある場合は連絡します。`,
  `お客様の声をもとに、問い合わせ窓口の受付時間を延長しました。`,
  `中田島砂丘の写真を広報資料に使いたいと相談がありました。`,
  `受付で本日担当の方にお渡しください。`,
];
