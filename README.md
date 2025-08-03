# Aura AI - Meta Ads Analytics Platform

A sophisticated Meta ads data platform that transforms complex advertising data into actionable insights through advanced analytics and AI-driven optimization.

## 🚀 Features

### Core Capabilities
- **OAuth Authentication**: Secure integration with Meta Business API
- **Comprehensive Data Sync**: ETL pipeline for campaigns, ad sets, ads, and creatives
- **AI-Powered Copilot**: Natural language queries with intelligent insights
- **Real-Time Data Access**: 36 Meta API tools integrated via Mastra framework
- **Creative Analysis**: Automated analysis using Google Gemini AI
- **Performance Analytics**: Advanced metrics and conversion attribution

### AI Copilot Features
- Natural language query processing
- Intelligent data source selection (database vs Meta API)
- Contextual clarification questions
- Actionable recommendations
- Real-time performance insights

### Meta API Integration
**36 tools across 13 categories:**
- Account Management (2 tools)
- Campaign Management (4 tools)
- Ad Set Management (4 tools)
- Ad Management (5 tools)
- Insights & Analytics (1 tool)
- Targeting Options (6 tools)
- Creative Management (5 tools)
- Authentication (1 tool)
- Budget Management (1 tool)
- Ads Library (1 tool)
- Duplication (3 tools)
- Reports (1 tool)
- Deep Research (2 tools)

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Express.js, Node.js, TypeScript
- **Database**: PostgreSQL (Neon), Drizzle ORM
- **AI/ML**: OpenAI GPT-4, Google Gemini AI, Mastra framework
- **Authentication**: Replit Auth, OAuth 2.0
- **Build Tools**: Vite, esbuild

## 📋 Prerequisites

- Node.js 20+
- PostgreSQL database
- Meta App ID and Secret
- OpenAI API key
- Google Gemini API key

## 🔧 Installation

1. Clone the repository:
```bash
git clone https://github.com/Naveengarhwal1/meta-ads.git
cd meta-ads
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
# Create .env file with:
DATABASE_URL=your_postgres_url
OPENAI_API_KEY=your_openai_key
GEMINI_API_KEY=your_gemini_key
META_APP_ID=your_meta_app_id
META_APP_SECRET=your_meta_app_secret
```

4. Run database migrations:
```bash
npm run db:push
```

5. Start the development server:
```bash
npm run dev
```

## 📚 Project Structure

```
├── client/               # React frontend
│   ├── src/
│   │   ├── components/   # UI components
│   │   ├── pages/        # Page components
│   │   └── lib/          # Utilities
├── server/               # Express backend
│   ├── services/         # Business logic
│   │   ├── mastra/       # AI agents & Meta API tools
│   │   ├── copilot/      # Copilot service
│   │   └── meta/         # Meta integration
│   └── routes.ts         # API endpoints
├── shared/               # Shared types and schemas
│   └── schema.ts         # Database schema
├── meta-ads-mcp/         # Meta Ads MCP tools
└── attached_assets/      # Image assets
```

## 🚦 API Endpoints

### Authentication
- `GET /api/auth/login` - Initiate login
- `GET /api/auth/user` - Get current user
- `POST /api/auth/logout` - Logout user

### Meta Integration
- `GET /api/meta/connect` - Connect Meta account
- `GET /api/meta/ad-accounts` - List ad accounts
- `POST /api/meta/sync/:accountId` - Sync account data

### Copilot
- `POST /api/copilot/ask` - Submit query
- `GET /api/copilot/suggestions/:accountId` - Get suggestions

### Insights
- `GET /api/insights/:type` - Get various insight types
- `GET /api/insights/filters/:type` - Get filter options

## 🤖 Using the AI Copilot

The copilot responds to natural language queries:

**Database queries:**
- "What are my top performing campaigns?"
- "Show me conversion trends this month"
- "Which audiences convert best?"

**Real-time Meta API queries:**
- "Show me current campaign performance"
- "Find fitness-related targeting options"
- "What ads are my competitors running?"
- "Create a detailed performance report"

## 🔐 Security

- OAuth 2.0 for Meta authentication
- Secure token storage
- Environment-based configuration
- Rate limiting on API endpoints

## 📈 Performance Metrics

The platform tracks and analyzes:
- Impressions, clicks, conversions
- CTR, CPC, CPM, ROAS
- Demographic breakdowns
- Creative performance
- Audience insights

## 🛡️ Error Handling

- Graceful API error handling
- Automatic retry logic
- User-friendly error messages
- Fallback to database when API fails

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is proprietary software. All rights reserved.

## 🙏 Acknowledgments

- Built with Replit
- Powered by Meta Business API
- AI capabilities via OpenAI and Google Gemini
- UI components from shadcn/ui