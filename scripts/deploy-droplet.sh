set -e

echo "Installing dependencies..."
pnpm install --frozen-lockfile

echo "Generating Prisma client..."
pnpm prisma generate

echo "Running migrations..."
pnpm prisma migrate deploy

echo "Building app..."
pnpm build

echo "Restarting app with PM2..."

if pm2 describe backend > /dev/null; then
  pm2 restart backend
else
  pm2 start dist/src/main.js --name backend
fi

pm2 save

echo "Deployment complete"