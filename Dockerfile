FROM alpine:latest

WORKDIR /app

RUN apk add --no-cache nodejs npm

COPY package*.json ./
RUN npm install --production

COPY server.js ./

EXPOSE 3002

CMD ["npm", "start"]
