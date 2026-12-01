import { expect,it,vi } from 'vitest';
import catalog from '../src/content/ja.json';
import { t,htmlText } from '../src/content/text';
import { appTemplate } from '../src/ui/template';
vi.mock('../src/model/config',()=>({appBase:()=> 'https://example.test/project/'}));
it('formats changing counts and treats replacement values as literal text',()=>{
  expect(t('input.length',{count:10,max:20000})).toContain('20000');
  expect(t('input.length',{count:10,max:20000})).not.toContain('{count}');
  expect(t('manual.selected',{text:'{text} $& <script>'})).toContain('{text} $& <script>');
  expect(htmlText('manual.selected',{text:'"<&'})).toContain('&quot;&lt;&amp;');
});
it('reflects catalog edits in visible labels and escapes markup in attributes',()=>{
  const label=catalog.messages['button.check'];const placeholder=catalog.messages['input.placeholder'];
  try{
    catalog.messages['button.check']='確認 & 開始';
    catalog.messages['input.placeholder']='"><img src=x onerror=alert(1)>';
    const template=appTemplate();
    expect(template).toContain('確認 &amp; 開始');
    expect(template).toContain('placeholder="&quot;&gt;&lt;img src=x onerror=alert(1)&gt;"');
    expect(template).not.toContain('<img src=x');
  }finally{catalog.messages['button.check']=label;catalog.messages['input.placeholder']=placeholder;}
});
it('names the rule check after what it finds and keeps the help in step with it',()=>{
  expect(t('button.check')).toBe('機密情報の候補を探す');
  expect(t('help.paragraph01')).toContain('「機密情報の候補を探す」');
  expect(t('help.paragraph01.rulesOnly')).toContain('「機密情報の候補を探す」');
});
