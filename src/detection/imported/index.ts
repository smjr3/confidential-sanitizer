import { t } from '../../content/text';
import { MAX_LENGTH, MAX_PATTERN_CHARS, MAX_SCAN_STEPS, formatLimit } from '../../security/policy';
import { MAX_CSV_BYTES, validateRows, type RestoreRow } from '../../restore';
import { CATEGORIES, candidate, type Candidate, type Category } from '../types';
import { foldForMatch } from './fold';

export interface ImportedRow extends RestoreRow { category: Category }
interface Trie { next: Map<string,Trie>; rows?: ImportedRow[] }

/** Compile once per CSV; scan only on checks/import, never on each keystroke. */
export class ImportedDictionary {
  readonly rows: readonly ImportedRow[];
  readonly reserved: ReadonlySet<string>;
  private root: Trie = {next:new Map()};
  constructor(rows: readonly RestoreRow[]) {
    validateRows(rows);
    if(rows.reduce((size,row)=>size+row.original.length,0)>MAX_PATTERN_CHARS)throw new Error(t('import.tooComplex'));
    const unique=new Map<string,ImportedRow>();
    for(const row of rows) {
      if(!row.original.trim() || row.original===row.replacement || row.replacement!==row.replacement.trim())throw new Error(t('import.invalid'));
      const inferred=/^<([A-Z_]+)_\d+>$/.exec(row.replacement)?.[1];
      const category=CATEGORIES.includes(row.category as Category) ? row.category as Category : CATEGORIES.includes(inferred as Category) ? inferred as Category : 'OTHER';
      const old=unique.get(row.original);
      if(old && (old.replacement!==row.replacement || old.category!==category))throw new Error(t('import.conflict',{original:row.original}));
      unique.set(row.original,{...row,category});
    }
    this.rows=[...unique.values()];
    this.reserved=new Set(this.rows.map(row=>row.replacement));
    // Rows whose spellings differ only in width or case share a node; an exact spelling wins at match time.
    for(const row of this.rows) {
      const key=foldForMatch(row.original).folded;
      let node=this.root;
      for(let i=0;i<key.length;i++) {
        const char=key[i];
        if(!node.next.has(char))node.next.set(char,{next:new Map()});
        node=node.next.get(char)!;
      }
      (node.rows??=[]).push(row);
    }
  }
  find(text:string):Candidate[] {
    if(text.length>MAX_LENGTH)throw new Error(t('import.textLarge',{max:formatLimit(MAX_LENGTH)}));
    const found:Candidate[]=[];
    const {folded,starts}=foldForMatch(text);
    let work=0,size=text.length;
    // Leftmost, longest literal match on the folded view. Do not interpret regex or rescan replacements.
    for(let at=0;at<folded.length;) {
      let node=this.root,rows:ImportedRow[]|undefined,stop=at;
      for(let i=at;i<folded.length;i++) {
        if(++work>MAX_SCAN_STEPS)throw new Error(t('import.tooComplex'));
        const next=node.next.get(folded[i]);if(!next)break;node=next;
        if(node.rows){rows=node.rows;stop=i+1;}
      }
      if(rows) {
        const start=starts[at],end=starts[stop],surface=text.slice(start,end);
        const match=rows.find(row=>row.original===surface) ?? rows[0];
        size+=Math.max(0,match.replacement.length-(end-start));
        if(size>MAX_CSV_BYTES)throw new Error(t('import.outputLarge'));
        found.push(this.toCandidate(text,start,end,match));
        at=stop;
      } else at++;
    }
    return found;
  }
  /** A variant spelling shares the row's symbol; restore mappings record the list's spelling so one symbol keeps one original. */
  private toCandidate(text:string,start:number,end:number,row:ImportedRow):Candidate {
    const item:Candidate={...candidate(text,start,end,row.category,'import'),replacement:row.replacement};
    if(item.text!==row.original)item.canonical=row.original;
    return item;
  }
}

/** Avoid duplicate automatic rows and prevent unchecked imports from reappearing as rule/AI matches. */
export function preferImported(candidates:Candidate[]):Candidate[] {
  const imported=candidates.filter(item=>item.method==='import').sort((a,b)=>a.start-b.start);
  if(!imported.length)return candidates;
  return candidates.filter(item=>{
    if(item.method==='import')return true;
    let lo=0,hi=imported.length;
    while(lo<hi){const mid=(lo+hi)>>>1;if(imported[mid].start<=item.start)lo=mid+1;else hi=mid;}
    const owner=imported[lo-1];
    return !owner || owner.end<item.end;
  });
}
