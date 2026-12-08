(() => {
  const list = document.getElementById('publication-list');
  const controls = document.getElementById('publication-controls');
  const viewButtons = controls.querySelectorAll('[data-view]');
  const papers = Array.from(list.rows);
  const byDate = papers.slice().sort((a, b) => b.dataset.date.localeCompare(a.dataset.date));
  const topics = [...new Set(papers.map(paper => paper.dataset.topic))];
  const topicLinks = document.getElementById('topic-links');
  const topicHeaders = new Map();
  const dateFormat = new Intl.DateTimeFormat('en-US', {
    year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC'
  });

  for (const paper of papers) {
    const releaseDate = document.createElement('time');
    releaseDate.className = 'first-release-date';
    releaseDate.dateTime = paper.dataset.date;
    releaseDate.textContent = 'First released ' + dateFormat.format(new Date(paper.dataset.date));
    paper.querySelector('.pub-content-cell').prepend(releaseDate);
  }

  for (const topic of topics) {
    const row = document.createElement('tr');
    const cell = row.insertCell();
    cell.colSpan = 2;
    const heading = document.createElement('h3');
    heading.id = 'topic-' + topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '');
    heading.className = 'publication-topic-heading';
    heading.textContent = topic;
    heading.tabIndex = -1;
    cell.append(heading);
    topicHeaders.set(topic, row);

    const link = document.createElement('a');
    link.href = '#' + heading.id;
    link.textContent = topic;
    link.addEventListener('click', () => render('topic'));
    if (topicLinks.childNodes.length) topicLinks.append(' / ');
    topicLinks.append(link);
  }

  function render(view) {
    list.dataset.view = view;
    if (view === 'topic') {
      const grouped = [];
      for (const topic of topics) {
        grouped.push(topicHeaders.get(topic), ...byDate.filter(paper => paper.dataset.topic === topic));
      }
      list.replaceChildren(...grouped);
    } else if (view === 'date') {
      list.replaceChildren(...byDate);
    } else {
      list.replaceChildren(...papers.filter(paper => paper.hasAttribute('data-selected')));
    }
    for (const button of viewButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
    }
  }

  for (const button of viewButtons) {
    button.addEventListener('click', () => {
      if (location.hash.startsWith('#topic-')) history.replaceState(null, '', location.pathname + location.search);
      render(button.dataset.view);
    });
  }

  function openTopicFromHash() {
    const topic = Array.from(topicHeaders.values()).find(row => '#' + row.querySelector('h3').id === location.hash);
    if (!topic) return false;
    render('topic');
    topic.scrollIntoView();
    return true;
  }

  controls.hidden = false;
  if (!openTopicFromHash()) render('selected');
  window.addEventListener('hashchange', openTopicFromHash);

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
