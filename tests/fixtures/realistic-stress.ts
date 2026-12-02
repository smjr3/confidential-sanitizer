// Written after the 2026-12-02 name rules, to attack them: every line here names nobody,
// so any candidate is a false positive. Fictional and generic business text only.
export const falsePositiveStress: string[] = [
  // hiragana before さん/くん/ちゃん
  `資料がたくさんあるので、ちゃんと確認してください。たくさんのご応募ありがとうございます。`,
  `みなさん、おつかれさまです。おじさんもおばあちゃんも元気です。`,
  `ここでさん付けは不要です。あかちゃんが生まれた同僚にお祝いを送ります。`,
  // speaker-like lines
  `日時：12月4日\n場所：第2会議室\n議題：来期予算\n結論：継続審議`,
  `千葉：3件\n福岡：2件\n上野：1件\n松本：0件`,
  `【議事録】【決定事項】【宿題】【参考】`,
  `営業：売上は前年比105%。\n開発：リリースは予定通り。\n総務：年末調整の書類を回収中。`,
  // lists
  `参加：営業部、開発部、総務部`,
  `CC: 総務, 経理, 人事`,
  `出席者：全員（欠席なし）`,
  `本日、明日、明後日の3日間で対応します。`,
  `東京、大阪、名古屋、福岡の4拠点で実施。`,
  // chat and schedules
  `[10:00] 開会：社長挨拶\n[10:15] 報告：各部門\n[12:00] 昼休憩`,
  `受付　9:00\n開始　9:30\n終了　17:00`,
  `Start  10:00\nLunch  12:00`,
  `@here 本日のリリースは18時からです。@channel 確認お願いします。`,
  // titles and spaced words
  `部長 会議 資料（案）を共有します。`,
  `課長 承認 済み`,
  `専門医師と産業医師に相談しました。顧問弁護士の見解を待ちます。`,
  `大学教授の講演会を開催。担任の先生にも案内します。`,
  // tables
  `タスク,担当,期限\n資料作成,営業部,12/1\n見積確認,未定,12/3\nレビュー,全員,12/5`,
  `項目\t内容\t備考\n予算\t300万円\tなし\n期間\t3か月\t-`,
  // readings in parentheses
  `担当者（リーダー）と、新しいメンバー（エンジニア）`,
  // English
  `Please see the Project Plan and Meeting Notes attached. Best Regards.`,
  `Tokyo Office and Osaka Branch will close at 6 PM.`,
  // configuration
  `LOG_LEVEL=debug\nAPP_NAME=sample\nDB_HOST_NAME=localhost`,
  // place names that are surnames
  `羽田空港から成田空港へ移動し、三島駅で乗り換えます。日高山脈の写真です。`,
  `国分寺駅の近くの本郷三丁目で打ち合わせ。神田の書店に寄りました。`,
  `坂を上ったところに畑があり、泉のそばに柳の木があります。`,
  `星の数ほどある選択肢から選びます。岸に着いたら連絡します。`,
  // organizations
  `株式会社とは何か、合同会社との違いを説明します。`,
  `株式会社データの扱いについての一般論です。`,
  `システム導入プロジェクトの進め方を説明します。データ移行プロジェクトは来年度です。`,
  `受注システム（新規）の要件定義と、基幹システム（現行）の保守。`,
];
