/* Domain demo players with edge navigation arrows and quick jump selector. */
document.querySelectorAll('.demo-domain').forEach((article) => {
  const viewer = article.querySelector('.demo-viewer');
  const domain = window.projectDemos && window.projectDemos.find((d) => d.id === viewer.dataset.domain);
  if (!domain || !domain.demos.length) return;

  const video = viewer.querySelector('video');
  const source = video.querySelector('source');
  const previous = viewer.querySelector('.demo-previous');
  const next = viewer.querySelector('.demo-next');
  const select = article.querySelector('.demo-select');
  const position = article.querySelector('.demo-position');
  const download = article.querySelector('.demo-download');
  const meta = article.querySelector('.demo-meta');
  const error = article.querySelector('.demo-error');

  let index = domain.initial || 0;
  let switchPending = false;
  let resumeAfterSwitch = false;

  if (select) {
    select.innerHTML = domain.demos
      .map((d, i) => `<option value="${i}">${d.title}</option>`)
      .join('');
    select.value = String(index);
  }

  function applyDemo(newIndex, shouldReload) {
    index = (newIndex + domain.demos.length) % domain.demos.length;
    const demo = domain.demos[index];
    video.removeAttribute('poster');
    if (demo.poster) video.poster = demo.poster;
    video.setAttribute('aria-label', demo.title);
    source.src = demo.src;
    const fallbackLink = video.querySelector('a');
    if (fallbackLink) fallbackLink.href = demo.src;
    if (select) select.value = String(index);
    if (position) position.textContent = `${index + 1} / ${domain.demos.length}`;
    if (download) download.href = demo.src;
    if (meta) meta.textContent = demo.meta || '';
    if (error) error.textContent = '';
    if (shouldReload) {
      switchPending = true;
      video.load();
    }
  }

  function switchTo(newIndex) {
    if (!switchPending) resumeAfterSwitch = !video.paused && !video.ended;
    video.pause();
    applyDemo(newIndex, true);
  }

  previous.addEventListener('click', () => switchTo(index - 1));
  next.addEventListener('click', () => switchTo(index + 1));
  if (select) {
    select.addEventListener('change', (e) => switchTo(Number(e.target.value)));
  }

  video.addEventListener('loadedmetadata', () => {
    if (switchPending && resumeAfterSwitch) video.play().catch(() => {});
    switchPending = false;
  });
  video.addEventListener('error', () => {
    if (error) error.textContent = 'This video could not be played. Use the download link to open the original file.';
    switchPending = false;
  });

  // Sync initial caption/metadata without reloading the initial video
  applyDemo(index, false);
});
