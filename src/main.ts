import { setupRestore } from './ui/restore';
import { detectRules } from './detection/regex';
import { mapNerEntities } from './detection/ner';
import { addManual } from './detection/manual';
import { CATEGORIES, CATEGORY_LABELS, type Candidate, type Category } from './detection/types';
import { applyAssignments, assignments, withCategories, type Assignment } from './anonymize';
import { mappingFromAssignments, mappingCsv, mappingTsv, type MappingRow } from './anonymize/report';
import { mergeCandidates } from './detection/state';
import type { Method } from './detection/types';
import { CandidateTable } from './ui/candidates';
import { ModelLoader } from './model/loader';
import { appBase } from './model/config';
import { modelAvailable } from './model/availability';
import { MAX_LENGTH, formatLimit } from './security/policy';
import { t } from './content/text';
import { appTemplate } from './ui/template';
import { showLocalAi } from './ui/features';
import { setupMappingImport } from './ui/import-mapping';
import { ImportedDictionary, preferImported } from './detection/imported';
import { CustomRuleSet } from './detection/custom';
import { setupCustomRules } from './ui/custom-rules';

const app = document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML = appTemplate();
document.title=t('app.title');
const $ = <T extends HTMLElement>(id:string) => document.getElementById(id) as T;
const source = $<HTMLTextAreaElement>('source');
const output = $<HTMLTextAreaElement>('output');
const status = $<HTMLParagraphElement>('status');
const checkStatus=$<HTMLParagraphElement>('check-status');
/** Above this length a check or redraw can take long enough to need a visible "working" state. */
const SLOW_TEXT_LENGTH=20_000;
const isSlowText=():boolean => source.value.length>SLOW_TEXT_LENGTH;
/** Resolve after the browser has painted, so a busy message is on screen before blocking work starts. */
const afterPaint=():Promise<void> => new Promise(resolve=>window.requestAnimationFrame(()=>window.setTimeout(resolve,0)));
function setWorking(working:boolean):void {
  document.body.classList.toggle('is-working',working);
  $('mask-workbar').setAttribute('aria-busy',String(working));
}
let redrawPending=false;
/** Redraw now for short texts; for long ones show that the change is being applied first. */
function scheduleRefresh():void {
  if(!isSlowText()){refresh();return;}
  if(redrawPending)return;
  redrawPending=true;
  const previous=checkStatus.textContent;
  checkStatus.textContent=t('check.applying');setWorking(true);
  void afterPaint().then(()=>{
    redrawPending=false;
    refresh();
    if(checkStatus.textContent===t('check.applying'))checkStatus.textContent=previous;
    if(!busy)setWorking(false);
  });
}
const filter=$<HTMLDetailsElement>('category-filter');
const help=$<HTMLDialogElement>('help-dialog');
function closeFilter(restoreFocus=false):void {
  filter.open=false;
  if(restoreFocus)filter.querySelector('summary')!.focus({preventScroll:true});
}
document.addEventListener('pointerdown',event=>{if(!filter.contains(event.target as Node))closeFilter();});
document.addEventListener('focusin',event=>{if(!filter.contains(event.target as Node))closeFilter();});
$('help-open').addEventListener('click',()=>{closeFilter();if(!help.open)help.showModal();});
function closeHelp():void { help.close();$('help-open').focus({preventScroll:true}); }
$('help-close').addEventListener('click',closeHelp);
help.addEventListener('click',event=>{if(event.target===help)closeHelp();});
help.addEventListener('cancel',event=>{event.preventDefault();closeHelp();});
document.addEventListener('keydown',event=>{
  if(event.key!=='Escape')return;
  if(help.open){event.preventDefault();closeHelp();}
  else if(filter.open){event.preventDefault();closeFilter(true);}
});
function setInputView(review:boolean,focusTab=false):void {
  $('edit-pane').hidden=review;$('review-pane').hidden=!review;
  if(review&&previewDirty)renderPreview();
  for(const [id,active] of [['tab-edit',!review],['tab-review',review]] as const){
    const tab=$<HTMLButtonElement>(id);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
    if(active&&focusTab)tab.focus({preventScroll:true});
  }
  if(!review)clearSelection();
}
for(const [id,review] of [['tab-edit',false],['tab-review',true]] as const){
  $(id).addEventListener('click',()=>setInputView(review));
  $(id).addEventListener('keydown',event=>{
    if(['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){
      event.preventDefault();setInputView(event.key==='Home'?false:event.key==='End'?true:!review,true);
    }
  });
}

let candidates: Candidate[] = [];
let revision = 0;
let busy = false;
let checkingRules = false;
let checked = false;
let selected: {start:number;end:number} | null = null;
const loader = new ModelLoader();
let nerRun=0;
let renderVersion=0;
let report:MappingRow[]=[];
let dictionary:ImportedDictionary|null=null;
let customRules=new CustomRuleSet();
const restore=setupRestore(()=>({rows:report,busy}),saveText);
const table=new CandidateTable($('candidates'),()=>candidates,scheduleRefresh,message=>{status.textContent=message;});
function updateCheckButtons():void {
  for(const id of ['check','check-ai'])$<HTMLButtonElement>(id).disabled=busy || !source.value.trim();
  $('check').textContent=t(busy&&checkingRules?'button.searching':'button.check');
  $('check-ai').textContent=t(busy?'button.checking':'button.checkAi');
}
function cancelNer():void {
  nerRun++;
  if(busy)loader.dispose();
  busy=false;
  updateCheckButtons();
  checkStatus.textContent='';
}
const selectedCategories = new Set<Category>(CATEGORIES);
const categoryBoxes = new Map<Category,HTMLInputElement>();
for (const name of CATEGORIES) {
  const label = document.createElement('label');
  const box = document.createElement('input'); box.type='checkbox'; box.checked=true; box.value=name;
  box.addEventListener('change', () => {
    if (box.checked) selectedCategories.add(name); else selectedCategories.delete(name);
    scheduleRefresh();
  });
  categoryBoxes.set(name,box);
  label.append(box,document.createTextNode(CATEGORY_LABELS[name]));
  $('category-options').append(label);
}
function setAllCategories(enabled:boolean): void {
  selectedCategories.clear();
  for (const name of CATEGORIES) {
    if (enabled) selectedCategories.add(name);
    categoryBoxes.get(name)!.checked=enabled;
  }
  refresh();
}
$('select-all-categories').addEventListener('click', () => setAllCategories(true));
$('clear-all-categories').addEventListener('click', () => setAllCategories(false));

let previewSpans:Assignment[]=[];
let previewDirty=true;
/** Characters per preview block. Blocks end at line breaks so the visible layout is unchanged. */
const PREVIEW_BLOCK=4000;
function renderPreview(): void {
  previewDirty=false;
  const preview = $('highlight');
  const previewScroll=preview.scrollTop;
  if (!source.value) { preview.textContent = t('view.empty'); return; }
  // Off-screen blocks skip layout (content-visibility), which keeps long texts responsive.
  const fragment=document.createDocumentFragment();
  let block=document.createElement('div'),blockSize=0;
  block.className='preview-block';
  const appendText=(text:string):void => {
    while (text) {
      const breakAt=blockSize+text.length>PREVIEW_BLOCK ? text.indexOf('\n',Math.max(0,PREVIEW_BLOCK-blockSize-1)) : -1;
      if (breakAt<0) { block.append(text); blockSize+=text.length; return; }
      block.append(text.slice(0,breakAt+1));
      fragment.append(block);
      block=document.createElement('div');block.className='preview-block';blockSize=0;
      text=text.slice(breakAt+1);
    }
  };
  let cursor = 0;
  for (const {candidate:item,replacement} of previewSpans) {
    appendText(source.value.slice(cursor,item.start));
    const mark = document.createElement('mark');
    mark.textContent = item.text;
    mark.dataset.method = item.method;
    mark.title = t('candidate.previewTitle',{category:CATEGORY_LABELS[item.category],replacement});
    block.append(mark);blockSize+=item.text.length;
    cursor = item.end;
  }
  appendText(source.value.slice(cursor));
  if (block.childNodes.length) fragment.append(block);
  preview.replaceChildren(fragment);
  preview.scrollTop=previewScroll;
}
function refresh(): void {
  renderVersion++;
  updateCheckButtons();
  $('length').textContent = t('input.length',{count:source.value.length,max:formatLimit(MAX_LENGTH)});
  $('category-filter-count').textContent = selectedCategories.size === CATEGORIES.length ? t('filter.all') : t('filter.selected',{count:selectedCategories.size});
  const visible=preferImported(candidates);
  const effective = withCategories(visible, selectedCategories);
  const spans=assignments(effective,dictionary?.reserved);
  const nextOutput=checked ? applyAssignments(source.value,spans) : '';
  // Re-assigning an identical long value still forces the browser to lay the textarea out again.
  if (output.value!==nextOutput) output.value=nextOutput;
  report=mappingFromAssignments(spans);
  const copy = $<HTMLButtonElement>('copy');
  copy.disabled = !checked || !source.value;
  $<HTMLButtonElement>('download-txt').disabled = copy.disabled;
  copy.textContent = t('button.copy');
  $('copy-feedback').textContent = '';
  $('mapping-feedback').textContent = '';
  $<HTMLElement>('output-warning').hidden = !checked || !source.value || spans.length > 0;
  previewSpans=spans;
  // Laying out the highlighted copy of a long text is the slowest step, so only do it while it is visible.
  if (!$('review-pane').hidden) renderPreview(); else previewDirty=true;
  const groupCount=table.update(visible,spans,selectedCategories);
  $('count').textContent=t('candidates.summary',{groups:groupCount,count:spans.length});
  $('replacement-total').textContent=t('candidates.count',{count:spans.length});
  $('candidates-empty').hidden=candidates.length>0;
  $<HTMLButtonElement>('copy-mapping').disabled=!report.length;
  $<HTMLButtonElement>('download-mapping').disabled=!report.length;
  restore.updateAvailability();
}
setupMappingImport(next=>{
  // Validate matching limits before changing the current dictionary or cancelling AI.
  const found=next?.find(source.value) ?? [];
  if(next && (dictionary || candidates.length || busy) && !window.confirm(t('import.confirmOverwrite')))return false;
  cancelNer();dictionary=next;
  candidates=mergeCandidates(candidates.filter(item=>item.method!=='import'),found,[]);
  if(next && source.value)checked=true;
  clearSelection();refresh();
  status.textContent=t(next?'import.loaded':'import.cleared');
  return true;
});
setupCustomRules(next=>{
  customRules=next;
  if(!checked)return;
  // Re-run only the custom rules so other detections and the user's edits stay as they are.
  try{candidates=mergeCandidates(candidates,customRules.find(source.value),['custom']);status.textContent=t('custom.applied');}
  catch(e){status.textContent=(e as Error).message;}
  refresh();
},(name,content,mime)=>saveText(name,content,mime));
function merge(incoming:Candidate[], methods:Method[]):void {
  candidates=mergeCandidates(candidates,incoming,methods);
  refresh();
}
function clearSelection(): void {
  selected=null;
  $('selected-text').textContent=t('manual.prompt');
  $<HTMLButtonElement>('manual').disabled=true;
}
function captureSelection(): void {
  const preview = $('highlight');
  const selection = window.getSelection();
  if (!selection || selection.isCollapsed || !selection.rangeCount) { clearSelection(); return; }
  const range = selection.getRangeAt(0);
  if (!preview.contains(range.startContainer) || !preview.contains(range.endContainer)) { clearSelection(); return; }
  const before = document.createRange();
  before.selectNodeContents(preview);
  before.setEnd(range.startContainer,range.startOffset);
  const start = before.toString().length;
  const end = start + range.toString().length;
  if (!source.value.slice(start,end).trim()) { clearSelection(); return; }
  selected={start,end};
  $('selected-text').textContent=t('manual.selected',{text:source.value.slice(start,end)});
  $<HTMLButtonElement>('manual').disabled=false;
}
$('highlight').addEventListener('mouseup',captureSelection);
$('highlight').addEventListener('keyup',captureSelection);
source.addEventListener('input', () => { revision++; cancelNer(); candidates=[]; checked=false; clearSelection(); status.textContent=t('status.changed'); refresh(); });
async function runCheck(withAi:boolean):Promise<void> {
  if (busy || !source.value.trim()) return;
  busy=true;
  updateCheckButtons();
  status.textContent='';
  const current = revision;
  const run=++nerRun;
  const input = source.value;
  let rulesComplete=false;
  try {
    if(isSlowText()) {
      // Long texts block the page for a moment: paint the busy state first so the screen does not look frozen.
      checkingRules=true;updateCheckButtons();setWorking(true);
      checkStatus.textContent=t('check.searching');
      await afterPaint();
      if(run!==nerRun || current!==revision)return;
    }
    const imported=dictionary?.find(input) ?? [];
    checked=true;
    setInputView(true);
    merge([...detectRules(input),...customRules.find(input),...imported],['rule','custom','import']);
    rulesComplete=true;
    if(checkingRules){checkingRules=false;setWorking(false);updateCheckButtons();}
    clearSelection();
    if(!withAi){checkStatus.textContent=t(showLocalAi()?'check.rulesDone':'check.rulesDone.rulesOnly');return;}
    checkStatus.textContent=t('check.preparing');
    const available=await modelAvailable(appBase());
    if(run!==nerRun || current!==revision)return;
    if (!available) {
      if (current === revision) checkStatus.textContent=t('check.modelMissing');
      return;
    }
    const entities = await loader.analyze(input, message => { if (run===nerRun && current === revision) checkStatus.textContent=message; });
    if(run!==nerRun || current!==revision)return;
    merge([...detectRules(input),...entities.flatMap(item => mapNerEntities(input,[item],item.offset))],['rule','ner']);
    checkStatus.textContent=t('check.done');
  } catch(e) { if(run===nerRun && current===revision)checkStatus.textContent=t(rulesComplete?'check.partialError':'check.failed',{reason:e instanceof Error ? e.message : t('ai.failed')}); }
  finally { if(checkingRules){checkingRules=false;setWorking(false);} if(run===nerRun){busy=false;updateCheckButtons();restore.updateAvailability();} }
}
$('check').addEventListener('click',()=>{void runCheck(false);});
$('check-ai').addEventListener('click',()=>{void runCheck(true);});
$('manual').addEventListener('click', () => {
  if (!selected) return;
  const found = addManual(source.value,selected.start,selected.end,'OTHER');
  if (!found.length) { status.textContent=t('manual.selectFirst'); return; }
  checked=true;
  candidates=mergeCandidates(candidates,found,[]);
  status.textContent=t('manual.added',{count:found.length,note:selectedCategories.has('OTHER')?'':t('manual.filtered')}); clearSelection(); refresh();
});
$('copy').addEventListener('click', async () => {
  const version=renderVersion;
  try { await navigator.clipboard.writeText(output.value); if(version!==renderVersion)return; $<HTMLButtonElement>('copy').textContent=t('button.copied'); $('copy-feedback').textContent=t('copy.success'); }
  catch { if(version!==renderVersion)return; output.focus(); output.select(); $('copy-feedback').textContent=t('copy.failed'); }
});
function saveText(name: string, content: string, mime: string): void {
  const url = URL.createObjectURL(new Blob([content],{type:mime}));
  const link = document.createElement('a'); link.href=url; link.download=name;
  document.body.append(link); link.click(); link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('copy-mapping').addEventListener('click', async () => {
  const rows=report; if (!rows.length) return;
  const version=renderVersion;
  try { await navigator.clipboard.writeText(mappingTsv(rows)); if(version!==renderVersion)return; $('mapping-feedback').textContent=t('mapping.copied'); }
  catch { if(version!==renderVersion)return; $('mapping-feedback').textContent=t('mapping.copyFailed'); }
});
$('download-mapping').addEventListener('click', () => {
  const rows=report; if (!rows.length) return;
  saveText(t('file.mapping'),`\uFEFF${mappingCsv(rows)}`,'text/csv;charset=utf-8');
  $('mapping-feedback').textContent=t('mapping.saved');
});
$('download-txt').addEventListener('click', () => {
  if (!checked || !source.value) return;
  saveText(t('file.output'),output.value,'text/plain;charset=utf-8');
  $('copy-feedback').textContent=t('output.saved');
});
$('clear').addEventListener('click', () => { revision++; cancelNer(); source.value=''; candidates=[]; checked=false; output.value=''; restore.clear(); clearSelection(); status.textContent=t('status.cleared'); loader.dispose(); refresh(); setInputView(false); source.focus({preventScroll:true}); });
refresh();
