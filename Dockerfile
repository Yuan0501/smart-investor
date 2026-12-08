# 1. 基础镜像：官方 Python 3.12 精简版，和本地 .venv 的版本一致
FROM python:3.12-slim

# 2. Python 运行设置：不生成 .pyc 缓存；日志立即输出
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# 3. 容器里的工作目录，后面的命令都在这里执行
WORKDIR /app

# 4. 新增：建一个普通用户 app，用来运行后端（带家目录：yfinance 要往 ~/.cache 写缓存）
RUN useradd --create-home app

# 5. 先只拷贝依赖清单并安装（利用构建缓存）
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# 6. 再拷贝运行需要的代码和配置
COPY alembic.ini .
COPY api ./api

# 7. 说明这个容器的服务监听 8000 端口
EXPOSE 8000

# 8. 新增：之后容器以 app 用户运行，不用 root
USER app

# 9. 启动容器时：先把数据库表结构更新到最新，再启动后端
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn api.app.main:app --host 0.0.0.0 --port 8000"]
