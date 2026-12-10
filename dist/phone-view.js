(() => {
  const toggles = document.querySelectorAll('[data-phone-mode]');
  const toolbarToggle = document.querySelector('.phone-mode-toggle');
  const label = toolbarToggle.querySelector('[data-phone-mode-label]');
  let previewScroll = 0;

  for (const toggle of toggles) {
    toggle.addEventListener('click', () => {
      const expanded = !document.body.classList.contains('phone-mode-expanded');
      if (expanded) previewScroll = window.scrollY;

      document.body.classList.toggle('phone-mode-expanded', expanded);
      for (const button of toggles) button.setAttribute('aria-pressed', String(expanded));
      label.textContent = expanded ? 'Свернуть' : 'Полный экран';
      const accessibleLabel = expanded ? 'Свернуть полноэкранный режим' : 'Полный экран';
      toolbarToggle.setAttribute('aria-label', accessibleLabel);
      toolbarToggle.title = accessibleLabel;
      if (toggle !== toolbarToggle) toolbarToggle.focus({ preventScroll: true });
      window.scrollTo(0, expanded ? 0 : previewScroll);
    });
  }
})();
