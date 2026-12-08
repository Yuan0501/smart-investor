# ===== 阶段 1：deps —— 安装全部依赖（构建要用 TypeScript、Tailwind） =====
FROM node:22-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ===== 阶段 2：builder —— 编译出生产版本（生成 .next/standalone 和 .next/static） =====
FROM node:22-slim AS builder
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# ===== 阶段 3：runner —— 最终镜像，只放运行需要的文件 =====
FROM node:22-slim AS runner

# 生产模式；关闭统计；监听 0.0.0.0:3000
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

WORKDIR /app

# 从 builder 只复制成品，文件归属改成普通用户 node
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public

# 之后的命令和容器运行都用 node 用户（node 镜像自带，uid 1000），不用 root
USER node

EXPOSE 3000

# 直接用 node 启动，不经过 npm：node 是 PID 1，能收到停止信号
CMD ["node", "server.js"]
