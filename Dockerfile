FROM node:22-alpine

LABEL maintainer="EV Charging Optimizer"
LABEL description="EV Charging Best Price API, AI PDF Agent (Ollama), Official Station Map & Offline PWA for Raspberry Pi (ARM64/AMD64)"

WORKDIR /app

# Copy package files
COPY package.json ./

# Copy application source, static PWA, and initial seed data
COPY src ./src
COPY public ./public
COPY data ./data

# Create directory for runtime PDF uploads and persistent database
RUN mkdir -p /app/data /app/uploads /app/tmp

ENV NODE_ENV=production
ENV PORT=3003
ENV OLLAMA_BASE_URL=http://host.docker.internal:11434
ENV OLLAMA_MODEL=llama3.2

EXPOSE 3003

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://127.0.0.1:3003/api/health || exit 1

CMD ["node", "src/server.js"]
