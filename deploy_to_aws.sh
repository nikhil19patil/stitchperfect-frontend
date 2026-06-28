#!/bin/bash
set -e

# =========================
# CONFIGURATION
# =========================
SERVER_IP="3.6.188.178"
SSH_KEY="~/.ssh/aws_lightsail.pem"

REMOTE_USER="ubuntu"
REMOTE_HOME="/home/ubuntu"

DOMAIN="measurements.stitchperfect.in"
ARTIFACT_NAME="stitchperfect-measurements-build.tar.gz"

STAGING_DIR="$REMOTE_HOME/stitchperfect-measurements-new"
LIVE_DIR="/var/www/stitchperfect-measurements"
OLD_DIR="/var/www/stitchperfect-measurements-old"

echo "🚀 Deploying StitchPerfect Measurements to AWS Lightsail..."
echo "----------------------------------------"

# =========================
# CLEAN & BUILD LOCALLY
# =========================
echo "🧹 Cleaning previous build..."
rm -rf dist $ARTIFACT_NAME

echo "🏗 Building..."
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

  echo "🔄 Reloading nginx..."
  sudo nginx -t && sudo systemctl reload nginx

  echo "✅ Server-side deploy done"
EOF

# =========================
# VERIFY
# =========================
echo "🔍 Verifying..."
sleep 3

HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" https://$DOMAIN 2>/dev/null || echo "000")

if [ "$HTTP_STATUS" = "200" ] || [ "$HTTP_STATUS" = "301" ] || [ "$HTTP_STATUS" = "302" ]; then
  echo "----------------------------------------"
  echo "✅ Deployed successfully!"
  echo "🌐 https://$DOMAIN"
  echo "----------------------------------------"
else
  echo "⚠️  HTTP $HTTP_STATUS — nginx config or DNS may need attention"
  echo "   Check: ssh -i $SSH_KEY $REMOTE_USER@$SERVER_IP 'sudo nginx -t'"
  echo "----------------------------------------"
fi
