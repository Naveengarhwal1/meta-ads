# Aura AI

## Overview
Aura AI is a full-stack web application providing AI-powered analytics and insights for Meta (Facebook) advertising campaigns. Its purpose is to help marketers analyze ad performance, receive creative recommendations, and optimize strategies through intelligent data analysis. The project aims to offer comprehensive ads intelligence, including audience insights, creative-audience matching, demographic optimization, lead generation analysis, placement performance, and detailed conversion attribution.

## Recent Changes (August 2, 2025)
- Implemented comprehensive UI refactoring for Meta-Ads Reporting tables
- Added friendly labels, metrics formatting, visual theme tags as pills
- Implemented advanced filtering: date-range, theme multi-select, CTR threshold slider
- Added thumbnail lightbox preview and bulk actions
- Enhanced accessibility with WCAG compliance and semantic markup
- Fixed date range filtering to properly support range selection with dual month view
- Resolved formatting errors for undefined/null values in metrics display
- Implemented 4 new Image AI Insights pages using enhanced table design:
  * Core Message/Benefit Highlighted Analysis
  * Key Visual Elements Analysis
  * Content Structure Analysis
  * Primary Target Audience Appeal Analysis
- All new pages include dynamic filtering, metric selection, and lightbox image preview
- Implemented comprehensive API integrations for all Image AI Insights endpoints:
  * Filter options endpoints for each insight type (visual-theme, core-message, key-elements, content-structure, target-audience)
  * Data retrieval endpoints with full filtering support (by theme/message/elements/structure/audience, campaign, ad set, media type, date range)
  * Performance metrics aggregation from associated ads (impressions, clicks, spend, conversions, CTR, CPC)

## User Preferences
- Preferred communication style: Simple, everyday language.
- UI Theme: Keep the existing light theme (no dark theme implementation needed)

## System Architecture

### Overall Architecture
The application employs a modern full-stack architecture with distinct layers:
- **Frontend**: React-based Single Page Application (SPA) utilizing Vite.
- **Backend**: Express.js server developed with TypeScript.
- **Database**: PostgreSQL managed with Drizzle ORM.
- **Authentication**: Replit Auth integration for user session management.
- **External Integration**: Meta Business API for ad data synchronization.
- **AI Processing**: OpenAI integration via the Mastra framework for generating insights.

### Technology Stack
- **Frontend**: React 18, TypeScript, Tailwind CSS, shadcn/ui.
- **Backend**: Express.js, Node.js.
- **Database**: PostgreSQL (Neon Database), Drizzle ORM.
- **Authentication**: Replit Auth, OpenID Connect.
- **AI/ML**: OpenAI GPT-4, Mastra framework, Google Gemini AI.
- **Build Tools**: Vite, esbuild.
- **UI Framework**: Radix UI primitives.

### Key Components

#### Frontend Architecture
- **Design System**: shadcn/ui with custom components.
- **State Management**: TanStack Query for server state; React hooks for local state.
- **Routing**: Wouter.
- **Styling**: Tailwind CSS with CSS variables.
- **Build System**: Vite.
- **UI/UX Decisions**: Dynamic metrics dashboard with customizable display, ad account selector in header, sidebar navigation for insights, dynamic metric chips, grouping/filtering/sorting capabilities on data tables.

#### Backend Services
- **Authentication Service**: Manages Replit Auth, user sessions, OAuth flows, and token management.
- **Meta Integration Service**: Handles Meta Business API OAuth, access token lifecycle, and secure storage of credentials.
- **ETL Pipeline**: Orchestrates data synchronization from Meta APIs, manages incremental updates, and tracks job status for campaign, ad set, ad, and creative data. It also integrates automatic creative analysis using Google Gemini AI during syncs.
- **AI Insights Service**: Integrates with OpenAI via Mastra, providing specialized agents (Analytics, Creative, Performance) for various analysis types and generating actionable insights.
- **MCP Client**: Interfaces with Meta Campaign Platform APIs for data retrieval, handling rate limiting and errors.

### Database Schema
- **Core Tables**: `users`, `sessions`, `metaBusinessAccounts`, `metaAdAccounts`.
- **Campaign Data Tables**: `campaigns`, `adSets`, `ads`, `creatives`, `adInsights`, `adActions`.
- **AI and Jobs Tables**: `aiInsights`, `syncJobs`.
- **Pixel Event Tracking Tables**: `pixelEvents`, `pixelStats`, `customConversions` for detailed conversion attribution.
- **Expanded Meta Ads Data Types**: Includes tables for Custom Audiences, Saved Audiences, Lead Forms, Business Assets, and Enhanced Insights with Breakdowns.

### Data Flow
- **Authentication**: User logs in via Replit Auth, session established, profile updated.
- **Meta Integration**: User connects Meta account, OAuth flow secures access tokens, business/ad accounts discovered.
- **Data Synchronization**: User-triggered syncs initiate ETL pipeline, which fetches, normalizes, and stores data from Meta APIs. AI agents analyze new data.
- **AI Insights Generation**: Performance data triggers Mastra agents, OpenAI generates insights, which are then stored and displayed. Automatic creative analysis integrated during ETL sync.

## External Dependencies

- **Neon Database**: PostgreSQL hosting.
- **Meta Business API**: Primary source for ad campaign data.
- **OpenAI API**: Used for AI insights generation.
- **Google Gemini AI**: Used for automatic creative analysis.
- **Replit Auth**: User authentication service.