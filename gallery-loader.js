if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    const load = () => {
      // Poster images remain available if the 3D renderer cannot load.
      import('./project-models.js?v=portfolio-12').catch(() => {});
    };
    if ('requestIdleCallback' in window) requestIdleCallback(load, {timeout: 850});
    else setTimeout(load, 0);
  }, {rootMargin: '120px'});

  for (const cover of document.querySelectorAll('#projects [data-model], #catalog [data-model]')) observer.observe(cover);
}
