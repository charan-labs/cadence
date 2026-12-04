FROM oven/bun:1

WORKDIR /app

COPY package.json bun.lock* ./
RUN bun install --production

COPY src ./src

ENV NODE_ENV=production
EXPOSE 3001

CMD ["bun", "run", "start"]
