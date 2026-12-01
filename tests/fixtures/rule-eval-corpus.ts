// Fictional evaluation sentences for rule-only detection. Gold spans are written as
// ⟦CATEGORY:text⟧. Names and companies are invented; do not add real client data.
// "dev" is used while tuning rules; "holdout" was written up front and only measured.
export const devCorpus: string[] = [
  `お世話になっております。⟦ORG:株式会社北辰テクノ⟧の⟦PERSON:高橋⟧です。
先日の打ち合わせでは、⟦PERSON:山本⟧様にご対応いただきありがとうございました。`,
  `⟦ORG:三和フーズ株式会社⟧ 営業部 ⟦PERSON:佐藤 健一⟧様
いつもお世話になっております。⟦ORG:ミライネット合同会社⟧の⟦PERSON:伊藤⟧でございます。`,
  `氏名：⟦PERSON:中村 美咲⟧
住所：⟦LOCATION:東京都港区芝浦3-4-1⟧
電話：⟦PHONE:03-1234-5678⟧`,
  `担当者: ⟦PERSON:小林 大輔⟧
会社名: ⟦ORG:青葉システム開発⟧
メール: ⟦EMAIL:d.kobayashi@example.co.jp⟧`,
  `⟦PERSON:田中⟧部長からの依頼で、⟦ORG:（株）東邦エンジニアリング⟧向けの見積もりを作成しました。`,
  `⟦PERSON:鈴木一郎⟧さんと⟦PERSON:渡辺花子⟧さんが⟦FACILITY:大阪第二データセンター⟧の移行を担当します。`,
  `⟦ORG:一般社団法人日本未来協会⟧と⟦ORG:医療法人社団青空会⟧の合同会議を⟦FACILITY:横浜みなと病院⟧で開催。`,
  `⟦PROJECT:プロジェクトオリオン⟧の進捗について、⟦PERSON:加藤⟧課長に報告済みです。`,
  `⟦SYSTEM:SAKURA基幹システム⟧の障害で、⟦FACILITY:名古屋支店⟧の受注処理が停止しました。`,
  `⟦ORG:東和銀行⟧ ⟦FACILITY:新宿支店⟧ 普通 口座番号 ⟦OTHER:1234567⟧`,
  `宛先：⟦ORG:株式会社グリーンリーフ⟧ 御中`,
  `パスワード: ⟦OTHER:Xk9#mPq2vL⟧ を共有します。APIキーは ⟦OTHER:AKIAIOSFODNN7EXAMPLE⟧ です。`,
  `申請者 ⟦PERSON:山口 翔太⟧（社員番号 ⟦OTHER:A102938⟧）`,
  `昨日、⟦PERSON:松本⟧さんから⟦ORG:丸星商事⟧の件で連絡がありました。⟦PERSON:松本⟧さんは来週不在です。`,
  `⟦PERSON:John Smith⟧氏と⟦PERSON:エミリー・ブラウン⟧さんが来日予定です。`,
  `送付先：⟦LOCATION:大阪府大阪市北区梅田2-5-25⟧ ⟦FACILITY:梅田ゲートビル⟧ 12階`,
  `本件は⟦PROJECT:Project Phoenix⟧の一部として、⟦ORG:Acme Corporation⟧と共同で進めます。`,
  `⟦ORG:東京大学⟧の⟦PERSON:井上⟧教授に監修を依頼しました。`,
  `作成者：⟦PERSON:木村 拓也⟧　承認者：⟦PERSON:林 真理子⟧`,
  `⟦ORG:株式会社ヤマト精機⟧ 代表取締役 ⟦PERSON:斎藤 誠⟧`,
];

export const holdoutCorpus: string[] = [
  `⟦ORG:株式会社すばる物流⟧ ⟦PERSON:清水⟧様
平素より大変お世話になっております。⟦ORG:オーシャン電機株式会社⟧の⟦PERSON:山崎⟧と申します。`,
  `お名前：⟦PERSON:森 由美⟧
ご住所：⟦LOCATION:神奈川県川崎市中原区小杉町1-403⟧`,
  `⟦PERSON:阿部⟧さん経由で⟦ORG:有限会社たちばな⟧から発注書が届きました。`,
  `⟦ORG:北陸信用金庫⟧の⟦PERSON:池田⟧支店長と面談しました。`,
  `⟦FACILITY:千葉工場⟧の生産ラインで不具合が発生し、⟦PERSON:橋本⟧主任が対応中です。`,
  `取引先: ⟦ORG:ネクストゲート⟧　担当: ⟦PERSON:石井⟧`,
  `⟦PERSON:前田 恵⟧さん、⟦PERSON:藤田 剛⟧さん、⟦PERSON:岡田 優子⟧さんに招待を送付しました。`,
  `⟦PROJECT:新星プロジェクト⟧のキックオフは⟦FACILITY:本社ビル⟧会議室Aで行います。`,
  `token: ⟦OTHER:ghp_abcdefghijklmnopqrstuvwxyz0123456789⟧`,
  `⟦ORG:Globex Inc.⟧ の Ms. ⟦PERSON:Tanaka⟧ から問い合わせ。`,
  `差出人：⟦PERSON:後藤 和也⟧ <⟦EMAIL:k.goto@example.com⟧>`,
  `⟦ORG:公益財団法人みどり文化振興会⟧主催のイベントに⟦PERSON:長谷川⟧氏が登壇します。`,
];

// Ordinary business text with nothing to mask; any candidate here is a false positive.
export const negativeCorpus: string[] = [
  `皆さん、お疲れ様です。来週の会議は午後から開始します。`,
  `お客様各位　システムメンテナンスのお知らせ`,
  `ご担当者様におかれましては、ご確認のほどよろしくお願いいたします。`,
  `営業部長会議の議事録を共有します。課長以上は出席してください。`,
  `大手銀行や地方銀行との取引が増えています。`,
  `コールセンターとサポートセンターの体制を見直します。`,
  `株式会社の設立手続きについて、一般論として説明します。`,
  `販売管理システムの操作マニュアルを更新しました。`,
  `本プロジェクトの目的は業務効率化です。`,
  `データセンターの冗長化と本社機能の分散を検討します。`,
  `パスワードは定期的に変更してください。`,
  `社長からのメッセージを全社員に配信します。`,
  `先生方のご意見を伺いながら進めます。`,
  `どなたか詳しい担当者が増えると助かります。`,
  `上記の内容でよろしければ、ご返信ください。`,
  `今日は東京も大阪も晴れでした。`,
];

// Harder cases written after the first round of rules; misses here are known gaps.
export const challengeCorpus: string[] = [
  `⟦PERSON:青柳⟧さんへ　議事録を送ります。`,
  `営業部の⟦PERSON:西田⟧が伺います。`,
  `⟦PERSON:田中太郎⟧が退職しました。`,
  `本件は⟦PERSON:岩崎 直人⟧が窓口です。`,
  `⟦ORG:さくら情報サービス株式会社⟧と契約。`,
  `⟦ORG:ABC(株)⟧より請求書受領。`,
  `来月から⟦ORG:日本ソフトウェア工業⟧に出向します。`,
  `⟦FACILITY:仙台営業所⟧の⟦PERSON:菅原⟧所長`,
  `⟦PERSON:佐々木⟧さんと⟦PERSON:長谷川⟧さんで対応。`,
  `CC: ⟦PERSON:高田 雅人⟧, ⟦PERSON:村井 聡⟧`,
  `顧客：⟦ORG:みなと商会⟧様`,
  `⟦ORG:東邦メディカル⟧の購買担当⟦PERSON:宮田⟧氏から連絡。`,
  `ログインID: ⟦OTHER:tanaka.k⟧ / PW: ⟦OTHER:Summer2026!⟧`,
  `接続先 ⟦IP:192.168.10.5⟧ 、ユーザー名 ⟦OTHER:admin01⟧`,
  `⟦PERSON:李⟧さんと⟦PERSON:キム・ジヒョン⟧さん`,
  `⟦ORG:Contoso Ltd.⟧ との NDA`,
  `⟦PROJECT:Hermes⟧ PJ の予算`,
  `⟦SYSTEM:KAGAMI⟧の本番環境`,
  `⟦LOCATION:港区虎ノ門1-2-3⟧ ⟦FACILITY:虎ノ門ヒルズ⟧`,
  `⟦PERSON:大野⟧から⟦PERSON:平井⟧へ引き継ぎ`,
];
// Traps for false positives. 東京支社/大阪支社 are knowingly masked as facilities.
export const trapCorpus: string[] = [
  `各部署の担当者さんに連絡してください。`,
  `営業部長と開発部長が出席します。`,
  `中野駅から徒歩5分の会議室です。`,
  `松本城の見学ツアーを企画中です。`,
  `林の中を散歩しました。森林保全プロジェクトの一環です。`,
  `一般的な技術資料です。`,
  `新規事業開発プロジェクトの進め方について`,
  `ITシステムとERPシステムの比較`,
  `この病院は駅から近いです。`,
  `東京支社と大阪支社の合同研修`,
  `大学時代の友人と会いました。`,
  `山や川で遊ぶ予定です。`,
  `お疲れ様でした。`,
  `金子みすゞの詩を読みました。`,
  `上田市の観光案内`,
  `株主の皆様へのご報告`,
  `お世話になっております。担当の者です。`,
  `データベースシステムの更改`,
  `検討した倉庫の候補地を共有します。`,
  `パスワード：必須`,
  `トークンはGitに入れないでください。`,
  `リポジトリの Secret \`NPM_TOKEN\` に登録します。`,
  `仕様と同様の模様です。`,
  `カスタマーサポート様とユーザー様`,
  `社長室長と会長秘書が同席します。`,
  `令和8年4月1日付で組織変更を行います。`,
  `第3四半期の売上は前年比120%でした。`,
  `ご意見ありがとうございます。`,
  `原因は設定ミスでした。根本から見直します。`,
];
