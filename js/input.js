/* input.js - form pemasukan, pengeluaran, dan target */
Shell('input');
let tab = 'income', editTx = null, editGoal = null;
const params = new URLSearchParams(location.search);
moneyInput($('#tAmt')); moneyInput($('#gAmt'));

function hint() {
  const d = Store.load(), a = num($('#tAmt').value);
  let base = Store.balance();
  if (editTx) { const t = d.transactions.find(x => x.id === editTx); if (t) base -= t.type === 'income' ? t.amount : -t.amount; }
  $('#tHint').textContent = a ? `Total uang jadi ${rp(base + (tab === 'income' ? a : -a))}` : '';
}
$('#tAmt').addEventListener('input', hint);

function setTab(t) {
  tab = t;
  document.querySelectorAll('#seg button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  const isTx = t === 'income' || t === 'expense';
  $('#fTx').hidden = !isTx; $('#fGoal').hidden = t !== 'goal';
  if (isTx) {
    const inc = t === 'income';
    $('#txTitle').textContent = (editTx ? '✏️ Edit ' : '➕ ') + (inc ? 'Pemasukan' : 'Pengeluaran');
    $('#tLabel').textContent = inc ? 'Sumber pemasukan' : 'Deskripsi pengeluaran';
    $('#tCat').innerHTML = Object.keys(CATS[t]).map(c => `<option value="${c}">${CATS[t][c]} ${c}</option>`).join('');
  }
  $('#gTitle').textContent = editGoal ? '✏️ Edit target' : '🎯 Buat target tabungan';
  document.querySelectorAll('[data-cancel]').forEach(b => b.hidden = !(editTx || editGoal));
  hint();
}

function resetForms() {
  editTx = editGoal = null;
  ['fTx', 'fGoal'].forEach(id => $('#' + id).reset());
  $('#tDate').value = $('#gDate').value = today();
  setTab(tab);
}

function renderLists() {
  const { transactions, goals } = Store.load(), bal = Store.balance();
  $('#curBal').textContent = rp(bal);
  const recent = [...transactions].sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0)).slice(0, 20);
  $('#txList').innerHTML = recent.length ? recent.map(t => `<div class="tx"><div class="ico">${icon(t.type, t.category)}</div>
    <div class="mid"><b>${esc(t.title)}</b><small>${esc(t.category)} · ${tgl(t.date)}</small></div>
    <div class="right"><div class="amt ${t.type}">${t.type === 'income' ? '+' : '-'}${rp(t.amount)}</div>
    <div class="acts"><button class="ib" data-act="etx" data-id="${t.id}" aria-label="Edit">✏️</button><button class="ib" data-act="dtx" data-id="${t.id}" aria-label="Hapus">🗑️</button></div></div></div>`).join('')
    : '<div class="empty">Belum ada transaksi 🍃</div>';
  $('#goalList').innerHTML = goals.length ? goals.map(g => {
    const done = bal >= g.target;
    return `<div class="goal${done ? ' done' : ''}"><div class="top"><div><b>${done ? '' : '🎯 '}${esc(g.name)}</b> ${done ? '<span class="tick">✓</span>' : ''}<br><small>${rp(bal)} / ${rp(g.target)} · target ${tgl(g.targetDate)}</small></div>
    <div class="acts" style="margin:0"><button class="ib" data-act="egoal" data-id="${g.id}" aria-label="Edit">✏️</button><button class="ib" data-act="dgoal" data-id="${g.id}" aria-label="Hapus">🗑️</button></div></div></div>`;
  }).join('') : '<div class="empty">Belum ada target 🌸</div>';
  hint();
}

function startEditTx(id) {
  const t = Store.load().transactions.find(x => x.id === id);
  if (!t) return;
  editTx = id; editGoal = null; setTab(t.type);
  $('#tDate').value = t.date; $('#tTitle').value = t.title; $('#tCat').value = t.category;
  $('#tAmt').value = fmtNum(t.amount); $('#tNote').value = t.note || '';
  hint(); scrollTo({ top: 0, behavior: 'smooth' });
}
function startEditGoal(id) {
  const g = Store.load().goals.find(x => x.id === id);
  if (!g) return;
  editGoal = id; editTx = null; setTab('goal');
  $('#gName').value = g.name; $('#gAmt').value = fmtNum(g.target); $('#gDate').value = g.targetDate;
  scrollTo({ top: 0, behavior: 'smooth' });
}

$('#seg').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.tab; resetForms(); } };
document.querySelectorAll('[data-cancel]').forEach(b => b.onclick = resetForms);

$('#fTx').onsubmit = e => {
  e.preventDefault();
  const amount = num($('#tAmt').value), title = $('#tTitle').value.trim();
  if (!title) return toast('Isi ' + $('#tLabel').textContent.toLowerCase() + ' dulu ya', 'err');
  if (!(amount > 0)) return toast('Nominal harus lebih dari 0', 'err');
  const o = { type: tab, date: $('#tDate').value, title, category: $('#tCat').value, amount, note: $('#tNote').value.trim() };
  const d = Store.load(), was = editTx;
  if (was) { const t = d.transactions.find(x => x.id === was); if (t) Object.assign(t, o); }
  else d.transactions.push({ id: uid(), ts: Date.now(), ...o });
  if (Store.save()) toast((was ? 'Perubahan tersimpan ✨' : 'Berhasil disimpan 💖') + ' Total uang: ' + rp(Store.balance()));
  resetForms(); renderLists();
};

$('#fGoal').onsubmit = e => {
  e.preventDefault();
  const target = num($('#gAmt').value), name = $('#gName').value.trim();
  if (!name) return toast('Isi nama target dulu ya', 'err');
  if (!(target > 0)) return toast('Nominal target harus lebih dari 0', 'err');
  const d = Store.load(), was = editGoal;
  if (was) { const g = d.goals.find(x => x.id === was); if (g) Object.assign(g, { name, target, targetDate: $('#gDate').value }); }
  else d.goals.push({ id: uid(), name, target, targetDate: $('#gDate').value, contribs: [] });
  if (Store.save()) toast(was ? 'Target berhasil diperbarui ✨' : 'Target berhasil dibuat 🎯');
  resetForms(); renderLists();
};

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const { act, id } = b.dataset, d = Store.load();
  if (act === 'etx') return startEditTx(id);
  if (act === 'egoal') return startEditGoal(id);
  if (!await confirmBox(act === 'dtx' ? 'Hapus transaksi ini?' : 'Hapus target ini?')) return;
  if (act === 'dtx') d.transactions = d.transactions.filter(t => t.id !== id);
  if (act === 'dgoal') d.goals = d.goals.filter(g => g.id !== id);
  if (Store.save()) toast('Data berhasil dihapus 🗑️ Total uang: ' + rp(Store.balance()));
  if ((act === 'dtx' && editTx === id) || (act === 'dgoal' && editGoal === id)) resetForms();
  renderLists();
});

Store.load();
resetForms();
renderLists();
if (params.get('edit')) startEditTx(params.get('edit'));
else if (params.get('goalEdit')) startEditGoal(params.get('goalEdit'));
else if (params.get('tab') === 'goal') setTab('goal');
