import { collections, collectionOrder, emptyFromFields, validateData } from '../schema.mjs';

const $ = (selector) => document.querySelector(selector);
const editor = $('#editor');
const online = document.body.dataset.cmsMode === 'github';
const toLogin = () => {
  location.href = '/cms/login';
};

// 表单里有大量条件渲染的节点（null 表示不渲染）。原生 append 会把 null
// 变成字符串 "null"，这里统一过滤掉。
const nativeAppend = Element.prototype.append;
Element.prototype.append = function patchedAppend(...nodes) {
  nativeAppend.apply(
    this,
    nodes.flat().filter((node) => node !== null && node !== undefined && node !== false),
  );
};

const state = {
  key: null,
  data: null,
  snapshot: null,
  index: null,
  currentRef: null,
  dirty: false,
  savedAt: null,
  sha: null,
  search: '',
  preview: window.matchMedia('(min-width: 1181px)').matches,
  width: 'desktop',
  errors: [],
  counts: {},
};

const clone = (value) =>
  typeof structuredClone === 'function'
    ? structuredClone(value)
    : JSON.parse(JSON.stringify(value));

const col = () => collections[state.key];

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key === 'text') node.textContent = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

const formatTime = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
};

/* ---------- boot ---------- */

init();

async function init() {
  bindStatic();
  await refreshCounts();
  const initial = location.hash.replace(/^#/, '');
  await loadCollection(collections[initial] ? initial : 'log');
}

function bindStatic() {
  $('#btn-save').addEventListener('click', save);
  $('#btn-revert').addEventListener('click', revert);
  $('#btn-add').addEventListener('click', addItem);
  $('#btn-preview').addEventListener('click', togglePreview);
  $('#btn-reload-preview').addEventListener('click', reloadPreview);
  $('#btn-logout')?.addEventListener('click', async () => {
    await fetch('/api/cms/logout', { method: 'POST' }).catch(() => {});
    location.href = '/cms/login';
  });
  $('#search').addEventListener('input', (event) => {
    state.search = event.target.value;
    renderList();
  });

  $('#nav').addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-key]');
    if (!button) return;
    const key = button.dataset.key;
    if (key === state.key) return;
    if (!confirmDiscard()) return;
    await loadCollection(key);
  });

  $('#width-toggle').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-width]');
    if (!button) return;
    state.width = button.dataset.width;
    for (const item of $('#width-toggle').querySelectorAll('button')) {
      item.classList.toggle('active', item.dataset.width === state.width);
    }
    $('#preview-stage').classList.toggle('mobile', state.width === 'mobile');
  });

  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
      event.preventDefault();
      if (state.dirty) save();
    }
  });

  window.addEventListener('beforeunload', (event) => {
    if (!state.dirty) return;
    event.preventDefault();
  });
}

/* ---------- data ---------- */

async function refreshCounts() {
  try {
    const response = await fetch('/api/cms/collections');
    if (response.status === 401) return toLogin();
    if (!response.ok) return;
    const json = await response.json();
    state.counts = Object.fromEntries(json.collections.map((item) => [item.key, item.count]));
    renderNav();
  } catch {
    // 忽略：侧边栏计数不是关键路径
  }
}

async function loadCollection(key) {
  try {
    const response = await fetch(`/api/cms/data?collection=${encodeURIComponent(key)}`);
    if (response.status === 401) return toLogin();
    const json = await response.json();
    if (!response.ok) throw new Error(json.error || '读取失败');

    state.key = key;
    if (location.hash !== `#${key}`) history.replaceState(null, '', `#${key}`);
    state.data = json.data;
    state.snapshot = clone(json.data);
    state.savedAt = json.savedAt;
    state.sha = json.sha ?? null;
    state.dirty = false;
    state.errors = [];
    state.search = '';
    $('#search').value = '';

    if (collections[key].kind === 'array') {
      const display = displayItems();
      state.index = display.length ? display[0].index : null;
      state.currentRef = state.index === null ? null : state.data[state.index];
    } else {
      state.index = null;
      state.currentRef = null;
    }

    renderAll();
  } catch (error) {
    toast(`读取失败：${error.message}`, true);
  }
}

function displayItems() {
  const current = col();
  if (!current || current.kind !== 'array') return [];
  let rows = state.data.map((item, index) => ({ item, index }));
  const query = state.search.trim().toLowerCase();
  if (query) {
    rows = rows.filter(({ item }) => JSON.stringify(item).toLowerCase().includes(query));
  }
  const hasDate = current.fields.some((field) => field.key === 'date');
  if (hasDate && current.sortOnSave) {
    rows.sort((a, b) => String(b.item.date ?? '').localeCompare(String(a.item.date ?? '')));
  }
  return rows;
}

/* ---------- render ---------- */

function renderAll() {
  renderShell();
  renderList();
  renderEditor();
  updatePreview();
}

function renderShell() {
  const current = col();
  if (!current) return;

  $('#col-en').textContent = `${current.en} · ${current.kind === 'array' ? 'LIST' : 'SINGLE'}`;
  $('#col-title').textContent = current.label;
  $('#col-hint').textContent = current.hint || '';
  $('#btn-add').style.display = current.kind === 'array' ? '' : 'none';
  $('#list-pane').classList.toggle('hidden', current.kind !== 'array');

  const workspace = $('#workspace');
  workspace.classList.toggle('object-mode', current.kind !== 'array');
  workspace.classList.toggle('with-preview', state.preview);
  $('#preview-pane').classList.toggle('forced', state.preview);
  $('#preview-stage').classList.toggle('mobile', state.width === 'mobile');

  renderNav();
  updateSaveState();
}

function renderNav() {
  const nav = $('#nav');
  nav.innerHTML = '';
  for (const key of collectionOrder) {
    const item = collections[key];
    const button = el('button', { type: 'button', dataset: { key } });
    button.classList.toggle('active', key === state.key);
    button.append(
      el('span', { class: 'nav-icon', text: item.icon }),
      el('span', { class: 'nav-label', text: item.label }),
      typeof state.counts[key] === 'number'
        ? el('span', { class: 'nav-count', text: String(state.counts[key]) })
        : null,
    );
    nav.append(button);
  }
}

function updateSaveState() {
  const label = $('#save-state');
  if (state.dirty) {
    label.textContent = '● 有未保存的修改';
    label.className = 'save-state dirty';
  } else if (state.savedAt) {
    label.textContent = `✓ 已保存 · ${formatTime(state.savedAt)}`;
    label.className = 'save-state saved';
  } else {
    label.textContent = '尚未修改';
    label.className = 'save-state';
  }
  $('#btn-save').disabled = !state.dirty;
  $('#btn-revert').disabled = !state.dirty;
}

function markDirty() {
  state.dirty = true;
  state.errors = [];
  updateSaveState();
  scheduleListRefresh();
}

let listTimer;
function scheduleListRefresh() {
  clearTimeout(listTimer);
  listTimer = setTimeout(() => {
    renderList();
    refreshBarTitle();
  }, 260);
}

function refreshBarTitle() {
  const current = col();
  if (!current || current.kind !== 'array') return;
  const heading = editor.querySelector('.item-bar h2');
  const item = state.data[state.index];
  if (heading && item) heading.textContent = current.title(item);
}

function renderList() {
  const current = col();
  if (!current || current.kind !== 'array') return;

  const list = $('#list');
  list.innerHTML = '';
  const rows = displayItems();

  if (!rows.length) {
    list.append(
      el('div', {
        class: 'list-empty',
        text: state.search ? '没有匹配的条目' : '还没有条目，点右上角「新增」。',
      }),
    );
    return;
  }

  const showMove = !current.sortOnSave;

  for (const { item, index } of rows) {
    const row = el('div', {
      class: `list-item${index === state.index ? ' active' : ''}`,
      onclick: (event) => {
        if (event.target.closest('button')) return;
        selectIndex(index);
      },
    });

    row.append(
      el('span', { class: 'list-index', text: String(index + 1).padStart(2, '0') }),
      el('span', { class: 'list-body' }, [
        el('span', { class: 'list-title', text: current.title(item) }),
        el('span', { class: 'list-sub', text: current.subtitle(item) }),
      ]),
    );

    if (showMove) {
      const moves = el('span', { class: 'list-move' });
      moves.append(
        el('button', {
          type: 'button',
          title: '上移',
          text: '▲',
          onclick: (event) => {
            event.stopPropagation();
            moveItem(index, -1);
          },
        }),
        el('button', {
          type: 'button',
          title: '下移',
          text: '▼',
          onclick: (event) => {
            event.stopPropagation();
            moveItem(index, 1);
          },
        }),
      );
      row.append(moves);
    }

    list.append(row);
  }
}

function renderEditor() {
  const current = col();
  if (!current) return;

  const scrollTop = editor.scrollTop;
  editor.innerHTML = '';
  const inner = el('div', { class: 'editor-inner' });

  if (current.kind === 'array') {
    if (!state.data.length) {
      inner.append(
        el('div', { class: 'list-empty' }, [
          el('p', { text: '这个分类还没有内容。' }),
          el('button', {
            class: 'btn primary',
            type: 'button',
            text: `+ ${current.addLabel || '新增'}`,
            onclick: addItem,
          }),
        ]),
      );
    } else {
      const item = state.data[state.index];
      if (!item) {
        state.index = 0;
      }
      const currentItem = state.data[state.index];
      inner.append(itemBar(current, currentItem));
      const form = el('div', { class: 'form' });
      renderFields(current.fields, currentItem, form);
      inner.append(form);
    }
  } else {
    const bar = el('div', { class: 'item-bar' }, [
      el('div', {}, [
        el('p', { class: 'item-kicker', text: `单条设置 · ${current.label}` }),
        el('h2', { text: current.label }),
        el('p', { class: 'file-path', text: current.file }),
      ]),
    ]);
    inner.append(bar);
    const form = el('div', { class: 'form' });
    renderFields(current.fields, state.data, form);
    inner.append(form);
  }

  editor.append(inner);

  if (state.errors.length) {
    const banner = el('div', { class: 'error-banner' });
    banner.append(el('strong', { text: `有 ${state.errors.length} 处需要修正` }));
    const list = el('ul');
    state.errors.slice(0, 12).forEach((message) => list.append(el('li', { text: message })));
    banner.append(list);
    inner.prepend(banner);
  }

  editor.scrollTop = scrollTop;
}

function itemBar(current, item) {
  const position =
    current.kind === 'array'
      ? `第 ${String(state.index + 1).padStart(2, '0')} / ${String(state.data.length).padStart(2, '0')} 条`
      : '单条设置';
  return el('div', { class: 'item-bar' }, [
    el('div', {}, [
      el('p', { class: 'item-kicker', text: `${position} · ${current.label}` }),
      el('h2', { text: current.title(item) }),
      el('p', { class: 'file-path', text: current.file }),
    ]),
    el('div', { class: 'item-actions' }, [
      el('button', {
        class: 'btn danger tiny',
        type: 'button',
        text: '删除',
        onclick: deleteCurrent,
      }),
    ]),
  ]);
}

/* ---------- fields ---------- */

function renderFields(fields, obj, container) {
  for (const field of fields) {
    renderField(field, obj, container);
  }
}

function renderField(field, obj, container) {
  if (field.type === 'object') {
    if (!obj[field.key] || typeof obj[field.key] !== 'object') {
      obj[field.key] = emptyFromFields(field.fields);
    }
    const fieldset = el('fieldset', { class: 'nested' });
    fieldset.append(el('legend', { text: field.label }));
    if (field.help) fieldset.append(el('p', { class: 'field-help', text: field.help }));
    const inner = el('div', { class: 'form' });
    renderFields(field.fields, obj[field.key], inner);
    fieldset.append(inner);
    container.append(fieldset);
    return;
  }

  if (field.type === 'objects') {
    renderObjectList(field, obj, container);
    return;
  }

  const wrap = el('div', { class: 'field' });
  const label = el('label', { class: 'field-label' }, [
    field.label,
    field.required ? el('span', { class: 'req', text: '*' }) : null,
  ]);
  const help = field.help ? el('p', { class: 'field-help', text: field.help }) : null;
  const value = obj[field.key];

  switch (field.type) {
    case 'text':
    case 'paragraphs': {
      const textarea = el('textarea', {
        class: 'textarea',
        rows: field.type === 'paragraphs' ? Math.max(7, (value || []).length * 2) : field.rows || 3,
      });
      textarea.value =
        field.type === 'paragraphs' ? (Array.isArray(value) ? value.join('\n\n') : value || '') : value || '';
      textarea.addEventListener('input', () => {
        obj[field.key] =
          field.type === 'paragraphs'
            ? textarea.value.split(/\n{2,}/).map((part) => part.trim()).filter(Boolean)
            : textarea.value;
        markDirty();
      });
      wrap.append(label, textarea, help);
      break;
    }

    case 'list': {
      const textarea = el('textarea', {
        class: 'textarea',
        rows: Math.min(12, Math.max(3, (value || []).length + 1)),
      });
      textarea.value = Array.isArray(value) ? value.join('\n') : '';
      textarea.addEventListener('input', () => {
        obj[field.key] = textarea.value
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean);
        markDirty();
      });
      wrap.append(label, textarea, help);
      break;
    }

    case 'select': {
      const select = el('select', { class: 'select' });
      for (const option of field.options || []) {
        const optionEl = el('option', { value: option, text: option });
        optionEl.selected = option === value;
        select.append(optionEl);
      }
      select.addEventListener('change', () => {
        obj[field.key] = select.value;
        markDirty();
      });
      wrap.append(label, select, help);
      break;
    }

    case 'boolean': {
      const input = el('input', { type: 'checkbox' });
      input.checked = Boolean(value);
      const toggle = el('label', { class: 'switch' }, [
        input,
        el('span', { class: 'track' }),
        el('span', { text: input.checked ? '已开启' : '已关闭' }),
      ]);
      input.addEventListener('change', () => {
        obj[field.key] = input.checked;
        toggle.lastChild.textContent = input.checked ? '已开启' : '已关闭';
        markDirty();
      });
      wrap.append(label, toggle, help);
      break;
    }

    case 'number':
    case 'hue': {
      if (field.type === 'hue') {
        const row = el('div', { class: 'hue-row' });
        const swatch = el('span', { class: 'hue-swatch' });
        const input = el('input', { class: 'input', type: 'number', min: 0, max: 360, step: 1 });
        input.value = Number.isFinite(value) ? value : 0;
        const paint = () => {
          swatch.style.background = `hsl(${Number(input.value) || 0} 65% 55%)`;
        };
        paint();
        input.addEventListener('input', () => {
          const next = input.value === '' ? 0 : Number(input.value);
          obj[field.key] = Number.isFinite(next) ? next : 0;
          paint();
          markDirty();
        });
        row.append(swatch, input);
        wrap.append(label, row, help);
      } else {
        const input = el('input', { class: 'input', type: 'number' });
        input.value = Number.isFinite(value) ? value : '';
        input.addEventListener('input', () => {
          obj[field.key] = input.value === '' ? 0 : Number(input.value);
          markDirty();
        });
        wrap.append(label, input, help);
      }
      break;
    }

    default: {
      const input = el('input', {
        class: `input${field.type === 'slug' ? ' mono' : ''}`,
        type: field.type === 'date' ? 'date' : 'text',
        value: value ?? '',
        spellcheck: field.type === 'slug' ? 'false' : undefined,
      });
      input.value = value ?? '';
      input.addEventListener('input', () => {
        obj[field.key] = input.value;
        markDirty();
      });
      wrap.append(label, input, help);
      break;
    }
  }

  container.append(wrap);
}

function renderObjectList(field, obj, container) {
  if (!Array.isArray(obj[field.key])) obj[field.key] = [];
  const rows = obj[field.key];

  const group = el('div', { class: 'obj-group' });
  group.append(
    el('div', { class: 'obj-group-head' }, [
      el('div', {}, [
        el('p', { class: 'obj-group-title', text: field.label }),
        field.help ? el('p', { class: 'field-help', text: field.help }) : null,
      ]),
      el('button', {
        class: 'btn tiny',
        type: 'button',
        text: `+ 添加${field.itemName || '条目'}`,
        onclick: () => {
          rows.push(emptyFromFields(field.fields));
          markDirty();
          renderEditor();
        },
      }),
    ]),
  );

  if (!rows.length) {
    group.append(el('p', { class: 'field-help', text: '暂无内容' }));
  }

  rows.forEach((row, index) => {
    const titleKey = field.fields.find((item) => ['string', 'text', 'slug'].includes(item.type))?.key;
    const rowEl = el('div', { class: 'obj-row' });

    rowEl.append(
      el('div', { class: 'obj-row-head' }, [
        el('span', { class: 'obj-row-index', text: String(index + 1).padStart(2, '0') }),
        el('span', {
          class: 'obj-row-title',
          text: (titleKey && row[titleKey]) || `未命名${field.itemName || '条目'}`,
        }),
        el('span', { class: 'obj-row-actions' }, [
          el('button', {
            class: 'btn icon tiny',
            type: 'button',
            title: '上移',
            text: '↑',
            onclick: () => moveRow(rows, index, -1),
          }),
          el('button', {
            class: 'btn icon tiny',
            type: 'button',
            title: '下移',
            text: '↓',
            onclick: () => moveRow(rows, index, 1),
          }),
          el('button', {
            class: 'btn icon tiny danger',
            type: 'button',
            title: '删除',
            text: '×',
            onclick: () => {
              if (!confirm('删除这一项？')) return;
              rows.splice(index, 1);
              markDirty();
              renderEditor();
            },
          }),
        ]),
      ]),
    );

    const form = el('div', { class: 'form' });
    renderFields(field.fields, row, form);
    rowEl.append(form);
    group.append(rowEl);
  });

  container.append(group);
}

function moveRow(rows, index, delta) {
  const target = index + delta;
  if (target < 0 || target >= rows.length) return;
  [rows[index], rows[target]] = [rows[target], rows[index]];
  markDirty();
  renderEditor();
}

/* ---------- actions ---------- */

function selectIndex(index) {
  if (index === state.index) return;
  if (!confirmDiscard()) return;
  state.index = index;
  state.currentRef = state.data[index];
  renderList();
  renderEditor();
  updatePreview();
}

function addItem() {
  const current = col();
  if (!current || current.kind !== 'array') return;
  const item = current.make ? current.make() : emptyFromFields(current.fields);
  if (state.search) {
    state.search = '';
    $('#search').value = '';
  }
  state.data.push(item);
  state.index = state.data.length - 1;
  state.currentRef = item;
  state.dirty = true;
  updateSaveState();
  renderList();
  renderEditor();
  updatePreview();
  editor.scrollTop = 0;
  const firstInput = editor.querySelector('input, textarea, select');
  if (firstInput) firstInput.focus();
}

function deleteCurrent() {
  const current = col();
  if (!current || current.kind !== 'array') return;
  const item = state.data[state.index];
  if (!confirm(`确定删除「${current.title(item)}」？`)) return;
  state.data.splice(state.index, 1);
  state.index = Math.max(0, Math.min(state.index, state.data.length - 1));
  state.currentRef = state.index === null ? null : state.data[state.index];
  state.dirty = true;
  updateSaveState();
  renderList();
  renderEditor();
  updatePreview();
}

function moveItem(index, delta) {
  const target = index + delta;
  if (target < 0 || target >= state.data.length) return;
  [state.data[index], state.data[target]] = [state.data[target], state.data[index]];
  if (state.index === index) state.index = target;
  else if (state.index === target) state.index = index;
  markDirty();
  renderList();
  renderEditor();
}

function confirmDiscard() {
  if (!state.dirty) return true;
  return confirm('当前修改尚未保存，继续操作会丢失这些修改。确定继续？');
}

async function save() {
  const current = col();
  if (!current || !state.dirty) return;
  const errors = validateData(state.key, state.data);
  if (errors.length) {
    state.errors = errors;
    renderEditor();
    toast(`有 ${errors.length} 处需要修正`, true);
    return;
  }

  const button = $('#btn-save');
  button.disabled = true;
  button.textContent = online ? '提交中…' : '保存中…';

  try {
    const response = await fetch(`/api/cms/data?collection=${encodeURIComponent(state.key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: state.data, sha: state.sha }),
    });
    if (response.status === 401) return toLogin();
    const json = await response.json();
    if (!response.ok) {
      state.errors = json.errors || [json.error || '保存失败'];
      renderEditor();
      toast(json.error || '保存失败', true);
      return;
    }

    if (current.kind === 'array' && typeof current.sortOnSave === 'function') {
      const selected = state.data[state.index];
      state.data = current.sortOnSave(state.data);
      state.index = Math.max(0, state.data.indexOf(selected));
    }
    const previousPreview = $('#preview').getAttribute('src');
    state.snapshot = clone(state.data);
    state.savedAt = json.savedAt;
    state.sha = json.sha ?? state.sha;
    state.dirty = false;
    state.errors = [];
    renderAll();
    refreshCounts();

    if (online) {
      toast('已提交，Vercel 将在一分钟内重新部署');
    } else {
      if (previewUrl() !== previousPreview) {
        // 新页面需要 Astro 先编译一次，稍后再刷一次
        setTimeout(reloadPreview, 700);
        setTimeout(reloadPreview, 1800);
      } else {
        setTimeout(reloadPreview, 420);
      }
      toast('已保存，页面会自动更新');
    }
  } catch (error) {
    toast(`保存失败：${error.message}`, true);
  } finally {
    button.textContent = '保存';
    updateSaveState();
  }
}

async function revert() {
  if (!state.dirty) return;
  if (!confirm('放弃当前所有未保存的修改？')) return;
  await loadCollection(state.key);
  toast('已恢复到上次保存的版本');
}

function togglePreview() {
  state.preview = !state.preview;
  $('#workspace').classList.toggle('with-preview', state.preview);
  $('#preview-pane').classList.toggle('forced', state.preview);
  if (state.preview) updatePreview();
}

function previewUrl() {
  const current = col();
  if (!current) return '/';
  const item = current.kind === 'array' ? state.data[state.index] : null;
  return current.preview ? current.preview(item) : '/';
}

function updatePreview() {
  const url = previewUrl();
  const frame = $('#preview');
  if (frame.getAttribute('src') !== url) frame.src = url;
  $('#preview-open').href = url;
}

function reloadPreview() {
  const frame = $('#preview');
  try {
    frame.contentWindow.location.reload();
  } catch {
    updatePreview();
  }
}

/* ---------- toast ---------- */

let toastTimer;
function toast(message, isError = false) {
  const node = $('#toast');
  node.textContent = message;
  node.className = `toast show${isError ? ' error' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    node.className = 'toast';
  }, 2600);
}
