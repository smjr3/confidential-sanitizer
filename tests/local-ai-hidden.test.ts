import { t } from '../src/content/text';
import { Window } from 'happy-dom';
import { beforeEach,afterEach,it,expect,vi } from 'vitest';
const mocked=vi.hoisted(()=>({available:vi.fn(),analyze:vi.fn(),dispose:vi.fn()}));
vi.mock('../src/model/loader',()=>({ModelLoader:class {analyze=mocked.analyze;dispose=mocked.dispose;}}));
vi.mock('../src/model/availability',()=>({modelAvailable:mocked.available}));
let window:Window;
beforeEach(async()=>{
  vi.resetModules();vi.clearAllMocks();
  window=new Window({url:'https://example.test/project/'});
  for(const key of ['document','location','navigator'])vi.stubGlobal(key,(window as any)[key]);
  vi.stubGlobal('window',window);
  window.document.body.innerHTML='<div id="app"></div>';
  vi.stubEnv('VITE_SHOW_LOCAL_AI','');
  await import('../src/main');
});
afterEach(async()=>{await window.happyDOM.abort();vi.restoreAllMocks();vi.unstubAllGlobals();vi.unstubAllEnvs();});
const el=(id:string)=>window.document.getElementById(id) as any;

it('hides the local AI button and its explanations by default',()=>{
  expect(el('check-ai').hidden).toBe(true);
  expect(el('check').hidden).toBe(false);
  const help=el('help-dialog').textContent;
  expect(help).toContain(t('help.paragraph01.rulesOnly'));
  expect(help).toContain(t('help.paragraph06.rulesOnly'));
  expect(help).toContain(t('privacy.notice.rulesOnly'));
  for(const key of ['help.paragraph01','help.paragraph06','privacy.notice','help.model.title','help.paragraph08','button.checkAi'] as const)expect(help).not.toContain(t(key));
  expect(help).not.toContain('ローカルAI');expect(help).not.toContain('ブラウザ内AI');
});
it('keeps rule-only checks working without AI wording or model access',()=>{
  el('source').value='連絡先 a@example.com';el('source').dispatchEvent(new window.Event('input'));
  el('check').click();
  expect(el('output').value).toBe('連絡先 <EMAIL_01>');
  expect(el('check-status').textContent).toBe(t('check.rulesDone.rulesOnly'));
  expect(el('check-status').textContent).not.toContain('AI');
  expect(mocked.available).not.toHaveBeenCalled();expect(mocked.analyze).not.toHaveBeenCalled();
});
