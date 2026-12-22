FROM node:20-alpine AS builder

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ENV NUXT_PUBLIC_API_BASE_URL=""
ENV NUXT_PUBLIC_EXECUTION_WS_URL=""
ENV NODE_ENV=production
RUN npm run generate

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/.output/public /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
