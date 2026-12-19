/* main.js — скролл, параллакс, появление блоков, окна, защита изображений, cookie и Метрика */
(() => {
  'use strict';
  document.documentElement.classList.add('js');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* Типографика: предлоги, союзы и частицы не остаются в конце строки; тире и числа не отрываются */
  const SHORT = 'в|во|к|ко|с|со|о|об|обо|от|до|по|из|за|на|не|ни|но|а|и|у|я|же|ли|бы|для|при|над|под|про|без|или|да|что|как|то|уже|ещё';
  const reShort = new RegExp('(?<=^|[\\s(«„])(' + SHORT + ')\\s+', 'giu');
  const typo = s => s.replace(reShort, '$1\u00A0').replace(/\s+—/g, '\u00A0—').replace(/(\d)\s+(?=[A-Za-zА-Яа-яЁё])/g, '$1\u00A0');
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: n => /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName) || !n.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(n => { n.nodeValue = typo(n.nodeValue); });

  /* Меню: прозрачное над Hero, сплошное после прокрутки */
  const nav = document.getElementById('nav');
  const navUpd = () => nav.classList.toggle('is-solid', scrollY > innerHeight * 0.6);
  addEventListener('scroll', navUpd, { passive: true }); navUpd();


  /* 1. Плавный скролл к якорю */
  document.querySelectorAll('[data-scroll]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      document.querySelector(link.getAttribute('href'))?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* 2. Появление блоков при прокрутке */
  const items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('is-visible'); obs.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach(el => io.observe(el));
  } else items.forEach(el => el.classList.add('is-visible'));

  /* 3. Параллакс Hero */
  const bg = document.querySelector('[data-parallax]');
  if (bg && !reduce && matchMedia('(hover:hover) and (min-width:900px)').matches) {
    let ticking = false;
    addEventListener('scroll', () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        const y = scrollY;
        if (y < innerHeight * 1.2) bg.style.transform = `translate3d(0, ${y * 0.25}px, 0)`;
        ticking = false;
      });
    }, { passive: true });
  }

  /* 4. Диалоги (заказ, просмотр работы, политика) */
  let locks = 0;
  const lock = () => { locks++; document.body.style.overflow = 'hidden'; };
  const unlock = () => { locks = Math.max(0, locks - 1); if (!locks) document.body.style.overflow = ''; };
  const dialogs = [];
  const dialog = id => {
    const el = document.getElementById(id); let last = null;
    const api = {
      el,
      open() { last = document.activeElement; el.hidden = false; lock(); el.querySelector('.modal__close').focus(); },
      close() { if (el.hidden) return; el.hidden = true; unlock(); last?.focus?.(); }
    };
    el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', api.close));
    dialogs.push(api); return api;
  };
  const order = dialog('modal'), lb = dialog('lightbox'), policy = dialog('policy');
  addEventListener('keydown', e => {
    if (e.key === 'Escape') [...dialogs].reverse().find(d => !d.el.hidden)?.close();
  });

  /* 4a. Окно «Заказать»: контакты представителя */
  const wa = document.getElementById('m-wa');
  const modes = {
    stock: ['Работа в наличии', 'Эта работа уже готова. Цена по запросу.'],
    custom: ['Работа на заказ', 'Эксклюзивная работа по вашему желанию. Цена по запросу. Срок изготовления обсуждается индивидуально.']
  };
  const openOrder = (mode = 'custom') => {
    const [t, p] = modes[mode] || modes.custom;
    document.getElementById('modal-title').textContent = typo(t);
    document.getElementById('modal-text').textContent = typo(p);
    order.open();
  };
  document.querySelectorAll('[data-order]').forEach(btn => btn.addEventListener('click', () => openOrder(btn.dataset.mode)));

  /* 4b. Просмотр работы целиком: год, размеры, доступность */
  const $ = id => document.getElementById(id);
  const statuses = {
    available: ['Доступна к приобретению', true],
    order: ['Выполнена на заказ', false],
    sold: ['Недоступна к приобретению', false]
  };
  const thumbs = $('lb-thumbs'); let imgs = [], cur = 0;
  const show = i => {
    cur = i; $('lb-img').src = imgs[i].src; $('lb-img').alt = imgs[i].alt;
    thumbs.querySelectorAll('button').forEach((b, k) => b.classList.toggle('is-on', k === i));
  };
  const openWork = fig => {
    imgs = [fig.querySelector('.media img'), ...fig.querySelectorAll('.more img')];
    const [label, canBuy] = statuses[fig.dataset.status] || statuses.order;
    thumbs.replaceChildren();
    if (imgs.length > 1) imgs.forEach((im, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Фото ' + (i + 1));
      const t = new Image(); t.src = im.dataset.thumb || im.src; t.alt = ''; b.append(t);
      b.addEventListener('click', () => show(i)); thumbs.append(b);
    });
    show(0);
    $('lb-prev').hidden = $('lb-next').hidden = imgs.length < 2;
    $('lb-title').textContent = typo(fig.querySelector('figcaption').textContent);
    const size = fig.dataset.size || '';
    $('lb-size').textContent = typo(size);
    $('lb-dl').hidden = !size;
    const st = $('lb-status'); st.textContent = typo(label); st.classList.toggle('tag--lime', canBuy);
    $('lb-order').hidden = !canBuy;
    lb.open();
  };
  $('lb-prev').addEventListener('click', () => show((cur - 1 + imgs.length) % imgs.length));
  $('lb-next').addEventListener('click', () => show((cur + 1) % imgs.length));

  /* Свайп по фото в просмотре (телефон) */
  const stage = document.querySelector('.lightbox__stage'); let tx = 0, ty = 0;
  stage.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (imgs.length < 2) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) show((cur + (dx < 0 ? 1 : -1) + imgs.length) % imgs.length);
  }, { passive: true });
  addEventListener('keydown', e => {
    if (lb.el.hidden || imgs.length < 2) return;
    if (e.key === 'ArrowRight') show((cur + 1) % imgs.length);
    if (e.key === 'ArrowLeft') show((cur - 1 + imgs.length) % imgs.length);
  });
  document.querySelectorAll('.work .media').forEach(m => {
    const extra = m.closest('.work').querySelectorAll('.more img').length;
    if (extra) { const c = document.createElement('span'); c.className = 'tag tag--count'; c.textContent = (extra + 1) + '\u00A0фото'; m.append(c); }
    m.tabIndex = 0; m.setAttribute('role', 'button'); m.setAttribute('aria-label', 'Открыть работу');
    const open = () => openWork(m.closest('.work'));
    m.addEventListener('click', open);
    m.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
  $('lb-order').addEventListener('click', () => { lb.close(); openOrder('stock'); });

  /* 4c. Политика конфиденциальности */
  document.querySelectorAll('[data-policy]').forEach(b => b.addEventListener('click', policy.open));

  /* 5. Защита изображений: запрет меню, перетаскивания (сдерживает случайное копирование, не абсолютная защита) */
  document.addEventListener('contextmenu', e => { if (e.target.closest('img, .media, .lightbox__img')) e.preventDefault(); });
  document.addEventListener('dragstart', e => { if (e.target.tagName === 'IMG') e.preventDefault(); });

  /* 6. Cookie и Яндекс Метрика: подключается только после согласия */
  const METRIKA_ID = null;   // ← вставьте номер счётчика, например 12345678
  const loadMetrika = () => {
    if (!METRIKA_ID || window.ym) return;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); }; m[i].l = 1 * new Date();
      k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    ym(METRIKA_ID, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
  };
  const cookie = $('cookie');
  let accepted = false;
  try { accepted = localStorage.getItem('cookie-ok') === '1'; } catch (e) {}
  if (accepted) loadMetrika(); else cookie.hidden = false;
  $('cookie-ok').addEventListener('click', () => {
    try { localStorage.setItem('cookie-ok', '1'); } catch (e) {}
    cookie.hidden = true; loadMetrika();
  });
})();
