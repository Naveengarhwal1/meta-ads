# Git Remote Repository Setup Instructions

Follow these steps to connect your local project to the GitHub repository:

## 1. Add the remote repository
```bash
git remote add origin https://github.com/Naveengarhwal1/meta-ads.git
```

## 2. Verify the remote was added
```bash
git remote -v
```

## 3. Check current status
```bash
git status
```

## 4. Stage all files for commit
```bash
git add .
```

## 5. Create initial commit
```bash
git commit -m "Initial commit: Aura AI - Meta Ads Analytics Platform with AI Copilot"
```

## 6. Push to GitHub
```bash
git push -u origin main
```

If the branch is named 'master' instead of 'main', use:
```bash
git push -u origin master
```

## If you encounter issues:

### If the remote already exists:
```bash
git remote set-url origin https://github.com/Naveengarhwal1/meta-ads.git
```

### If you need to force push (use with caution):
```bash
git push -u origin main --force
```

### If you need to rename branch from master to main:
```bash
git branch -M main
git push -u origin main
```

## Project Overview
This repository contains Aura AI - a sophisticated Meta ads data platform that transforms complex advertising data into actionable insights through advanced analytics and AI-driven optimization.

### Key Features:
- OAuth authentication with Meta Business API
- Comprehensive data sync from Meta Ads
- AI-powered copilot with natural language queries
- 36 Meta API tools integrated via Mastra framework
- Real-time data access and advanced analytics
- Creative analysis and performance insights