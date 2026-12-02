import { candidate, type Candidate, type Category } from '../types';
import { selectNonOverlapping } from '../overlap';
import { PLACE_SURNAMES, SURNAMES, WORD_SURNAMES } from './surnames';

// Rule-only detection of names, organizations, facilities and secrets from context
// (honorifics, legal forms, labels and well-known affixes). No model is involved.

const HAN = '\\p{sc=Han}々〆ヶ';
const KATA = 'ァ-ヴー';
const HIRA = 'ぁ-ん';
const LATIN = 'A-Za-zＡ-Ｚａ-ｚ';
const DIGIT = '0-9０-９';
/** Hiragana that usually starts a particle; organization names stop there. */
const PARTICLE = '(?:から|より|まで|との|には|では|の|と|は|が|を|に|へ|や|で|も|さん|様|さま|御中|殿)';
const ORG_CHAR = `[${HAN}${KATA}${LATIN}${DIGIT}&＆・.\\-]`;
const ORG_NAME = `(?:${ORG_CHAR}|(?!${PARTICLE})[${HIRA}])`;
/** A hiragana word that starts a name (まるやま酒店, みずなみ銀行); not a particle and not a verb or particle ending. */
const KANA_LEAD = `(?<![${HIRA}])(?!${PARTICLE})[${HIRA}]{2,6}(?<![たるいうくすつぬむだてでしれのにをはがともへや])`;
const HONORIFIC = '(?:さん|様|さま|氏|殿|君|くん|ちゃん)';
const TITLE = '(?:代表取締役社長|代表取締役|取締役|社長|副社長|会長|専務|常務|部長|副部長|次長|課長|係長|主任|主査|室長|所長|支店長|工場長|店長|院長|センター長|マネージャー|リーダー|教授|准教授|講師|先生|博士|弁護士|税理士|医師|看護師)';
const LEGAL_FORM = '(?:株式会社|有限会社|合同会社|合資会社|合名会社|(?:一般|公益)(?:社団|財団)法人|医療法人(?:社団|財団)?|社会福祉法人|学校法人|宗教法人|独立行政法人|国立研究開発法人|国立大学法人|特定非営利活動法人|NPO法人|[（(][株有][)）]|㈱|㈲)';

/** Leading words that are not part of a name ("本日ABC株式会社"). */
const LEADING = /^(?:本日|昨日|先日|今日|明日|先週|今週|来週|今回|前回|次回|弊社|当社|貴社|御社|同社|元|旧)/u;
const TRAILING = /(?:代表取締役社長|代表取締役|取締役|社長|会長|御中|各位|様|殿|宛て?|(?:営業|開発|総務|人事|経理|企画|技術|製造|品質|情報システム|法務|広報|管理|購買|調達|業務|財務)(?:本部|部|課|室|グループ))$/u;
/** Endings that close an organization name, so a following word is not part of it. */
const ORG_SUFFIX = `(?:${LEGAL_FORM}|商事|物産|工業|銀行|信用金庫|信用組合|証券|電機|製作所|建設|ホールディングス|大学|協会|財団)`;
/** Words in front of an affix that describe a kind of thing rather than name one. */
const GENERIC = new Set(`大手 地方 都市 外資 国内 海外 各 同 当 弊 他 主要 系列 関連 取引 協力 某 中央 ネット 地銀 メガ 民間 公立 私立 国立 県立 市立 総合 日系 上場 中小 大 小 本 新 旧 子 親
コール サポート サービス ヘルプ カスタマー コンタクト データ 配送 物流 情報 管理 運用 監視 研修 研究 開発 技術 オペレーション ショッピング ホーム 医療 健康 文化 市民 県民 区民 地域 防災 保健 福祉 教育 イベント テスト セキュリティ ネットワーク オフィス 物流 流通 受付 窓口 相談 案内 処理 計算 試験 検査 製造 生産 組立 自社 他社 当該 該当 近く 近隣 最寄り 最寄 系 内 全
自動車 化学 重 軽 機械 鉄鋼 繊維 電子 精密 食品 観光 法律 会計 特許 税理士 設計 建築 現地 営業 社内 全社 次期 新規 大型 今回 本件 改善 移行 導入 推進 共同 国家 業務 基幹 社会 学会 業界 テレビ 衛星 人工 中央 本部 支部`.split(/\s+/));
/** Person-like words that take honorifics but are not names. */
const NOT_NAME = new Set(`皆 皆々 各位 客 お客 担当 担当者 ご担当者 関係者 先方 当方 社員 職員 店員 利用者 管理者 株主 患者 会員 顧客 来客 取引先 上司 部下 先輩 後輩 同僚 社長 部長 課長 神 王 奥 旦那 大家 運転手 職人 先生 生徒 学生 新人 新入社員 皆さま 相手 相手方 本人 ご本人 当人 個人 両者 各社 貴社 御社 弊社 当社 責任者 申請者 応募者 参加者 出席者 受講者 購入者 契約者 宛先 宛名 外部 内部 社外 社内 業者 事業者 第三者 その他 他 誰 どなた 某 各自 全員 一同 一般 子 親 お嬢 坊っちゃん 息子 娘
ユーザー メンバー オーナー ゲスト スタッフ パートナー ドライバー クライアント ベンダー サポート カスタマー オペレーター エンジニア リーダー マネージャー ファン キャスト ホスト`.split(/\s+/));
/** Common last characters of Japanese given names, used only without an honorific. */
const GIVEN_END = '郎子美太介輔也彦夫雄男樹司人恵香奈菜花乃江代枝実希翔斗平吾蔵治志史一二三咲衣絵里理央真紀希輝亮剛誠健優宏博隆浩明朗哉之和登紘';

/** Longest known surname at the start of a kanji run (佐々木 before 佐々). */
function surnameAt(value: string): string | undefined {
  for (let n = Math.min(3,value.length); n >= 1; n--) if (SURNAMES.has(value.slice(0,n))) return value.slice(0,n);
}

/** Words ending in 様 that are not an honorific (仕様, 同様, 模様). */
const SAMA_WORD = /[仕模同多一異有貴左斯今]$/u;

interface Hit { start: number; end: number; category: Category; rank: number }
const re = (source: string, flags = 'gud') => new RegExp(source, flags);

function push(hits: Hit[], text: string, start: number, end: number, category: Category, rank: number): void {
  let value = text.slice(start,end);
  const trimmed = value.replace(/^[\s　]+/,'');
  start += value.length - trimmed.length;
  value = trimmed.replace(/[\s　、。,:：]+$/,'');
  end = start + value.length;
  if (end > start) hits.push({start,end,category,rank});
}
/** Remove leading time/self words and trailing titles, keeping offsets correct. */
function trimName(text: string, start: number, end: number): [number, number] {
  let value = text.slice(start,end);
  const lead = value.match(LEADING);
  if (lead && value.length - lead[0].length >= 2) { start += lead[0].length; value = value.slice(lead[0].length); }
  const tail = stripTail(value,TRAILING);
  if (value.length - tail >= 2) end -= tail;
  return [start,end];
}
/**
 * Length of a run of suffixes at the end of value, stripped one at a time. A repeated
 * group such as (?:代表取締役|社長)+$ backtracks exponentially on overlapping titles.
 */
function stripTail(value: string, single: RegExp): number {
  let rest = value;
  for (let m = rest.match(single); m && m[0]; m = rest.match(single)) rest = rest.slice(0,rest.length-m[0].length);
  return value.length - rest.length;
}
const group = (match: RegExpMatchArray, name: string): [number, number] | undefined => match.indices?.groups?.[name];

function organizations(text: string, hits: Hit[]): void {
  // 株式会社ABC / (株)ABC
  for (const m of text.matchAll(re(`${LEGAL_FORM}[ 　]?(?<name>(?:(?!${PARTICLE})[${HIRA}]{2,6}(?=[${HAN}${KATA}]))?${ORG_NAME}{1,30})`))) {
    if (GENERIC_KATAKANA.test(text.slice(...group(m,'name')!))) continue;
    // テクノブリッジ株式会社 カスタマーサポート: a legal form that ends a name does not start the next word.
    if (/[ 　]/u.test(text[group(m,'name')![0]-1] ?? '') && new RegExp(`[${HAN}${KATA}${LATIN}${DIGIT}]`,'u').test(text[m.index!-1] ?? '')) continue;
    const [s,e] = trimName(text,m.index!,group(m,'name')![1]);
    push(hits,text,s,e,'ORG',3);
  }
  // ABC株式会社 / ABC(株) (no hiragana: it would swallow the preceding sentence)
  // A leading hiragana word is allowed (さくら情報サービス株式会社) unless it ends like a verb.
  const lead = `(?:(?<![${HIRA}])(?!${PARTICLE})[${HIRA}]{1,6}(?<![たるいうくすつぬむだてでしれ]))?`;
  for (const m of text.matchAll(re(`(?<name>${lead}${ORG_CHAR}{1,30})[ 　]?${LEGAL_FORM}`))) {
    const [ns] = group(m,'name')!;
    const [s] = trimName(text,ns,group(m,'name')![1]);
    push(hits,text,s,m.index!+m[0].length,'ORG',3);
  }
  // Sample Shoji株式会社 (Latin words separated by spaces)
  for (const m of text.matchAll(re(`(?<![A-Za-z])[A-Z][A-Za-z0-9&.\\-]*(?: [A-Za-z][A-Za-z0-9&.\\-]*){1,3}[ ]?${LEGAL_FORM}`)))
    push(hits,text,m.index!,m.index!+m[0].length,'ORG',3);
  // Acme Corporation / Globex Inc.
  for (const m of text.matchAll(re(`\\b[A-Z][A-Za-z0-9&\\-]*(?:[ ,]+[A-Z][A-Za-z0-9&\\-]*){0,3},? (?:Inc\\.|Inc\\b|Corporation|Corp\\.|Co\\., ?Ltd\\.|Ltd\\.|LLC|K\\.K\\.|GmbH|Holdings)`)))
    push(hits,text,m.index!,m.index!+m[0].length,'ORG',3);
  // 丸星商事 / 東和銀行 / 東京大学
  const affix = '(?:商事|物産|工業|銀行|信用金庫|信用組合|証券|電機|電力|製作所|建設|工務店|不動産|運輸|食品|製薬|化学|精機|技研|研究所|ホールディングス|システムズ|テクノロジーズ|ソリューションズ|ネットワークス|コンサルティング|大学|学園|高等学校|中学校|小学校|協会|財団|法律事務所|会計事務所|特許事務所|商店|商会|酒店|薬局|計器|産業|興業|通信|印刷|運送|酒造|製菓|水産)';
  for (const m of text.matchAll(re(`(?<name>${KANA_LEAD}[${HAN}${KATA}${LATIN}${DIGIT}・]{0,12}?|[${HAN}${KATA}${LATIN}${DIGIT}・]{1,12}?)${affix}(?:(?![${HAN}${KATA}])|(?=向け|宛|様|殿|各位))`))) {
    const [ns,ne] = group(m,'name')!;
    const [s] = trimName(text,ns,ne);
    const name = text.slice(s,ne);
    if (name.length < 2 || GENERIC.has(name) || [...GENERIC].some(word => word.length >= 2 && name.endsWith(word) && name.length === word.length)) continue;
    push(hits,text,s,m.index!+m[0].length,'ORG',2);
  }
  // XX御中
  for (const m of text.matchAll(re(`(?<name>${ORG_CHAR}{2,30})[ 　]?御中`))) {
    const [ns,ne] = group(m,'name')!;
    const [s] = trimName(text,ns,ne);
    if (!GENERIC.has(text.slice(s,ne))) push(hits,text,s,ne,'ORG',2);
  }
}

function facilities(text: string, hits: Hit[]): void {
  const affix = '(?:病院|医院|クリニック|支店|支社|本店|営業所|事業所|出張所|工場|倉庫|データセンター|物流センター|センター|ビルディング|ビル|タワー|ヒルズ|プラザ|スクエア|会館|ホテル|キャンパス)';
  const part = `[${HAN}${KATA}${LATIN}${DIGIT}]`;
  // A short hiragana part is allowed between kanji (横浜みなと病院) unless it ends like a verb (検討した倉庫).
  const kana = `(?:(?!${PARTICLE})[${HIRA}]{1,4}(?<![たるいうくすつぬむだてでしれ]))`;
  for (const m of text.matchAll(re(`(?<name>(?:${KANA_LEAD}|${part}{1,12}?)(?:${kana}?${part}{0,6}?)?)${affix}(?![長員${KATA}])`))) {
    const [ns,ne] = group(m,'name')!;
    const [s] = trimName(text,ns,ne);
    const name = text.slice(s,ne);
    if (!name || GENERIC.has(name)) continue;
    push(hits,text,s,m.index!+m[0].length,'FACILITY',1);
  }
}

function people(text: string, hits: Hit[]): void {
  // Kanji runs are checked against the surname list in code; a regex alternation of
  // hundreds of surnames is far slower on long input.
  const suffix = new RegExp(`(?:${TITLE}|様|氏|殿|君)$`,'u');
  const stripSuffix = (value: string) => value.slice(0,value.length-stripTail(value,suffix));
  const hiraHonorific = /^(?:さん|さま|くん|ちゃん)/u;
  const after = /^(?:です|と申します|でございます|から|より|が|は|に|へ|と|の|を|も|、|。|[\s　]|$)/u;
  const notGiven = /(?:商事|物産|工業|銀行|証券|電機|電力|建設|食品|製薬|化学|精機|技研|大学|学園|協会|財団|商店|商会|病院|医院|支店|支社|本店|工場|倉庫|[部課室社店県市区町村駅線港側家邸宅組班係局署所館園校会])$/u;
  for (const m of text.matchAll(new RegExp(`[${HAN}]+`,'gu'))) {
    const run = m[0];
    const s = m.index!;
    const rest = text.slice(s + run.length);
    let stripped = run.slice(stripSuffix(run).length);
    if (stripped.startsWith('様') && SAMA_WORD.test(run.slice(0,run.length-stripped.length))) stripped = '';
    const core = run.slice(0, run.length - stripped.length);
    const honored = !!stripped || hiraHonorific.test(rest);
    if (!core) continue;
    const sur = surnameAt(core);
    if (!sur) {
      // 営業部田中さん: a surname at the end of a longer run, only with an honorific.
      if (!honored) continue;
      for (let i = 1; i < core.length; i++) {
        const inner = surnameAt(core.slice(i));
        if (inner && inner.length >= 2 && core.length - i - inner.length <= 2) { push(hits,text,s+i,s+core.length,'PERSON',2); break; }
      }
      continue;
    }
    const given = core.slice(sur.length);
    if (!given) {
      const spaced = stripped ? null : rest.match(new RegExp(`^[ 　]([${HAN}]{1,5})`,'u'));
      const second = spaced ? stripSuffix(spaced[1]) : '';
      if (spaced && second.length >= 1 && second.length <= 3 && !notGiven.test(second) && !GENERIC.has(second))
        push(hits,text,s,s+run.length+1+second.length,'PERSON',second.length < spaced[1].length || honored ? 3 : 2);
      else if (honored) push(hits,text,s,s+sur.length,'PERSON',3);
      else if (sur.length >= 2 && !PLACE_SURNAMES.has(sur) && !WORD_SURNAMES.has(sur) && after.test(rest)) push(hits,text,s,s+sur.length,'PERSON',1);
      continue;
    }
    if (given.length > 3 || notGiven.test(given)) continue;
    if (honored) push(hits,text,s,s+core.length,'PERSON',3);
    else if (!PLACE_SURNAMES.has(sur) && new RegExp(`[${GIVEN_END}]$`,'u').test(given)) push(hits,text,s,s+core.length,'PERSON',2);
  }
  // Any 2-4 kanji, or katakana name, directly before an honorific (青柳さん, エミリー・ブラウンさん)
  for (const m of text.matchAll(re(`(?<![${HAN}${KATA}])(?<name>[${HAN}]{2,4}|[${KATA}][${KATA}・]{1,20})(?=${HONORIFIC})`))) {
    const [s,e] = group(m,'name')!;
    const name = text.slice(s,e);
    if (text[e] === '様' && SAMA_WORD.test(name)) continue;
    if (/(?:ユーザー|メンバー|スタッフ|サポート|サービス|センター|チーム|グループ|システム|ベンダー|パートナー|オーナー|クライアント)$/u.test(name)) continue;
    if (NOT_NAME.has(name) || NOT_NAME.has(name.replace(/^ご/,'')) || /(?:者|員|方|様|長|家|社|部|課|陣|側|達|ら|店|局|院|署|所|館|行|庫)$/u.test(name)) continue;
    push(hits,text,s,e,'PERSON',2);
  }
  // ABCの青柳と申します
  for (const m of text.matchAll(re(`の(?<name>[${HAN}]{2,4})(?=と申します|でございます)`))) {
    const [s,e] = group(m,'name')!;
    push(hits,text,s,e,'PERSON',2);
  }
  // John Smith氏 / Ms. Tanaka
  for (const m of text.matchAll(re(`\\b(?<name>[A-Z][a-z]+(?: [A-Z][a-z]+){0,2})(?=[ 　]?${HONORIFIC})`))) {
    const [s,e] = group(m,'name')!;
    push(hits,text,s,e,'PERSON',2);
  }
  for (const m of text.matchAll(re(`\\b(?:Mr|Ms|Mrs|Dr|Prof)\\.? (?<name>[A-Z][a-z]+(?: [A-Z][a-z]+){0,2})`))) {
    const [s,e] = group(m,'name')!;
    push(hits,text,s,e,'PERSON',2);
  }
}

const LABELS: { category: Category; labels: string; value: 'name' | 'line' | 'token' | 'strict' | 'rest' }[] = [
  { category: 'PERSON', value: 'name', labels: '氏名|名前|お名前|担当者?|作成者|承認者|申請者|報告者|責任者|代表者|依頼者|確認者|起票者|記入者|差出人|送信者|受取人|契約者|名義人?|フリガナ|ふりがな' },
  { category: 'ORG', value: 'name', labels: '会社名|社名|企業名|法人名|団体名|顧客名?|お客様名|取引先名?|クライアント名?|発注元|委託元|委託先|納品先|請求先|勤務先|所属' },
  { category: 'LOCATION', value: 'line', labels: '住所|ご住所|現住所|所在地|送付先|お届け先|届け先|配送先|本籍' },
  { category: 'SYSTEM', value: 'name', labels: 'システム名|サービス名|サーバー?名|ホスト名' },
  { category: 'PROJECT', value: 'name', labels: 'プロジェクト名|PJ名|ＰＪ名|案件名|コードネーム' },
  { category: 'PRODUCT', value: 'name', labels: '製品名|商品名|型番' },
  { category: 'OTHER', value: 'rest', labels: '生年月日|口座名義' },
  // English labels need ":" or "=" so prose such as "Secret `NPM_TOKEN`" is left alone.
  { category: 'OTHER', value: 'strict', labels: '[Pp]assword|PASSWORD|passwd|pwd|PWD|PW|pw|[Pp]ass|PASS|[Uu]ser(?:name)?|USER(?:NAME)?|[Ll]ogin|LOGIN|[Ii][Dd]|API ?[Kk]ey|API_KEY|[Aa]ccess ?[Kk]ey|[Ss]ecret|SECRET|[Tt]oken|TOKEN' },
  { category: 'OTHER', value: 'token', labels: 'パスワード|パスコード|暗証番号|APIキー|シークレット|トークン|認証コード|社員番号|社員ID|従業員番号|職員番号|顧客番号|顧客ID|会員番号|口座番号|証券番号|契約番号|保険証番号|運転免許証番号|免許証番号|基礎年金番号|年金番号|旅券番号|パスポート番号|ユーザーID|ユーザー名|ログインID|アカウントID|アカウント名' },
];
function labelled(text: string, hits: Hit[]): void {
  const word = `[${HAN}${KATA}${HIRA}${LATIN}${DIGIT}ｦ-ﾟ・&＆.\\-]`;
  const values = {
    // One inner space is allowed so 木村 拓也 survives but a second label does not join it.
    name: `(?<value>(?:${LEGAL_FORM}[ 　]?)?${word}+(?:[ 　]${word}+)?)`,
    line: `(?<value>[^\\n]{4,80})`,
    token: `(?:(?<topic>は)[ 　]*)?(?<value>[\\x21-\\x7e]{3,128})`,
    strict: `(?<value>[\\x21-\\x7e]{3,128})`,
    rest: `(?<value>[^\\s　]{3,40})`,
  };
  // 報告者：情報システム部 村井 聡 — a department in front of the name is skipped.
  const department = `(?:${word}+?(?:本部|部|課|室|グループ|チーム|センター)[ 　]+)?`;
  for (const {category,labels,value} of LABELS) {
    const separator = value === 'strict' ? '[ 　]*[:：=][ 　]*' : value === 'token' || value === 'rest' ? '[ 　]*[:：=]?[ 　]*' : '(?:[ 　]*[:：][ 　]*|(?<=^[ 　]*(?:' + labels + '))[ 　]+)';
    for (const m of text.matchAll(re(`(?<![${HAN}${KATA}A-Za-z])(?:${labels})(?![A-Za-z_])${separator}${category === 'PERSON' && value === 'name' ? department : ''}${values[value]}`,'gudm'))) {
      let [s,e] = group(m,'value')!;
      let v = text.slice(s,e);
      // Drop honorifics and notes from names and addresses; a credential keeps every character.
      const cut = value === 'name' || value === 'line' ? v.search(new RegExp(`${HONORIFIC}|御中|[（(<＜]`,'u')) : -1;
      if (cut > 0) { e = s + cut; v = v.slice(0,cut); }
      if ((value === 'token' || value === 'strict') && !/[0-9A-Za-z]/.test(v)) continue;
      // "トークンはGitに入れない" is prose; "パスワードはabc123" has a digit.
      if (m.groups?.topic && !/[0-9]/.test(v)) continue;
      if (value === 'name' && (NOT_NAME.has(v) || new RegExp(`^${PARTICLE}`,'u').test(v))) continue;
      // Hiragana in a name is the whole name or the given name (田中みなみ, 山田 さくら);
      // anything else is a sentence ("パッケージを作る").
      if (category === 'PERSON' && /[ぁ-ん]/u.test(v) && !/^(?:[\p{sc=Han}々]+[ 　]?)?[ぁ-ん]+$/u.test(v)) continue;
      // 取引先：株式会社サンプル商事 鈴木 一郎 — the word after the space is a person, not part of the company.
      if (category === 'ORG') {
        const split = v.match(/^(.*\S)[ 　]+(\S+)$/u);
        if (split && (new RegExp(`${LEGAL_FORM}.|${ORG_SUFFIX}$`,'u').test(split[1]) || surnameAt(split[2]))) e = s + split[1].length;
      }
      if (category === 'ORG' || category === 'PERSON') [s,e] = trimName(text,s,e);
      push(hits,text,s,e,category,4);
    }
  }
}

const SYSTEM_ACRONYMS = /^(?:ERP|CRM|SFA|AI|IT|IoT|Web|WEB|POS|HR|EC|BI|DX|OA|PC|IP|ID|OS|SaaS|PaaS|IaaS|Linux|Windows|Mac|Cloud|Excel|Access|ATM|GPS|RPA|LMS|CMS|DB|API|AWS|GCP|Azure|SAP|Office|Teams|Slack|Zoom|Java|Python|PHP|SQL|UI|UX|PDF|CSV|SNS|VPN|LAN|WAN|PM|PL|SE|QA)$/;
/** Katakana words that describe a kind of system or work, not a name. */
const GENERIC_KATAKANA = /^(?:システム|データ|クラウド|サーバー?|ネットワーク|セキュリティ|アプリ|ツール|サービス|プラットフォーム|インフラ|ソフトウェア|ハードウェア|パッケージ|ポータル|ウェブ|モバイル|デジタル|マーケティング|ブランディング|リニューアル|リプレース|マイグレーション|メール|チャット|ワークフロー|オンライン|テレワーク|ペーパーレス|コスト|セールス|サポート|プロジェクト)$/;
function projects(text: string, hits: Hit[]): void {
  for (const m of text.matchAll(re(`プロジェクト[・ 　]?(?<name>[${KATA}]{2,15}|[A-Z][A-Za-z0-9\\-]{1,20})`))) push(hits,text,m.index!,m.index!+m[0].length,'PROJECT',2);
  for (const m of text.matchAll(re(`(?<![${HAN}])(?<name>[${KATA}]{2,15}|[A-Z][A-Za-z0-9\\-]{1,20}|「[^」\\n]{1,20}」)[ ・]?(?:プロジェクト|PJ|ＰＪ)(?![${KATA}])`))) {
    const name = m.groups!.name;
    if (GENERIC.has(name) || /^(?:本|当|同|各|全|この|その)/u.test(name)) continue;
    push(hits,text,m.index!,m.index!+m[0].length,'PROJECT',2);
  }
  for (const m of text.matchAll(re(`\\bProject (?!(?:Plan|Planning|Manager|Management|Team|Overview|Schedule|Status|Report|Charter|Proposal|Summary|Scope|Kickoff|Review|Meeting|Notes|Lead|Leader|Owner|Board|Office|Goals?|Members?|Budget|Timeline|Update|Name|Code|Sponsor)\\b)[A-Z][A-Za-z0-9\\-]+`))) push(hits,text,m.index!,m.index!+m[0].length,'PROJECT',2);
  // ミネルヴァ導入プロジェクト → ミネルヴァ
  for (const m of text.matchAll(re(`(?<![${KATA}])(?<name>[${KATA}]{2,15})(?:導入|移行|開発|構築|刷新|推進|改善|更改|統合|展開|再構築)[ ・]?(?:プロジェクト|PJ|ＰＪ)`))) {
    const name = m.groups!.name;
    if (GENERIC.has(name) || GENERIC_KATAKANA.test(name)) continue;
    const [s,e] = group(m,'name')!;
    push(hits,text,s,e,'PROJECT',2);
  }
  // 受注システム「ORCA」 / 基幹システム（HANAMIZUKI）
  for (const m of text.matchAll(re(`(?:システム|サービス|ツール|基盤|アプリ|パッケージ)[ 　]*[「『（(](?<name>[A-Za-z][A-Za-z0-9_\\-]{1,30}|[${KATA}]{2,15})[」』）)]`))) {
    const name = m.groups!.name;
    if (SYSTEM_ACRONYMS.test(name) || GENERIC_KATAKANA.test(name)) continue;
    const [s,e] = group(m,'name')!;
    push(hits,text,s,e,'SYSTEM',2);
  }
  // HANAMIZUKI（販売管理）
  for (const m of text.matchAll(re(`(?<![A-Za-z0-9])(?<name>[A-Z][A-Za-z0-9_\\-]{2,30})[（(][${HAN}]{0,6}(?:管理|システム|基盤)[）)]`))) {
    if (SYSTEM_ACRONYMS.test(m.groups!.name)) continue;
    const [s,e] = group(m,'name')!;
    push(hits,text,s,e,'SYSTEM',2);
  }
  const acronyms = SYSTEM_ACRONYMS;
  for (const m of text.matchAll(re(`(?<![A-Za-z])(?<name>[A-Z][A-Za-z0-9_\\-]{1,20})(?<kind>[${HAN}]{0,4}(?:システム|ポータル|基盤))`))) {
    if (acronyms.test(m.groups!.name)) continue;
    push(hits,text,m.index!,m.index!+m[0].length,'SYSTEM',2);
  }
}

/** Credentials that have a recognizable shape without any label. */
function secrets(text: string, hits: Hit[]): void {
  const shapes = [
    /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
    /\bgh[pousr]_[A-Za-z0-9]{36,255}\b/g,
    /\bgithub_pat_[A-Za-z0-9_]{22,255}\b/g,
    /\bsk-[A-Za-z0-9_-]{20,}\b/g,
    /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/g,
    /\bAIza[0-9A-Za-z_-]{35}\b/g,
    /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g,
  ];
  for (const shape of shapes) for (const m of text.matchAll(shape)) push(hits,text,m.index!,m.index!+m[0].length,'OTHER',5);
  // 普通 1234567 / 当座預金 0012345 (bank account without the 口座番号 label)
  for (const m of text.matchAll(re(`(?:普通|当座)(?:預金)?[ 　]*(?<value>[${DIGIT}]{6,8})(?![${DIGIT}])`))) {
    const [s,e] = group(m,'value')!;
    push(hits,text,s,e,'OTHER',4);
  }
}

/** Addresses that start at the city (港区芝公園4-2-8) rather than the prefecture. */
function addresses(text: string, hits: Hit[]): void {
  const number = `[${DIGIT}]+(?:丁目|番地?|号|[-‐－ー−][${DIGIT}]+)+`;
  for (const m of text.matchAll(re(`(?<![${HAN}])(?:[${HAN}]{2,3}[都道府県])?[${HAN}]{1,5}[市区郡町村][${HAN}${HIRA}${KATA}]{1,15}?${number}`)))
    push(hits,text,m.index!,m.index!+m[0].length,'LOCATION',2);
}

/** Mark other occurrences of strongly detected names, and surnames of full names. */
function propagate(text: string, accepted: Hit[]): Hit[] {
  const terms = new Map<string,Category>();
  for (const hit of accepted) {
    if (!['PERSON','ORG','FACILITY','PROJECT','SYSTEM'].includes(hit.category)) continue;
    const value = text.slice(hit.start,hit.end);
    // Hiragana names (よしこ) are only trusted next to an honorific; elsewhere they are ordinary words.
    if (new RegExp(`^[${HIRA}]+$`,'u').test(value)) continue;
    if (value.length >= 2) terms.set(value,hit.category);
    if (hit.category === 'PERSON') {
      const sur = surnameAt(value);
      if (sur && sur.length >= 2 && sur.length < value.length) terms.set(sur,'PERSON');
      // 久我 正臣 → 久我 (a surname outside the list, separated by a space)
      const spaced = value.match(new RegExp(`^([${HAN}]{2,4})[ 　][${HAN}${HIRA}]{1,4}$`,'u'));
      if (spaced) terms.set(spaced[1],'PERSON');
    }
    if (hit.category === 'ORG') {
      // 株式会社エムズラボ → エムズラボ (the same company written without its legal form)
      const bare = value.replace(new RegExp(`^${LEGAL_FORM}[ 　]?|[ 　]?${LEGAL_FORM}$`,'u'),'');
      if (bare !== value && bare.length >= 3 && !GENERIC.has(bare) && !GENERIC_KATAKANA.test(bare) && !terms.has(bare)) terms.set(bare,'ORG');
    }
  }
  const extra: Hit[] = [];
  for (const [term,category] of terms) {
    let from = 0;
    while ((from = text.indexOf(term,from)) >= 0) {
      const end = from + term.length;
      // Avoid matching inside a longer kanji or katakana word.
      const inside = /[\p{sc=Han}ァ-ヴー]/u;
      if (!(from > 0 && inside.test(text[from-1]) && inside.test(term[0])) && !(end < text.length && inside.test(text[end]) && inside.test(term.at(-1)!) && category !== 'PERSON'))
        extra.push({start:from,end,category,rank:0});
      from = end;
    }
  }
  return extra;
}

/** Romanized surnames, for names written in Latin letters (Taro Yamada, yamadaさん). */
const ROMAJI_SURNAMES = new Set(`sato suzuki takahashi tanaka ito watanabe yamamoto nakamura kobayashi kato yoshida yamada sasaki yamaguchi
matsumoto inoue kimura hayashi saito shimizu yamazaki mori abe ikeda hashimoto yamashita ishikawa nakajima maeda fujita ogawa goto
okada hasegawa murakami kondo ishii sakamoto endo aoki fujii nishimura fukuda ota ohta miura fujiwara okamoto matsuda nakagawa
nakano harada ono ohno tamura takeuchi kaneko wada nakayama ishida ueda morita hara shibata sakai kudo yokoyama miyazaki miyamoto
uchida takagi ando taniguchi maruyama imai kono fujimoto murata takeda ueno sugiyama masuda hirano otsuka kubo matsui iwasaki
sakurai kinoshita noguchi matsuo kikuchi nomura arai sano sugimoto furukawa onishi hamada ichikawa komatsu mizuno nishida
kitamura igarashi fukushima kawaguchi azuma yasuda nakata hirata kawasaki iida yoshikawa honda sawada sekiguchi yoshimura iwata
nakanishi hattori higuchi akiyama koike nagai matsuoka morimoto tsuchiya yano hirose ishihara matsushita ohashi matsuura yoshioka
konishi asano araki okubo kumagai noda kawakami hoshino taguchi okawa kuroda hori ozaki mochizuki nagata naito matsunaga arai
koga oshima hirai katayama kawai miyata kuwabara nishikawa yoshino hosokawa kitagawa okazaki uehara oda sudo otani sakaguchi
katagiri onodera okabe murai saeki yagi hidaka eto usami fukunaga kashiwagi hamasaki manabe yoshii mishima hata kokubu takimoto`.split(/\s+/));
const isRomajiSurname = (word: string) => ROMAJI_SURNAMES.has(word.toLowerCase());
/** Hiragana words that take さん/くん/ちゃん but are not names. */
const KANA_NOT_NAME = /^(?:たく|あか|みな|みんな|おじ|おば|おじい|おばあ|おにい|おねえ|おかあ|おとう|おくさ|おきゃく|あかち|おつかれ|ありがと|えらい|おじょう|ぼっ|おまわり|おいしゃ|かみ|ほとけ|おひ|こども|おとな|だれ|どなた|そちら|こちら|あちら|おたく|みなさま)$/u;
/** Department words that never name a person (営業、総務). */
const DEPARTMENT = /(?:部|課|室|係|班|局|署|所|店|社|会|院|校|科|系|組|チーム|グループ|センター|本部)$/u;

/** A token that reads as a person's name: a listed surname, optionally followed by a given name. */
function looksLikeName(value: string): boolean {
  const m = value.match(new RegExp(`^([${HAN}]{1,4})(?:[ 　]([${HAN}]{1,3}|[${HIRA}]{2,4}))?$`,'u'));
  if (!m) return false;
  const sur = surnameAt(m[1]);
  if (!sur) return false;
  if (m[2]) return m[1] === sur || m[1].length - sur.length <= 0;
  if (m[1] === sur) return sur.length >= 2 && !WORD_SURNAMES.has(sur) && !PLACE_SURNAMES.has(sur);
  const given = m[1].slice(sur.length);
  return given.length <= 2 && new RegExp(`[${GIVEN_END}]$`,'u').test(given);
}
/** Business words that fill a name slot in lists and tables but are not names. */
const NOT_NAME_WORDS = /^(?:総務|経理|人事|法務|広報|企画|営業|開発|技術|品質|製造|購買|調達|財務|監査|秘書|役員|全員|各位|有志|未定|各自|無し|なし|不要|不明|空欄|同上|欠員|全社|全体|社長|部長|課長|係長|主任|室長|担当|担当者|講師|司会|書記|記録|議長|座長|事務局|幹事|当番|後任|前任|新任|社外|社内|外部|内部|顧客|先方|当方|弊社|当社|御社|貴社|本人|代理|未記入|記入例|TBD|N\/A)$/u;
/** Katakana role words that can stand in parentheses after a name. */
const ROLE_KATAKANA = /^(?:リーダー|サブリーダー|マネージャー|メンバー|オブザーバー|ファシリテーター|エンジニア|デザイナー|プランナー|ディレクター|プロデューサー|アドバイザー|コンサルタント|オーナー|サポート|アシスタント|インターン|パート|アルバイト|リモート|オンライン|ゲスト|スピーカー|モデレーター|チーフ|ヘッド)$/u;
const plausibleName = (value: string): boolean =>
  new RegExp(`^[${HAN}]{2,4}(?:[ 　][${HAN}${HIRA}]{1,4})?$`,'u').test(value) && !NOT_NAME.has(value) && !GENERIC.has(value) && !DEPARTMENT.test(value) && !NOT_NAME_WORDS.test(value) && !LEADING.test(value);

/** Speaker labels, chat display names, Latin-letter names, mentions and hiragana names. */
function speakers(text: string, hits: Hit[]): void {
  // 鈴木：… / 【小野寺】… / 片桐）… / 高橋（PM）：…  (at the start of a line, known surnames only)
  const lead = '^[ 　\\t]*(?:[・\\-*＊●○■□◆◇>＞]+[ 　]*)?';
  for (const m of text.matchAll(re(`${lead}(?:【(?<b>[^】\\n]{2,9})】|(?<n>[${HAN}]{2,4}(?:[ 　][${HAN}]{1,3})?)(?:[（(][^）)\\n]{1,10}[）)])?[ 　]*(?:[：:]|[）)](?=\\S)))`,'gmud'))) {
    const [s,e] = group(m,'b') ?? group(m,'n')!;
    if (looksLikeName(text.slice(s,e))) push(hits,text,s,e,'PERSON',2);
  }
  // [9:02] tanaka: … (chat logs)
  for (const m of text.matchAll(re(`^[ 　]*\\[?\\d{1,2}:\\d{2}(?::\\d{2})?\\]?[ 　]+(?<name>[^:：\\n\\[\\]]{1,24}?)[ 　]*[:：][ 　]`,'gmud'))) {
    const [s,e] = group(m,'name')!;
    const name = text.slice(s,e);
    // A handle (tanaka, t.suzuki), a Latin full name, a katakana name or a listed Japanese name; not 開会 or 休憩.
    if (/^[A-Za-z][\w.\-]{1,20}(?: [A-Z][a-z]+)?$/.test(name) || looksLikeName(name) || new RegExp(`^[${KATA}]{2,10}(?:[ 　・][${KATA}]{2,10})?$`,'u').test(name) && !GENERIC_KATAKANA.test(name) && !ROLE_KATAKANA.test(name))
      push(hits,text,s,e,'PERSON',2);
  }
  // Taro Yamada  10:02 (a display name on its own line followed by the time)
  for (const m of text.matchAll(re(`^(?<name>[A-Z][a-z]+(?: [A-Z][a-z]+){0,2}|[${HAN}]{2,4}(?:[ 　][${HAN}]{1,3})?)[ 　]{1,4}\\d{1,2}:\\d{2}[ 　]*$`,'gmud'))) {
    const [s,e] = group(m,'name')!;
    const name = text.slice(s,e);
    if (/^[A-Z]/.test(name) ? !/^(?:Start|End|Open|Close|Break|Lunch|Meeting|Session|Room|Day|Time)\b/.test(name) : looksLikeName(name)) push(hits,text,s,e,'PERSON',2);
  }
  // Taro Yamada / Kenji Ito (one of the words is a known surname)
  for (const m of text.matchAll(re(`\\b(?<a>[A-Z][a-z]{1,14}) (?<b>[A-Z][a-z]{1,14})\\b`))) {
    if (isRomajiSurname(m.groups!.a) || isRomajiSurname(m.groups!.b)) push(hits,text,m.index!,m.index!+m[0].length,'PERSON',2);
  }
  // @高橋 / @Kenji Ito
  for (const m of text.matchAll(re(`(?<![\\w.])[@＠](?<name>[A-Z][a-z]+(?: [A-Z][a-z]+)?|[${HAN}]{2,4})`))) {
    const [s,e] = group(m,'name')!;
    const name = text.slice(s,e);
    if (/^(?:Here|Channel|All|Everyone|Team)$/.test(name)) continue;
    if (/^[A-Z]/.test(name) || looksLikeName(name) || plausibleName(name)) push(hits,text,s,e,'PERSON',2);
  }
  // yamadaさん
  for (const m of text.matchAll(re(`(?<![A-Za-z])(?<name>[a-z]{2,14})(?=[ 　]?${HONORIFIC})`))) {
    if (isRomajiSurname(m.groups!.name)) push(hits,text,m.index!,m.index!+m[0].length,'PERSON',2);
  }
  // けんたくん / よしこさん
  // Only after a line start, space, punctuation or bracket: after kanji the hiragana is a particle (資料がたくさん).
  for (const m of text.matchAll(re(`(?<=^|[\\s　、。,.!?！？「『（(【\\[@＠・:：])(?<name>[${HIRA}]{2,4})(?=(?:さん|くん|ちゃん)(?:(?![${HIRA}])|(?:に|は|が|の|も|へ|を|から|より|って|と(?!う|か|も))))`,'gmud'))) {
    const name = m.groups!.name;
    if (KANA_NOT_NAME.test(name) || /^(?:お|ご)/u.test(name) && name.length <= 3 || /[でにをはがとのもへや]$/u.test(name)) continue;
    push(hits,text,m.index!,m.index!+m[0].length,'PERSON',2);
  }
  // 部長　五十嵐 透 / 代表社員 久我 正臣 (a title, then a spaced full name)
  for (const m of text.matchAll(re(`(?:代表取締役社長|代表取締役|代表社員|代表理事|取締役|社長|会長|部長|課長|係長|主任|室長|所長|支店長|マネージャー|リーダー)[ 　]+(?<name>[${HAN}]{1,4}[ 　][${HAN}]{1,3})(?![${HAN}])`))) {
    const [s,e] = group(m,'name')!;
    const [family,given] = text.slice(s,e).split(/[ 　]/);
    // A listed surname, or a short name that ends the line (a signature).
    const endsLine = /^[ 　]*(?:$|\r?\n)/u.test(text.slice(e));
    if (DEPARTMENT.test(given) || GENERIC.has(given) || NOT_NAME_WORDS.test(given) || DEPARTMENT.test(family) || GENERIC.has(family)) continue;
    if (surnameAt(family) || endsLine && family.length <= 3 && given.length <= 2) push(hits,text,s,e,'PERSON',2);
  }
  // 柏木先生 / 井上教授 (a title that never follows a department)
  for (const m of text.matchAll(re(`(?<![${HAN}])(?<name>[${HAN}]{2,3})(?=先生|教授|准教授|弁護士|税理士|医師|博士)`))) {
    const name = m.groups!.name;
    if (NOT_NAME.has(name) || GENERIC.has(name) || DEPARTMENT.test(name) || /^(?:顧問|主治|担任|専任|外部|指導|主任|担当|名誉|客員|特任|助|准|大学|学校|歯科|内科|外科|専門|産業|開業|勤務|女性|男性|若手|新人|現役|講師|代表|一般|各|皆|諸|名|元|前|現|新|旧)$/u.test(name) || /[学校院科]$/u.test(name)) continue;
    push(hits,text,m.index!,m.index!+name.length,'PERSON',2);
  }
}

interface Line { start: number; text: string }
const linesOf = (text: string): Line[] => {
  const lines: Line[] = [];
  let start = 0;
  for (const part of text.split('\n')) { lines.push({start,text:part.replace(/\r$/,'')}); start += part.length + 1; }
  return lines;
};

/** Columns of CSV/TSV tables whose header names a person, organization or address. */
function tables(text: string, hits: Hit[]): void {
  const headers: [RegExp, Category][] = [
    [/^(?:氏名|名前|お名前|担当者?|社員名|作成者|申請者|参加者|出席者|営業担当|顧客担当|フリガナ|ふりがな|姓名|Name|name)$/u,'PERSON'],
    [/^(?:会社名|社名|企業名|顧客名|取引先名?|所属会社|法人名|団体名|顧客|取引先)$/u,'ORG'],
    [/^(?:住所|所在地|ご住所)$/u,'LOCATION'],
  ];
  const lines = linesOf(text);
  for (let i = 0; i < lines.length; i++) {
    const sep = lines[i].text.includes('\t') ? '\t' : lines[i].text.includes(',') ? ',' : '';
    if (!sep) continue;
    const head = lines[i].text.split(sep).map(cell => cell.trim());
    const columns = head.map(cell => headers.find(([pattern]) => pattern.test(cell))?.[1]);
    if (!columns.some(Boolean)) continue;
    let j = i + 1;
    for (; j < lines.length && lines[j].text.split(sep).length === head.length; j++) {
      let offset = lines[j].start;
      for (const [k,cell] of lines[j].text.split(sep).entries()) {
        const category = columns[k];
        const value = cell.trim();
        const lead = cell.length - cell.trimStart().length;
        const skip = !value || /^[-－ー―*＊]+$/.test(value) || category === 'PERSON' && (DEPARTMENT.test(value) || NOT_NAME_WORDS.test(value) || NOT_NAME.has(value));
        if (category && !skip) push(hits,text,offset+lead,offset+lead+value.length,category,4);
        offset += cell.length + sep.length;
      }
    }
    i = j - 1;
  }
}

/** 出席：羽田、三浦、国分 / 当社 高橋（PM）、中村、東海林 — the other names in a list that has one. */
function nameLists(text: string, accepted: Hit[]): Hit[] {
  const found: Hit[] = [];
  const label = /(?:出席者?|参加者?|欠席者?|メンバー|出張者|面談者|同席者?|参加予定者?|CC|Cc|cc|宛先|招待者?)[ 　]*[:：][ 　]*/u;
  // Hits sorted by start, searched per line, so long lines and tables stay linear.
  const sorted = [...accepted].sort((a,b) => a.start-b.start);
  const firstFrom = (pos: number) => { let lo = 0, hi = sorted.length; while (lo < hi) { const mid = (lo+hi) >> 1; if (sorted[mid].start < pos) lo = mid+1; else hi = mid; } return lo; };
  for (const line of linesOf(text)) {
    if (!/[、,，]/.test(line.text)) continue;
    const labelMatch = line.text.match(label);
    const body = line.start + (labelMatch ? labelMatch.index! + labelMatch[0].length : 0);
    const end = line.start + line.text.length;
    const inLine: Hit[] = [];
    for (let i = firstFrom(body); i < sorted.length && sorted[i].start < end; i++) if (sorted[i].end <= end) inLine.push(sorted[i]);
    if (!labelMatch && !inLine.some(h => h.category === 'PERSON')) continue;
    const items = text.slice(body,end).split(/[、,，]/);
    // Without a label, every item must be short, so a sentence with a comma is not a list.
    if (!labelMatch && items.some(item => item.trim().length > 16)) continue;
    let offset = body, k = 0;
    for (const item of items) {
      let s = offset, e = offset + item.length;
      offset = e + 1;
      if (item.length > 40) continue;
      while (k < inLine.length && inLine[k].end <= s) k++;
      const here: Hit[] = [];
      for (let i = k; i < inLine.length && inLine[i].start < e; i++) here.push(inLine[i]);
      // Skip an organization or 当社 in front, and a note or title behind.
      const org = here.find(h => h.category === 'ORG' && h.start >= s && h.start - s <= 2 && h.end < e);
      if (org) s = org.end;
      let value = text.slice(s,e);
      const head = value.match(/^[ 　]*(?:(?:当社|弊社|自社|社内|社外)[ 　]*)?/u)![0];
      s += head.length; value = value.slice(head.length);
      const tail = value.match(new RegExp(`(?:[（(][^）)]*[）)]|${HONORIFIC}|${TITLE}|[ 　。.]|以上)*$`,'u'))![0];
      e -= tail.length; value = value.slice(0,value.length-tail.length);
      if (!value || here.some(h => h.start < e && s < h.end)) continue;
      if (looksLikeName(value) || plausibleName(value)) found.push({start:s,end:e,category:'PERSON',rank:2});
    }
  }
  return found;
}

/** 如月 遥（キサラギ ハルカ） / 久我 正臣（Masaomi Kuga）: the reading after a detected name. */
function readings(text: string, accepted: Hit[]): Hit[] {
  const found: Hit[] = [];
  for (const hit of accepted) {
    if (hit.category !== 'PERSON') continue;
    const m = text.slice(hit.end, hit.end + 40).match(new RegExp(`^[ 　]*[（(](?<r>[${KATA}ｦ-ﾟ]+(?:[ 　][${KATA}ｦ-ﾟ]+)?|[A-Z][a-z]+ [A-Z][a-z]+)[）)]`,'u'));
    if (!m || ROLE_KATAKANA.test(m.groups!.r) || GENERIC_KATAKANA.test(m.groups!.r)) continue;
    const s = hit.end + m[0].indexOf(m.groups!.r);
    found.push({start:s,end:s+m.groups!.r.length,category:'PERSON',rank:2});
  }
  return found;
}

const resolve = (hits: Hit[]): Hit[] =>
  selectNonOverlapping([...hits].sort((a,b)=>b.rank-a.rank || (b.end-b.start)-(a.end-a.start) || a.start-b.start));

/**
 * view is the text with full-width alphanumerics and spaces folded one-for-one (see ruleView),
 * so rules match ＡＢＣ株式会社 like ABC株式会社; candidates keep the original surface text.
 */
export function detectContext(text: string, view: string = text): Candidate[] {
  const hits: Hit[] = [];
  for (const detect of [labelled,secrets,organizations,facilities,people,projects,addresses,speakers,tables]) detect(view,hits);
  const first = resolve(hits);
  const second = resolve([...first,...propagate(view,first)]);
  // Lists and readings build on names found so far; their additions are propagated too.
  const added = resolve([...second,...nameLists(view,second),...readings(view,second)]);
  const all = resolve([...added,...propagate(view,added)]);
  return all.sort((a,b)=>a.start-b.start).map(hit=>candidate(text,hit.start,hit.end,hit.category,'rule'));
}
