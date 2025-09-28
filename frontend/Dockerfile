FROM node:20-alpine AS builder

WORKDIR /app

# Устанавливаем зависимости
COPY package.json pnpm-lock.yaml* ./
RUN npm install -g pnpm && pnpm install

# Копируем весь проект и билдим
COPY . .
RUN pnpm build

# 🔥 Теперь создаём production-образ
FROM node:20-alpine AS runner

WORKDIR /app

COPY --from=builder /app ./
# 🔧 Установить pnpm во втором этапе
RUN npm install -g pnpm
# ✅ Установка только production-зависимостей
RUN pnpm install --prod

EXPOSE 3000

CMD ["pnpm", "start"]
