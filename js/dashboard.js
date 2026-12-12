/* dashboard.js - total uang, ringkasan, riwayat gabungan, dan target */
Shell('index');
const f = { month: thisMonth(), hm: '', type: 'all', cat: '', q: '' };
const sum = (list, t) => list.filter(x => x.type === t).reduce((a, x) => a + x.amount, 0);
const allCats = [...new Set([...Object.keys(CATS.income), ...Object.keys(CATS.expense)])];
const monthOpts = (months, v) => '<option value="">Semua bulan</option>' + months.map(m => `<option value="${m}"${m === v ? ' selected' : ''}>${bln(m)}</option>`).join('');

$('#fCat').innerHTML = '<option value="">Semua kategori</option>' + allCats.map(c => `<option>${c}</option>`).join('');
$('#fMonth').onchange = e => { f.month = e.target.value; render(); };
$('#fHMonth').onchange = e => { f.hm = e.target.value; render(); };
$('#fType').onclick = e => { const b = e.target.closest('button'); if (b) { f.type = b.dataset.v; render(); } };
$('#fCat').onchange = e => { f.cat = e.target.value; render(); };
$('#fQ').oninput = e => { f.q = e.target.value.trim().toLowerCase(); render(); };

function daysText(d) {
  const n = Math.ceil((new Date(d + 'T00:00:00') - new Date().setHours(0, 0, 0, 0)) / 864e5);
  return n > 0 ? `⏳ ${n} hari lagi` : n === 0 ? '⏳ Hari ini' : `⚠️ Lewat ${-n} hari`;
}

function render() {
  const { transactions: tx, goals } = Store.load();
  const inc = sum(tx, 'income'), exp = sum(tx, 'expense'), bal = inc - exp;
  $('#sInc').textContent = rp(inc);
  $('#sExp').textContent = rp(exp);
  $('#sBal').textContent = rp(bal);

  // ringkasan bulanan
  const months = [...new Set(tx.map(t => t.date.slice(0, 7)).concat(thisMonth()))].sort().reverse();
  $('#fMonth').innerHTML = monthOpts(months, f.month);
  $('#fHMonth').innerHTML = monthOpts(months, f.hm);
  document.querySelectorAll('#fType button').forEach(b => b.classList.toggle('on', b.dataset.v === f.type));
  const mt = tx.filter(t => !f.month || t.date.startsWith(f.month));
  const mi = sum(mt, 'income'), me = sum(mt, 'expense'), tot = mi + me;
  $('#mInc').textContent = rp(mi);
  $('#mExp').textContent = rp(me);
  $('#mNet').textContent = rp(mi - me);
  $('#bInc').style.width = tot ? (mi / tot * 100) + '%' : '0';
  $('#bExp').style.width = tot ? (me / tot * 100) + '%' : '0';

  // target: dibandingkan langsung dengan total uang
  $('#goals').innerHTML = goals.length ? goals.map(g => {
    const pct = g.target ? Math.max(0, Math.min(100, Math.floor(bal / g.target * 100))) : 0, done = bal >= g.target;
    return `<div class="goal${done ? ' done' : ''}"><div class="top"><div><b>${done ? '' : '🎯 '}${esc(g.name)}</b> ${done ? '<span class="tick" title="Target tercapai">✓</span>' : ''}<br><small>${tgl(g.targetDate)} · ${daysText(g.targetDate)}</small></div>
      <div class="acts" style="margin:0"><a class="ib" href="input.html?goalEdit=${g.id}" aria-label="Edit target">✏️</a><button class="ib" data-del-goal="${g.id}" aria-label="Hapus target">🗑️</button></div></div>
      <div class="nums">${rp(bal)} / ${rp(g.target)}</div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="gmeta"><b>${pct}%</b><span>${done ? 'Target tercapai 🎉' + (bal > g.target ? ' (lebih ' + rp(bal - g.target) + ')' : '') : 'Kurang ' + rp(g.target - bal)}</span></div></div>`;
  }).join('') : '<div class="empty">Belum ada target. Yuk buat target pertama kalian! 🌸</div>';

  // riwayat gabungan + filter
  const list = tx.filter(t => (!f.hm || t.date.startsWith(f.hm)) && (f.type === 'all' || t.type === f.type) && (!f.cat || t.category === f.cat) &&
    (!f.q || (t.title + ' ' + t.note).toLowerCase().includes(f.q)))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0));
  $('#txs').innerHTML = list.length ? list.map(t => `<div class="tx"><div class="ico">${icon(t.type, t.category)}</div>
    <div class="mid"><b>${esc(t.title)}</b><small>${esc(t.category)} · ${tgl(t.date)}</small>${t.note ? `<small>📝 ${esc(t.note)}</small>` : ''}</div>
    <div class="right"><div class="amt ${t.type}">${t.type === 'income' ? '+' : '-'}${rp(t.amount)}</div>
    <div class="acts"><a class="ib" href="input.html?edit=${t.id}" aria-label="Edit">✏️</a><button class="ib" data-del="${t.id}" aria-label="Hapus">🗑️</button></div></div></div>`).join('')
    : '<div class="empty">Tidak ada transaksi yang cocok 🍃</div>';
}

document.addEventListener('click', async e => {
  const b = e.target.closest('button[data-del],button[data-del-goal]');
  if (!b) return;
  const d = Store.load();
  if (b.dataset.del) {
    if (!await confirmBox('Hapus transaksi ini?')) return;
    d.transactions = d.transactions.filter(t => t.id !== b.dataset.del);
  } else {
    if (!await confirmBox('Hapus target ini?')) return;
    d.goals = d.goals.filter(g => g.id !== b.dataset.delGoal);
  }
  if (Store.save()) toast('Data berhasil dihapus 🗑️');
  render();
});

window.addEventListener('storage', render);
render();
