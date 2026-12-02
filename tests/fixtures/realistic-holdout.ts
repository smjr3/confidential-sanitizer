// Fictional documents written before the 2026-12-02 rule fixes and never used to tune them.
// They check that fixes generalize beyond realistic-corpus.ts. Same marking rules as there.
import type { RealisticDoc } from './realistic-corpus';

export const realisticHoldout: RealisticDoc[] = [
  {
    kind: '議事録', title: '品質会議の議事録',
    text: `品質改善会議 議事録
日時：2026年10月7日（水）10:00〜11:00
出席：⟦PERSON:羽田⟧、⟦PERSON:三浦⟧、⟦PERSON:国分⟧、⟦PERSON:滝本⟧（記）
オブザーバー：⟦ORG:株式会社エムズラボ⟧ ⟦PERSON:八木 涼子⟧ 様

⟦PERSON:羽田⟧：先月の不良率は0.8%で目標未達。
⟦PERSON:国分⟧：⟦FACILITY:郡山工場⟧の検査工程で見逃しが多い。
⟦PERSON:八木⟧様：外観検査の自動化をご提案したい。
決定：⟦PERSON:滝本⟧が⟦ORG:エムズラボ⟧と次回までに見積を調整する。`,
  },
  {
    kind: '社外メール', title: '問い合わせへの返信',
    text: `⟦ORG:株式会社あおぞら住建⟧
総務部 ⟦PERSON:福永⟧様

平素より格別のご高配を賜り、厚く御礼申し上げます。
⟦ORG:テクノブリッジ株式会社⟧ カスタマーサポートの⟦PERSON:日高⟧と申します。
お問い合わせいただいたログイン不具合の件、⟦SYSTEM:BridgeDesk⟧側の設定を修正いたしました。
引き続きご不明点があれば、下記までご連絡ください。

⟦ORG:テクノブリッジ株式会社⟧　⟦PERSON:日高 光⟧
TEL ⟦PHONE:052-987-6543⟧ ／ ⟦EMAIL:support@technobridge.example.jp⟧`,
  },
  {
    kind: 'チャット', title: 'サポートチャット',
    text: `[14:01] ⟦PERSON:matsuda⟧: ⟦ORG:あおぞら住建⟧さんからまた電話ありました
[14:02] ⟦PERSON:日高 光⟧: どなたからですか？
[14:02] ⟦PERSON:matsuda⟧: ⟦PERSON:福永⟧さんです。折り返しは ⟦PHONE:080-3333-4444⟧ に、とのこと
[14:05] ⟦PERSON:日高 光⟧: ⟦PERSON:りょう⟧さん、検証環境のログ見られますか？ ⟦HOST:srv-bd-test.example.local⟧ です
[14:07] ⟦PERSON:Ryo Kanda⟧: 見ます！ログインは id: ⟦OTHER:bd_support⟧ / pw: ⟦OTHER:Tb!2026-sup⟧ で合ってますか`,
  },
  {
    kind: '報告書', title: '月次報告書',
    text: `月次業務報告（2026年10月）
報告者：開発二課 ⟦PERSON:国分 拓海⟧

1. 実績
・⟦PROJECT:アトラス⟧開発プロジェクト：設計レビュー完了。
・⟦ORG:ひまわり信用組合⟧向け保守：問い合わせ12件、すべて完了。
2. 課題
・⟦PERSON:滝本⟧さんの産休に伴い、⟦PERSON:羽田⟧さんへ担当替え。
・外注先⟦ORG:ネオソリューション⟧の要員が11月に1名減。`,
  },
  {
    kind: '表・CSV', title: '参加者名簿のCSV',
    text: `No,氏名,会社名,電話番号
1,⟦PERSON:江藤 隼人⟧,⟦ORG:株式会社エムズラボ⟧,⟦PHONE:06-6123-4567⟧
2,⟦PERSON:八木 涼子⟧,⟦ORG:株式会社エムズラボ⟧,⟦PHONE:06-6123-4568⟧
3,⟦PERSON:宇佐美 直⟧,⟦ORG:テクノブリッジ株式会社⟧,⟦PHONE:052-987-6500⟧`,
  },
  {
    kind: '署名・名刺', title: '全角で書かれた署名',
    text: `⟦ORG:Ｎｅｏ Ｓｏｌｕｔｉｏｎ Ｉｎｃ．⟧
⟦PERSON:国見 達也⟧
ＴＥＬ：⟦PHONE:０３（３２１０）９８７６⟧
Ｅ－ｍａｉｌ：⟦EMAIL:ｔ．ｋｕｎｉｍｉ＠ｎｅｏｓｏｌ．ｅｘａｍｐｌｅ．ｃｏｍ⟧
パスワード：⟦OTHER:Ｋｕｎｉ２０２６！⟧`,
  },
  {
    kind: '体制表', title: 'ラベル付きの体制表',
    text: `発注元：⟦ORG:株式会社あおぞら住建⟧ ⟦PERSON:福永 恵美⟧ 様
委託先：⟦ORG:テクノブリッジ株式会社⟧ ⟦PERSON:日高⟧
担当者：システム部 ⟦PERSON:宇佐美 直⟧
所在地：⟦LOCATION:愛知県名古屋市中区栄3-15-27⟧`,
  },
  {
    kind: '手順書', title: '設定ファイル',
    text: `# config
APP_ENV=production
API_HOST=⟦HOST:api.bridgedesk.internal⟧
ADMIN_USER=⟦OTHER:bd_admin⟧
ADMIN_PASSWORD=⟦OTHER:Zx8-Lm4q-Rt7⟧
REDIS_URL=⟦URL:redis://:Zx8-Lm4q-Rt7@10.1.2.3:6379/0⟧
電話（代表）：⟦PHONE:+81-52-987-6543⟧`,
  },
];

export const realisticHoldoutNegative: string[] = [
  `議事：1. 予算 2. 体制 3. スケジュール`,
  `結論：来期も現行の体制で進める。`,
  `【決定事項】次回は11月に開催する。`,
  `日時：10月7日 場所：第3会議室`,
  `内容：見積の再提出について`,
  `営業部、開発部、総務部の三者で調整します。`,
  `みなさん、おつかれさまです。おばあさんの家に寄ってから行きます。`,
  `APP_ENV=production\nLOG_LEVEL=info\nDB_HOST_PORT=5432`,
  `本件は品質保証部と製造部で対応します（担当は追って連絡）。`,
  `受付時間：9:00〜17:00（土日祝を除く）`,
  `[10:00] 定例開始\n[10:30] 休憩\n[11:00] 終了`,
  `氏名、住所、電話番号を記入してください。`,
];
