// The ending (end.css): waits under the clouds, then rises once when the name comes into view
const end = document.querySelector('.end');
const scene = end?.querySelector('.end__scene');
if (scene) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!still) end.classList.add('is-wait');
  new IntersectionObserver(([e]) => {
    end.classList.toggle('is-near', e.isIntersecting);
    document.documentElement.classList.toggle('at-end', e.intersectionRatio >= 0.12);
    // a short phone or window may never show much of it, so the foot of the page counts as arriving too
    const foot = innerHeight + scrollY >= document.documentElement.scrollHeight - 8;
    if (e.intersectionRatio >= 0.5 || (e.isIntersecting && foot)) end.classList.remove('is-wait');
  }, { threshold: [0, 0.12, 0.3, 0.5, 0.7, 0.9] }).observe(scene);
}
