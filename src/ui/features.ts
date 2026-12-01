/**
 * ローカルAI（ブラウザ内NER）のボタンと説明文を画面に表示するか。
 * 既定は非表示。ビルド・起動時に VITE_SHOW_LOCAL_AI=true を指定すると表示する。
 * 非表示でも検出処理のコードは残し、ルールでの候補探し・読込リスト・再置換は従来どおり動く。
 */
export function showLocalAi():boolean {
  return import.meta.env.VITE_SHOW_LOCAL_AI === 'true';
}
