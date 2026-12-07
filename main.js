const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const themeToggle = document.querySelector('.theme-toggle');
const themeRoot = document.documentElement;
themeToggle.hidden = false;
themeToggle.setAttribute('aria-pressed', String(themeRoot.dataset.theme === 'dark'));
themeToggle.addEventListener('click', () => {
  const theme = themeRoot.dataset.theme === 'dark' ? 'light' : 'dark';
  themeRoot.dataset.theme = theme;
  themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
  try {
    localStorage.setItem('portfolio-theme', theme);
  } catch {}
});

const boardModel = document.querySelector('.board-model');
const boardObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  boardModel.classList.add('board-in-view');
  boardObserver.disconnect();
}, { threshold: 0.4 });
boardObserver.observe(boardModel);

const header = document.querySelector('.site-header');
const navLinks = [...header.querySelectorAll('nav a')];
const navSections = navLinks.map((link) => document.getElementById(link.hash.slice(1)));
let navFrame = 0;

function updateNavigation() {
  navFrame = 0;
  const marker = header.getBoundingClientRect().bottom + 48;
  const atBottom = window.scrollY > 0 &&
    Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight;
  const active = atBottom ? navLinks.length - 1 :
    navSections.findLastIndex((section) => section.getBoundingClientRect().top <= marker);

  navLinks.forEach((link, index) => {
    if (index === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function scheduleNavigationUpdate() {
  if (!navFrame) navFrame = requestAnimationFrame(updateNavigation);
}

window.addEventListener('scroll', scheduleNavigationUpdate, { passive: true });
window.addEventListener('resize', scheduleNavigationUpdate);
new ResizeObserver(scheduleNavigationUpdate).observe(document.querySelector('main'));
updateNavigation();

const experienceTrack = document.querySelector('.experience-track');
const experienceStage = experienceTrack.querySelector('.experience-stage');
const experienceHelp = experienceTrack.querySelector('.experience-help');
const experienceSignal = experienceTrack.querySelector('.experience-signal');
const indicators = [...experienceTrack.querySelectorAll('.experience-indicators button')];
const internships = indicators.map((button) => document.getElementById(button.getAttribute('aria-controls')));
const mcu = experienceSignal.querySelector('.mcu-package');
const mcuMark = mcu.querySelector('.mcu-mark');
let internshipIndex = -1;
let stepDistance = 0;
let stageTop = 0;
let experienceFrame = 0;


function selectInternship(index) {
  if (index === internshipIndex) return;
  internshipIndex = index;
  mcuMark.textContent = indicators[index].textContent.trim();
  internships.forEach((card, position) => {
    const active = position === index;
    card.classList.toggle('is-active', active);
    card.inert = !active;
    indicators[position].setAttribute('aria-pressed', String(active));
    indicators[position].classList.toggle('is-past', position < index);
  });
}

function updateExperience() {
  experienceFrame = 0;
  const progress = stepDistance
    ? Math.max(0, Math.min(internships.length - 1, (stageTop - experienceTrack.getBoundingClientRect().top) / stepDistance))
    : internshipIndex;
  selectInternship(Math.round(progress));
  mcu.style.setProperty('--angle', (motion.matches ? -18 : -28 + progress * 16) + 'deg');
}

function queueExperienceUpdate() {
  if (!experienceFrame) experienceFrame = requestAnimationFrame(updateExperience);
}

function sizeExperience() {
  stageTop = Math.ceil(header.getBoundingClientRect().height) + 14;
  const available = window.innerHeight - stageTop;
  stepDistance = available >= experienceStage.offsetHeight + 12 ? Math.max(135, Math.round(available * 0.54)) : 0;
  experienceTrack.classList.toggle('is-scroll-driven', stepDistance > 0);
  experienceTrack.style.setProperty('--stage-top', stageTop + 'px');
  experienceTrack.style.setProperty('--runway', stepDistance * (internships.length - 1) + 'px');
  experienceHelp.textContent = stepDistance
    ? 'Scroll through the internships or select an indicator.'
    : 'Select an indicator to view an internship.';
  queueExperienceUpdate();
}

experienceTrack.classList.add('is-enhanced');
experienceHelp.hidden = experienceSignal.hidden = false;
selectInternship(0);
sizeExperience();
window.addEventListener('scroll', queueExperienceUpdate, { passive: true });
window.addEventListener('resize', sizeExperience);
motion.addEventListener('change', queueExperienceUpdate);
new ResizeObserver(sizeExperience).observe(experienceStage);
indicators.forEach((button, index) => {
  button.addEventListener('click', () => {
    selectInternship(index);
    if (stepDistance) {
      const start = window.scrollY + experienceTrack.getBoundingClientRect().top - stageTop;
      window.scrollTo({ top: start + stepDistance * index, behavior: 'instant' });
    }
    queueExperienceUpdate();
  });
});

const filters = document.querySelector('.filters');
const projects = [...document.querySelectorAll('.project')];
const projectGrid = document.querySelector('.project-grid');

filters.hidden = false;
filters.addEventListener('click', (event) => {
  const selected = event.target.closest('button[data-filter]');
  if (!selected) return;
  const category = selected.dataset.filter;
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button === selected));
  }
  for (const project of projects) {
    project.hidden = category !== 'all' && !project.dataset.categories.split(' ').includes(category);
  }
  projectGrid.hidden = !projectGrid.querySelector('.project:not([hidden])');
  const shown = projects.filter((project) => !project.hidden).length;
  document.querySelector('#filter-status').textContent = shown + (shown === 1 ? ' project shown.' : ' projects shown.');
});

const demo = document.querySelector('#packet-demo');
const send = document.querySelector('#send-packet');
const drop = document.querySelector('#drop-packet');
const packetLog = document.querySelector('#packet-log');
const nodes = Object.fromEntries([...demo.querySelectorAll('[data-node]')].map((node) => [node.dataset.node, node]));

demo.hidden = false;
send.addEventListener('click', async () => {
  const shouldDrop = drop.checked;
  send.disabled = drop.disabled = true;
  const steps = [['sensor', 'Sensor transmitted to the relay.']];
  if (shouldDrop) {
    steps.push(['relay', 'First hop timed out. Retrying the packet.', 'failed']);
    steps.push(['sensor', 'Sensor retransmitted to the relay.']);
  }
  steps.push(['relay', 'Relay acknowledged receipt and forwarded the packet.']);
  steps.push(['gateway', shouldDrop ? 'Gateway acknowledged delivery after one retry.' : 'Gateway acknowledged delivery. No retries needed.']);
  for (const [node, message, state = 'active'] of steps) {
    for (const item of Object.values(nodes)) item.classList.remove('active', 'failed');
    nodes[node].classList.add(state);
    packetLog.textContent = message;
    if (node !== 'gateway') {
      await new Promise((resolve) => window.setTimeout(resolve, motion.matches ? 350 : 710));
    }
  }
  send.disabled = drop.disabled = false;
});

const canvas = document.querySelector('#circuit');
const ctx = canvas.getContext('2d');
if (ctx) {
  let width, height, scale, frame = 0, visible = true;
  const traces = [
    [[-.06,.19],[.14,.19],[.19,.28],[.37,.28],[.42,.36],[.64,.36],[.7,.25],[1.06,.25]],
    [[-.07,.76],[.08,.76],[.15,.64],[.31,.64],[.37,.75],[.57,.75],[.64,.63],[1.06,.63]],
    [[.22,-.1],[.22,.14],[.3,.26],[.5,.26],[.55,.17],[.74,.17],[.81,.06],[1.04,.06]],
    [[.08,1.1],[.08,.92],[.14,.82],[.39,.82],[.45,.92],[.73,.92],[.8,.80],[1.06,.80]],
    [[.58,-.05],[.58,.1],[.66,.22],[.66,.49],[.73,.6],[.73,1.05]],
    [[.9,-.02],[.9,.34],[.85,.44],[.85,.7],[.94,.85],[.94,1.05]]
  ];
  function draw(time = 0) {
    ctx.clearRect(0, 0, width, height);
    for (let index = 0; index < traces.length; index++) {
      const points = traces[index].map(([x, y]) => [x * width, y * height]);
      ctx.beginPath();
      for (const [x, y] of points) ctx.lineTo(x, y);
      ctx.lineWidth = 1;
      ctx.strokeStyle = '#73f2ce2f';
      ctx.stroke();
      ctx.fillStyle = '#73f2ce54';
      for (let pin = 1; pin < points.length - 1; pin += 2) {
        const [x, y] = points[pin];
        ctx.fillRect(x - 2, y - 2, 4, 4);
      }
      if (!motion.matches) {
        const progress = (time / 1200 + index * 1.6) % (points.length - 1);
        const segment = Math.floor(progress);
        const fraction = progress - segment;
        const [x1, y1] = points[segment];
        const [x2, y2] = points[segment + 1];
        ctx.beginPath();
        ctx.fillStyle = '#72f2ce9c';
        ctx.arc(x1 + (x2 - x1) * fraction, y1 + (y2 - y1) * fraction, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  function animate(time) {
    draw(time);
    frame = requestAnimationFrame(animate);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    draw();
    if (visible && !motion.matches && !document.hidden) frame = requestAnimationFrame(animate);
  }
  new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    scale = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    refresh();
  }).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(canvas);
  document.addEventListener('visibilitychange', refresh);
  motion.addEventListener('change', refresh);
}
