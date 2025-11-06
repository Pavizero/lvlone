# LvlOne Viva Preparation Guide

## 📋 Table of Contents
1. [System Overview](#system-overview)
2. [Technology Stack](#technology-stack)
3. [Architecture & Design Patterns](#architecture--design-patterns)
4. [Database Schema & Models](#database-schema--models)
5. [Authentication & Security](#authentication--security)
6. [API Endpoints & Routes](#api-endpoints--routes)
7. [RAWG API Integration](#rawg-api-integration)
8. [Key Features & Functionality](#key-features--functionality)
9. [Performance & Optimization](#performance--optimization)
10. [Testing & Deployment](#testing--deployment)
11. [Common Viva Questions](#common-viva-questions)

---

## 1. System Overview

### What is LvlOne?
**LvlOne** is a **gaming social platform** (similar to Goodreads for games) that allows users to:
- Track games in their library with statuses (Playing, Played, Wishlist, Dropped, Favorite)
- Write and read game reviews
- Follow other users and see their activity feed
- Create and share game lists
- Comment on reviews
- Discover trending and popular games
- Import/export their game library

### Core Purpose
- **Social Gaming Network**: Connect gamers and share gaming experiences
- **Game Tracking**: Personal library management for games
- **Discovery**: Find new games through trending lists and reviews
- **Community**: Build a community around gaming interests

---

## 2. Technology Stack

### Frontend
- **Next.js 14** - React framework with SSR/SSG capabilities
- **React 18** - UI library
- **TypeScript** - Type-safe JavaScript
- **Tailwind CSS** - Utility-first CSS framework
- **TanStack Query (React Query)** - Data fetching and caching

### Backend
- **Next.js API Routes** - Serverless API endpoints
- **Node.js** - Runtime environment
- **JWT (jsonwebtoken)** - Authentication tokens
- **bcryptjs** - Password hashing

### Database
- **MongoDB Atlas** - Cloud MongoDB database
- **Mongoose** - ODM (Object Document Mapper) for MongoDB

### Third-Party Services
- **RAWG API** - Game metadata and information
- **NextAuth** - Authentication library (configured but using custom JWT)

### Development Tools
- **Jest** - Unit testing
- **Playwright** - E2E testing
- **ESLint** - Code linting
- **TypeScript** - Type checking

---

## 3. Architecture & Design Patterns

### Architecture Pattern
**Full-Stack Next.js Application** with:
- **Server-Side Rendering (SSR)** - For SEO-friendly pages (game detail, user profiles)
- **Client-Side Rendering** - For interactive features (feed, library management)
- **API Routes** - RESTful API endpoints in Next.js

### Key Design Patterns

#### 1. **MVC-like Structure**
- **Models** (`/models`) - Mongoose schemas and database models
- **Views** (`/app`) - Next.js pages and components
- **Controllers** (`/app/api`) - API route handlers

#### 2. **Middleware Pattern**
- `authenticateRequest()` - Authentication middleware for protected routes
- Database connection management in `lib/mongodb.ts`

#### 3. **Service Layer**
- `lib/rawg.ts` - RAWG API service wrapper
- `lib/auth.ts` - Authentication utilities

#### 4. **Connection Pooling**
- MongoDB connection caching to prevent multiple connections in development

---

## 4. Database Schema & Models

### Core Models

#### 1. **User Model** (`models/User.ts`)
```typescript
{
  username: string (unique, indexed)
  email: string (unique, indexed)
  passwordHash: string (optional - for OAuth users)
  name: string
  avatarUrl: string
  bio: string (max 500 chars)
  stats: {
    gamesPlayed: number
    avgRating: number
    hoursPlayed: number
    reviewsCount: number
    followersCount: number
    followingCount: number
  }
  badges: string[]
  settings: {
    emailNotifications: boolean
    privacy: 'public' | 'friends' | 'private'
  }
  oauthProvider?: 'google'
  oauthId?: string
}
```

**Indexes**: `username`, `email`

#### 2. **GameEntry Model** (`models/GameEntry.ts`)
```typescript
{
  userId: ObjectId (ref: User, indexed)
  rawgId: number (RAWG game ID)
  title: string
  coverUrl: string
  platforms: string[]
  status: 'playing' | 'played' | 'wishlist' | 'dropped' | 'favorite'
  progress: number (0-100)
  hours: number
  rating: number (1-5)
  note: string (max 1000 chars)
  completedAt: Date
}
```

**Indexes**: 
- Compound unique: `{ userId: 1, rawgId: 1 }`
- Compound: `{ userId: 1, status: 1 }`
- Single: `{ rawgId: 1 }`

#### 3. **Review Model** (`models/Review.ts`)
```typescript
{
  userId: ObjectId (ref: User, indexed)
  rawgId: number (indexed)
  rating: number (1-5)
  body: string (max 10000 chars)
  spoiler: boolean
  likesCount: number (default: 0)
  commentsCount: number (default: 0)
}
```

**Indexes**:
- Compound unique: `{ userId: 1, rawgId: 1 }` (one review per user per game)
- Compound: `{ rawgId: 1, createdAt: -1 }` (for paginated reviews)

#### 4. **List Model** (`models/List.ts`)
```typescript
{
  userId: ObjectId (ref: User, indexed)
  title: string (max 100 chars)
  description: string (max 500 chars)
  items: [{
    rawgId: number
    note: string
    position: number
  }]
  visibility: 'public' | 'private' | 'unlisted'
  coverImageUrl: string
}
```

**Indexes**: `{ userId: 1, createdAt: -1 }`, `{ visibility: 1, createdAt: -1 }`

#### 5. **Comment Model** (`models/Comment.ts`)
```typescript
{
  userId: ObjectId (ref: User)
  reviewId: ObjectId (ref: Review)
  body: string (max 2000 chars)
}
```

#### 6. **Activity Model** (`models/Activity.ts`)
```typescript
{
  userId: ObjectId (ref: User)
  type: 'review' | 'status' | 'list' | 'follow'
  payload: object (gameId, reviewId, etc.)
  createdAt: Date
}
```

#### 7. **Notification Model** (`models/Notification.ts`)
```typescript
{
  userId: ObjectId (ref: User)
  type: string (review_like, comment, follow, etc.)
  payload: object
  read: boolean
  createdAt: Date
}
```

### Relationships
- **User** → **GameEntry** (1:many)
- **User** → **Review** (1:many)
- **User** → **List** (1:many)
- **Review** → **Comment** (1:many)
- **User** → **Follow** (many:many through Follow model)

---

## 5. Authentication & Security

### Authentication Flow

#### 1. **Registration** (`POST /api/auth/register`)
- Validates: username (3-30 chars, unique), email (unique), password (min 8 chars)
- Hashes password with **bcrypt** (work factor: 12)
- Generates JWT token
- Returns token and user data

#### 2. **Login** (`POST /api/auth/login`)
- Validates email and password
- Checks if user exists
- Verifies password hash
- Handles OAuth users (cannot login with password)
- Generates JWT token
- Returns token and user data

#### 3. **Token Verification** (`GET /api/auth/me`)
- Extracts token from `Authorization: Bearer <token>` header
- Verifies JWT signature
- Checks if user still exists in database
- Returns user data

### Security Measures

1. **Password Hashing**
   - Uses `bcryptjs` with work factor 12
   - Passwords never stored in plain text

2. **JWT Tokens**
   - Signed with secret key (from `JWT_SECRET` env var)
   - Default expiration: 7 days
   - Contains: `userId`, `email`, `username`

3. **Middleware Protection**
   - `authenticateRequest()` validates token on protected routes
   - Returns 401 if token missing/invalid

4. **Input Validation**
   - Uses **Zod** for schema validation
   - Validates all user inputs before processing

5. **Environment Variables**
   - Sensitive data (API keys, secrets) stored in `.env.local`
   - Never exposed to client-side code

6. **Database Indexes**
   - Unique constraints prevent duplicate data
   - Indexed fields for fast queries

---

## 6. API Endpoints & Routes

### Authentication Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)

### User Endpoints
- `GET /api/users/[username]` - Get user profile
- `POST /api/users/[username]/follow` - Follow/unfollow user (protected)

### Game Endpoints
- `GET /api/games/search?q=&page=&platform=` - Search games (RAWG proxy)
- `GET /api/games/[id]` - Get game details (RAWG + community data)
- `GET /api/games/trending` - Get trending games
- `GET /api/games/[id]/reviews` - Get reviews for a game

### Library Endpoints
- `GET /api/library` - Get user library (protected, supports filters)
- `POST /api/library` - Add/update game in library (protected)
- `PUT /api/library/[id]` - Update library entry (protected)
- `DELETE /api/library/[id]` - Remove from library (protected)
- `GET /api/library/stats` - Get library statistics (protected)
- `GET /api/library/export` - Export library as CSV/JSON (protected)
- `POST /api/library/import` - Import library from CSV/JSON (protected)

### Review Endpoints
- `POST /api/reviews` - Create review (protected)
- `GET /api/reviews/[id]` - Get specific review
- `PUT /api/reviews/[id]` - Update review (protected, own only)
- `DELETE /api/reviews/[id]` - Delete review (protected, own only)
- `GET /api/reviews/popular` - Get popular reviews

### Comment Endpoints
- `POST /api/comments` - Create comment on review (protected)
- `GET /api/reviews/[id]/comments` - Get comments for review

### List Endpoints
- `GET /api/lists` - Get lists (supports filters)
- `POST /api/lists` - Create list (protected)
- `GET /api/lists/[id]` - Get specific list
- `PUT /api/lists/[id]` - Update list (protected, own only)
- `DELETE /api/lists/[id]` - Delete list (protected, own only)

### Feed & Activity
- `GET /api/feed` - Get activity feed (protected, shows followed users' activities)

### Notifications
- `GET /api/notifications` - Get user notifications (protected)
- `POST /api/notifications/mark-read` - Mark notifications as read (protected)

### Response Format
```json
{
  "data": {...},  // Success response
  "error": "..."  // Error response
}
```

### Status Codes
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `401` - Unauthorized (missing/invalid token)
- `404` - Not Found
- `429` - Rate Limit Exceeded
- `500` - Internal Server Error
- `503` - Service Unavailable (RAWG API down)

---

## 7. RAWG API Integration

### Purpose
RAWG API provides game metadata (covers, descriptions, platforms, ratings, etc.)

### Implementation (`lib/rawg.ts`)

#### Key Features:
1. **Server-Side Only** - API key never exposed to client
2. **Error Handling**:
   - Network errors (ENOTFOUND, ECONNREFUSED, ETIMEDOUT)
   - Rate limiting (429) with retry logic
   - API errors (401, 500+)
3. **Methods**:
   - `searchGames(query, page, pageSize)` - Search games
   - `getGameDetails(rawgId)` - Get full game details
   - `getGameBySlug(slug)` - Get game by slug
   - `getTrendingGames()` - Get trending games
   - `getPopularGames()` - Get popular games
   - `getUpcomingGames()` - Get upcoming games

### Rate Limiting
- RAWG API has rate limits
- Implements retry logic (waits 2 seconds, retries once)
- Returns user-friendly error messages

### Caching Strategy
- Responses can be cached in Redis (optional)
- GameSnapshot model for persistent caching (optional)

---

## 8. Key Features & Functionality

### 1. Game Library Management
- **Statuses**: Playing, Played, Wishlist, Dropped, Favorite
- **Progress Tracking**: 0-100% completion
- **Hours Played**: Time tracking
- **Rating**: 1-5 star rating
- **Notes**: Personal notes per game
- **Import/Export**: CSV/JSON support

### 2. Reviews System
- **Rating**: 1-5 stars
- **Body**: Text review (max 10000 chars)
- **Spoiler Tag**: Mark spoilers
- **One Review Per User Per Game**: Enforced by unique index
- **Comments**: Threaded comments on reviews
- **Likes**: Like count tracking

### 3. Social Features
- **Follow System**: Follow/unfollow users
- **Activity Feed**: Aggregated activities from followed users
- **Notifications**: Real-time notifications for:
  - Review likes
  - Comments on reviews
  - New followers
  - etc.

### 4. Lists
- **Public/Private/Unlisted**: Visibility controls
- **Items**: Games with notes and positions
- **Sharing**: Public lists accessible by URL

### 5. Game Discovery
- **Search**: RAWG-powered search
- **Trending**: Trending games
- **Popular**: Popular games by rating
- **Reviews**: Community reviews on game pages

### 6. User Profiles
- **Stats**: Games played, avg rating, hours, reviews count
- **Badges**: Achievement system
- **Library**: Public library view
- **Lists**: User's public lists
- **Followers/Following**: Social connections

---

## 9. Performance & Optimization

### Database Optimization

#### Indexes Created:
1. **User**: `username`, `email` (unique)
2. **GameEntry**: 
   - `{ userId: 1, rawgId: 1 }` (unique compound)
   - `{ userId: 1, status: 1 }` (compound)
   - `{ rawgId: 1 }`
3. **Review**: 
   - `{ userId: 1, rawgId: 1 }` (unique compound)
   - `{ rawgId: 1, createdAt: -1 }` (compound for pagination)
4. **List**: `{ userId: 1, createdAt: -1 }`, `{ visibility: 1, createdAt: -1 }`

#### Query Optimization:
- Use `.lean()` for read-only queries (removes Mongoose overhead)
- Use `.select()` to limit fields fetched
- Use aggregation pipelines for complex calculations
- Pagination to limit result sets

### Caching Strategies
- **RAWG API**: Cache responses to reduce API calls
- **Aggregated Data**: Cache average ratings, review counts
- **Connection Pooling**: MongoDB connection caching

### Frontend Optimization
- **React Query**: Client-side caching and optimistic updates
- **SSR/SSG**: Server-side rendering for SEO (game pages, user profiles)
- **Code Splitting**: Next.js automatic code splitting

### Pagination
- All list endpoints support pagination (`page`, `limit` parameters)
- Prevents loading large datasets

---

## 10. Testing & Deployment

### Testing Strategy
- **Unit Tests**: Jest + React Testing Library
- **E2E Tests**: Playwright for critical flows
- **Test Scripts**: `npm test`, `npm run test:e2e`

### Deployment
- **Frontend**: Vercel (Next.js optimized)
- **Database**: MongoDB Atlas (cloud)
- **Environment Variables**: 
  - `MONGODB_URI`
  - `JWT_SECRET`
  - `RAWG_API_KEY`

### CI/CD
- GitHub Actions for automated testing
- Linting and type checking

---

## 11. Common Viva Questions

### System Architecture
**Q: Why did you choose Next.js?**
A: Next.js provides:
- Server-side rendering for SEO (game discovery pages)
- API routes (no separate backend server needed)
- Automatic code splitting and optimization
- Built-in TypeScript support
- Easy deployment on Vercel

**Q: Why MongoDB instead of SQL?**
A: 
- Flexible schema for nested data (stats, settings, items arrays)
- Easy to add new fields without migrations
- Good for social features (nested arrays, embedded documents)
- Scalable for social media-style data

**Q: How does your authentication work?**
A:
1. User registers/logs in with email and password
2. Password hashed with bcrypt (work factor 12)
3. JWT token generated with user ID, email, username
4. Token sent to client, stored in localStorage/sessionStorage
5. Client sends token in `Authorization: Bearer <token>` header
6. Server validates token on each protected request
7. Token expires after 7 days (configurable)

### Database Design
**Q: Why did you use compound indexes?**
A:
- `{ userId: 1, rawgId: 1 }` on GameEntry: Ensures one game per user, enables fast lookups
- `{ userId: 1, status: 1 }` on GameEntry: Fast filtering by status for user library
- `{ rawgId: 1, createdAt: -1 }` on Review: Fast paginated reviews for games

**Q: How do you prevent duplicate reviews?**
A: Unique compound index `{ userId: 1, rawgId: 1 }` on Review model prevents same user reviewing same game twice.

**Q: How is the activity feed implemented?**
A:
- Activity documents created when users perform actions (review, status change, list creation)
- Feed query filters by followed users' IDs
- Sorted by `createdAt` descending
- Paginated for performance

### Security
**Q: How do you secure the RAWG API key?**
A:
- Stored in environment variable (never in code)
- Only accessed server-side in API routes
- Never exposed to client-side JavaScript
- If client requests game data, server proxies the request

**Q: How do you prevent SQL injection?**
A: Using Mongoose ODM which:
- Parameterizes queries automatically
- Validates data types
- Escapes special characters
- Uses ObjectId validation

**Q: What about XSS attacks?**
A:
- Input validation with Zod
- React automatically escapes content
- Sanitize user-generated content (reviews, comments)

### Performance
**Q: How do you handle large datasets?**
A:
- Pagination on all list endpoints
- Database indexes for fast queries
- Use `.lean()` for read-only queries
- Limit fields with `.select()`
- Caching for frequently accessed data

**Q: How do you optimize MongoDB queries?**
A:
- Compound indexes for common query patterns
- Use aggregation pipelines for complex calculations
- Avoid full collection scans
- Use `.lean()` to remove Mongoose overhead

### Features
**Q: How does the library import/export work?**
A:
- **Export**: Queries user's GameEntry documents, converts to CSV/JSON format
- **Import**: Validates CSV/JSON format, checks game IDs, creates/updates GameEntry documents
- Handles conflicts (existing games) and validates data

**Q: How are user stats calculated?**
A:
- Aggregated from GameEntry (gamesPlayed, hoursPlayed)
- Aggregated from Review (reviewsCount, avgRating)
- Counted from Follow model (followersCount, followingCount)
- Can be cached or computed on-demand

**Q: How does the follow system work?**
A:
- Follow model stores `followerId` and `followeeId`
- Activity created when user follows someone
- Feed queries activities from followed users
- Stats updated when follow/unfollow occurs

### Challenges & Solutions
**Q: What was the biggest challenge?**
A: (Be prepared to discuss a real challenge you faced)
- Examples: Rate limiting, database optimization, authentication flow, etc.

**Q: How did you handle RAWG API rate limits?**
A:
- Implemented retry logic with 2-second delay
- Cached responses (optional Redis)
- User-friendly error messages
- Server-side only to protect API key

**Q: What would you improve?**
A: (Have 2-3 improvements ready)
- Examples: Real-time notifications with WebSockets, Redis caching, better error handling, etc.

---

## Quick Reference

### Key Files
- `lib/auth.ts` - Authentication utilities
- `lib/mongodb.ts` - Database connection
- `lib/rawg.ts` - RAWG API wrapper
- `lib/middleware.ts` - Authentication middleware
- `models/*.ts` - Database models
- `app/api/**/route.ts` - API endpoints

### Environment Variables
```env
MONGODB_URI=mongodb+srv://...
JWT_SECRET=your-secret-key
RAWG_API_KEY=your-rawg-key
```

### Database Collections
- `users`
- `gameentries`
- `reviews`
- `comments`
- `lists`
- `activities`
- `notifications`
- `follows`

---

## Tips for Viva

1. **Know Your Code**: Be able to explain any part of your codebase
2. **Architecture Diagram**: Be ready to draw a system architecture
3. **Database Schema**: Understand relationships between models
4. **API Endpoints**: Know the main endpoints and their purposes
5. **Security**: Understand authentication and security measures
6. **Performance**: Know optimization strategies used
7. **Challenges**: Be ready to discuss problems and solutions
8. **Future Improvements**: Have ideas for enhancements

Good luck with your viva! 🎮

