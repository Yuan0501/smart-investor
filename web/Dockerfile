# ===== Stage 1: deps — install all dependencies (the build needs TypeScript and Tailwind) =====
FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ===== Stage 2: builder — produce the production build (.next/standalone and .next/static) =====
FROM node:22-slim AS builder
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# API base URL, baked into the browser code at build time; unset = http://localhost:8000/api
ARG NEXT_PUBLIC_API_BASE_URL
RUN npm run build

# ===== Stage 3: runner — final image with only what is needed at runtime =====
FROM node:22-slim AS runner

# Production mode; telemetry off; listen on 0.0.0.0:3000
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

WORKDIR /app

# Copy only the build output from builder, owned by the unprivileged node user
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public

# Run as the node user (built into the node image, uid 1000) instead of root
USER node

EXPOSE 3000

# Start with node directly, not npm, so node is PID 1 and receives stop signals
CMD ["node", "server.js"]
