#!/bin/bash
set -e

# =========================
# CONFIGURATION
# =========================
SERVER_IP="3.6.188.178"
SSH_KEY="~/.ssh/aws_lightsail.pem"

REMOTE_USER="ubuntu"
REMOTE_HOME="/home/ubuntu"

# App is served at the apex domain; nginx root is /var/www/stitchperfect/dist
# (the old measure.stitchperfect.in subdomain has been discontinued).
# The build artifact contains a top-level dist/, so LIVE_DIR is its PARENT —
# rsync lands the app at $LIVE_DIR/dist, matching the nginx root.
DOMAIN="stitchperfect.in"
ARTIFACT_NAME="stitchperfect-app-build.tar.gz"

STAGING_DIR="$REMOTE_HOME/stitchperfect-app-new"
LIVE_DIR="/var/www/stitchperfect"
OLD_DIR="/var/www/stitchperfect-old"

echo "🚀 Deploying StitchPerfect Measurements to AWS Lightsail..."
echo "----------------------------------------"

# =========================
# CLEAN & BUILD LOCALLY
# =========================
echo "🧹 Cleaning previous build..."
rm -rf dist $ARTIFACT_NAME

echo "🏗 Building..."
npm ci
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

  sudo mkdir -p "$LIVE_DIR"

  sudo rsync -a --delete "$STAGING_DIR/" "$LIVE_DIR/"

  sudo chown -R ubuntu:ubuntu "$LIVE_DIR"

  echo "🔐 Normalizing permissions (dirs 755, files 644) so nginx can read every asset..."
  sudo find "$LIVE_DIR" -type d -exec chmod 755 {} +
  sudo find "$LIVE_DIR" -type f -exec chmod 644 {} +

  rm -rf "$STAGING_DIR"

  echo "🔄 Reloading nginx..."
  sudo nginx -t && sudo systemctl reload nginx

  echo "✅ Server-side deploy done"
EOF

# =========================
# VERIFY
# =========================
echo "🔍 Verifying..."
sleep 2

HTTP_STATUS=$(ssh -i $SSH_KEY $REMOTE_USER@$SERVER_IP \
"curl -k -s -o /dev/null -w '%{http_code}' https://$DOMAIN")

if [[ "$HTTP_STATUS" =~ ^(200|301|302)$ ]]; then
    echo "----------------------------------------"
    echo "✅ Deployed successfully!"
    echo "🌐 https://$DOMAIN"
    echo "----------------------------------------"
else
    echo "----------------------------------------"
    echo "❌ Deployment verification failed!"
    echo "HTTP Status: $HTTP_STATUS"
    echo "----------------------------------------"
fi
