const byId = id => document.getElementById(id);
const qty = byId('qty');
let sent = 0;
function render() {
  const remaining = 20 - sent;
  const need = Math.max(0, 12 - sent);
  byId('balances').replaceChildren();
  for (const [name, stock, min] of [['Lima',40-sent,20],['Arequipa',8+sent,20],['Callao',12,10]]) {
    const row = document.createElement('p');
    row.textContent = name + ' · ' + stock + ' unidades / mínimo ' + min;
    const bar = document.createElement('progress');
    bar.max = 40;
    bar.value = stock;
    bar.setAttribute('aria-hidden','true');
    row.append(bar);
    byId('balances').append(row);
  }
  byId('state').textContent = need ? 'Faltan ' + need + ' unidades en Arequipa.' : 'Objetivo logrado. Todos los almacenes cubren su mínimo.';
  qty.max = String(remaining);
  qty.value = String(need || remaining);
  qty.disabled = byId('send').disabled = !remaining;
  byId('limit').textContent = 'Disponibles para transferir: ' + remaining;
}
document.querySelector('form').onsubmit = event => {
  event.preventDefault();
  const n = qty.valueAsNumber;
  if (!Number.isInteger(n) || n < 1 || n > 20 - sent) return;
  sent += n;
  const line = document.createElement('li');
  line.textContent = 'Traslado de ' + n + ' unidades · Lima ' + (40-sent) + ' · Arequipa ' + (8+sent);
  byId('log').append(line);
  render();
  if (qty.disabled) byId('reset').focus();
};
byId('reset').onclick = () => {
  sent = 0;
  while (byId('log').children.length > 1) byId('log').lastChild.remove();
  render();
  qty.focus();
};
render();
