const bar = document.querySelector<HTMLElement>('[data-scroll-progress]');

if (bar) {
  let frame = 0;
  const draw = () => {
    frame = 0;
    const root = document.scrollingElement ?? document.documentElement;
    const range = root.scrollHeight - root.clientHeight;
    const progress = range > 0 ? Math.max(0, Math.min(1, root.scrollTop / range)) : 0;
    bar.style.transform = `scaleX(${progress})`;
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  addEventListener('pageshow', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  draw();
}

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const main = document.querySelector('main');
const cards = '.board-card,.result-card,.library-card,.category-model-card,.guide-side-card,.match-card,.board-family-card,.board-detail-panel';

if (main && 'IntersectionObserver' in window && 'animate' in Element.prototype) {
  const seen = new WeakSet<Element>();
  const active = new Map<Element, Animation>();
  const observer = new IntersectionObserver(entries => {
    let index = 0;
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (motion.matches || target.matches(':focus-within')) continue;
      const style = getComputedStyle(target);
      if (style.animationName !== 'none' || style.transform !== 'none') continue;
      const animation = target.animate(
        [{ opacity: 0.35, transform: 'translateY(15px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 500, delay: Math.min(index++, 4) * 45, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'backwards' },
      );
      active.set(target, animation);
      animation.onfinish = animation.oncancel = () => { active.delete(target); };
    }
  }, { threshold: 0.08 });
  const scan = () => {
    for (const card of main.querySelectorAll(cards)) {
      if (seen.has(card) || card.parentElement?.closest(cards) || card.closest('[hidden], [inert]')) continue;
      const rect = card.getBoundingClientRect();
      if (!rect.height) continue;
      seen.add(card);
      if (rect.top >= innerHeight && !motion.matches) observer.observe(card);
    }
  };
  // Dynamic diagnosis results use the same one-time behavior as static cards.
  new MutationObserver(scan).observe(main, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'inert'] });
  addEventListener('focusin', event => {
    if (event.target instanceof Element) {
      const card = event.target.closest(cards);
      if (card) active.get(card)?.cancel();
    }
  });
  motion.addEventListener('change', event => {
    if (event.matches) for (const animation of active.values()) animation.cancel();
  });
  scan();
}
