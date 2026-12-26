
#!/usr/bin/env bash

# Smart Plant Monitoring System - Startup Script

PROJECT_DIR="$HOME/Documents/Development/smart-plant-monitor"

echo "======================================"
echo " Starting Smart Plant Monitoring System"
echo "======================================"

# 1. Start PostgreSQL
echo "[1/4] Starting PostgreSQL..."
sudo systemctl start postgresql

if ! systemctl is-active --quiet postgresql; then
    echo "ERROR: PostgreSQL failed to start."
    exit 1
fi
echo "PostgreSQL is running."

# 2. Start EMQX
echo "[2/4] Starting EMQX..."

if ! podman container exists emqx; then
    echo "ERROR: EMQX container does not exist."
    exit 1
fi

if ! podman container inspect emqx --format '{{.State.Running}}' | grep -q true; then
    podman start emqx
fi

echo "EMQX is running."

# 3. Start backend
echo "[3/4] Starting Node.js backend..."

cd "$PROJECT_DIR/backend" || exit 1
npm run dev &
BACKEND_PID=$!

# 4. Start frontend
echo "[4/4] Starting React frontend..."

cd "$PROJECT_DIR/frontend" || exit 1
npm run dev -- --host 0.0.0.0 &
FRONTEND_PID=$!

echo ""
echo "======================================"
echo " Smart Plant Monitor Started!"
echo "======================================"
echo " Backend:  http://localhost:5000"
echo " Frontend: http://localhost:5173"
echo " EMQX:     http://localhost:18083"
echo ""
echo "Press Ctrl+C to stop backend and frontend."

# Stop child processes when script exits
cleanup() {
    echo ""
    echo "Stopping application..."
    kill "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null
    wait "$BACKEND_PID" "$FRONTEND_PID" 2>/dev/null
    echo "Application stopped."
}

trap cleanup INT TERM

wait
