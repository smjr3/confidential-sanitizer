import { expect,it } from 'vitest';
import { ImportedDictionary } from '../src/detection/imported';
import { foldForMatch } from '../src/detection/imported/fold';
import { applyAssignments,assignments } from '../src/anonymize';
import { mappingCsv,mappingFromAssignments } from '../src/anonymize/report';
import { parseMappingCsv,restoreText } from '../src/restore';

it('folds width and case while keeping offsets into the source',()=>{
  const {folded,starts}=foldForMatch('ＡＢＣ　ｶﾞｲｼｬx');
  expect(folded).toBe('abc ガイシャx');
  expect(starts).toEqual([0,1,2,3,4,6,7,8,9,10]);
});
it('matches width, case and half-width katakana variants with the same symbol and keeps the surface text',()=>{
  const dictionary=new ImportedDictionary([
    {original:'ABC株式会社',replacement:'<ORG_01>',category:'ORG'},
    {original:'カブシキガイシャ',replacement:'<ORG_02>',category:'ORG'},
    {original:'Project Neo',replacement:'<PROJECT_01>',category:'PROJECT'}
  ]);
  const text='ABC株式会社とＡＢＣ株式会社とabc株式会社、ｶﾌﾞｼｷｶﾞｲｼｬ、PROJECT　ＮＥＯ。';
  const found=dictionary.find(text);
  expect(found.map(item=>item.text)).toEqual(['ABC株式会社','ＡＢＣ株式会社','abc株式会社','ｶﾌﾞｼｷｶﾞｲｼｬ','PROJECT　ＮＥＯ']);
  const spans=assignments(found,dictionary.reserved);
  const output=applyAssignments(text,spans);
  expect(output).toBe('<ORG_01>と<ORG_01>と<ORG_01>、<ORG_02>、<PROJECT_01>。');
  const report=mappingFromAssignments(spans);
  expect(report).toEqual([
    {original:'ABC株式会社',replacement:'<ORG_01>',category:'ORG',count:3},
    {original:'カブシキガイシャ',replacement:'<ORG_02>',category:'ORG',count:1},
    {original:'Project Neo',replacement:'<PROJECT_01>',category:'PROJECT',count:1}
  ]);
  // Restore works with the exported mapping and returns the list spelling; the CSV can be imported again.
  const rows=parseMappingCsv(mappingCsv(report)).rows;
  expect(restoreText(output,rows).text).toBe('ABC株式会社とABC株式会社とABC株式会社、カブシキガイシャ、Project Neo。');
  expect(new ImportedDictionary(rows).find(text)).toHaveLength(5);
});
it('prefers an exact spelling when the list has separate rows for variants',()=>{
  const dictionary=new ImportedDictionary([
    {original:'abc',replacement:'<ORG_01>'},
    {original:'ABC',replacement:'<ORG_02>'}
  ]);
  const text='abc ABC Abc ａｂｃ';
  const spans=assignments(dictionary.find(text),dictionary.reserved);
  expect(applyAssignments(text,spans)).toBe('<ORG_01> <ORG_02> <ORG_01> <ORG_01>');
  const rows=parseMappingCsv(mappingCsv(mappingFromAssignments(spans))).rows;
  expect(restoreText(applyAssignments(text,spans),rows).text).toBe('abc ABC abc abc');
});
it('does not split a voiced half-width katakana or match inside it',()=>{
  const dictionary=new ImportedDictionary([{original:'カ',replacement:'<OTHER_01>'}]);
  expect(dictionary.find('ｶﾞ')).toHaveLength(0);
  expect(dictionary.find('ｶ')[0].text).toBe('ｶ');
});
