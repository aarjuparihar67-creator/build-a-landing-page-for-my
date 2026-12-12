import { randomUUID } from 'node:crypto';

export const ANIMATION_STYLES = {
  'neon-cyber': {
    label: 'Neon Cyber',
    palette: ['#00f5d4', '#f72585', '#7209b7', '#0b0c1a'],
    particleCount: 90,
    speed: 1.4,
    mode: 'grid-pulse',
  },
  'neural-flow': {
    label: 'Neural Flow',
    palette: ['#38bdf8', '#818cf8', '#c084fc', '#090d1f'],
    particleCount: 110,
    speed: 1.0,
    mode: 'neural-mesh',
  },
  'liquid-crystal': {
    label: 'Liquid Crystal',
    palette: ['#34d399', '#22d3ee', '#a78bfa', '#071318'],
    particleCount: 70,
    speed: 0.9,
    mode: 'aurora-waves',
  },
  'cosmic-particle': {
    label: 'Cosmic Particle',
    palette: ['#fbbf24', '#fb7185', '#6366f1', '#050510'],
    particleCount: 140,
    speed: 1.2,
    mode: 'orbit-vortex',
  },
};

export const VALID_ASPECT_RATIOS = ['16:9', '9:16', '1:1'];

const DEFAULT_SHOWCASE = [
  {
    prompt: 'Cyberpunk rain-soaked neon skyline with drifting holo-trails',
    style: 'neon-cyber',
    durationSeconds: 6,
    aspectRatio: '16:9',
  },
  {
    prompt: 'Bioluminescent neural network pulsing through deep cosmic fog',
    style: 'neural-flow',
    durationSeconds: 8,
    aspectRatio: '16:9',
  },
  {
    prompt: 'Iridescent liquid aurora ribbons folding over dark glass',
    style: 'liquid-crystal',
    durationSeconds: 5,
    aspectRatio: '1:1',
  },
];

/**
 * Derive a deterministic numeric seed from a text prompt.
 * @param {string} text
 * @returns {number}
 */
function hashPrompt(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/**
 * In-memory store for AI animation video generation jobs.
 */
export class AnimationStore {
  #animations = new Map();

  /**
   * @param {Array<{prompt: string, style?: string, durationSeconds?: number, aspectRatio?: string}>} [initialItems]
   */
  constructor(initialItems = DEFAULT_SHOWCASE) {
    for (const item of initialItems) {
      this.create(item);
    }
  }

  /**
   * Return all animation jobs newest-first.
   * @returns {Array<object>}
   */
  list() {
    return Array.from(this.#animations.values()).reverse();
  }

  /**
   * Retrieve an animation job by ID.
   * @param {string} id
   * @returns {object | null}
   */
  get(id) {
    return this.#animations.get(id) ?? null;
  }

  /**
   * Create a new AI animation video job with procedural render configuration.
   * @param {{prompt: string, style?: string, durationSeconds?: number, aspectRatio?: string}} input
   * @returns {object}
   */
  create({
    prompt,
    style = 'neural-flow',
    durationSeconds = 6,
    aspectRatio = '16:9',
  }) {
    const preset = ANIMATION_STYLES[style] ?? ANIMATION_STYLES['neural-flow'];
    const now = new Date().toISOString();
    const seed = hashPrompt(`${prompt}:${style}`);

    const job = {
      id: randomUUID(),
      prompt,
      style,
      styleLabel: preset.label,
      durationSeconds,
      aspectRatio,
      fps: 60,
      status: 'completed',
      seed,
      renderConfig: {
        mode: preset.mode,
        palette: preset.palette,
        particleCount: preset.particleCount,
        speed: preset.speed,
        turbulence: Number((((seed % 100) / 100) * 0.8 + 0.4).toFixed(2)),
      },
      createdAt: now,
      updatedAt: now,
    };

    this.#animations.set(job.id, job);
    return job;
  }

  /**
   * Delete an animation job by ID.
   * @param {string} id
   * @returns {boolean}
   */
  delete(id) {
    return this.#animations.delete(id);
  }
}
