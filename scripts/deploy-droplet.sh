#!/bin/bash
set -e

echo "This script is now only used for manual/emergency deploys."
echo "Normal deploys go through GitHub Actions which ships pre-built dist/."
echo ""
echo "For manual emergency deploy, run from the server:"
echo "  cd ~/app && pm2 restart backend"