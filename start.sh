#!/bin/bash

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${BLUE}🏘️  Amsterdam Apartment Hunter - Quick Start${NC}\n"

# Check Node.js
echo "Checking Node.js installation..."
if ! command -v node &> /dev/null; then
    echo -e "${YELLOW}❌ Node.js not found!${NC}"
    echo "Please install from: https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node -v)
echo -e "${GREEN}✓ Node.js ${NODE_VERSION} found${NC}"

# Check npm
if ! command -v npm &> /dev/null; then
    echo -e "${YELLOW}❌ npm not found!${NC}"
    exit 1
fi

NPM_VERSION=$(npm -v)
echo -e "${GREEN}✓ npm ${NPM_VERSION} found${NC}\n"

# Install dependencies
echo "Installing dependencies..."
if npm install; then
    echo -e "${GREEN}✓ Dependencies installed${NC}\n"
else
    echo -e "${YELLOW}❌ Failed to install dependencies${NC}"
    exit 1
fi

# Create public directory if it doesn't exist
if [ ! -d "public" ]; then
    mkdir public
    echo -e "${GREEN}✓ Created public/ directory${NC}"
fi

# Start server
echo -e "${BLUE}Starting server...${NC}\n"
echo "📍 Dashboard: http://localhost:5000"
echo -e "${YELLOW}Press Ctrl+C to stop${NC}\n"

npm start
