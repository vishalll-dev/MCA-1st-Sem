const list = document.getElementById('list');
const content = document.getElementById('content');
let subjects = [];
let current = 0;
let done = {};
try { done = JSON.parse(localStorage.getItem('syllabusDone')) || {}; } catch (e) {}

function el(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

function setData(data) {
  if (!data || !Array.isArray(data.subjects) || !data.subjects.length) {
    content.textContent = 'JSON mein "subjects" list nahi mili. Format check karein.';
    return;
  }
  subjects = data.subjects;
  current = 0;
  showList();
  showSubject();
}

function showList() {
  list.replaceChildren(...subjects.map((s, i) => {
    const b = el('button');
    b.append(el('small', s.code), el('span', s.name));
    if (i === current) b.className = 'active';
    b.onclick = () => { current = i; showList(); showSubject(); };
    return b;
  }));
}

const COPY_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

function copyText(text) {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  }
  return fallbackCopy(text);
}

function fallbackCopy(text) {
  return new Promise((resolve, reject) => {
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    try {
      document.execCommand('copy') ? resolve() : reject();
    } catch (e) {
      reject(e);
    } finally {
      area.remove();
    }
  });
}

function makeCopyBtn(text) {
  const btn = el('button');
  btn.type = 'button';
  btn.className = 'copy-btn';
  btn.title = 'Copy topic';
  btn.setAttribute('aria-label', `Copy ${text}`);
  btn.innerHTML = COPY_ICON;
  let timer;
  btn.onclick = () => {
    copyText(text).then(() => {
      btn.classList.add('copied');
      btn.innerHTML = CHECK_ICON;
      btn.title = 'Copied!';
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.classList.remove('copied');
        btn.innerHTML = COPY_ICON;
        btn.title = 'Copy topic';
      }, 1200);
    }).catch(() => {
      btn.title = 'Copy failed';
    });
  };
  return btn;
}

function showSubject() {
  const s = subjects[current];
  const bar = el('progress');
  const status = el('p');
  const keys = [];
  const update = () => {
    const n = keys.filter(k => done[k]).length;
    bar.max = keys.length || 1;
    bar.value = n;
    status.textContent = `${n} / ${keys.length} topics complete`;
  };
  content.replaceChildren(el('h2', s.name), el('div', s.code), status, bar);
  (s.units || []).forEach(u => {
    const box = el('details');
    box.open = false;
    box.append(el('summary', `Unit ${u.unit}`));
    const sections = u.sections || [{ heading: u.heading, topics: u.topics }];
    sections.forEach(sec => {
      const ul = el('ul');
      (sec.topics || []).forEach(t => {
        const key = `${s.code}|${u.unit}|${sec.heading}|${t}`;
        keys.push(key);
        const check = el('input');
        check.type = 'checkbox';
        check.checked = !!done[key];
        check.onchange = () => {
          done[key] = check.checked;
          try { localStorage.setItem('syllabusDone', JSON.stringify(done)); } catch (e) {}
          update();
        };
        const label = el('label');
        label.append(check, el('span', t));
        const li = el('li');
        li.append(label, makeCopyBtn(t));
        ul.append(li);
      });
      box.append(el('h3', sec.heading), ul);
    });
    content.append(box);
  });
  if (!keys.length) content.append(el('p', 'Is subject ke topics abhi syllabus.json mein add nahi hue.'));
  update();
}
    
document.getElementById('file').onclick = e => {
  e.preventDefault();
  window.open('https://www.aktuonline.com/mca.html#1s', '_blank', 'noopener,noreferrer');
};

fetch('syllabus.json', { cache: 'no-store' })
  .then(r => r.json())
  .then(setData)
  .catch(() => {
    content.textContent = 'syllabus.json load nahi hui. Live Server se kholein, ya upar "AKTU MCA PYQ" se file chunein.';
  });

  