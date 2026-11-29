const $ = s => document.querySelector(s);
const list = str => (str || '').split(',').map(s => s.trim()).filter(Boolean);
const setText = (sel, v) => { const el = $(sel); if (el) el.textContent = v ?? ''; };
function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else e.setAttribute(k, v);
  }
  kids.flat().forEach(k => e.append(k));
  return e;
}
const safeUrl = u => /^(https?:|mailto:|tel:|#|images\/|[\w.-]+\.(jpg|jpeg|png|webp|svg))/i.test(u || '') ? u : '#';

/* ---------- active page in the menu ---------- */
const here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
document.querySelectorAll('.nav nav a').forEach(a => {
  if (a.dataset.page === here) { a.classList.add('active'); a.setAttribute('aria-current', 'page'); }
});

/* ---------- data.json (Home + project cards) ---------- */
const needsData = $('#heroTitle') || $('#projectGrid');

async function load() {
  if (!needsData) { initMotion(); return; }
  let data;
  try {
    const r = await fetch('data.json?v=' + Date.now());
    if (!r.ok) throw new Error(r.status);
    data = await r.json();
  } catch (e) {
    document.body.insertAdjacentHTML('afterbegin',
      '<p style="padding:20px;background:#fee;color:#900">data.json load hoy nai. Local e kaj korle Live Server ba "python -m http.server" diye run koro.</p>');
    initMotion();
    return;
  }
  try { render(data); } catch (e) { console.error('render error:', e); }
  initMotion();
}

function render(d) {
  const p = d.profile || {}, c = d.contact || {};

  if ($('#heroTitle')) {
    document.title = `${p.name} | ${(p.role || '').split('·')[0].trim()}`;
    setText('#logo', p.shortName + '.');
    const st = $('#status'); if (st) st.style.display = p.available ? '' : 'none';
    setText('#statusText', p.availableText);
    setText('#heroSub', p.heroSub);
    const ph = $('#photo'); if (ph) { ph.src = p.photo; ph.alt = p.name; ph.width = 360; ph.height = 450; }
    setText('#location', p.location);
    setText('#aboutTitle', p.aboutTitle);
    setText('#aboutText', p.about);
    setText('#eduDegree', p.educationDegree);
    setText('#eduNote', p.educationNote);

    const hero = $('#heroTitle'); hero.textContent = ''; hero.setAttribute('aria-label', p.heroTitle);
    (p.heroTitle || '').split(' ').forEach((w, i) => {
      const s = h('span', { text: w }); s.style.setProperty('--i', i);
      hero.append(h('span', { class: 'w', 'aria-hidden': 'true' }, s));
    });
    typeRoles(list((p.role || '').replace(/·/g, ',')));

    const grid = $('#skillGrid'); grid.textContent = '';
    (d.expertise || []).forEach((x, i) => {
      const el = h('div', { class: 'skill reveal' }, h('h3', { text: x.title }), h('p', { text: x.items }));
      el.style.setProperty('--d', i); grid.append(el);
    });
    const soft = $('#soft'); soft.textContent = '';
    list(d.softSkills).forEach(s => soft.append(h('span', { class: 'chip reveal', text: s })));

    const mail = $('#mail');
    if (mail && c.email) { mail.textContent = c.email; mail.href = 'mailto:' + c.email; }
  }

  const pg = $('#projectGrid');
  if (pg) {
    pg.textContent = '';
    (d.projects || []).forEach((pr, i) => {
      const thumb = h('div', { class: 'thumb' });
      if (pr.image) thumb.append(h('img', { src: pr.image, alt: pr.title, loading: 'lazy' }));
      else thumb.textContent = pr.title.slice(0, 2).toUpperCase();
      const tags = h('div', { class: 'tags' }, list(pr.tags).map(t => h('span', { text: t })));
      const card = h('a', { class: 'card reveal', href: safeUrl(pr.url), target: '_blank', rel: 'noopener' },
        thumb,
        h('div', { class: 'card-body' },
          h('small', { text: pr.category }), h('h3', { text: pr.title }), h('p', { text: pr.description }), tags,
          h('span', { class: 'visit' }, 'Visit live site ', h('i', { text: '↗' }))));
      card.style.setProperty('--d', i); pg.append(card);
    });
  }

  const links = $('#links');
  if (links) {
    links.textContent = '';
    const phone = c.phone || '';
    [['Call', 'tel:' + phone.replace(/\s/g, ''), phone], ['Facebook', c.facebook], ['LinkedIn', c.linkedin], ['GitHub', c.github]]
      .forEach(([label, url, shown]) => url && url !== 'tel:' && links.append(h('a', { href: safeUrl(url), target: '_blank', rel: 'noopener', text: shown || label })));
  }
  setText('#footer', `© ${new Date().getFullYear()} ${p.name || 'Md. Sakib Hossain'}`);
}

/* ---------- typing animation ---------- */
let typeTimer;
function typeRoles(roles) {
  clearTimeout(typeTimer);
  const out = $('#typed'); if (!out || !roles.length) return;
  let i = 0, j = 0, del = false;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { out.textContent = roles.join(' · '); return; }
  (function tick() {
    const word = roles[i];
    out.textContent = word.slice(0, j);
    if (!del && j === word.length) { del = true; typeTimer = setTimeout(tick, 1600); return; }
    if (del && j === 0) { del = false; i = (i + 1) % roles.length; }
    j += del ? -1 : 1;
    typeTimer = setTimeout(tick, del ? 35 : 70);
  })();
}

/* ---------- scroll reveal + card tilt ---------- */
let io;
function initMotion() {
  io && io.disconnect();
  io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      card.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-4px)`;
    });
    card.addEventListener('mouseleave', () => card.style.transform = '');
  });
}

/* ---------- progress bar + nav shadow ---------- */
addEventListener('scroll', () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  const bar = $('#progress'); if (bar) bar.style.width = (max > 0 ? scrollY / max * 100 : 0) + '%';
  const nav = $('#nav'); if (nav) nav.classList.toggle('scrolled', scrollY > 10);
}, { passive: true });

/* ---------- contact form: validation + send ---------- */
// Messages are sent with FormSubmit (https://formsubmit.co). No account needed.
// The very first message makes FormSubmit email you once to activate the form: click the confirm link in that email.
const MY_EMAIL = 'sakibhossain0972@gmail.com';
const FORM_ENDPOINT = 'https://formsubmit.co/ajax/' + MY_EMAIL;

const form = $('#contactForm');
if (form) {
  const rules = {
    name: v => v.trim().length >= 2 || 'Enter your full name (at least 2 letters).',
    email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Enter a valid email, for example name@example.com.',
    topic: v => v !== '' || 'Choose a topic from the list.',
    message: v => v.trim().length >= 10 || 'Write at least 10 characters so I understand your request.'
  };
  const check = k => {
    const el = form.elements[k], res = rules[k](el.value), err = $('#err-' + k);
    err.textContent = res === true ? '' : res;
    el.setAttribute('aria-invalid', res === true ? 'false' : 'true');
    return res === true;
  };
  Object.keys(rules).forEach(k => {
    form.elements[k].addEventListener('blur', () => check(k));
    form.elements[k].addEventListener('input', () => { if (form.elements[k].getAttribute('aria-invalid') === 'true') check(k); });
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const ok = Object.keys(rules).map(check).every(Boolean);   // run all checks, no short-circuit
    const ok$ = $('#formOk'); ok$.textContent = ''; ok$.className = 'form-ok';
    if (!ok) { const bad = form.querySelector('[aria-invalid="true"]'); bad && bad.focus(); return; }

    const f = form.elements;
    const services = [...form.querySelectorAll('input[name=services]:checked')].map(x => x.value).join(', ') || 'Not specified';
    const reply = form.querySelector('input[name=reply]:checked').value;

    const btn = form.querySelector('button[type=submit]');
    const label = btn.textContent; btn.disabled = true; btn.textContent = 'Sending...';
    try {
      const r = await fetch(FORM_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          _subject: 'Portfolio message: ' + f.topic.value,
          _template: 'table',
          _captcha: 'false',
          _honey: '',
          name: f.name.value, email: f.email.value, topic: f.topic.value,
          preferred_reply: reply, services, message: f.message.value
        })
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || String(data.success) === 'false') throw new Error(data.message || r.status);
      ok$.textContent = 'Message sent. Thank you, I will reply soon.'; ok$.className = 'form-ok show'; form.reset();
    } catch (err) {
      console.error(err);
      ok$.textContent = 'The message could not be sent. Check your internet connection and try again, or email me at ' + MY_EMAIL + '.';
      ok$.className = 'form-ok show bad';
    } finally { btn.disabled = false; btn.textContent = label; }
  });
}

load();
