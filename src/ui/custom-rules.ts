import { htmlText, t } from '../content/text';
import { CATEGORIES, CATEGORY_LABELS, type Category } from '../detection/types';
import { CustomRuleSet, MAX_PATTERN_LENGTH, MAX_RULES_FILE_BYTES, parseRulesJson, ruleError, rulesToJson, sameRule, type CustomRule, type CustomRuleKind } from '../detection/custom';

export function customRulesTemplate(): string {
  const categories = CATEGORIES.map(name => `<option value="${name}"${name === 'ORG' ? ' selected' : ''}>${htmlText('custom.categoryOption', { label: CATEGORY_LABELS[name] })}</option>`).join('');
  return `<dialog id="custom-dialog" aria-labelledby="custom-title"><div class="help-shell">
    <div class="help-heading"><h2 id="custom-title">${htmlText('custom.title')}</h2><button id="custom-close">${htmlText('button.close')}</button></div>
    <div class="help-content"><p>${htmlText('custom.help')}</p>
      <div class="custom-form">
        <label>${htmlText('custom.kind')}<select id="custom-kind"><option value="term">${htmlText('custom.kind.term')}</option><option value="regex">${htmlText('custom.kind.regex')}</option></select></label>
        <label class="custom-pattern">${htmlText('custom.pattern')}<input id="custom-pattern" type="text" maxlength="${MAX_PATTERN_LENGTH}" spellcheck="false" autocomplete="off" placeholder="${htmlText('custom.placeholder.term')}"></label>
        <label>${htmlText('column.category')}<select id="custom-category">${categories}</select></label>
        <button id="custom-add" class="primary">${htmlText('custom.add')}</button>
      </div>
      <p id="custom-regex-hint" class="hint" hidden>${htmlText('custom.regexHint')}</p>
      <p id="custom-status" role="status" aria-live="polite"></p>
      <div class="import-table-scroll"><table class="data-table custom-table"><colgroup><col class="custom-kind-col"><col><col class="custom-category-col"><col class="custom-delete-col"></colgroup><thead><tr><th>${htmlText('custom.kind')}</th><th>${htmlText('custom.pattern')}</th><th>${htmlText('column.category')}</th><th><span class="visually-hidden">${htmlText('custom.delete')}</span></th></tr></thead><tbody id="custom-rows"></tbody></table><p id="custom-empty" class="empty-state">${htmlText('custom.none')}</p></div>
      <div class="import-actions"><button id="custom-file-open">${htmlText('custom.load')}</button><button id="custom-save" disabled>${htmlText('custom.save')}</button><button id="custom-clear" disabled>${htmlText('custom.clear')}</button></div>
      <input id="custom-file" type="file" accept=".json,application/json" hidden>
      <p class="hint">${htmlText('custom.memory')}</p>
    </div></div></dialog>`;
}

/**
 * Edit rules in memory only. `apply` receives each new rule set; nothing is written to browser storage.
 * A file is written only when the user presses save, and read only when the user selects one.
 */
export function setupCustomRules(apply: (rules: CustomRuleSet) => void, save: (name: string, content: string, mime: string) => void) {
  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const dialog = $<HTMLDialogElement>('custom-dialog'), fileInput = $<HTMLInputElement>('custom-file');
  const kind = $<HTMLSelectElement>('custom-kind'), pattern = $<HTMLInputElement>('custom-pattern'), category = $<HTMLSelectElement>('custom-category');
  const status = $('custom-status');
  let current = new CustomRuleSet();
  let epoch = 0;
  function render(): void {
    $('custom-open').textContent = current.size ? t('custom.buttonCount', { count: current.size }) : t('custom.button');
    $('custom-empty').hidden = current.size > 0;
    $<HTMLButtonElement>('custom-save').disabled = !current.size;
    $<HTMLButtonElement>('custom-clear').disabled = !current.size;
    const fragment = document.createDocumentFragment();
    current.rules.forEach((rule, index) => {
      const tr = document.createElement('tr');
      for (const value of [t(rule.kind === 'term' ? 'custom.kind.term' : 'custom.kind.regex'), rule.pattern, CATEGORY_LABELS[rule.category]]) {
        const td = document.createElement('td'); td.textContent = value; tr.append(td);
      }
      tr.children[1].className = 'custom-pattern-cell';
      const td = document.createElement('td'), remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'custom-delete'; remove.textContent = t('custom.delete');
      remove.setAttribute('aria-label', t('custom.deleteLabel', { pattern: rule.pattern }));
      remove.addEventListener('click', () => { set(current.without(index)); status.textContent = t('custom.deleted'); });
      td.append(remove); tr.append(td); fragment.append(tr);
    });
    $('custom-rows').replaceChildren(fragment);
  }
  function set(next: CustomRuleSet): void { current = next; apply(current); render(); }
  function updateKind(): void {
    const regex = kind.value === 'regex';
    pattern.placeholder = t(regex ? 'custom.placeholder.regex' : 'custom.placeholder.term');
    $('custom-regex-hint').hidden = !regex;
  }
  function close(): void { dialog.close(); $('custom-open').focus({ preventScroll: true }); }
  $('custom-open').addEventListener('click', () => { if (!dialog.open) { dialog.showModal(); pattern.focus({ preventScroll: true }); } });
  $('custom-close').addEventListener('click', close);
  dialog.addEventListener('click', event => { if (event.target === dialog) close(); });
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  kind.addEventListener('change', updateKind);
  function add(): void {
    const rule: CustomRule = { kind: kind.value as CustomRuleKind, pattern: pattern.value, category: category.value as Category };
    const error = ruleError(rule);
    if (error) { status.textContent = error; return; }
    if (current.rules.some(item => sameRule(item, rule))) { status.textContent = t('custom.duplicate'); return; }
    try { set(current.with(rule)); } catch (e) { status.textContent = (e as Error).message; return; }
    pattern.value = ''; pattern.focus({ preventScroll: true });
    status.textContent = t('custom.added');
  }
  $('custom-add').addEventListener('click', add);
  pattern.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); add(); } });
  $('custom-save').addEventListener('click', () => {
    if (!current.size) return;
    save(t('file.customRules'), rulesToJson(current.rules), 'application/json;charset=utf-8');
    status.textContent = t('custom.saved');
  });
  $('custom-clear').addEventListener('click', () => { epoch++; set(new CustomRuleSet()); status.textContent = t('custom.cleared'); });
  $('custom-file-open').addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0]; if (!file) return;
    const run = ++epoch;
    try {
      if (file.size > MAX_RULES_FILE_BYTES) throw new Error(t('custom.fileLarge'));
      const text = await file.text(); if (run !== epoch) return;
      const next = new CustomRuleSet(parseRulesJson(text));
      if (current.size && !window.confirm(t('custom.confirmReplace'))) return;
      set(next);
      status.textContent = t('custom.loaded', { name: file.name, count: next.size });
    } catch (error) { if (run === epoch) status.textContent = t('custom.loadFailed', { reason: (error as Error).message }); }
    finally { if (run === epoch) fileInput.value = ''; }
  });
  updateKind(); render();
}
