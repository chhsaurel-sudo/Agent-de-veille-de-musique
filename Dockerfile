FROM node:20-alpine
WORKDIR /app

# Dépendances d'abord (cache de build)
COPY package.json ./
RUN npm install --omit=dev

# Code
COPY . .

ENV PORT=8787
EXPOSE 8787

CMD ["node", "server.js"]
