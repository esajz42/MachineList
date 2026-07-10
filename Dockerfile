# Stage 1: Build the React frontend
FROM node:20-alpine AS build-frontend
WORKDIR /app/frontend
# Copy package files
COPY frontend/package.json frontend/package-lock.json* ./
# Install dependencies
RUN npm install
# Copy all frontend files
COPY frontend/ ./
# Build for production
RUN npm run build

# Stage 2: Setup the Express backend
FROM node:20-alpine
WORKDIR /app/backend

# Copy backend package files
COPY backend/package.json backend/package-lock.json* ./
# Install production dependencies
RUN npm install --production

# Copy backend source
COPY backend/ ./

# Copy built frontend from Stage 1 into the backend's public directory
COPY --from=build-frontend /app/frontend/dist ./public

# Ensure uploads directory exists
RUN mkdir -p uploads

# Expose the API/Web port
EXPOSE 3001

# Start the server
CMD ["node", "server.js"]
