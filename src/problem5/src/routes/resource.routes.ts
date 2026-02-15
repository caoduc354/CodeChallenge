import { Router, Request, Response } from 'express';
import { resourceService } from '../services/resource.service';
import { CreateResourceDto, UpdateResourceDto, ResourceFilter } from '../types/resource';

const router = Router();

/**
 * POST /resources - Create a new resource
 */
router.post('/', (req: Request, res: Response) => {
  try {
    const data: CreateResourceDto = req.body;

    if (!data.name) {
      return res.status(400).json({ error: 'Name is required' });
    }

    const resource = resourceService.create(data);
    res.status(201).json(resource);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create resource' });
  }
});

/**
 * GET /resources - List all resources with optional filters
 * Query params: name, status, limit, offset
 */
router.get('/', (req: Request, res: Response) => {
  try {
    const filter: ResourceFilter = {
      name: req.query.name as string,
      status: req.query.status as 'active' | 'inactive',
      limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
      offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
    };

    const resources = resourceService.findAll(filter);
    res.json(resources);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch resources' });
  }
});

/**
 * GET /resources/:id - Get a single resource by ID
 */
router.get('/:id', (req: Request, res: Response) => {
  try {
    const resource = resourceService.findById(req.params.id);

    if (!resource) {
      return res.status(404).json({ error: 'Resource not found' });
    }

    res.json(resource);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch resource' });
  }
});

/**
 * PUT /resources/:id - Update a resource
 */
router.put('/:id', (req: Request, res: Response) => {
  try {
    const data: UpdateResourceDto = req.body;
    const resource = resourceService.update(req.params.id, data);

    if (!resource) {
      return res.status(404).json({ error: 'Resource not found' });
    }

    res.json(resource);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update resource' });
  }
});

/**
 * DELETE /resources/:id - Delete a resource
 */
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const deleted = resourceService.delete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ error: 'Resource not found' });
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete resource' });
  }
});

export default router;
