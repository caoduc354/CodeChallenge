/**
 * Problem 5: CRUD API with Express.js & TypeScript
 * @author Nguyen Anh Duc - Backend Developer
 */

import express from 'express';
import resourceRoutes from './routes/resource.routes';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Routes
app.use('/resources', resourceRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API endpoints:`);
  console.log(`  POST   /resources       - Create a resource`);
  console.log(`  GET    /resources       - List resources (filters: name, status, limit, offset)`);
  console.log(`  GET    /resources/:id   - Get resource details`);
  console.log(`  PUT    /resources/:id   - Update resource`);
  console.log(`  DELETE /resources/:id   - Delete resource`);
});

export default app;
