document.getElementById('year').textContent = new Date().getFullYear();

const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.getElementById('navLinks');

if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      navToggle.setAttribute('aria-expanded', 'false');
    });
  });
}

const filterButtons = document.querySelectorAll('.filter-btn');
const cards = document.querySelectorAll('#collectionGrid .card');

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');

    const filter = btn.dataset.filter;
    cards.forEach((card) => {
      const match = filter === 'all' || card.dataset.category === filter;
      card.classList.toggle('hidden', !match);
    });
  });
});

const inquiryForm = document.getElementById('inquiryForm');
const formNote = document.getElementById('formNote');

if (inquiryForm && formNote) {
  inquiryForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = inquiryForm.elements.name.value.trim();
    formNote.textContent = `Thank you, ${name || 'there'}. Your enquiry has been noted — connect a form endpoint or WhatsApp link when ready.`;
    inquiryForm.reset();
  });
}

