#!/bin/bash

set -e

SERVER="root@206.189.181.154"
APP_DIR="/app"
SSH_KEY="$HOME/.ssh/github_deploy"

echo "Installing dependencies..."
pnpm install

echo "Building application..."
pnpm build

echo "Syncing files..."
rsync -avz --delete \
  -e "ssh -i $SSH_KEY" \
  dist \
  src/prisma \
  package.json \
  pnpm-lock.yaml \
  $SERVER:$APP_DIR

echo "Restarting server..."
ssh -i $SSH_KEY $SERVER << EOF
cd $APP_DIR

pnpm install --prod --frozen-lockfile

pnpm prisma generate

pnpm prisma migrate deploy

pm2 restart backend || pm2 start dist/src/main.js --name backend

pm2 save
EOF

echo "Deployment complete 🚀"