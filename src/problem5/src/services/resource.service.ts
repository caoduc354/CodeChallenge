import { v4 as uuidv4 } from 'uuid';
import db from '../database';
import {
  Resource,
  CreateResourceDto,
  UpdateResourceDto,
  ResourceFilter,
} from '../types/resource';

export class ResourceService {
  /**
   * Create a new resource
   */
  create(data: CreateResourceDto): Resource {
    const now = new Date().toISOString();
    const resource: Resource = {
      id: uuidv4(),
      name: data.name,
      description: data.description || '',
      status: data.status || 'active',
      createdAt: now,
      updatedAt: now,
    };

    const stmt = db.prepare(`
      INSERT INTO resources (id, name, description, status, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      resource.id,
      resource.name,
      resource.description,
      resource.status,
      resource.createdAt,
      resource.updatedAt
    );

    return resource;
  }

  /**
   * Get all resources with optional filters
   */
  findAll(filter: ResourceFilter = {}): Resource[] {
    let query = 'SELECT * FROM resources WHERE 1=1';
    const params: (string | number)[] = [];

    if (filter.name) {
      query += ' AND name LIKE ?';
      params.push(`%${filter.name}%`);
    }

    if (filter.status) {
      query += ' AND status = ?';
      params.push(filter.status);
    }

    query += ' ORDER BY createdAt DESC';

    if (filter.limit) {
      query += ' LIMIT ?';
      params.push(filter.limit);
    }

    if (filter.offset) {
      query += ' OFFSET ?';
      params.push(filter.offset);
    }

    const stmt = db.prepare(query);
    return stmt.all(...params) as Resource[];
  }

  /**
   * Get a single resource by ID
   */
  findById(id: string): Resource | null {
    const stmt = db.prepare('SELECT * FROM resources WHERE id = ?');
    const result = stmt.get(id) as Resource | undefined;
    return result || null;
  }

  /**
   * Update a resource
   */
  update(id: string, data: UpdateResourceDto): Resource | null {
    const existing = this.findById(id);
    if (!existing) return null;

    const updated: Resource = {
      ...existing,
      name: data.name ?? existing.name,
      description: data.description ?? existing.description,
      status: data.status ?? existing.status,
      updatedAt: new Date().toISOString(),
    };

    const stmt = db.prepare(`
      UPDATE resources
      SET name = ?, description = ?, status = ?, updatedAt = ?
      WHERE id = ?
    `);

    stmt.run(updated.name, updated.description, updated.status, updated.updatedAt, id);

    return updated;
  }

  /**
   * Delete a resource
   */
  delete(id: string): boolean {
    const stmt = db.prepare('DELETE FROM resources WHERE id = ?');
    const result = stmt.run(id);
    return result.changes > 0;
  }
}

export const resourceService = new ResourceService();
