const canvas = document.getElementById('shorts-canvas');
const ctx = canvas.getContext('2d');

const form = document.getElementById('shorts-form');
const titleInput = document.getElementById('short-title');
const storyPromptInput = document.getElementById('story-prompt');
const themeSelect = document.getElementById('theme-select');
const sceneCountSelect = document.getElementById('scene-count-select');
const storyLangSelect = document.getElementById('story-lang-select');
const createBtn = document.getElementById('create-short-btn');
const statusEl = document.getElementById('shorts-status');

const themeBadge = document.getElementById('short-theme-badge');
const metaEl = document.getElementById('short-meta');
const playPauseBtn = document.getElementById('play-pause-btn');
const restartBtn = document.getElementById('restart-btn');
const exportBtn = document.getElementById('export-short-btn');
const progressFill = document.getElementById('progress-fill');
const timecode = document.getElementById('timecode');
const storyboardGrid = document.getElementById('storyboard-grid');
const libraryGrid = document.getElementById('shorts-library-grid');
const refreshBtn = document.getElementById('refresh-shorts-btn');
const langToggleBtn = document.getElementById('lang-toggle');

const TRANSLATIONS = {
  hi: {
    pageTitle: 'Kinetix AI — 3D स्टोरी शॉर्ट्स स्टूडियो',
    toggleLabel: 'English',
    navHome: 'होम स्टूडियो',
    navShorts: '3D स्टोरी शॉर्ट्स',
    navStoryboard: 'स्टोरीबोर्ड',
    navLibrary: 'लाइब्रेरी',
    backHome: 'मेन स्टूडियो',
    pill: '9:16 वर्टिकल 3D रील इंजन • ऑटो स्टोरीबोर्ड',
    title: 'बनाएं सिनेमैटिक <span class="gradient-text">3D स्टोरी शॉर्ट्स</span> कुछ ही पलों में।',
    subtitle:
      'अपनी कहानी लिखें और हमारा 3D पर्सपेक्टिव इंजन उसे कई दृश्यों (Scenes), कैमरा मूवमेंट्स और सबटाइटल्स के साथ 9:16 वर्टिकल शॉर्ट वीडियो में बदल देगा।',
    titleLabel: 'कहानी का शीर्षक',
    titlePlaceholder: 'जैसे: अंतरिक्ष का रहस्यमय द्वार',
    defaultTitle: 'खोए हुए तारे का रहस्य',
    storyLabel: 'कहानी का विवरण (हर वाक्य एक नया 3D दृश्य बनेगा)',
    storyPlaceholder: 'अपनी कहानी के 3-4 छोटे वाक्य लिखें...',
    defaultStory:
      'एक अकेला अंतरिक्ष यात्री नीले ग्रह पर उतरता है। प्राचीन 3D क्रिस्टल चमकने लगते हैं। रोशनी का एक विशाल द्वार खुल जाता है। पूरा ब्रह्मांड नई ऊर्जा से भर जाता है।',
    chipSciFi: 'स्पेस 3D स्टोरी',
    chipTemple: 'प्राचीन मंदिर 3D',
    chipForest: 'जादुई जंगल 3D',
    themeLabel: '3D थीम',
    themeSciFi: 'साइ-फाई 3D ब्रह्मांड',
    themeCyber: 'साइबरपंक 3D शहर',
    themeForest: 'जादुई 3D जंगल',
    themeTemple: 'प्राचीन स्वर्ण मंदिर 3D',
    scenesLabel: 'दृश्यों की संख्या',
    scenes3: '3 दृश्य (9s)',
    scenes4: '4 दृश्य (12s)',
    scenes5: '5 दृश्य (15s)',
    subtitleLangLabel: 'सबटाइटल भाषा',
    generateBtn: '3D स्टोरी शॉर्ट बनाएं',
    exportBtn: 'WebM डाउनलोड',
    recordingBtn: 'रिकॉर्ड हो रहा है...',
    pauseBtn: 'रोकें',
    playBtn: 'चलाएं',
    restartBtn: 'रीस्टार्ट',
    storyboardTitle: 'सीन-बाय-सीन 3D स्टोरीबोर्ड',
    storyboardDesc: 'किसी भी सीन पर क्लिक करके सीधे उस दृश्य पर जाएं।',
    libraryTitle: 'सेव किए गए 3D स्टोरी शॉर्ट्स',
    libraryDesc: 'Node.js REST API (/api/story-shorts) से लोड की गई कहानियाँ।',
    refreshBtn: 'रिफ्रेश करें',
    footerText: 'Kinetix AI • 3D स्टोरी शॉर्ट्स स्टूडियो',
    footerLink: 'Story Shorts JSON API देखें',
    statusGenerating: '3D स्टोरी शॉर्ट तैयार हो रहा है...',
    statusReady: 'तैयार है — 3D स्टोरी शॉर्ट चल रहा है।',
    statusExported: '3D स्टोरी शॉर्ट .webm डाउनलोड हो गया।',
    statusNoWebm: 'इस ब्राउज़र में WebM एक्सपोर्ट समर्थित नहीं है।',
  },
  en: {
    pageTitle: 'Kinetix AI — 3D Story Shorts Studio',
    toggleLabel: 'हिन्दी',
    navHome: 'Home Studio',
    navShorts: '3D Story Shorts',
    navStoryboard: 'Storyboard',
    navLibrary: 'Library',
    backHome: 'Main Studio',
    pill: '9:16 Vertical 3D Reel Engine • Auto Storyboard',
    title: 'Create cinematic <span class="gradient-text">3D Story Shorts</span> in seconds.',
    subtitle:
      'Write a short story and our 3D perspective engine turns it into a multi-scene 9:16 vertical short with camera motion, 3D geometry, and burned-in subtitles.',
    titleLabel: 'Story Title',
    titlePlaceholder: 'e.g., Portal Beyond the Stars',
    defaultTitle: 'Mystery of the Lost Star',
    storyLabel: 'Story Script (each sentence becomes a 3D scene)',
    storyPlaceholder: 'Write 3-4 short sentences for your story...',
    defaultStory:
      'A lone explorer lands on a glowing blue world. Ancient 3D crystals awaken in the dark. A massive portal of light opens overhead. The cosmos fills with new energy.',
    chipSciFi: 'Space 3D Story',
    chipTemple: 'Mythic Temple 3D',
    chipForest: 'Luminous Forest 3D',
    themeLabel: '3D Theme',
    themeSciFi: 'Sci-Fi 3D Cosmos',
    themeCyber: 'Cyberpunk 3D Metropolis',
    themeForest: 'Enchanted 3D Forest',
    themeTemple: 'Golden Mythic Temple 3D',
    scenesLabel: 'Scene Count',
    scenes3: '3 scenes (9s)',
    scenes4: '4 scenes (12s)',
    scenes5: '5 scenes (15s)',
    subtitleLangLabel: 'Subtitle Language',
    generateBtn: 'Generate 3D Story Short',
    exportBtn: 'Export WebM',
    recordingBtn: 'Recording...',
    pauseBtn: 'Pause',
    playBtn: 'Play',
    restartBtn: 'Restart',
    storyboardTitle: 'Scene-by-Scene 3D Storyboard',
    storyboardDesc: 'Click any scene card to jump straight to that moment.',
    libraryTitle: 'Saved 3D Story Shorts',
    libraryDesc: 'Stories loaded from the Node.js REST API (/api/story-shorts).',
    refreshBtn: 'Refresh List',
    footerText: 'Kinetix AI • 3D Story Shorts Studio',
    footerLink: 'Inspect Story Shorts JSON API',
    statusGenerating: 'Generating 3D Story Short...',
    statusReady: 'Ready — playing 3D Story Short.',
    statusExported: 'Exported 3D Story Short .webm.',
    statusNoWebm: 'WebM export is not supported in this browser.',
  },
};

let currentLang = 'hi';
let activeShort = null;
let stars = [];
let playing = true;
let elapsed = 0;
let lastTs = 0;
let activeSceneIndex = -1;

// 3D cube vertices and edges for procedural 3D meshes
const CUBE_VERTS = [
  [-1, -1, -1],
  [1, -1, -1],
  [1, 1, -1],
  [-1, 1, -1],
  [-1, -1, 1],
  [1, -1, 1],
  [1, 1, 1],
  [-1, 1, 1],
];

const CUBE_EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

const PYRAMID_VERTS = [
  [0, -1.35, 0],
  [-1.1, 0.9, -1.1],
  [1.1, 0.9, -1.1],
  [1.1, 0.9, 1.1],
  [-1.1, 0.9, 1.1],
];

const PYRAMID_EDGES = [
  [0, 1], [0, 2], [0, 3], [0, 4],
  [1, 2], [2, 3], [3, 4], [4, 1],
];

function t(key) {
  return TRANSLATIONS[currentLang][key] ?? key;
}

function seededRandom(seed) {
  let state = seed || 42;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function applyLanguage(lang) {
  const prevTitle = TRANSLATIONS[currentLang].defaultTitle;
  const prevStory = TRANSLATIONS[currentLang].defaultStory;
  currentLang = lang;
  document.documentElement.lang = lang;
  document.title = t('pageTitle');
  langToggleBtn.textContent = t('toggleLabel');

  for (const el of document.querySelectorAll('[data-i18n]')) {
    el.textContent = t(el.dataset.i18n);
  }
  for (const el of document.querySelectorAll('[data-i18n-html]')) {
    el.innerHTML = t(el.dataset.i18nHtml);
  }
  for (const el of document.querySelectorAll('[data-i18n-placeholder]')) {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  }

  if (titleInput.value.trim() === prevTitle) titleInput.value = t('defaultTitle');
  if (storyPromptInput.value.trim() === prevStory) storyPromptInput.value = t('defaultStory');
  storyLangSelect.value = lang;
  playPauseBtn.textContent = playing ? t('pauseBtn') : t('playBtn');
}

function init3DScene(short) {
  const rand = seededRandom(short.seed);
  stars = Array.from({ length: 120 }, () => ({
    x: (rand() - 0.5) * 6,
    y: (rand() - 0.5) * 9,
    z: 0.4 + rand() * 5.5,
    size: 1 + rand() * 2.5,
    colorIdx: Math.floor(rand() * 3),
  }));
}

function setActiveShort(short) {
  activeShort = short;
  themeBadge.textContent = short.themeLabel ?? short.theme;
  metaEl.textContent = `${short.aspectRatio} • ${short.totalDuration}s • ${short.sceneCount} scenes`;
  elapsed = 0;
  playing = true;
  activeSceneIndex = -1;
  playPauseBtn.textContent = t('pauseBtn');
  init3DScene(short);
  renderStoryboard(short);
  highlightLibraryCard();
}

function rotate3D([x, y, z], ax, ay, az) {
  // Rotate around Y
  const cosY = Math.cos(ay);
  const sinY = Math.sin(ay);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  // Rotate around X
  const cosX = Math.cos(ax);
  const sinX = Math.sin(ax);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  // Rotate around Z
  const cosZ = Math.cos(az);
  const sinZ = Math.sin(az);
  return [x1 * cosZ - y2 * sinZ, x1 * sinZ + y2 * cosZ, z2];
}

function project3D([x, y, z], width, height, focal = 340, cameraZ = 4.2) {
  const depth = z + cameraZ;
  if (depth <= 0.2) return null;
  const scale = focal / depth;
  return [width * 0.5 + x * scale, height * 0.45 + y * scale, scale];
}

function wrapTextLines(text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function getCurrentScene(short, sec) {
  let cursor = 0;
  for (let i = 0; i < short.scenes.length; i += 1) {
    const scene = short.scenes[i];
    if (sec < cursor + scene.durationSeconds || i === short.scenes.length - 1) {
      return {
        index: i,
        scene,
        localProgress: Math.min(1, (sec - cursor) / scene.durationSeconds),
      };
    }
    cursor += scene.durationSeconds;
  }
  return { index: 0, scene: short.scenes[0], localProgress: 0 };
}

function draw3DFrame(dt) {
  if (!activeShort || activeShort.scenes.length === 0) return;

  const total = activeShort.totalDuration;
  if (playing) {
    elapsed = (elapsed + dt) % total;
  }

  const { index, scene, localProgress } = getCurrentScene(activeShort, elapsed);
  if (index !== activeSceneIndex) {
    activeSceneIndex = index;
    highlightActiveScene(index);
  }

  const { width, height } = canvas;
  const [c1, c2, c3, bg] = scene.palette;

  // Background fill + gradient horizon
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(
    width * 0.5,
    height * 0.42,
    18,
    width * 0.5,
    height * 0.45,
    width * 0.9,
  );
  glow.addColorStop(0, `${c1}44`);
  glow.addColorStop(0.5, `${c2}22`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Camera parameters driven by scene cameraMove
  let camZ = 4.3;
  let camY = 0;
  let camAngleY = elapsed * 0.65;
  if (scene.cameraMove === 'dolly-forward') {
    camZ = 4.9 - localProgress * 1.6;
  } else if (scene.cameraMove === 'orbit-left') {
    camAngleY += localProgress * 1.4;
  } else if (scene.cameraMove === 'pan-up') {
    camY = 0.45 - localProgress * 0.9;
  } else if (scene.cameraMove === 'zoom-in') {
    camZ = 4.6 - localProgress * 1.2;
  }

  // 3D Starfield flying toward camera
  for (const star of stars) {
    if (playing) {
      star.z -= dt * 1.3;
      if (star.z < 0.35) star.z = 5.8;
    }
    const proj = project3D([star.x, star.y - camY * 0.5, star.z - 2.2], width, height, 320, camZ);
    if (!proj) continue;
    const [sx, sy, scale] = proj;
    if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;
    ctx.beginPath();
    ctx.fillStyle = [c1, c2, c3][star.colorIdx];
    ctx.globalAlpha = Math.min(1, scale / 140);
    ctx.arc(sx, sy, Math.max(0.8, star.size * (scale / 120)), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 3D Perspective Floor Grid
  ctx.strokeStyle = `${c1}45`;
  ctx.lineWidth = 1;
  const gridShift = (elapsed * 1.5) % 1;
  for (let gx = -5; gx <= 5; gx += 1) {
    const p1 = project3D([gx * 0.9, 1.9 - camY, -2], width, height, 320, camZ);
    const p2 = project3D([gx * 0.9, 1.9 - camY, 6], width, height, 320, camZ);
    if (p1 && p2) {
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    }
  }
  for (let gz = 0; gz <= 8; gz += 1) {
    const zPos = gz - gridShift - 1.5;
    const p1 = project3D([-4.5, 1.9 - camY, zPos], width, height, 320, camZ);
    const p2 = project3D([4.5, 1.9 - camY, zPos], width, height, 320, camZ);
    if (p1 && p2) {
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    }
  }

  // Central 3D Geometry (dual nested rotating meshes)
  const usePyramid = scene.geometry === 'pyramid-ring' || scene.geometry === 'crystal-towers';
  const verts = usePyramid ? PYRAMID_VERTS : CUBE_VERTS;
  const edges = usePyramid ? PYRAMID_EDGES : CUBE_EDGES;

  const drawMesh = (scaleFactor, ax, ay, az, strokeColor, lineWidth) => {
    const projected = verts.map((v) => {
      const scaled = [v[0] * scaleFactor, v[1] * scaleFactor - camY * 0.4, v[2] * scaleFactor];
      const rot = rotate3D(scaled, ax, ay, az);
      return project3D(rot, width, height, 340, camZ);
    });

    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    for (const [a, b] of edges) {
      const pa = projected[a];
      const pb = projected[b];
      if (!pa || !pb) continue;
      ctx.beginPath();
      ctx.moveTo(pa[0], pa[1]);
      ctx.lineTo(pb[0], pb[1]);
      ctx.stroke();
    }

    ctx.fillStyle = strokeColor;
    for (const pt of projected) {
      if (!pt) continue;
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawMesh(1.15, Math.sin(elapsed * 0.7) * 0.45, camAngleY, elapsed * 0.25, c1, 2.2);
  drawMesh(0.62, -elapsed * 0.5, -camAngleY * 1.4, elapsed * 0.6, c2, 1.8);

  // Top Title & Scene pill inside canvas (burned into exported WebM)
  ctx.fillStyle = 'rgba(4, 6, 20, 0.72)';
  ctx.fillRect(16, 16, width - 32, 46);
  ctx.strokeStyle = `${c1}66`;
  ctx.lineWidth = 1;
  ctx.strokeRect(16, 16, width - 32, 46);

  ctx.fillStyle = c1;
  ctx.font = '600 12px Inter, system-ui, sans-serif';
  ctx.fillText(`${scene.heading.toUpperCase()} • ${scene.cameraMove}`, 28, 34);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 14px Inter, system-ui, sans-serif';
  ctx.fillText(activeShort.title, 28, 53);

  // Cinematic Subtitle Box at bottom
  ctx.font = '600 16px Inter, system-ui, sans-serif';
  const lines = wrapTextLines(scene.caption, width - 56);
  const boxHeight = lines.length * 24 + 24;
  const boxY = height - boxHeight - 20;

  ctx.fillStyle = 'rgba(4, 6, 20, 0.82)';
  ctx.fillRect(16, boxY, width - 32, boxHeight);
  ctx.strokeStyle = `${c2}88`;
  ctx.strokeRect(16, boxY, width - 32, boxHeight);

  ctx.fillStyle = '#f8fafc';
  lines.forEach((line, idx) => {
    ctx.fillText(line, 28, boxY + 26 + idx * 24);
  });

  progressFill.style.width = `${((elapsed / total) * 100).toFixed(1)}%`;
  timecode.textContent = `${elapsed.toFixed(1)}s / ${total.toFixed(1)}s`;
}

function tick(ts) {
  if (!lastTs) lastTs = ts;
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  draw3DFrame(dt);
  requestAnimationFrame(tick);
}

function highlightActiveScene(index) {
  for (const card of storyboardGrid.querySelectorAll('.scene-card')) {
    card.classList.toggle('active', Number(card.dataset.index) === index);
  }
}

function renderStoryboard(short) {
  storyboardGrid.innerHTML = '';
  let offset = 0;

  short.scenes.forEach((scene, idx) => {
    const startSec = offset;
    offset += scene.durationSeconds;

    const card = document.createElement('article');
    card.className = 'scene-card';
    card.dataset.index = String(idx);
    if (idx === 0) card.classList.add('active');

    const head = document.createElement('div');
    head.className = 'scene-card-head';
    head.innerHTML = `<span>${scene.heading}</span><span>${scene.cameraMove} • ${scene.durationSeconds}s</span>`;

    const body = document.createElement('p');
    body.textContent = scene.caption;

    card.append(head, body);
    card.addEventListener('click', () => {
      elapsed = startSec + 0.01;
      playing = true;
      playPauseBtn.textContent = t('pauseBtn');
      highlightActiveScene(idx);
    });
    storyboardGrid.appendChild(card);
  });
}

function highlightLibraryCard() {
  for (const card of libraryGrid.querySelectorAll('.showcase-card')) {
    card.classList.toggle('active', card.dataset.id === activeShort?.id);
  }
}

function renderLibrary(shorts) {
  libraryGrid.innerHTML = '';
  for (const short of shorts) {
    const card = document.createElement('article');
    card.className = 'showcase-card';
    card.dataset.id = short.id;
    if (activeShort?.id === short.id) card.classList.add('active');

    const title = document.createElement('p');
    title.className = 'showcase-prompt';
    title.textContent = `${short.title} — ${short.storyPrompt}`;

    const meta = document.createElement('div');
    meta.className = 'showcase-meta';
    meta.textContent = `${short.themeLabel} • ${short.sceneCount} scenes • ${short.totalDuration}s`;

    card.append(title, meta);
    card.addEventListener('click', () => setActiveShort(short));
    libraryGrid.appendChild(card);
  }
}

async function loadShorts(selectFirst = false) {
  const res = await fetch('/api/story-shorts');
  if (!res.ok) throw new Error('Failed to load story shorts');
  const data = await res.json();
  renderLibrary(data.shorts);
  if (selectFirst && data.shorts.length > 0) {
    setActiveShort(data.shorts[0]);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  createBtn.disabled = true;
  statusEl.textContent = t('statusGenerating');

  try {
    const res = await fetch('/api/story-shorts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: titleInput.value.trim(),
        storyPrompt: storyPromptInput.value.trim(),
        theme: themeSelect.value,
        sceneCount: Number.parseInt(sceneCountSelect.value, 10),
        language: storyLangSelect.value,
      }),
    });
    const payload = await res.json();
    if (!res.ok) throw new Error(payload.error ?? 'Failed to create story short');

    setActiveShort(payload);
    await loadShorts(false);
    statusEl.textContent = t('statusReady');
  } catch (err) {
    statusEl.textContent = err.message;
  } finally {
    createBtn.disabled = false;
  }
});

for (const chip of document.querySelectorAll('.chip')) {
  chip.addEventListener('click', () => {
    titleInput.value =
      (currentLang === 'hi' ? chip.dataset.titleHi : chip.dataset.titleEn) ?? '';
    storyPromptInput.value =
      (currentLang === 'hi' ? chip.dataset.promptHi : chip.dataset.promptEn) ?? '';
    if (chip.dataset.theme) themeSelect.value = chip.dataset.theme;
  });
}

langToggleBtn.addEventListener('click', () => {
  applyLanguage(currentLang === 'hi' ? 'en' : 'hi');
});

playPauseBtn.addEventListener('click', () => {
  playing = !playing;
  playPauseBtn.textContent = playing ? t('pauseBtn') : t('playBtn');
});

restartBtn.addEventListener('click', () => {
  elapsed = 0;
  playing = true;
  playPauseBtn.textContent = t('pauseBtn');
});

refreshBtn.addEventListener('click', () => {
  loadShorts(false).catch(() => {});
});

exportBtn.addEventListener('click', () => {
  if (!activeShort) return;
  if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
    statusEl.textContent = t('statusNoWebm');
    return;
  }

  exportBtn.disabled = true;
  exportBtn.textContent = t('recordingBtn');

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
    link.download = `kinetix-3d-short-${activeShort.id.slice(0, 8)}.webm`;
    link.click();
    URL.revokeObjectURL(url);
    exportBtn.disabled = false;
    exportBtn.textContent = t('exportBtn');
    statusEl.textContent = t('statusExported');
  };

  elapsed = 0;
  playing = true;
  playPauseBtn.textContent = t('pauseBtn');
  recorder.start();

  setTimeout(() => {
    if (recorder.state === 'recording') recorder.stop();
  }, activeShort.totalDuration * 1000);
});

loadShorts(true).catch(() => {});
requestAnimationFrame(tick);
