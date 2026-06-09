/* ============================================================
   CORTEX — animations.js
   Smooth reveal, counters, tilt, and tech orbit helpers.
   ============================================================ */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Reveal on scroll */
  const revealItems = document.querySelectorAll('[data-reveal]');
  if (revealItems.length && 'IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -8% 0px' });

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add('is-visible'));
  }

  /* Stat counters */
  const statItems = document.querySelectorAll('[data-stat]');
  statItems.forEach((item) => {
    const number = item.querySelector('.stats__number');
    if (number) number.textContent = number.dataset.count || '0';
  });

  /* Tilt cards */
  const tiltCards = document.querySelectorAll('[data-tilt]');
  const lowPower = navigator.hardwareConcurrency && navigator.hardwareConcurrency < 4;
  if (tiltCards.length && !prefersReducedMotion && !lowPower && window.matchMedia('(pointer: fine)').matches) {
    tiltCards.forEach((card) => {
      let raf = 0;
      card.addEventListener('mousemove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        const rotateX = -(y * 4);
        const rotateY = x * 6;

        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-2px)`;
        });
      });

      card.addEventListener('mouseleave', () => {
        cancelAnimationFrame(raf);
        card.style.transform = '';
      });
    });
  }

  /* Tech orbit items */
  const orbit = document.getElementById('techOrbit');
  if (orbit && !lowPower) {
    const items = [
      { label: 'HTML5', icon: 'H' },
      { label: 'CSS3', icon: 'C' },
      { label: 'JS', icon: 'J' },
      { label: 'React', icon: 'R' },
      { label: 'Three.js', icon: '3' },
      { label: 'GSAP', icon: 'G' },
      { label: 'Node', icon: 'N' },
      { label: 'Figma', icon: 'F' },
    ];

    items.forEach((item, index) => {
      const angle = (index / items.length) * Math.PI * 2;
      const radius = window.innerWidth < 768 ? 110 : 180;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius * 0.65;

      const node = document.createElement('div');
      node.className = 'tech-item';
      node.style.left = '50%';
      node.style.top = '50%';
      node.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
      node.innerHTML = `
        <span class="tech-item__icon">${item.icon}</span>
        <span class="tech-item__label">${item.label}</span>
      `;
      orbit.appendChild(node);
    });
  }

  /* Gentle hover for nav links */
  document.querySelectorAll('[data-magnetic]').forEach((el) => {
    el.addEventListener('mousemove', (event) => {
      const rect = el.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      el.style.transform = `translate(${dx * 0.08}px, ${dy * 0.08}px)`;
    });
    el.addEventListener('mouseleave', () => {
      el.style.transform = '';
    });
  });
})();
