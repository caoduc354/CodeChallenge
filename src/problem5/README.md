# Problem 5 - CRUD API with Express.js & TypeScript

A RESTful CRUD API built with Express.js, TypeScript, and SQLite for data persistence.

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **Database**: SQLite (better-sqlite3)

## Project Structure

```
src/
├── database/       # Database connection & initialization
├── routes/         # API route handlers
├── services/       # Business logic layer
├── types/          # TypeScript interfaces
└── index.ts        # Application entry point
```

## Installation

```bash
cd src/problem5
npm install
```

## Running the Application

### Development mode
```bash
npm run dev
```

### Production mode
```bash
npm run build
npm start
```

Server will start at `http://localhost:3000`

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/resources` | Create a new resource |
| GET | `/resources` | List all resources (with filters) |
| GET | `/resources/:id` | Get resource by ID |
| PUT | `/resources/:id` | Update a resource |
| DELETE | `/resources/:id` | Delete a resource |

## API Usage Examples

### Create a Resource
```bash
curl -X POST http://localhost:3000/resources \
  -H "Content-Type: application/json" \
  -d '{"name": "My Resource", "description": "A sample resource", "status": "active"}'
```

### List Resources (with filters)
```bash
# Get all resources
curl http://localhost:3000/resources

# Filter by name
curl "http://localhost:3000/resources?name=My"

# Filter by status
curl "http://localhost:3000/resources?status=active"

# Pagination
curl "http://localhost:3000/resources?limit=10&offset=0"
```

### Get Resource Details
```bash
curl http://localhost:3000/resources/{id}
```

### Update Resource
```bash
curl -X PUT http://localhost:3000/resources/{id} \
  -H "Content-Type: application/json" \
  -d '{"name": "Updated Name", "status": "inactive"}'
```

### Delete Resource
```bash
curl -X DELETE http://localhost:3000/resources/{id}
```

## Resource Schema

```typescript
interface Resource {
  id: string;          // UUID
  name: string;        // Required
  description: string; // Optional, defaults to ""
  status: 'active' | 'inactive';  // Optional, defaults to "active"
  createdAt: string;   // ISO timestamp
  updatedAt: string;   // ISO timestamp
}
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| PORT | 3000 | Server port |

## Database

SQLite database is automatically created at `data/database.db` on first run. No additional configuration required.
