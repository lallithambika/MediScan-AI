#!/bin/bash

# MediScan Hybrid OCR - Quick Start Guide
# This script helps you start the hybrid OCR backend

set -e

echo "🚀 MediScan Hybrid OCR Backend - Starting..."
echo ""

# Check Python
if ! command -v python &> /dev/null; then
    echo "❌ Python not found. Please install Python 3.8+"
    exit 1
fi

python_version=$(python --version)
echo "✓ $python_version"
echo ""

# Check if in backend directory
if [ ! -f "main.py" ]; then
    echo "❌ Please run this script from the backend directory"
    echo "   cd backend && ./start.sh"
    exit 1
fi

# Create .env if missing
if [ ! -f ".env" ]; then
    echo "⚠️  .env not found. Creating from template..."
    if [ -f ".env.example" ]; then
        cp .env.example .env
        echo "✓ Created .env (please edit with your credentials)"
    else
        echo "❌ .env.example not found"
        exit 1
    fi
fi

# Install requirements
echo "📦 Installing dependencies..."
if python -m pip install -q -r requirements.txt 2>/dev/null; then
    echo "✓ Dependencies installed"
else
    echo "⚠️  Some dependencies may need manual installation"
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "🌐 Starting FastAPI server..."
echo "   Backend: http://localhost:8000"
echo "   Health: http://localhost:8000/health"
echo "   Docs: http://localhost:8000/docs"
echo ""
echo "Press Ctrl+C to stop"
echo ""

# Start the server
python -m uvicorn main:app --reload --port 8000
