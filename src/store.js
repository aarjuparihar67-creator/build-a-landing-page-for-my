import { randomUUID } from 'node:crypto';

/**
 * In-memory CRUD store for item resources.
 */
export class ItemStore {
  #items = new Map();

  /**
   * Seed the store with optional initial items.
   * @param {Array<{name: string, description?: string}>} initialItems
   */
  constructor(initialItems = []) {
    for (const entry of initialItems) {
      this.create(entry);
    }
  }

  /**
   * Return all stored items.
   * @returns {Array<object>}
   */
  list() {
    return Array.from(this.#items.values());
  }

  /**
   * Find an item by ID.
   * @param {string} id
   * @returns {object | null}
   */
  get(id) {
    return this.#items.get(id) ?? null;
  }

  /**
   * Create and store a new item.
   * @param {{name: string, description?: string}} data
   * @returns {object}
   */
  create({ name, description = '' }) {
    const now = new Date().toISOString();
    const item = {
      id: randomUUID(),
      name,
      description,
      createdAt: now,
      updatedAt: now,
    };
    this.#items.set(item.id, item);
    return item;
  }

  /**
   * Update an existing item by ID.
   * @param {string} id
   * @param {{name?: string, description?: string}} patch
   * @returns {object | null}
   */
  update(id, patch) {
    const existing = this.#items.get(id);
    if (!existing) {
      return null;
    }

    const updated = {
      ...existing,
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.description !== undefined ? { description: patch.description } : {}),
      updatedAt: new Date().toISOString(),
    };
    this.#items.set(id, updated);
    return updated;
  }

  /**
   * Delete an item by ID.
   * @param {string} id
   * @returns {boolean}
   */
  delete(id) {
    return this.#items.delete(id);
  }
}
