export default function observeSelection(
  list: HTMLSelectElement,
  selectedIndex: number,
  restoredScroll?: number
) {
  const option = list.selectedOptions[0];
  if (restoredScroll === undefined && option?.value !== String(selectedIndex))
    return;

  const adjustScroll = () => {
    if (restoredScroll !== undefined) {
      list.scrollTop = restoredScroll;
      return;
    }
    if (!option || !list.clientHeight) return;
    const row = option.getBoundingClientRect();
    const top = list.getBoundingClientRect().top + list.clientTop;
    const bottom = top + list.clientHeight;
    if (row.top < top || row.height > list.clientHeight) {
      list.scrollTop += Math.floor(row.top - top);
    } else if (row.bottom > bottom) {
      list.scrollTop += Math.ceil(row.bottom - bottom);
    }
  };

  adjustScroll();
  if (typeof ResizeObserver === 'undefined') return;
  // Высота меняется и после анимации, например при открытии поиска.
  const observer = new ResizeObserver(adjustScroll);
  observer.observe(list);
  return () => observer.disconnect();
}
