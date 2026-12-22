// Apply the palette sampled by the main app without loading the account UI.
function syncGuideTheme(){
 const root=document.documentElement;
 let theme,colors;
 try{
  theme=JSON.parse(localStorage.getItem('standoutAdaptiveThemeV1'));
  colors=JSON.parse(localStorage.getItem('standout_guide_palette_v1'));
 }catch{}
 const valid=theme?.mode && theme.mode!=='original' && colors?.mode===theme.mode &&
   [colors.bg,colors.panel,colors.text].every(value=>/^#[a-f0-9]{6}$/i.test(value));
 for(const [key,value] of Object.entries({bg:colors?.bg,surface:colors?.panel,accent:colors?.text})){
  if(valid)root.style.setProperty('--'+key,value);
  else root.style.removeProperty('--'+key);
 }
}
syncGuideTheme();
window.addEventListener('pageshow',syncGuideTheme);
window.addEventListener('storage',syncGuideTheme);
/* Read-only guide library; no app storage, imports or network calls.
   Without JS, the linked articles remain accessible as a single page. */
(() => {
  'use strict';
  const library = document.getElementById('library');
  const articleView = document.getElementById('articles');
  const searchArea = document.getElementById('search-area');
  const search = document.getElementById('guide-search');
  const clear = document.getElementById('clear-search');
  const reset = document.getElementById('reset-search');
  const featured = document.getElementById('featured');
  const count = document.getElementById('guide-count');
  const heading = document.getElementById('list-heading');
  const empty = document.getElementById('no-guides');
  const filters = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('.guide-card')];
  const articles = [...document.querySelectorAll('.guide-article')];
  if (!library || !articleView || !searchArea || !search || !clear || !reset || !featured || !count || !heading || !empty || !filters.length || !cards.length || !articles.length) return;
  const indexed = new Map(articles.map(article => [article.id, article]));
  const entries = cards.map(card => ({
    card,
    id: card.dataset.id,
    category: card.dataset.category,
    essential: card.dataset.essential === 'true',
    text: (card.dataset.id + ' ' + card.dataset.category + ' ' + card.textContent + ' ' + (indexed.get(card.dataset.id)?.textContent || '')).toLowerCase().replace(/\s+/g, ' ')
  }));
  let filter = 'essential';
  let lastFilter = 'essential';
  let searching = false;
  let libraryScroll = 0;
  let reading = false;
  let activeArticle = '';
  const categoryLabels = {essential:'Essentials',planning:'Planning guides',daily:'Daily guides',growth:'Growth guides',extras:'Optional features',help:'Help guides',all:'Guide library'};
  // Accept older category and section bookmarks as sensible destinations.
  const aliases = {start:'setup',features:'library',daily:'routine',growth:'review',data:'backup',optional:'season',planning:'missions',habits:'daily-must'};
  function updateLibrary() {
    const q = search.value.trim().toLowerCase();
    const tokens = q.split(/\s+/).filter(Boolean);
    if (q && !searching) { lastFilter = filter; filter = 'all'; }
    if (!q && searching) filter = lastFilter;
    searching = Boolean(q);
    filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
    let visibleCount = 0;
    for (const item of entries) {
      const allowed = searching || filter === 'all' || (filter === 'essential' ? item.essential : item.category === filter);
      const matches = allowed && tokens.every(token => item.text.includes(token));
      item.card.hidden = !matches;
      if (matches) visibleCount++;
    }
    featured.hidden = searching || filter !== 'essential';
    clear.hidden = !searching;
    empty.hidden = visibleCount !== 0;
    heading.textContent = searching ? 'Search results' : (categoryLabels[filter] || 'Guide library');
    count.textContent = visibleCount + (visibleCount === 1 ? ' guide' : ' guides');
  }
  function selectFilter(value) {
    if (!(value in categoryLabels)) return;
    search.value = '';
    searching = false;
    filter = value;
    lastFilter = value;
    updateLibrary();
  }
  function clearSearch() {
    search.value = '';
    updateLibrary();
    search.focus();
  }
  function fragment() {
    const value = location.hash.slice(1);
    try { return decodeURIComponent(value); } catch (_) { return value; }
  }
  function route({focus = false, restore = false} = {}) {
    const hash = fragment();
    const id = indexed.has(hash) ? hash : (aliases[hash] || hash);
    const target = indexed.get(id);
    if (target) {
      if (!reading) libraryScroll = window.scrollY;
      const changed = !reading || activeArticle !== id;
      reading = true;
      activeArticle = id;
      library.hidden = true;
      articleView.hidden = false;
      articles.forEach(article => { article.hidden = article !== target; });
      if (changed) window.scrollTo(0,0);
      if (focus && changed) {
        const h = target.querySelector('h1');
        if (h) { h.tabIndex = -1; h.focus({preventScroll:true}); }
      }
    } else {
      const changed = reading;
      reading = false;
      activeArticle = '';
      articleView.hidden = true;
      library.hidden = false;
      updateLibrary();
      if (changed && restore) requestAnimationFrame(() => window.scrollTo(0, libraryScroll));
      else if (changed) window.scrollTo(0,0);
      if (focus && changed) {
        const h = document.getElementById('library-heading');
        if (h) { h.tabIndex = -1; h.focus({preventScroll:true}); }
      }
    }
  }
  filters.forEach(button => button.addEventListener('click', () => selectFilter(button.dataset.filter)));
  search.addEventListener('input', updateLibrary);
  search.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); clearSearch(); }
    if (event.key === 'Enter') event.preventDefault();
  });
  clear.addEventListener('click', clearSearch);
  reset.addEventListener('click', clearSearch);
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[data-guide-link], a[data-library-link]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const destination = link.hasAttribute('data-library-link') ? 'library' : link.dataset.guideLink;
    if (destination !== 'library' && !indexed.has(destination)) return;
    event.preventDefault();
    if (fragment() !== destination) history.pushState(null, '', '#' + destination);
    route({focus:true, restore:destination === 'library'});
  });
  window.addEventListener('hashchange', () => route({restore:true}));
  window.addEventListener('popstate', () => route({restore:true}));
  articleView.classList.add('enhanced');
  searchArea.hidden = false;
  updateLibrary();
  route();
})();
