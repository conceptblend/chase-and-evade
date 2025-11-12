#!/bin/bash

# Start local development server
echo "Starting development server on http://localhost:8000"
echo "Press Ctrl+C to stop the server"
echo ""

# Open browser after a short delay (macOS)
(sleep 1 && open http://localhost:8000) &

# Start Python HTTP server
python3 -m http.server 8000
