# ---- Student Management API — production image ----
FROM node:20-alpine

# Run as the non-root "node" user that ships with the base image
USER node

WORKDIR /app

# Install production dependencies first (cached while source changes)
COPY --chown=node:node package*.json ./
RUN npm ci --omit=dev || npm install --omit=dev

# Then copy the source
COPY --chown=node:node . .

ENV NODE_ENV=production
EXPOSE 5000

CMD ["node", "server.js"]
