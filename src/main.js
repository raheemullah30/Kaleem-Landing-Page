const filterGroup = document.querySelector('.filters');
const productCards = [...document.querySelectorAll('.product-card')];

filterGroup?.addEventListener('click', (event) => {
  const selectedButton = event.target.closest('.filter-btn');
  if (!selectedButton || selectedButton.classList.contains('active')) return;

  const selectedGroup = selectedButton.dataset.filter;

  for (const button of filterGroup.querySelectorAll('.filter-btn')) {
    const isSelected = button === selectedButton;
    button.classList.toggle('active', isSelected);
    button.setAttribute('aria-pressed', String(isSelected));
  }

  for (const card of productCards) {
    card.hidden = selectedGroup !== 'all' && card.dataset.group !== selectedGroup;
  }
});

const lightbox = document.querySelector('#lightbox');
const lightboxImage = lightbox?.querySelector('img');

document.querySelector('.gallery-grid')?.addEventListener('click', (event) => {
  const trigger = event.target.closest('[data-lightbox-src]');
  if (!trigger || !lightbox || !lightboxImage) return;

  lightboxImage.src = trigger.dataset.lightboxSrc;
  lightboxImage.alt = trigger.dataset.lightboxAlt || '';
  lightbox.showModal();
  lightbox.querySelector('.dialog-close')?.focus();
});

lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox || event.target.closest('.dialog-close')) lightbox.close();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && lightbox?.open) lightbox.close();
});

const actionSelector = [
  'a.btn:not([href^="#"])',
  'a.top-book',
  'a.float-btn',
  'a.instagram-profile',
  'a.nav-instagram',
].join(',');

const clearBusyState = (action) => {
  action.classList.remove('is-loading');
  action.removeAttribute('aria-busy');
  action.dataset.busy = 'false';
};

document.addEventListener('click', (event) => {
  const action = event.target.closest(actionSelector);
  if (!action) return;

  if (action.dataset.busy === 'true') {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }

  action.dataset.busy = 'true';
  action.classList.add('is-loading');
  action.setAttribute('aria-busy', 'true');
  window.setTimeout(() => clearBusyState(action), 1400);
});

window.addEventListener('pageshow', () => {
  document.querySelectorAll('[data-busy="true"]').forEach(clearBusyState);
});
