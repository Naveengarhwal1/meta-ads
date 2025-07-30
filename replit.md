# Meta Ads Copilot

## Overview

Meta Ads Copilot is a full-stack web application designed to provide AI-powered analytics and insights for Meta (Facebook) advertising campaigns. The application helps marketers analyze their ad performance, get creative recommendations, and optimize their advertising strategies through intelligent data analysis.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Overall Architecture
The application follows a modern full-stack architecture with clear separation between frontend, backend, and shared components:

- **Frontend**: React-based SPA using Vite for development and building
- **Backend**: Express.js server with TypeScript
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: Replit Auth integration with session management
- **External Integration**: Meta Business API for ad data synchronization
- **AI Processing**: OpenAI integration via Mastra framework for insights generation

### Technology Stack
- **Frontend**: React 18, TypeScript, Tailwind CSS, shadcn/ui components
- **Backend**: Express.js, TypeScript, Node.js
- **Database**: PostgreSQL with Drizzle ORM, Neon Database
- **Authentication**: Replit Auth with OpenID Connect
- **AI/ML**: OpenAI GPT-4, Mastra framework
- **Build Tools**: Vite, esbuild
- **UI Framework**: Radix UI primitives with Tailwind CSS

## Key Components

### Frontend Architecture
- **Component Structure**: Uses shadcn/ui design system with custom components
- **State Management**: TanStack Query for server state, React hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **Styling**: Tailwind CSS with CSS variables for theming
- **Build System**: Vite with custom configuration for development and production

### Backend Services

#### Authentication Service (`replitAuth.ts`)
- Implements Replit Auth using OpenID Connect
- Manages user sessions with PostgreSQL session store
- Handles OAuth flows and token management
- Provides middleware for protected routes

#### Meta Integration Service (`metaAuth.ts`)
- Manages OAuth flow with Meta Business API
- Handles access token lifecycle and refresh
- Stores business account credentials securely
- Provides validation for Meta API connections

#### ETL Pipeline (`etlPipeline.ts`)
- Orchestrates data synchronization from Meta APIs
- Handles campaign, ad set, ad, and creative data extraction
- Manages incremental updates and full syncs
- Provides job status tracking and error handling

#### AI Insights Service (`mastraAgent.ts`)
- Integrates with OpenAI via Mastra framework
- Provides specialized agents for different analysis types:
  - Analytics Agent: Performance trend analysis
  - Creative Agent: Creative performance evaluation
  - Performance Agent: ROI optimization recommendations
- Generates actionable insights with confidence scoring

#### MCP Client (`mcpClient.ts`)
- Interfaces with Meta Campaign Platform APIs
- Handles data retrieval for campaigns, ad sets, ads, and insights
- Manages API rate limiting and error handling
- Provides typed interfaces for Meta API responses

### Database Schema

#### Core Tables
- **users**: User profiles and authentication data
- **sessions**: Session storage for authentication
- **metaBusinessAccounts**: Connected Meta business accounts
- **metaAdAccounts**: Individual ad accounts within businesses

#### Campaign Data Tables
- **campaigns**: Campaign-level data and metadata
- **adSets**: Ad set configurations and targeting
- **ads**: Individual ad creative associations
- **creatives**: Creative assets and metadata
- **adInsights**: Performance metrics and analytics data
- **adActions**: User action data (clicks, conversions, etc.)

#### AI and Jobs Tables
- **aiInsights**: Generated AI insights and recommendations
- **syncJobs**: Data synchronization job tracking

## Data Flow

### Authentication Flow
1. User initiates login through Replit Auth
2. OpenID Connect handles authentication with Replit
3. Session established with PostgreSQL backing
4. User profile stored/updated in database

### Meta Integration Flow
1. User requests Meta account connection
2. OAuth flow initiated with Meta Business API
3. Access tokens stored securely
4. Business and ad accounts discovered and stored
5. Data sync jobs can be initiated

### Data Synchronization Flow
1. User triggers sync for specific ad account
2. ETL pipeline creates sync job record
3. MCP client fetches data from Meta APIs
4. Data normalized and stored in PostgreSQL
5. AI agents analyze new data for insights
6. Job status updated throughout process

### AI Insights Generation
1. Performance data triggers analysis
2. Mastra agents process data with specialized prompts
3. OpenAI generates insights with confidence scores
4. Insights stored and surfaced in UI
5. Users can bookmark and share insights

## External Dependencies

### Required Services
- **Neon Database**: PostgreSQL hosting for production
- **Meta Business API**: Campaign data source
- **OpenAI API**: AI insights generation
- **Replit Auth**: User authentication service

### Environment Variables
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Session encryption key
- `META_APP_ID`/`META_APP_SECRET`: Meta OAuth credentials
- `OPENAI_API_KEY`: OpenAI API access
- `REPLIT_DOMAINS`: Allowed domains for OAuth redirects

### Optional Dependencies
- **MCP (Meta Campaign Platform)**: Enhanced API access
- **Redis**: Can replace in-memory session storage for scale

## Deployment Strategy

### Development Environment
- Vite dev server for frontend with HMR
- Express server with TypeScript compilation
- Database migrations via Drizzle Kit
- Environment-specific configuration

### Production Build Process
1. Frontend built with Vite to static assets
2. Backend compiled with esbuild to single file
3. Database schema pushed via Drizzle migrations
4. Environment variables configured for production services

### Infrastructure Requirements
- Node.js runtime environment
- PostgreSQL database instance
- HTTPS endpoint for OAuth callbacks
- Environment variable management
- Static asset serving capability

The application is designed to scale horizontally with stateless backend services and externalized session storage. The ETL pipeline can handle multiple concurrent sync jobs, and the AI insights generation can be batched for efficiency.

## Recent Changes (Jan 30, 2025)

### Meta Graph API Integration Complete ✅
- **Replaced MCP Server Dependency**: Moved from complex Python MCP server to direct Meta Graph API integration
- **Created MetaGraphAPI Service**: Implemented `server/services/metaGraphApi.ts` based on proven meta-ads-mcp patterns
- **Field Mappings**: Used exact field selections from meta-ads-mcp for campaigns, ad sets, ads, creatives, and insights
- **Error Handling**: Implemented proper GraphAPI error handling with auth token invalidation
- **ETL Pipeline Updated**: All sync methods now use metaGraphAPI service instead of MCP client
- **API Patterns**: Following meta-ads-mcp proven request patterns and response handling

### Architecture Improvements
- **Direct API Calls**: More reliable than MCP server with complex Python dependencies
- **Tested Field Selection**: Using exact fields that work in production meta-ads-mcp implementation
- **Better Error Handling**: Auth error detection (codes 190, 102, 4) with proper token management
- **Performance**: Removed dependency on external Python MCP server startup
- **Consistency**: Using v21.0 Meta Graph API version throughout the application

### Current Status
- ✅ Authentication system working (Replit Auth integrated)
- ✅ Meta OAuth integration fully working with valid credentials  
- ✅ Meta Graph API service implemented with proven patterns
- ✅ ETL pipeline updated to use direct API calls
- ✅ Database connectivity and schema established
- ✅ Core application structure completed and running
- ⚠️ OpenAI API key configured but AI insights generation needs testing
- ✅ **Meta API Integration**: Ready for data sync testing with valid access tokens

### Technical Implementation
The system now uses:
- **Meta Graph API v21.0** for all data fetching
- **Proven Field Selections** from meta-ads-mcp testing
- **Direct HTTP Requests** via axios with proper error handling
- **Batch Processing** for insights to respect API rate limits
- **Comprehensive Error Logging** for debugging and monitoring

Ready for full data synchronization testing with Meta advertising accounts.