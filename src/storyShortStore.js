import { randomUUID } from 'node:crypto';

export const STORY_THEMES = {
  'sci-fi-3d': {
    labelHi: 'साइ-फाई 3D ब्रह्मांड',
    labelEn: 'Sci-Fi 3D Cosmos',
    palette: ['#38bdf8', '#818cf8', '#f472b6', '#040615'],
    geometry: 'icosahedron',
  },
  'cyber-city': {
    labelHi: 'साइबरपंक 3D शहर',
    labelEn: 'Cyberpunk 3D Metropolis',
    palette: ['#00f5d4', '#f72585', '#fee440', '#090717'],
    geometry: 'monolith-grid',
  },
  'enchanted-forest': {
    labelHi: 'जादुई 3D जंगल',
    labelEn: 'Enchanted 3D Forest',
    palette: ['#34d399', '#22d3ee', '#a78bfa', '#041210'],
    geometry: 'crystal-towers',
  },
  'mythic-temple': {
    labelHi: 'प्राचीन स्वर्ण मंदिर 3D',
    labelEn: 'Golden Mythic Temple 3D',
    palette: ['#fbbf24', '#fb7185', '#f97316', '#120905'],
    geometry: 'pyramid-ring',
  },
};

const CAMERA_MOVES = ['dolly-forward', 'orbit-left', 'pan-up', 'zoom-in'];

const DEFAULT_STORY_SHORTS = [
  {
    title: 'खोए हुए तारे का रहस्य',
    storyPrompt:
      'एक अकेला अंतरिक्ष यात्री चमकीले नीले ग्रह पर उतरता है। प्राचीन 3D क्रिस्टल जाग उठते हैं और तारों का द्वार खुल जाता है।',
    theme: 'sci-fi-3d',
    language: 'hi',
    sceneCount: 4,
  },
  {
    title: 'नियॉन भविष्य की रात',
    storyPrompt:
      'बारिश में भीगा साइबर शहर चमक रहा है। हवा में तैरती 3D होलोग्राफिक गाड़ियाँ एक गुप्त टावर की ओर बढ़ती हैं।',
    theme: 'cyber-city',
    language: 'hi',
    sceneCount: 4,
  },
];

function hashText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * Break a story prompt into timed 3D scenes with camera moves and captions.
 */
function buildScenes({ title, storyPrompt, theme, language, sceneCount }) {
  const preset = STORY_THEMES[theme] ?? STORY_THEMES['sci-fi-3d'];
  const rawParts = storyPrompt
    .split(/[।.!?\n]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const fallbackTemplates =
    language === 'en'
      ? [
          `${title} — Opening wide 3D horizon`,
          `Diving deeper into the world of ${title}`,
          `A glowing 3D energy shift transforms the scene`,
          `Grand finale: the story illuminates the sky`,
          `Epilogue: echoes drift through 3D space`,
        ]
      : [
          `${title} — एक नई 3D दुनिया की शुरुआत`,
          `${title} के रहस्यमय संसार में गहरा प्रवेश`,
          `चमकती 3D ऊर्जा से पूरा दृश्य बदल उठता है`,
          `चरम दृश्य: आकाश में अद्भुत रोशनी फैल जाती है`,
          `अंतिम मोड़: अनंत 3D अंतरिक्ष में गूँजती कहानी`,
        ];

  const scenes = [];
  for (let i = 0; i < sceneCount; i += 1) {
    const caption = rawParts[i] ?? fallbackTemplates[i % fallbackTemplates.length];
    const heading = language === 'en' ? `Scene ${i + 1}` : `दृश्य ${i + 1}`;
    scenes.push({
      index: i + 1,
      heading,
      caption,
      cameraMove: CAMERA_MOVES[i % CAMERA_MOVES.length],
      durationSeconds: 3,
      geometry: preset.geometry,
      palette: preset.palette,
    });
  }
  return scenes;
}

/**
 * In-memory store for 3D Story Shorts projects.
 */
export class StoryShortStore {
  #shorts = new Map();

  constructor(initialItems = DEFAULT_STORY_SHORTS) {
    for (const item of initialItems) {
      this.create(item);
    }
  }

  /**
   * List all 3D story shorts newest-first.
   * @returns {Array<object>}
   */
  list() {
    return Array.from(this.#shorts.values()).reverse();
  }

  /**
   * Get a single 3D story short by ID.
   * @param {string} id
   * @returns {object | null}
   */
  get(id) {
    return this.#shorts.get(id) ?? null;
  }

  /**
   * Create a new multi-scene 3D Story Short.
   * @param {{title?: string, storyPrompt: string, theme?: string, language?: string, sceneCount?: number}} input
   * @returns {object}
   */
  create({
    title,
    storyPrompt,
    theme = 'sci-fi-3d',
    language = 'hi',
    sceneCount = 4,
  }) {
    const preset = STORY_THEMES[theme] ?? STORY_THEMES['sci-fi-3d'];
    const cleanTitle =
      title && title.trim()
        ? title.trim()
        : storyPrompt.slice(0, 38).trim() || (language === 'en' ? '3D Story Short' : '3D स्टोरी शॉर्ट');
    const scenes = buildScenes({
      title: cleanTitle,
      storyPrompt,
      theme,
      language,
      sceneCount,
    });
    const totalDuration = scenes.reduce((sum, s) => sum + s.durationSeconds, 0);
    const now = new Date().toISOString();

    const short = {
      id: randomUUID(),
      title: cleanTitle,
      storyPrompt,
      theme,
      themeLabel: language === 'en' ? preset.labelEn : preset.labelHi,
      language,
      aspectRatio: '9:16',
      fps: 60,
      sceneCount: scenes.length,
      totalDuration,
      seed: hashText(`${cleanTitle}:${storyPrompt}:${theme}`),
      scenes,
      createdAt: now,
      updatedAt: now,
    };

    this.#shorts.set(short.id, short);
    return short;
  }

  /**
   * Delete a 3D story short by ID.
   * @param {string} id
   * @returns {boolean}
   */
  delete(id) {
    return this.#shorts.delete(id);
  }
}
