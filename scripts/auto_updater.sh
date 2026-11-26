#!/bin/bash

# Configuration
# Path to the machinelist directory (adjust if needed on the Pi)
APP_DIR="/home/pi/machineList"
# Log file to record update history
LOG_FILE="/home/pi/machineList/auto_updater.log"

# Function to log messages with timestamps
log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a "$LOG_FILE"
}

log "Starting auto-updater check..."

# Ensure the directory exists
if [ ! -d "$APP_DIR" ]; then
    log "Error: Directory $APP_DIR does not exist."
    exit 1
fi

cd "$APP_DIR" || exit 1

# Fetch the latest remote changes without merging
git fetch origin main

# Check if the local branch is behind the remote branch
LOCAL=$(git rev-parse HEAD)
REMOTE=$(git rev-parse @{u})

if [ "$LOCAL" = "$REMOTE" ]; then
    log "Up to date. No updates required."
else
    log "Updates found! Pulling new code..."
    
    # Reset any accidental local changes and pull the new code
    git reset --hard HEAD
    git pull origin main
    
    log "Code updated. Rebuilding Docker containers..."
    
    # Rebuild and restart the containers in the background without using cache for frontend changes
    docker compose build --no-cache machinelist-app
    docker compose up -d
    
    log "Update complete! Containers restarted successfully."
    
    # Optional: Prune unused docker images to prevent the Pi's SD card from filling up over time
    docker image prune -f
    log "Cleaned up old Docker images."
fi
