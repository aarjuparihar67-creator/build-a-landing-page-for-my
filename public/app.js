const canvas = document.getElementById('animation-canvas');
const ctx = canvas.getContext('2d');

const form = document.getElementById('animation-form');
const promptInput = document.getElementById('prompt-input');
const styleSelect = document.getElementById('style-select');
const durationSelect = document.getElementById('duration-select');
const ratioSelect = document.getElementById('ratio-select');
const generateBtn = document.getElementById('generate-btn');
const formStatus = document.getElementById('form-status');

const playerStyleBadge = document.getElementById('player-style-badge');
const playerMeta = document.getElementById('player-meta');
const playerCaption = document.getElementById('player-prompt-caption');
const playPauseBtn = document.getElementById('play-pause-btn');
const restartBtn = document.getElementById('restart-btn');
const exportBtn = document.getElementById('export-btn');
const progressFill = document.getElementById('progress-fill');
const timecode = document.getElementById('timecode');
const showcaseGrid = document.getElementById('showcase-grid');
const refreshBtn = document.getElementById('refresh-btn');

const CANVAS_SIZES = {
  '16:9': { width: 768, height: 432 },
  '1:1': { width: 512, height: 512 },
  '9:16': { width: 360, height: 640 },
};

let currentAnimation = null;
let particles = [];
let playing = true;
let elapsed = 0;
let lastTimestamp = 0;

function seededRandom(seed) {
  let state = seed || 123456789;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function initParticles(anim) {
  const { particleCount } = anim.renderConfig;
  const rand = seededRandom(anim.seed);
  particles = Array.from({ length: particleCount }, (_, index) => ({
    x: rand(),
    y: rand(),
    vx: (rand() - 0.5) * 0.25,
    vy: (rand() - 0.5) * 0.25,
    radius: 1.5 + rand() * 3.5,
    phase: rand() * Math.PI * 2,
    orbit: 0.1 + rand() * 0.38,
    colorIndex: index % 3,
  }));
}

function setActiveAnimation(anim) {
  currentAnimation = anim;
  const size = CANVAS_SIZES[anim.aspectRatio] ?? CANVAS_SIZES['16:9'];
  canvas.width = size.width;
  canvas.height = size.height;

  playerStyleBadge.textContent = anim.styleLabel ?? anim.style;
  playerMeta.textContent = `${anim.aspectRatio} • ${anim.durationSeconds}s • ${anim.fps}fps`;
  playerCaption.textContent = anim.prompt;

  elapsed = 0;
  playing = true;
  playPauseBtn.textContent = 'Pause';
  initParticles(anim);
  highlightActiveCard();
}

function drawFrame(dt) {
  if (!currentAnimation) return;

  const duration = currentAnimation.durationSeconds;
  if (playing) {
    elapsed = (elapsed + dt) % duration;
  }

  const t = elapsed / duration;
  const angleOffset = t * Math.PI * 2;
  const { width, height } = canvas;
  const { mode, palette, speed, turbulence } = currentAnimation.renderConfig;
  const [c1, c2, c3, bg] = palette;

  // Soft trail background
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Ambient glow
  const grad = ctx.createRadialGradient(
    width * (0.5 + 0.18 * Math.cos(angleOffset)),
    height * (0.5 + 0.15 * Math.sin(angleOffset)),
    width * 0.05,
    width * 0.5,
    height * 0.5,
    width * 0.7,
  );
  grad.addColorStop(0, `${c1}33`);
  grad.addColorStop(0.5, `${c2}22`);
  grad.addColorStop(1, 'transparent');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (mode === 'grid-pulse') {
    ctx.strokeStyle = `${c1}30`;
    ctx.lineWidth = 1;
    const cols = 12;
    const rows = 8;
    for (let i = 0; i <= cols; i += 1) {
      const x = (i / cols) * width;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + Math.sin(angleOffset + i * 0.4) * 14 * turbulence, height);
      ctx.stroke();
    }
    for (let j = 0; j <= rows; j += 1) {
      const y = ((j / rows + t * speed) % 1) * height;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  if (mode === 'aurora-waves') {
    for (let wave = 0; wave < 4; wave += 1) {
      ctx.beginPath();
      ctx.strokeStyle = [c1, c2, c3, c1][wave];
      ctx.lineWidth = 3 + wave * 1.4;
      ctx.globalAlpha = 0.45;
      for (let x = 0; x <= width; x += 16) {
        const norm = x / width;
        const y =
          height * (0.35 + wave * 0.11) +
          Math.sin(norm * 6 + angleOffset * speed + wave) * 42 * turbulence +
          Math.cos(norm * 3 - angleOffset) * 20;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const coords = [];
  for (const p of particles) {
    let px;
    let py;

    if (mode === 'orbit-vortex') {
      const a = p.phase + angleOffset * speed * (1 + p.orbit);
      const rx = width * p.orbit * (0.85 + 0.15 * Math.sin(angleOffset + p.phase));
      const ry = height * p.orbit * (0.85 + 0.15 * Math.cos(angleOffset + p.phase));
      px = width * 0.5 + Math.cos(a) * rx;
      py = height * 0.5 + Math.sin(a) * ry;
    } else {
      px = ((p.x + t * p.vx * speed * 2.5 + 1) % 1) * width;
      py =
        ((p.y +
          t * p.vy * speed * 2.5 +
          Math.sin(angleOffset + p.phase) * 0.04 * turbulence +
          1) %
          1) *
        height;
    }

    coords.push({ x: px, y: py, color: [c1, c2, c3][p.colorIndex] });

    ctx.beginPath();
    ctx.fillStyle = [c1, c2, c3][p.colorIndex];
    ctx.arc(px, py, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  if (mode === 'neural-mesh' || mode === 'grid-pulse') {
    const threshold = Math.min(width, height) * 0.16;
    ctx.lineWidth = 1;
    for (let i = 0; i < coords.length; i += 1) {
      for (let j = i + 1; j < coords.length; j += 1) {
        const dx = coords[i].x - coords[j].x;
        const dy = coords[i].y - coords[j].y;
        const dist = Math.hypot(dx, dy);
        if (dist < threshold) {
          ctx.strokeStyle = coords[i].color;
          ctx.globalAlpha = (1 - dist / threshold) * 0.35;
          ctx.beginPath();
          ctx.moveTo(coords[i].x, coords[i].y);
          ctx.lineTo(coords[j].x, coords[j].y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  progressFill.style.width = `${(t * 100).toFixed(1)}%`;
  timecode.textContent = `${elapsed.toFixed(1)}s / ${duration.toFixed(1)}s`;
}

function tick(timestamp) {
  if (!lastTimestamp) lastTimestamp = timestamp;
  const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
  lastTimestamp = timestamp;
  drawFrame(dt);
  requestAnimationFrame(tick);
}

function highlightActiveCard() {
  const cards = showcaseGrid.querySelectorAll('.showcase-card');
  for (const card of cards) {
    card.classList.toggle('active', card.dataset.id === currentAnimation?.id);
  }
}

function renderShowcase(animations) {
  showcaseGrid.innerHTML = '';

  for (const anim of animations) {
    const card = document.createElement('article');
    card.className = 'showcase-card';
    card.dataset.id = anim.id;
    if (currentAnimation && currentAnimation.id === anim.id) {
      card.classList.add('active');
    }

    const promptEl = document.createElement('p');
    promptEl.className = 'showcase-prompt';
    promptEl.textContent = anim.prompt;

    const metaRow = document.createElement('div');
    metaRow.className = 'showcase-meta';

    const info = document.createElement('span');
    info.textContent = `${anim.styleLabel} • ${anim.durationSeconds}s • ${anim.aspectRatio}`;

    const dots = document.createElement('span');
    dots.className = 'palette-dots';
    for (const color of anim.renderConfig.palette.slice(0, 3)) {
      const dot = document.createElement('span');
      dot.className = 'palette-dot';
      dot.style.background = color;
      dots.appendChild(dot);
    }

    metaRow.append(info, dots);
    card.append(promptEl, metaRow);
    card.addEventListener('click', () => setActiveAnimation(anim));
    showcaseGrid.appendChild(card);
  }
}

async function loadAnimations(selectFirst = false) {
  const res = await fetch('/api/animations');
  if (!res.ok) throw new Error('Failed to load animations');
  const data = await res.json();
  renderShowcase(data.animations);
  if (selectFirst && data.animations.length > 0) {
    setActiveAnimation(data.animations[0]);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  generateBtn.disabled = true;
  formStatus.textContent = 'Generating animation job...';

  try {
    const res = await fetch('/api/animations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: promptInput.value.trim(),
        style: styleSelect.value,
        durationSeconds: Number.parseInt(durationSelect.value, 10),
        aspectRatio: ratioSelect.value,
      }),
    });
    const payload = await res.json();
    if (!res.ok) {
      throw new Error(payload.error ?? 'Generation failed');
    }

    setActiveAnimation(payload);
    await loadAnimations(false);
    formStatus.textContent = 'Ready — playing generated animation.';
  } catch (err) {
    formStatus.textContent = err.message;
  } finally {
    generateBtn.disabled = false;
  }
});

for (const chip of document.querySelectorAll('.chip')) {
  chip.addEventListener('click', () => {
    promptInput.value = chip.dataset.prompt ?? '';
    if (chip.dataset.style) {
      styleSelect.value = chip.dataset.style;
    }
  });
}

playPauseBtn.addEventListener('click', () => {
  playing = !playing;
  playPauseBtn.textContent = playing ? 'Pause' : 'Play';
});

restartBtn.addEventListener('click', () => {
  elapsed = 0;
  playing = true;
  playPauseBtn.textContent = 'Pause';
});

refreshBtn.addEventListener('click', () => {
  loadAnimations(false).catch(() => {});
});

exportBtn.addEventListener('click', () => {
  if (!currentAnimation) return;
  if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
    formStatus.textContent = 'WebM export is not supported in this browser.';
    return;
  }

  exportBtn.disabled = true;
  exportBtn.textContent = 'Recording...';

  const stream = canvas.captureStream(30);
  const chunks = [];
  const recorder = new MediaRecorder(stream, {
    mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm',
  });

  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  recorder.onstop = () => {
    const blob = new Blob(chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kinetix-${currentAnimation.style}-${currentAnimation.id.slice(0, 8)}.webm`;
    link.click();
    URL.revokeObjectURL(url);
    exportBtn.disabled = false;
    exportBtn.textContent = 'Export WebM';
    formStatus.textContent = 'Exported .webm animation video.';
  };

  elapsed = 0;
  playing = true;
  playPauseBtn.textContent = 'Pause';
  recorder.start();

  const recordMs = Math.min(currentAnimation.durationSeconds, 10) * 1000;
  setTimeout(() => {
    if (recorder.state === 'recording') {
      recorder.stop();
    }
  }, recordMs);
});

loadAnimations(true).catch(() => {});
requestAnimationFrame(tick);
