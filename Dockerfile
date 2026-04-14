# 基础镜像 (使用 Ubuntu 22.04)
FROM ubuntu:22.04

# 设置环境变量，防止 apt-get 交互式提问
ENV DEBIAN_FRONTEND=noninteractive

# 设置工作目录
WORKDIR /app

# 将宿主机当前目录下的所有文件复制到容器的 /app 目录下
COPY . .

# 安装必要环境 (curl, nodejs, npm 等)
RUN apt-get update && apt-get install -y \
    curl \
    git \
    && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y nodejs \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# 安装项目依赖
RUN npm install

# 暴露端口 (Vite 默认地址为 5173)
EXPOSE 5173

# 启动命令
# 使用 --host 0.0.0.0 确保在容器虚拟环境中网络能被宿主机访问
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
