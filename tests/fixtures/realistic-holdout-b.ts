// Second holdout, written after the 2026-12-02 rule changes and never used to tune them.
// Its score is the honest estimate of how the rules do on new text.
import type { RealisticDoc } from './realistic-corpus';

export const realisticHoldoutB: RealisticDoc[] = [
  {
    kind: '議事録', title: '営業会議の議事録',
    text: `第12回 営業戦略会議
出席者：⟦PERSON:岩城⟧、⟦PERSON:小田島⟧、⟦PERSON:竹之内⟧、⟦PERSON:米田⟧
議事：
⟦PERSON:岩城⟧：⟦ORG:株式会社ハルモニア⟧への提案は来週月曜に再提出。
⟦PERSON:米田⟧：⟦ORG:ハルモニア⟧の⟦PERSON:長嶋⟧部長は価格に慎重。
⟦PERSON:小田島⟧：⟦FACILITY:仙台支店⟧の人員を一時的に応援に回す。`,
  },
  {
    kind: '社外メール', title: 'アポイントの依頼',
    text: `⟦ORG:株式会社ハルモニア⟧
経営企画部 部長　⟦PERSON:長嶋 豊⟧様

突然のご連絡失礼いたします。
⟦ORG:ステラリンク合同会社⟧の⟦PERSON:乾⟧と申します。
弊社サービス「⟦PRODUCT:ステラノート⟧」についてご紹介の機会をいただけないでしょうか。

⟦ORG:ステラリンク合同会社⟧　営業部　⟦PERSON:乾 洋平⟧
〒⟦POSTAL:530-0001⟧ ⟦LOCATION:大阪府大阪市北区梅田1-1-3⟧
TEL：⟦PHONE:06-6345-1200⟧　Email：⟦EMAIL:y.inui@stellalink.example.com⟧`,
  },
  {
    kind: 'チャット', title: '開発チャット',
    text: `[18:20] ⟦PERSON:kobayashi⟧: ⟦SYSTEM:NOVA⟧の本番、まだ重いです
[18:21] ⟦PERSON:竹之内 誠⟧: ⟦HOST:nova-api02.prod.internal⟧ のCPUが張り付いてます
[18:22] ⟦PERSON:Yuki Mori⟧: 再起動します。⟦PERSON:まなみ⟧さん、監視お願いします
[18:30] ⟦PERSON:kobayashi⟧: 復旧しました。管理画面 ⟦URL:https://nova-admin.example.com⟧ も見えてます`,
  },
  {
    kind: '表・CSV', title: '担当者一覧',
    text: `顧客名,担当者,電話
⟦ORG:ハルモニア⟧,⟦PERSON:米田 沙織⟧,⟦PHONE:03-4455-6677⟧
⟦ORG:みのり農園⟧,⟦PERSON:岩城 剛⟧,⟦PHONE:0120-111-222⟧
⟦ORG:北海ネットワークス⟧,⟦PERSON:小田島 修⟧,⟦PHONE:011-222-3333⟧`,
  },
  {
    kind: '報告書', title: 'クレーム報告',
    text: `クレーム報告
発生日：2026/11/02
顧客：⟦ORG:みのり農園⟧ ⟦PERSON:土門⟧様
内容：納品された⟦PRODUCT:ステラノート⟧の初期設定が完了しておらず、⟦PERSON:土門⟧様よりお叱りを受けた。
対応者：サポート課 ⟦PERSON:乾 洋平⟧
再発防止：出荷前チェックリストに設定確認を追加（責任者 ⟦PERSON:米田⟧）`,
  },
  {
    kind: '人事書類', title: '採用面接の評価メモ',
    text: `候補者：⟦PERSON:白鳥 あかり⟧（⟦PERSON:シラトリ アカリ⟧）
面接官：⟦PERSON:岩城⟧、⟦PERSON:竹之内⟧
現職：⟦ORG:株式会社オルビス物流⟧ 倉庫管理
連絡先：⟦EMAIL:akari.s@example.org⟧ / ⟦PHONE:070-1234-9876⟧
所感：受け答えが丁寧。⟦PERSON:竹之内⟧さんからは二次面接に進めたいとのこと。`,
  },
];
