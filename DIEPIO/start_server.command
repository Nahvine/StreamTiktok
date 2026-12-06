#!/bin/bash

# Chuyển vào thư mục chứa script (thư mục dự án)
cd "$(dirname "$0")"

# Load PATH để nhận node/npm trên macOS
export PATH="/usr/local/bin:/opt/homebrew/bin:$HOME/.nvm/versions/node/$(ls $HOME/.nvm/versions/node 2>/dev/null | tail -n 1)/bin:$PATH"

echo "=================================================="
echo "    🚀 KHỞI ĐỘNG TIKTOK STREAM SERVER (MAC)     "
echo "=================================================="

# Kiểm tra Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Không tìm thấy Node.js trên máy của bạn!"
    echo "👉 Vui lòng cài đặt Node.js từ: https://nodejs.org"
    read -p "Nhấn Enter để thoát..."
    exit 1
fi

echo "📦 Đang kiểm tra dependencies..."
if [ ! -d "node_modules" ]; then
    echo "⏳ Đang cài đặt thư viện cần thiết (npm install)..."
    npm install
fi

echo "🌐 Đang mở giao diện game trên trình duyệt..."
(sleep 1.5 && open "http://localhost:8879") &

echo "✨ Server đang chạy tại:"
echo "   - Web Game:   http://localhost:8879"
echo "   - WebSocket:  ws://localhost:8878"
echo "--------------------------------------------------"
echo "💡 Để dừng server, nhấn tổ hợp phím Ctrl + C."
echo "=================================================="

node bridge.js
