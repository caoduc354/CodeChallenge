# Problem 6 - Real-Time Scoreboard API Module Specification

## Overview

This document specifies the backend API module for a real-time scoreboard system that displays the top 10 users' scores with live updates. The system is designed with security, scalability, and real-time capabilities in mind.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [System Components](#system-components)
3. [API Endpoints](#api-endpoints)
4. [WebSocket Events](#websocket-events)
5. [Data Models](#data-models)
6. [Security Measures](#security-measures)
7. [Flow Diagrams](#flow-diagrams)
8. [Improvements & Recommendations](#improvements--recommendations)

---

## Architecture Overview

The system follows an **Event-Driven Architecture (EDA)** with **CQRS (Command Query Responsibility Segregation)** pattern for optimal performance and scalability.

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT LAYER                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐    ┌─────────────┐    ┌─────────────┐                      │
│  │   Web App   │    │ Mobile App  │    │  Game Client │                     │
│  └──────┬──────┘    └──────┬──────┘    └──────┬──────┘                      │
│         │                  │                  │                              │
│         └──────────────────┼──────────────────┘                              │
│                            │                                                 │
│              ┌─────────────┴─────────────┐                                   │
│              │    WebSocket + REST API    │                                  │
└──────────────┴─────────────┬─────────────┴───────────────────────────────────┘
                             │
┌────────────────────────────┴────────────────────────────────────────────────┐
│                           API GATEWAY LAYER                                  │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐              │
│  │  Rate Limiter   │  │   JWT Validator │  │  Load Balancer  │              │
│  └────────┬────────┘  └────────┬────────┘  └────────┬────────┘              │
└───────────┴────────────────────┴────────────────────┴───────────────────────┘
                                 │
┌────────────────────────────────┴────────────────────────────────────────────┐
│                          APPLICATION LAYER                                   │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  ┌────────────────────────┐      ┌────────────────────────┐                 │
│  │    COMMAND SERVICE     │      │     QUERY SERVICE      │                 │
│  │  (Score Update Handler)│      │  (Leaderboard Reader)  │                 │
│  │                        │      │                        │                 │
│  │  • Validate Action     │      │  • Get Top 10 Scores   │                 │
│  │  • Update Score        │      │  • Get User Rank       │                 │
│  │  • Emit Events         │      │  • Read from Cache     │                 │
│  └───────────┬────────────┘      └───────────┬────────────┘                 │
│              │                               │                               │
│              │     ┌──────────────────┐      │                               │
│              └────►│   EVENT BUS      │◄─────┘                               │
│                    │  (Redis Pub/Sub) │                                      │
│                    └────────┬─────────┘                                      │
│                             │                                                │
│              ┌──────────────┴──────────────┐                                 │
│              │    WEBSOCKET BROADCASTER    │                                 │
│              │  (Real-time Score Updates)  │                                 │
│              └─────────────────────────────┘                                 │
└─────────────────────────────────────────────────────────────────────────────┘
                                 │
┌────────────────────────────────┴────────────────────────────────────────────┐
│                            DATA LAYER                                        │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐              │
│  │   PostgreSQL    │  │  Redis Cache    │  │  Redis Sorted   │              │
│  │  (Primary DB)   │  │ (Leaderboard)   │  │     Set         │              │
│  │                 │  │                 │  │ (Top 10 Scores) │              │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## System Components

### 1. API Gateway
- **Rate Limiter**: Prevents abuse by limiting requests per user/IP
- **JWT Validator**: Validates authentication tokens
- **Load Balancer**: Distributes traffic across service instances

### 2. Command Service (Write Path)
Handles all score update operations following CQRS pattern:
- Validates action completion tokens
- Updates user scores
- Publishes score update events

### 3. Query Service (Read Path)
Handles all read operations:
- Retrieves top 10 leaderboard from Redis cache
- Returns user-specific ranking information

### 4. WebSocket Broadcaster
- Maintains persistent connections with clients
- Broadcasts real-time score updates
- Uses Redis Pub/Sub for horizontal scaling

### 5. Data Stores
- **PostgreSQL**: Primary database for user data and score history
- **Redis Sorted Set**: Real-time leaderboard with O(log N) operations
- **Redis Pub/Sub**: Event distribution for WebSocket broadcasting

---

## API Endpoints

### Authentication

All endpoints require JWT Bearer token in Authorization header:
```
Authorization: Bearer <jwt_token>
```

### REST Endpoints

#### 1. Update Score (POST /api/v1/scores/update)

Called when user completes an action.

**Request:**
```json
{
  "actionId": "uuid-action-id",
  "actionToken": "signed-action-completion-token",
  "timestamp": "2026-02-15T10:30:00Z"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "userId": "user-123",
    "newScore": 1500,
    "scoreIncrement": 10,
    "newRank": 5
  }
}
```

**Error Responses:**
- `401 Unauthorized` - Invalid or missing JWT
- `403 Forbidden` - Invalid action token
- `409 Conflict` - Action already processed (idempotency)
- `429 Too Many Requests` - Rate limit exceeded

#### 2. Get Leaderboard (GET /api/v1/leaderboard)

**Query Parameters:**
- `limit` (optional): Number of entries (default: 10, max: 100)
- `offset` (optional): Pagination offset (default: 0)

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "leaderboard": [
      {
        "rank": 1,
        "userId": "user-456",
        "username": "TopPlayer",
        "score": 5000,
        "avatar": "https://..."
      },
      {
        "rank": 2,
        "userId": "user-789",
        "username": "ProGamer",
        "score": 4800,
        "avatar": "https://..."
      }
    ],
    "updatedAt": "2026-02-15T10:30:00Z"
  }
}
```

#### 3. Get User Rank (GET /api/v1/scores/me)

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "userId": "user-123",
    "username": "CurrentUser",
    "score": 1500,
    "rank": 42,
    "percentile": 95.5
  }
}
```

---

## WebSocket Events

### Connection

```
WS: wss://api.example.com/ws/leaderboard
Headers:
  Authorization: Bearer <jwt_token>
```

### Server → Client Events

#### 1. `leaderboard:update`
Broadcast when top 10 changes.

```json
{
  "event": "leaderboard:update",
  "data": {
    "leaderboard": [...],
    "changedPositions": [1, 2, 3],
    "timestamp": "2026-02-15T10:30:00Z"
  }
}
```

#### 2. `score:updated`
Sent to specific user when their score changes.

```json
{
  "event": "score:updated",
  "data": {
    "newScore": 1500,
    "increment": 10,
    "newRank": 42
  }
}
```

#### 3. `connection:ack`
Sent upon successful connection.

```json
{
  "event": "connection:ack",
  "data": {
    "connectionId": "conn-123",
    "currentLeaderboard": [...]
  }
}
```

### Client → Server Events

#### 1. `ping`
Keep-alive mechanism.

```json
{
  "event": "ping"
}
```

---

## Data Models

### User Score (PostgreSQL)

```sql
CREATE TABLE user_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    score BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT unique_user_score UNIQUE (user_id)
);

CREATE INDEX idx_user_scores_score ON user_scores(score DESC);
```

### Action Log (Audit Trail)

```sql
CREATE TABLE action_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id),
    action_id UUID NOT NULL UNIQUE,
    action_token_hash VARCHAR(64) NOT NULL,
    score_increment INTEGER NOT NULL,
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    ip_address INET,
    user_agent TEXT,
    
    CONSTRAINT unique_action UNIQUE (action_id)
);

CREATE INDEX idx_action_logs_user ON action_logs(user_id, processed_at DESC);
```

### Redis Leaderboard

```
Key: leaderboard:global
Type: Sorted Set
Members: user_id
Score: user_score

Commands:
- ZADD leaderboard:global <score> <user_id>  -- Update score
- ZREVRANGE leaderboard:global 0 9 WITHSCORES  -- Get top 10
- ZREVRANK leaderboard:global <user_id>  -- Get user rank
```

---

## Security Measures

### 1. Action Token Validation

To prevent malicious score manipulation, each action generates a signed token:

```
┌─────────────────────────────────────────────────────────────────┐
│                    ACTION TOKEN FLOW                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────┐         ┌──────────────┐         ┌─────────────┐  │
│  │  Client  │         │ Action Server│         │ Score Server│  │
│  └────┬─────┘         └──────┬───────┘         └──────┬──────┘  │
│       │                      │                        │          │
│       │  1. Start Action     │                        │          │
│       │─────────────────────►│                        │          │
│       │                      │                        │          │
│       │  2. Action Token     │                        │          │
│       │  (signed, time-bound)│                        │          │
│       │◄─────────────────────│                        │          │
│       │                      │                        │          │
│       │  3. Complete Action  │                        │          │
│       │  + Token             │                        │          │
│       │──────────────────────┼───────────────────────►│          │
│       │                      │                        │          │
│       │                      │  4. Verify Token       │          │
│       │                      │◄───────────────────────│          │
│       │                      │                        │          │
│       │                      │  5. Token Valid        │          │
│       │                      │───────────────────────►│          │
│       │                      │                        │          │
│       │  6. Score Updated    │                        │          │
│       │◄─────────────────────┼────────────────────────│          │
│       │                      │                        │          │
└───────┴──────────────────────┴────────────────────────┴──────────┘
```

**Token Structure (JWT):**
```json
{
  "header": {
    "alg": "RS256",
    "typ": "JWT"
  },
  "payload": {
    "actionId": "uuid",
    "userId": "user-123",
    "actionType": "quiz_complete",
    "scoreValue": 10,
    "iat": 1708000000,
    "exp": 1708000300,
    "nonce": "random-nonce"
  }
}
```

### 2. Rate Limiting Strategy

```yaml
Rate Limits:
  Score Update:
    - Per User: 100 requests/minute
    - Per IP: 500 requests/minute
    - Global: 10,000 requests/minute
  
  Leaderboard Query:
    - Per User: 60 requests/minute
    - Per IP: 200 requests/minute
  
  WebSocket:
    - Connections per User: 3
    - Messages per Second: 10
```

### 3. Additional Security Layers

| Layer | Implementation |
|-------|----------------|
| **Idempotency** | Action ID stored in DB, duplicate requests rejected |
| **Replay Protection** | Token expiration (5 min), nonce validation |
| **Audit Logging** | All score changes logged with IP, timestamp, user-agent |
| **Anomaly Detection** | ML-based detection for unusual scoring patterns |
| **Input Validation** | Schema validation on all inputs |

---

## Flow Diagrams

### Score Update Flow (Sequence Diagram)

```
┌────────┐     ┌───────────┐     ┌─────────────┐     ┌───────┐     ┌───────────┐
│ Client │     │API Gateway│     │Command Svc  │     │ Redis │     │PostgreSQL │
└───┬────┘     └─────┬─────┘     └──────┬──────┘     └───┬───┘     └─────┬─────┘
    │                │                  │                │               │
    │ POST /scores   │                  │                │               │
    │ + JWT + Token  │                  │                │               │
    │───────────────►│                  │                │               │
    │                │                  │                │               │
    │                │ Validate JWT     │                │               │
    │                │ Check Rate Limit │                │               │
    │                │──────────────────►                │               │
    │                │                  │                │               │
    │                │                  │ Verify Action  │               │
    │                │                  │ Token          │               │
    │                │                  │────────────────┼──────────────►│
    │                │                  │                │               │
    │                │                  │ Check          │               │
    │                │                  │ Idempotency    │               │
    │                │                  │◄───────────────┼───────────────│
    │                │                  │                │               │
    │                │                  │ ZINCRBY        │               │
    │                │                  │ (update score) │               │
    │                │                  │───────────────►│               │
    │                │                  │                │               │
    │                │                  │ INSERT         │               │
    │                │                  │ action_log     │               │
    │                │                  │────────────────┼──────────────►│
    │                │                  │                │               │
    │                │                  │ PUBLISH        │               │
    │                │                  │ score:updated  │               │
    │                │                  │───────────────►│               │
    │                │                  │                │               │
    │ 200 OK         │◄─────────────────│                │               │
    │◄───────────────│                  │                │               │
    │                │                  │                │               │
```

### Real-time Update Flow

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                         REAL-TIME UPDATE FLOW                                 │
├──────────────────────────────────────────────────────────────────────────────┤
│                                                                               │
│  ┌─────────┐    ┌─────────────┐    ┌───────────┐    ┌─────────────────────┐  │
│  │ User A  │    │ Score Svc   │    │   Redis   │    │ WebSocket Server(s) │  │
│  │ Action  │    │             │    │  Pub/Sub  │    │                     │  │
│  └────┬────┘    └──────┬──────┘    └─────┬─────┘    └──────────┬──────────┘  │
│       │                │                 │                     │             │
│       │  Complete      │                 │                     │             │
│       │  Action        │                 │                     │             │
│       │───────────────►│                 │                     │             │
│       │                │                 │                     │             │
│       │                │  Update Score   │                     │             │
│       │                │  ZINCRBY        │                     │             │
│       │                │────────────────►│                     │             │
│       │                │                 │                     │             │
│       │                │  PUBLISH        │                     │             │
│       │                │  'score:update' │                     │             │
│       │                │────────────────►│                     │             │
│       │                │                 │                     │             │
│       │                │                 │  Subscribe Event    │             │
│       │                │                 │  'score:update'     │             │
│       │                │                 │────────────────────►│             │
│       │                │                 │                     │             │
│       │                │                 │                     │  Broadcast  │
│       │                │                 │                     │  to all     │
│       │                │                 │                     │  connected  │
│       │                │                 │                     │  clients    │
│       │                │                 │                     │─────────┐   │
│       │                │                 │                     │         │   │
│       │                │                 │                     │◄────────┘   │
│       │◄───────────────┼─────────────────┼─────────────────────│             │
│       │                │                 │                     │             │
│   ┌───┴────┐       ┌───┴────┐        ┌───┴────┐            ┌───┴────┐       │
│   │Client A│       │Client B│        │Client C│            │Client N│       │
│   │(User A)│       │(User B)│        │(User C)│            │(User N)│       │
│   └────────┘       └────────┘        └────────┘            └────────┘       │
│       │                │                 │                     │             │
│       ▼                ▼                 ▼                     ▼             │
│   Leaderboard      Leaderboard       Leaderboard          Leaderboard       │
│   Updated          Updated           Updated              Updated           │
│                                                                              │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## Improvements & Recommendations

### 1. Performance Optimizations

| Area | Recommendation | Benefit |
|------|----------------|---------|
| **Caching** | Implement multi-layer caching (L1: In-memory, L2: Redis) | Reduce latency to <10ms |
| **Batch Updates** | Buffer score updates and flush every 100ms | Reduce Redis writes by 80% |
| **Connection Pooling** | Use PgBouncer for PostgreSQL connections | Handle 10x more concurrent users |
| **CDN for Static** | Cache leaderboard responses at edge | Reduce origin traffic |

### 2. Scalability Considerations

```
┌─────────────────────────────────────────────────────────────────┐
│                 HORIZONTAL SCALING STRATEGY                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Load Balancer (HAProxy / AWS ALB)                              │
│         │                                                        │
│         ├──────────────┬──────────────┬──────────────┐          │
│         ▼              ▼              ▼              ▼          │
│    ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐    │
│    │ API #1  │    │ API #2  │    │ API #3  │    │ API #N  │    │
│    └────┬────┘    └────┬────┘    └────┬────┘    └────┬────┘    │
│         │              │              │              │          │
│         └──────────────┴──────────────┴──────────────┘          │
│                              │                                   │
│                              ▼                                   │
│                    ┌─────────────────┐                          │
│                    │  Redis Cluster  │                          │
│                    │  (6 nodes)      │                          │
│                    └─────────────────┘                          │
│                              │                                   │
│                              ▼                                   │
│                    ┌─────────────────┐                          │
│                    │ PostgreSQL      │                          │
│                    │ Primary-Replica │                          │
│                    └─────────────────┘                          │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 3. Advanced Security Enhancements

1. **Proof of Work for Actions**
   - Require computational proof to prevent bot abuse
   - Client must solve puzzle before action token is valid

2. **Device Fingerprinting**
   - Track device characteristics
   - Flag suspicious device changes

3. **Behavioral Analysis**
   - Monitor scoring patterns using ML
   - Auto-flag accounts with impossible progression

4. **Zero-Trust Architecture**
   - Verify every request, even from internal services
   - Service-to-service mTLS authentication

### 4. Monitoring & Observability

```yaml
Metrics to Track:
  - Score updates per second
  - WebSocket connection count
  - Leaderboard query latency (p50, p95, p99)
  - Action token validation failures
  - Rate limit hits per user/IP

Alerts:
  - Score update latency > 100ms
  - WebSocket disconnection rate > 5%
  - Unusual score increment patterns
  - Token validation failure spike

Tools:
  - Prometheus + Grafana (Metrics)
  - ELK Stack (Logging)
  - Jaeger (Distributed Tracing)
  - PagerDuty (Alerting)
```

### 5. Future Enhancements

| Feature | Description | Priority |
|---------|-------------|----------|
| **Regional Leaderboards** | Separate top 10 by country/region | Medium |
| **Time-based Leaderboards** | Daily/Weekly/Monthly rankings | High |
| **Friend Leaderboards** | Show ranking among friends | Medium |
| **Score Decay** | Reduce inactive player scores over time | Low |
| **Anti-cheat Replay** | Record and verify suspicious actions | High |
| **GraphQL API** | Alternative to REST for flexible queries | Low |

---

## Technology Stack Recommendations

| Component | Technology | Justification |
|-----------|------------|---------------|
| **API Framework** | Node.js (Fastify) / Go (Fiber) | High performance, low latency |
| **Database** | PostgreSQL 15+ | Reliability, ACID compliance |
| **Cache/Pub-Sub** | Redis 7+ / Dragonfly | Sorted sets, pub/sub, clustering |
| **WebSocket** | Socket.io / uWebSockets.js | Scalable real-time connections |
| **Message Queue** | Apache Kafka | Event sourcing, replay capability |
| **Container** | Docker + Kubernetes | Auto-scaling, orchestration |
| **API Gateway** | Kong / AWS API Gateway | Rate limiting, auth, routing |

---

## Conclusion

This specification provides a comprehensive blueprint for implementing a secure, scalable, and real-time scoreboard system. The architecture prioritizes:

1. **Security**: Multi-layer protection against score manipulation
2. **Performance**: Sub-100ms response times with caching
3. **Scalability**: Horizontal scaling for millions of users
4. **Real-time**: WebSocket-based live updates
5. **Reliability**: Event sourcing for audit and recovery

The backend engineering team should implement in phases:
1. **Phase 1**: Core CRUD + Basic WebSocket
2. **Phase 2**: Redis caching + Rate limiting
3. **Phase 3**: Advanced security + Monitoring
4. **Phase 4**: Horizontal scaling + Performance optimization

---

*Document Version: 1.0*  
*Last Updated: February 2026*  
*Author: Nguyen Anh Duc - Backend Developer*
