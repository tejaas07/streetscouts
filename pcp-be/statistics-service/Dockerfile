FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3006

# Stateless service: computes statistics on the fly from the BookingService.
CMD ["node", "src/server.js"]
