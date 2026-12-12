/* storage.js - penyimpanan LocalStorage + helper bersama */
const KEY = 'ccft_v1';
const CATS = {
  income: { Gaji: '💼', Bonus: '🎁', Freelance: '💻', Hadiah: '🧸', Lainnya: '✨' },
  expense: { Makan: '🍜', Transport: '🚌', Belanja: '🛍️', Tagihan: '🧾', Hiburan: '🎬', Kencan: '💞', Kesehatan: '💊', Lainnya: '✨' }
};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = n => (n < 0 ? '-' : '') + 'Rp' + Math.abs(Math.round(n)).toLocaleString('id-ID');
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const thisMonth = () => today().slice(0, 7);
const tgl = d => new Date(d + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const bln = m => new Date(m + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const icon = (type, cat) => (CATS[type] && CATS[type][cat]) || '✨';
const num = s => Number(String(s).replace(/\D/g, '')) || 0;
const fmtNum = n => Number(n).toLocaleString('id-ID');
/* input nominal: titik ribuan otomatis saat mengetik */
function moneyInput(el) {
  el.addEventListener('input', () => {
    const before = el.value.slice(0, el.selectionStart).replace(/\D/g, '').length;
    const d = el.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 13);
    el.value = d ? fmtNum(d) : '';
    let i = 0, c = 0;
    while (i < el.value.length && c < before) { if (/\d/.test(el.value[i])) c++; i++; }
    el.setSelectionRange(i, i);
  });
}

const Store = {
  data: null,
  load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* data rusak: mulai baru */ }
    if (!d || typeof d !== 'object') d = {};
    d.transactions = Array.isArray(d.transactions) ? d.transactions : [];
    d.goals = Array.isArray(d.goals) ? d.goals : [];
    d.goals.forEach(g => { g.contribs = Array.isArray(g.contribs) ? g.contribs : []; });
    return (this.data = d);
  },
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); return true; }
    catch (e) { toast('Gagal menyimpan data. Penyimpanan browser penuh atau dinonaktifkan.', 'err'); return false; }
  },
  balance() { return this.data.transactions.reduce((a, t) => a + (t.type === 'income' ? t.amount : -t.amount), 0); }
};

function toast(msg, type) {
  const t = document.createElement('div');
  t.className = 'toast ' + (type || 'ok');
  t.textContent = msg;
  $('#toasts').append(t);
  setTimeout(() => t.remove(), 2800);
}

function confirmBox(msg) {
  return new Promise(res => {
    const o = document.createElement('div');
    o.className = 'modal';
    o.innerHTML = `<div class="dialog"><div class="big">🥺</div><p>${esc(msg)}</p><div class="row"><button class="btn ghost" data-v="0">Batal</button><button class="btn danger" data-v="1">Ya, hapus</button></div></div>`;
    o.onclick = e => {
      const v = e.target.dataset.v;
      if (v !== undefined || e.target === o) { o.remove(); res(v === '1'); }
    };
    document.body.append(o);
  });
}

function Shell(active) {
  const items = [['index', 'index.html', '🏠', 'Dashboard'], ['input', 'input.html', '✏️', 'Input']];
  const link = (i, c) => `<a href="${i[1]}" class="${c}${i[0] === active ? ' on' : ''}"><span>${i[2]}</span>${i[3]}</a>`;
  document.body.insertAdjacentHTML('afterbegin', `<aside class="side"><div class="logo">💗 <b>Cute Finance</b></div>${items.map(i => link(i, 'nl')).join('')}</aside>`);
  document.body.insertAdjacentHTML('beforeend', `<nav class="bottom">${items.map(i => link(i, 'bn')).join('')}</nav><div id="toasts"></div>`);
}
