import { Window } from 'happy-dom';
import { beforeEach,afterEach,it,expect,vi } from 'vitest';
import { t } from '../src/content/text';
const mocked=vi.hoisted(()=>({available:vi.fn(),analyze:vi.fn(),dispose:vi.fn()}));
vi.mock('../src/model/loader',()=>({ModelLoader:class {analyze=mocked.analyze;dispose=mocked.dispose;}}));
vi.mock('../src/model/availability',()=>({modelAvailable:mocked.available}));
let window:Window;
const saved:{name:string;content:string}[]=[];
beforeEach(async()=>{
  vi.resetModules();vi.clearAllMocks();saved.length=0;
  window=new Window({url:'https://example.test/project/'});
  Object.defineProperty(window,'confirm',{value:()=>true,configurable:true});
  for(const key of ['document','location','navigator'])vi.stubGlobal(key,(window as any)[key]);
  vi.stubGlobal('window',window);
  window.document.body.innerHTML='<div id="app"></div>';
  mocked.available.mockResolvedValue(false);
  const blobs=new Map<string,Blob>();
  vi.spyOn(URL,'createObjectURL').mockImplementation((blob:any)=>{const url=`blob:${blobs.size}`;blobs.set(url,blob);return url;});
  vi.spyOn(URL,'revokeObjectURL').mockImplementation(()=>{});
  (window as any).HTMLAnchorElement.prototype.click=async function(){saved.push({name:this.download,content:await blobs.get(this.href)!.text()});};
  await import('../src/main');
});
afterEach(async()=>{await window.happyDOM.abort();vi.restoreAllMocks();vi.unstubAllGlobals();});
const el=(id:string)=>window.document.getElementById(id) as any;
const tick=()=>new Promise(r=>setTimeout(r,0));
function input(text:string){el('source').value=text;el('source').dispatchEvent(new window.Event('input'));}
function addRule(kind:string,pattern:string,category:string){
  el('custom-kind').value=kind;el('custom-kind').dispatchEvent(new window.Event('change'));
  el('custom-pattern').value=pattern;el('custom-category').value=category;el('custom-add').click();
}
it('adds rules from the dialog, applies them to the current text and to later checks',()=>{
  input('サンプル社のタロウです。EMP-123456');el('check').click();
  expect(el('output').value).toContain('サンプル社');
  el('custom-open').click();
  addRule('term','サンプル社','ORG');
  expect(el('output').value).toBe('<ORG_01>のタロウです。EMP-123456');
  addRule('regex','EMP-\\d{6}','OTHER');
  addRule('term','タロウ','PERSON');
  expect(el('output').value).toBe('<ORG_01>の<PERSON_01>です。<OTHER_01>');
  expect(el('custom-open').textContent).toBe(t('custom.buttonCount',{count:3}));
  expect(el('candidates').textContent).toContain(t('method.custom'));
  input('タロウとサンプル社');el('check').click();
  expect(el('output').value).toBe('<PERSON_01>と<ORG_01>');
  el('custom-rows').querySelector('button').click();
  expect(el('output').value).toBe('<PERSON_01>とサンプル社');
});
it('shows validation errors without adding the rule',()=>{
  addRule('regex','(','ORG');
  expect(el('custom-status').textContent).toBe(t('custom.badRegex'));
  addRule('term','サンプル社','ORG');addRule('term','サンプル社','ORG');
  expect(el('custom-status').textContent).toBe(t('custom.duplicate'));
  expect(el('custom-rows').children.length).toBe(1);
});
it('saves rules only to a file the user asks for and loads them back',async()=>{
  const setItem=vi.spyOn(window.localStorage,'setItem');
  addRule('term','サンプル社','ORG');addRule('regex','EMP-\\d{6}','OTHER');
  el('custom-save').click();await tick();
  expect(saved[0].name).toBe(t('file.customRules'));
  expect(JSON.parse(saved[0].content).rules).toHaveLength(2);
  expect(setItem).not.toHaveBeenCalled();
  el('custom-clear').click();
  expect(el('custom-rows').children.length).toBe(0);
  const file=new (window as any).File([saved[0].content],'rules.json',{type:'application/json'});
  Object.defineProperty(el('custom-file'),'files',{value:[file],configurable:true});
  el('custom-file').dispatchEvent(new window.Event('change'));await tick();await tick();
  expect(el('custom-rows').children.length).toBe(2);
  input('サンプル社 EMP-000001');el('check').click();
  expect(el('output').value).toBe('<ORG_01> <OTHER_01>');
});
it('keeps the current rules when a file is invalid',async()=>{
  addRule('term','サンプル社','ORG');
  const file=new (window as any).File(['{"format":"x"}'],'bad.json');
  Object.defineProperty(el('custom-file'),'files',{value:[file],configurable:true});
  el('custom-file').dispatchEvent(new window.Event('change'));await tick();await tick();
  expect(el('custom-status').textContent).toContain(t('custom.fileInvalid'));
  expect(el('custom-rows').children.length).toBe(1);
});
it('records the registered spelling for variants in the mapping so restore stays one-to-one',()=>{
  addRule('term','Acme社','ORG');
  input('ACME社とＡｃｍｅ社');el('check').click();
  expect(el('output').value).toBe('<ORG_01>と<ORG_01>');
  addRule('term','acme社','PERSON');
  expect(el('custom-status').textContent).toBe(t('custom.duplicate'));
});
