FROM node:22-alpine

WORKDIR /usr/src/app

# Спочатку лише список залежностей — шар кешується, поки package.json не змінився
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Директорія для фото належить користувачу node, щоб том успадкував ці права
RUN mkdir -p /usr/src/app/photos && chown node:node /usr/src/app/photos
USER node

CMD ["npm", "start"]
