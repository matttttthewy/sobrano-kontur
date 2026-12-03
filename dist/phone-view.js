(() => {
  const toggle = document.querySelector('.phone-mode-toggle');
  let previewScroll = 0;

  toggle.addEventListener('click', () => {
    const expanded = !document.body.classList.contains('phone-mode-expanded');
    if (expanded) previewScroll = window.scrollY;

    document.body.classList.toggle('phone-mode-expanded', expanded);
    const label = expanded ? 'Вернуться к превью' : 'Развернуть телефон';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    window.scrollTo(0, expanded ? 0 : previewScroll);
  });
})();
