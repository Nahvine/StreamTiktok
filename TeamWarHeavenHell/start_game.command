#!/bin/bash
cd "$(dirname "$0")"

echo "=========================================================="
echo "    TEAM WAR: HEAVEN VS HELL (TIKTOK LIVE INTERACTIVE)"
echo "    Clone of @z.pk.yan Stream"
echo "=========================================================="
echo ""
echo "Starting local game server on port 8881..."
(sleep 1.2 && open "http://localhost:8881") &
node server.js
