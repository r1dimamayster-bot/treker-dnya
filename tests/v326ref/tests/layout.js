// Горизонтальний аудит: текст/контейнери, обрізані без можливості скролу.
// Вертикаль перевіряємо лише для .empty-veil — там clip означає накладання на сусідів.
root => {
  const problems = new Set();
  const name = el => el.id || (el.classList && el.classList[0]) || el.localName;
  const SKIP = '.fx-pin,.climb-pin,.rp-case,.vit-stage,#gsHost.off';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  while (walker.nextNode()) {
    const node = walker.currentNode, el = node.parentElement;
    if (!node.textContent.trim() || !el.offsetWidth) continue;
    if (el.closest('script,style,svg,select,[hidden],' + SKIP)) continue;
    const css = getComputedStyle(el);
    if (css.visibility !== 'visible' || parseFloat(css.fontSize) < 4) continue;
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter(t => t.width > 1);
    if (!rects.length) continue;
    for (let box = el; box; box = box.parentElement) {
      const st = getComputedStyle(box);
      if (['auto', 'scroll'].includes(st.overflowX)) break;
      if (['hidden', 'clip'].includes(st.overflowX)) {
        const r = box.getBoundingClientRect();
        const ellipsis = css.textOverflow === 'ellipsis' && box === el;
        if (!ellipsis && rects.some(t => t.left < r.left - 2 || t.right > r.right + 2))
          problems.add(name(el) + ' clipX in ' + name(box));
        break;
      }
      if (box === root) break;
    }
  }
  // переповнення контейнерів, які не скролять горизонтально
  for (const el of root.querySelectorAll('.card,.modal,.ach-cat,.card-head,.manage-row,.ac-n')) {
    const st = getComputedStyle(el);
    if (['auto', 'scroll'].includes(st.overflowX)) continue;
    if (el.clientWidth && el.scrollWidth > el.clientWidth + 2)
      problems.add(name(el) + ' overflowX: ' + name(el.querySelector('*') || el));
  }
  // вуаль «нема даних»: вміст не має бути обрізаний по вертикалі — інакше накладається на сусідів
  for (const veil of root.querySelectorAll('.empty-veil')) {
    if (veil.clientHeight && veil.scrollHeight > veil.clientHeight + 4)
      problems.add('empty-veil clipY');
  }
  // місячна теплова мапа не має розтягуватись на всю ширину
  const month = root.querySelector('.hm-month');
  if (month && month.getBoundingClientRect().width > 400) problems.add('oversized month heatmap');
  return [...problems];
}
