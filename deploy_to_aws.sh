#!/bin/bash
set -e

# =========================
# CONFIGURATION
# =========================
SERVER_IP="3.6.188.178"
SSH_KEY="~/.ssh/aws_lightsail.pem"

REMOTE_USER="ubuntu"
REMOTE_HOME="/home/ubuntu"

ARTIFACT_NAME="stitchperfect-admin-build.tar.gz"

STAGING_DIR="$REMOTE_HOME/stitchperfect-admin-new"
LIVE_DIR="/var/www/stitchperfect-admin"
OLD_DIR="/var/www/stitchperfect-admin-old"

echo "🚀 Deploying StitchPerfect Admin to AWS Lightsail..."
echo "----------------------------------------"

# =========================
# CLEAN & BUILD LOCALLY
# =========================
echo "🧹 Cleaning previous build..."
rm -rf dist $ARTIFACT_NAME

echo "🏗 Building with .env.production..."
npm run build
echo "✅ Build completed"

# =========================
# PACKAGE ARTIFACT
# =========================
echo "📦 Packaging dist/..."
tar --no-xattrs --no-mac-metadata -czf $ARTIFACT_NAME dist
echo "✅ Artifact: $ARTIFACT_NAME"

# =========================
# UPLOAD
# =========================
echo "📤 Uploading to server..."
scp -i $SSH_KEY $ARTIFACT_NAME $REMOTE_USER@$SERVER_IP:$REMOTE_HOME/
echo "✅ Upload done"

# =========================
# REMOTE DEPLOY
# =========================
echo "🔄 Deploying on server..."

ssh -i $SSH_KEY $REMOTE_USER@$SERVER_IP << EOF
  set -e

  echo "🧹 Preparing staging directory..."
  rm -rf $STAGING_DIR
  mkdir -p $STAGING_DIR

  echo "📦 Extracting artifact..."
  tar -xzf $REMOTE_HOME/$ARTIFACT_NAME -C $STAGING_DIR

  echo "🧹 Removing old backup..."
  sudo rm -rf $OLD_DIR

  if [ -d "$LIVE_DIR" ]; then
    echo "📦 Backing up current release..."
    sudo mv $LIVE_DIR $OLD_DIR
  fi

  echo "🚀 Promoting new release..."
  sudo mkdir -p /var/www
  sudo rsync -a --delete "$STAGING_DIR/" "$LIVE_DIR/"
  sudo rm -rf "$STAGING_DIR"
  sudo chown -R ubuntu:ubuntu $LIVE_DIR

  echo "🔐 Normalizing permissions (dirs 755, files 644) so nginx can read every asset..."
  sudo find "$LIVE_DIR" -type d -exec chmod 755 {} +
  sudo find "$LIVE_DIR" -type f -exec chmod 644 {} +

  echo "🔄 Reloading nginx..."
  sudo nginx -t && sudo systemctl reload nginx

  echo "✅ Server-side deploy done"
EOF

# =========================
# VERIFY
# =========================
echo "🔍 Verifying..."
sleep 3

HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" https://admin.stitchperfect.in 2>/dev/null || echo "000")

if [ "$HTTP_STATUS" = "200" ] || [ "$HTTP_STATUS" = "301" ] || [ "$HTTP_STATUS" = "302" ]; then
  echo "----------------------------------------"
  echo "✅ Deployed successfully!"
  echo "🌐 https://admin.stitchperfect.in"
  echo "----------------------------------------"
else
  echo "⚠️  HTTP $HTTP_STATUS — nginx config or DNS may need attention"
  echo "   Check: ssh -i $SSH_KEY $REMOTE_USER@$SERVER_IP 'sudo nginx -t'"
  echo "----------------------------------------"
fi
