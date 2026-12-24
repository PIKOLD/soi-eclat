(() => {
  'use strict';

  const lists = [...document.querySelectorAll('[data-memo-list]')];
  if (!lists.length) return;
  const drawer = document.getElementById('memo-panel');
  const badges = document.querySelectorAll('[data-memo-count]');
  const controls = [...badges].map(badge => badge.closest('[data-open]'))
    .filter(control => control?.hasAttribute('aria-label'))
    .map(control => ({control, label: control.getAttribute('aria-label')}));
  const previews = [...document.querySelectorAll('input[data-pick]')];
  const key = 'soi-questions-v1';
  const groups = [...lists[0].querySelectorAll('fieldset')].map(block => ({
    title: block.querySelector('legend').textContent,
    items: [...block.querySelectorAll('input[data-question]')].map(box => ({
      id: Number(box.dataset.question),
      text: box.nextElementSibling.textContent
    }))
  }));
  const baseIds = groups.flatMap(group => group.items.map(q => q.id));
  const options = document.getElementById('memo-options')?.content;
  const topics = [...(options?.querySelectorAll('[data-topic-key]') || [])].map(row => ({
    id: Number(row.dataset.topicId),
    key: row.dataset.topicKey,
    text: row.querySelector('span').textContent,
    row
  }));
  const ids = baseIds.concat(topics.map(topic => topic.id));
  const topicButtons = [];
  const selected = new Set();
  let canStore = true;

  // Keep the two checklists in step. Only the question numbers leave this document,
  // and only for this browser tab. File storage is not uniform across browsers.
  function restore() {
    if (!canStore) return;
    try {
      const raw = window.sessionStorage.getItem(key);
      selected.clear();
      if (raw && raw.length <= 100) {
        let values;
        try { values = JSON.parse(raw); } catch { values = []; }
        if (Array.isArray(values)) {
          for (const value of values) if (ids.includes(value)) selected.add(value);
        }
      }
    } catch { canStore = false; }
  }

  function commit() {
    if (canStore) {
      try {
        if (selected.size) {
          window.sessionStorage.setItem(key, JSON.stringify(ids.filter(id => selected.has(id))));
        } else {
          window.sessionStorage.removeItem(key);
        }
      } catch {
        // Do not restore a previous selection if this write exceeded the quota.
        try { window.sessionStorage.removeItem(key); } catch {}
        canStore = false;
      }
    }
    reflectSelection();
  }

  function reflectTopics(list, extras) {
    const box = list.querySelector('.memo-atlas');
    if (!box) return;
    const rows = [...box.querySelectorAll('[data-topic-id]')];
    if (rows.length === extras.length && rows.every((row,i) => Number(row.dataset.topicId) === extras[i].id)) return;
    box.replaceChildren(box.querySelector('.memo-atlas-title'), ...extras.map(topic => topic.row.cloneNode(true)));
    box.hidden = !extras.length;
  }

  function reflectSelection() {
    const count = selected.size;
    const extras = topics.filter(topic => selected.has(topic.id));
    const total = baseIds.length + extras.length;
    let hint = 'Эта вкладка запоминает только номера вопросов. Клиника их не получает.';
    if (!canStore) {
      hint = 'Браузер не сохраняет отметки. Скачайте список до перехода на другую страницу. Клиника его не получает.';
    } else if (location.protocol === 'file:') {
      hint = 'При просмотре с диска отметки могут пропасть при переходе. Вкладка хранит только номера вопросов, без отправки в клинику.';
    }
    for (const list of lists) {
      reflectTopics(list, extras);
      for (const input of list.querySelectorAll('input[data-question]')) {
        input.checked = selected.has(Number(input.dataset.question));
      }
      const privacy = list.querySelector('.memo-privacy');
      privacy.textContent = hint;
      privacy.hidden = false;
      list.querySelector('.visit-count').textContent = count
        ? 'Выбрано ' + count + ' из ' + total
        : 'В списке все ' + baseIds.length + ' вопросов';
      list.querySelector('.visit-clear').disabled = !count;
      list.querySelector('.memo-error').hidden = true;
      list.querySelector('.memo-actions').hidden = false;
    }
    for (const preview of previews) preview.checked = selected.has(Number(preview.dataset.pick));
    for (const badge of badges) {
      badge.textContent = count ? String(count) : '';
      badge.hidden = !count;
    }
    for (const {control, label} of controls) {
      control.setAttribute('aria-label', count ? label + ', выбрано ' + count + ' из ' + total : label);
    }
    for (const {button, text, topic, status} of topicButtons) {
      const pressed = selected.has(topic.id);
      if (button.getAttribute('aria-pressed') !== String(pressed)) {
        button.setAttribute('aria-pressed',String(pressed));
        status.textContent = '';
      }
      const next = pressed ? 'Убрать из памятки' : 'Добавить в памятку';
      if (text.textContent !== next) text.textContent = next;
    }
  }

  function chosenGroups() {
    const chosen = groups.map(group => ({
      title: group.title,
      items: group.items.filter(q => !selected.size || selected.has(q.id))
    })).filter(group => group.items.length);
    const extras = topics.filter(topic => selected.has(topic.id));
    if (extras.length) chosen.unshift({title: 'Из Атласа лица', items: extras});
    return chosen;
  }

  function download(list) {
    try {
      const lines = ['Soi Éclat', 'Вопросы к врачу'];
      for (const group of chosenGroups()) {
        lines.push('', group.title, ...group.items.map(q => '• ' + q.text));
      }
      const text = new Blob(['\uFEFF', lines.join('\r\n'), '\r\n'], {type: 'text/plain;charset=utf-8'});
      const url = URL.createObjectURL(text);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Soi-Eclat-voprosy.txt';
      // Append inside the active dialog to avoid an inert download target.
      link.hidden = true;
      link.addEventListener('click', event => event.stopPropagation());
      list.append(link);
      try {
        link.click();
        list.querySelector('.memo-error').hidden = true;
      } finally {
        link.remove();
        // Mobile browsers can consume a new blob asynchronously.
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
    } catch {
      const status = list.querySelector('.memo-error');
      status.textContent = 'Этот браузер не поддерживает загрузку списка. Попробуйте «Распечатать» или откройте памятку в PDF.';
      status.hidden = false;
    }
  }

  const paper = document.createElement('div');
  paper.className = 'memo-paper';
  paper.setAttribute('aria-hidden','true');
  let fullPage = false;

  function preparePrint() {
    const section = (parent, tag, text) => {
      const el = document.createElement(tag);
      el.textContent = text;
      parent.append(el);
      return el;
    };
    paper.replaceChildren();
    section(paper,'p','Soi Éclat · Первая консультация');
    section(paper,'h2','Вопросы к врачу');
    for (const group of chosenGroups()) {
      const block = section(paper,'div','');
      section(block,'h3',group.title);
      const ul = section(block,'ul','');
      for (const q of group.items) section(ul,'li',q.text);
    }
    const notes = section(paper,'div','');
    notes.className = 'visit-notes';
    section(notes,'strong','Мои заметки');
    for (let i=0;i<3;i++) section(notes,'div','');
    document.body.append(paper);
    document.body.classList.add('visit-sheet');
  }

  function resetPrint() {
    fullPage = false;
    document.body.classList.remove('visit-sheet');
    paper.remove();
  }

  // Exploring an area does not imply consent to add a question. Only a button
  // press toggles a topic. Neither the area nor the selection is put into a URL.
  for (const button of document.querySelectorAll('[data-memo-topic]')) {
    const topic = topics.find(item => item.key === button.dataset.memoTopic);
    const text = button.querySelector(':scope > span');
    if (!topic || !text) continue;
    const description = document.createElement('span');
    description.hidden = true;
    description.id = 'memo-question-' + topicButtons.length;
    description.textContent = topic.text;
    button.setAttribute('aria-describedby', [button.getAttribute('aria-describedby'),description.id].filter(Boolean).join(' '));
    const status = document.createElement('span');
    status.className = 'sr memo-topic-status';
    status.setAttribute('role','status');
    status.setAttribute('aria-atomic','true');
    button.parentElement.append(description,status);
    topicButtons.push({button, text, topic, status});
    button.addEventListener('click', event => {
      event.preventDefault();
      const adding = !selected.has(topic.id);
      if (adding) selected.add(topic.id);
      else selected.delete(topic.id);
      commit();
      status.textContent = adding ? 'Вопрос добавлен в памятку.' : 'Вопрос убран из памятки.';
      if (adding && !canStore) status.textContent += ' Скачайте список до перехода на другую страницу.';
      const scroll = drawer?.querySelector('.memo-scroll');
      if (scroll) scroll.scrollTop = 0;
    });
    button.setAttribute('data-memo-ready','');
  }
  for (const preview of previews) {
    preview.addEventListener('change', () => {
      const id = Number(preview.dataset.pick);
      if (!baseIds.includes(id)) return;
      if (preview.checked) selected.add(id);
      else selected.delete(id);
      commit();
    });
  }
  for (const list of lists) {
    list.addEventListener('click', event => {
      const button = event.target.closest('.memo-remove');
      if (!button) return;
      const index = [...list.querySelectorAll('.memo-remove')].indexOf(button);
      selected.delete(Number(button.closest('[data-topic-id]').dataset.topicId));
      commit();
      const remaining = list.querySelectorAll('.memo-remove');
      const next = remaining[index] || remaining[index-1] || list.querySelector('input[data-question]');
      next.focus();
    });
    list.addEventListener('change',event => {
      const box = event.target.closest('input[data-question]');
      if (!box) return;
      const id = Number(box.dataset.question);
      if (box.checked) selected.add(id);
      else selected.delete(id);
      commit();
    });
    list.querySelector('.visit-clear').addEventListener('click',() => {
      selected.clear();
      commit();
      list.querySelector('.memo-save').focus({preventScroll:true});
    });
    list.querySelector('.memo-save').addEventListener('click',() => download(list));
    list.querySelector('.memo-print').addEventListener('click',() => {
      preparePrint();
      try {
        window.print();
      } catch {
        resetPrint();
        const status = list.querySelector('.memo-error');
        status.textContent = 'Печать недоступна. Скачайте список в TXT.';
        status.hidden = false;
      }
    });
  }
  // Native dialog handles Escape and restores focus to the invoking control.
  if (drawer) drawer.addEventListener('close', resetPrint);
  window.addEventListener('beforeprint',() => {
    const inline = document.querySelector('#questions .visit-list');
    const fromChecklist = inline && (location.hash === '#questions' || inline.contains(document.activeElement));
    if (!fullPage && (drawer?.open || fromChecklist || document.body.classList.contains('visit-sheet'))) preparePrint();
  });
  window.addEventListener('afterprint', resetPrint);
  document.querySelectorAll('[data-print]').forEach(button => button.addEventListener('click',() => {
    resetPrint();
    fullPage = true;
  },true));
  window.addEventListener('pageshow',() => {
    resetPrint();
    restore();
    reflectSelection();
  });
  restore();
  reflectSelection();
})();
