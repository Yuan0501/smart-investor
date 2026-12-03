# 1. 基础镜像：官方 Node 22 精简版，和本地的 Node 22 一致
FROM node:22-slim

# 2. 关闭 Next.js 的匿名使用统计
ENV NEXT_TELEMETRY_DISABLED=1

# 3. 容器里的工作目录
WORKDIR /app

# 4. 先只拷贝依赖清单并安装（利用构建缓存）
COPY package.json package-lock.json ./
RUN npm ci && npm cache clean --force

# 5. 再拷贝源代码，构建生产版本
COPY . .
RUN npm run build

# 6. 说明这个容器的服务监听 3000 端口
EXPOSE 3000

# 7. 启动容器时：运行构建好的生产服务器
CMD ["npm", "start"]
