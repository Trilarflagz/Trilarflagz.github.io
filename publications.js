(() => {
  const list = document.getElementById('publication-list');
  const controls = document.getElementById('publication-controls');
  const viewLinks = controls.querySelectorAll('[data-view]');
  const topicLinks = controls.querySelectorAll('#topic-links a');
  const papers = Array.from(list.querySelectorAll('tr[data-topic]'));
  const byDate = papers.slice().sort((a, b) => b.dataset.date.localeCompare(a.dataset.date));
  const topicHeaders = new Map();

  for (const heading of list.querySelectorAll('.publication-topic-heading')) {
    topicHeaders.set(heading.id, heading.closest('tr'));
  }

  function render(view) {
    if (view === 'topic') {
      const grouped = [];
      for (const [id, header] of topicHeaders) {
        header.hidden = false;
        grouped.push(header, ...byDate.filter(paper => 'topic-' + paper.dataset.topic === id));
      }
      list.replaceChildren(...grouped);
    } else if (view === 'date') {
      list.replaceChildren(...byDate);
    } else {
      list.replaceChildren(...papers.filter(paper => paper.hasAttribute('data-selected')));
    }
    for (const link of viewLinks) {
      if (link.dataset.view === view) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  const previousTopicIds = new Map([
    ['topic-image-and-video-understanding', 'topic-multimodal-reasoning'],
    ['topic-video-understanding-and-reasoning', 'topic-multimodal-reasoning'],
    ['topic-multimodal-understanding', 'topic-multimodal-reasoning'],
    ['topic-benchmarks-and-evaluation', 'topic-multimodal-reasoning'],
    ['topic-audio-visual-learning', 'topic-spatiotemporal-perception'],
    ['topic-embodied-and-gui-agents', 'topic-robotics']
  ]);

  function renderFromHash() {
    const hash = location.hash.slice(1);
    const id = previousTopicIds.get(hash) || hash;
    for (const link of topicLinks) {
      if (link.hash.slice(1) === id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    const topic = topicHeaders.get(id);
    if (topic) {
      render('topic');
      topic.querySelector('h3').focus({preventScroll: true});
      topic.scrollIntoView();
    } else {
      const link = Array.from(viewLinks).find(link => link.hash === location.hash);
      render(link ? link.dataset.view : 'selected');
    }
  }

  controls.hidden = false;
  renderFromHash();
  window.addEventListener('hashchange', renderFromHash);

  const dialog = document.getElementById('citation-modal');
  const citationText = document.getElementById('citation-text');
  const citationFile = document.getElementById('citation-file');
  list.addEventListener('click', async event => {
    const link = event.target.closest('a.cite-link');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        location.protocol === 'file:' || typeof dialog.showModal !== 'function') return;
    event.preventDefault();
    citationFile.href = link.href;
    citationText.textContent = 'Loading BibTeX…';
    dialog.showModal();
    try {
      const response = await fetch(link.href);
      if (!response.ok) throw new Error();
      const citation = await response.text();
      if (citationFile.href === link.href) citationText.textContent = citation.trim();
    } catch {
      if (citationFile.href === link.href) citationText.textContent = 'Could not load this citation. Try opening the BibTeX file below.';
    }
  });

  dialog.querySelector('.citation-modal-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
})();
