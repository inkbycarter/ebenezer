// The app's version and what changed. Edit these two when you release something new.
const APP_VERSION = '9.9.8';
const WHATS_NEW = [
  'A wider Study Timer with a bigger ring, today’s total and a colour for paused and break', 'Today now shows your stars. Tap them to open the atlas', 'A new star atlas for your push-up and sit-up challenge', 'Start a new semester from your Academic Profile', 'The − and + buttons in number boxes now line up'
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
