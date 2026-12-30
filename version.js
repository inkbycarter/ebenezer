// The app's version and what changed. Edit these two when you release something new.
const APP_VERSION = '9.8';
const WHATS_NEW = [
  'A new delete and reset dialog that matches your theme and shows what you are removing',
  'Tidier cloud sync status wording'
];

(() => {
  const KEY = 'eb:seen-version';
  const seen = () => localStorage.getItem(KEY) === APP_VERSION;
  // Someone brand new has nothing to compare with, so they don't get the card.
  if (!localStorage.getItem('eb:auth-mode')) localStorage.setItem(KEY, APP_VERSION);

  const decorate = () => {
    const app = document.getElementById('app');
    if (!app) return;
    if (tab === 'Today' && !seen() && !app.querySelector('.whats-new'))
      app.insertAdjacentHTML('afterbegin', `<section class="content-card whats-new" style="margin-bottom:18px"><h2>What's new in ${APP_VERSION}</h2><ul>${WHATS_NEW.map(x => `<li>${x}</li>`).join('')}</ul><button type="button" class="btn" data-whats-new>Got it</button></section>`);
  };

  const renderBeforeVersion = render;
  render = function () { renderBeforeVersion(); decorate(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-whats-new]');
    if (!b) return;
    localStorage.setItem(KEY, APP_VERSION);
    b.closest('.whats-new').remove();
  });
  decorate();
})();
