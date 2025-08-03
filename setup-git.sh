#!/bin/bash

echo "🚀 Setting up Git remote repository..."

# Remove any git locks if they exist
if [ -f .git/config.lock ]; then
    echo "Removing config lock..."
    rm -f .git/config.lock
fi

if [ -f .git/index.lock ]; then
    echo "Removing index lock..."
    rm -f .git/index.lock
fi

# Check if remote already exists
if git remote | grep -q "origin"; then
    echo "Origin remote already exists. Updating URL..."
    git remote set-url origin https://github.com/Naveengarhwal1/meta-ads.git
else
    echo "Adding origin remote..."
    git remote add origin https://github.com/Naveengarhwal1/meta-ads.git
fi

# Verify remote was added
echo "Verifying remote..."
git remote -v

# Check git status
echo "Current git status:"
git status

echo ""
echo "✅ Git remote setup complete!"
echo ""
echo "Next steps:"
echo "1. Stage all files: git add ."
echo "2. Commit: git commit -m \"Initial commit: Aura AI - Meta Ads Analytics Platform\""
echo "3. Push: git push -u origin main"
echo ""
echo "If you encounter branch naming issues, try:"
echo "git branch -M main"
echo "git push -u origin main"