import { expect,it } from 'vitest';
import { CustomRuleSet, parseRulesJson, ruleError, rulesToJson, type CustomRule } from '../src/detection/custom';
import { assignments, applyAssignments } from '../src/anonymize';
import { detectRules } from '../src/detection/regex';

const term=(pattern:string,category:CustomRule['category']='ORG'):CustomRule=>({kind:'term',pattern,category});
const regex=(pattern:string,category:CustomRule['category']='OTHER'):CustomRule=>({kind:'regex',pattern,category});

it('finds exact terms that the built-in rules miss and numbers them automatically',()=>{
  const text='サンプル社とタロウの件。サンプル社には明日連絡。';
  expect(detectRules(text).map(c=>c.text)).not.toContain('サンプル社');
  const found=new CustomRuleSet([term('サンプル社'),term('タロウ','PERSON')]).find(text);
  expect(found.map(c=>[c.text,c.category,c.method])).toEqual([['サンプル社','ORG','custom'],['サンプル社','ORG','custom'],['タロウ','PERSON','custom']]);
  expect(applyAssignments(text,assignments(found))).toBe('<ORG_01>と<PERSON_01>の件。<ORG_01>には明日連絡。');
});
it('matches regular expressions on the width-folded view and keeps the original surface text',()=>{
  const text='社員番号 EMP-123456 と ＥＭＰ－６５４３２１';
  const found=new CustomRuleSet([regex('EMP-\\d{6}')]).find(text);
  expect(found.map(c=>c.text)).toEqual(['EMP-123456','ＥＭＰ－６５４３２１']);
});
it('rejects empty, too long, malformed and empty-matching rules',()=>{
  expect(ruleError(term('  '))).toBeTruthy();
  expect(ruleError(term('a'.repeat(201)))).toBeTruthy();
  expect(ruleError(regex('('))).toBeTruthy();
  expect(ruleError(regex('\\d*'))).toBeTruthy();
  expect(ruleError({kind:'term',pattern:'x',category:'NOPE' as any})).toBeTruthy();
  expect(ruleError(regex('ABC-\\d+'))).toBeNull();
  expect(()=>new CustomRuleSet([regex('[')])).toThrow();
});
it('drops duplicates and round-trips through the rules file',()=>{
  const set=new CustomRuleSet([term('サンプル社'),term('サンプル社','PRODUCT'),regex('EMP-\\d{6}')]);
  expect(set.size).toBe(2);
  expect(parseRulesJson(rulesToJson(set.rules))).toEqual(set.rules);
  expect(()=>parseRulesJson('{"rules":[]}')).toThrow();
  expect(()=>parseRulesJson('not json')).toThrow();
  expect(()=>new CustomRuleSet(parseRulesJson('{"format":"confidential-sanitizer-rules-v1","rules":[{"kind":"regex","pattern":"(","category":"ORG"}]}'))).toThrow();
});
it('outranks a built-in rule on the same span but not a manual choice',()=>{
  const text='mail a@example.com';
  const rule=detectRules(text).find(c=>c.category==='EMAIL')!;
  const custom=new CustomRuleSet([regex('a@example\\.com','PERSON')]).find(text);
  expect(assignments([rule,...custom]).map(a=>a.candidate.method)).toEqual(['custom']);
  expect(assignments([rule,...custom,{...custom[0],id:'m',method:'manual',category:'OTHER'}]).map(a=>a.candidate.method)).toEqual(['manual']);
});
it('matches terms regardless of width and ASCII case and gives variants one placeholder',()=>{
  const text='サンプル社とｻﾝﾌﾟﾙ社、ACME社とａｃｍｅ社、Acme社。';
  const found=new CustomRuleSet([term('サンプル社'),term('Acme社','PRODUCT')]).find(text);
  expect(found.map(c=>c.text).sort()).toEqual(['ACME社','Acme社','ｻﾝﾌﾟﾙ社','サンプル社','ａｃｍｅ社'].sort());
  expect(found.find(c=>c.text==='ｻﾝﾌﾟﾙ社')!.canonical).toBe('サンプル社');
  expect(found.find(c=>c.text==='Acme社')!.canonical).toBeUndefined();
  expect(applyAssignments(text,assignments(found))).toBe('<ORG_01>と<ORG_01>、<PRODUCT_01>と<PRODUCT_01>、<PRODUCT_01>。');
});
it('treats terms that differ only in width or case as the same rule',()=>{
  expect(new CustomRuleSet([term('Acme'),term('ＡＣＭＥ','PERSON')]).size).toBe(1);
});
