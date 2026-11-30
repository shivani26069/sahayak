FROM node:22-alpine
WORKDIR /app
# No npm dependencies: the server uses only Node built-ins.
COPY package.json server.js ./
COPY public ./public
ENV PORT=3000
EXPOSE 3000
CMD ["node", "server.js"]
