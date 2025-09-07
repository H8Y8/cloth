# OutfitAnyone V2 Docker Container
# Base image with newer CUDA support
FROM nvidia/cuda:12.1-devel-ubuntu22.04

# Set environment variables
ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONUNBUFFERED=1
ENV CUDA_VISIBLE_DEVICES=0

# Install system dependencies
RUN apt-get update && apt-get install -y \
    python3.10 \
    python3-pip \
    python3-dev \
    git \
    wget \
    curl \
    libgl1-mesa-glx \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    libgoogle-perftools4 \
    libtcmalloc-minimal4 \
    && rm -rf /var/lib/apt/lists/*

# Create app directory
WORKDIR /app

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip3 install --no-cache-dir -r requirements.txt

# Install PyTorch with CUDA 12.1 support
RUN pip3 install torch==2.1.0+cu121 torchvision==0.16.0+cu121 torchaudio==2.1.0 \
    --extra-index-url https://download.pytorch.org/whl/cu121

# Install latest ML dependencies for V2
RUN pip3 install \
    diffusers==0.24.0 \
    transformers==4.35.2 \
    accelerate==0.25.0 \
    xformers==0.0.23 \
    controlnet-aux==0.0.8 \
    opencv-python-headless==4.8.1.78 \
    Pillow==10.1.0 \
    numpy==1.25.2 \
    scipy==1.11.4 \
    scikit-image==0.22.0 \
    matplotlib==3.8.2 \
    einops==0.7.0 \
    omegaconf==2.3.0 \
    safetensors==0.4.1 \
    huggingface-hub==0.19.4 \
    optimum==1.15.0

# Copy application code
COPY src/ ./src/
COPY models/ ./models/
COPY config/ ./config/
COPY scripts/ ./scripts/

# Create necessary directories
RUN mkdir -p /app/temp /app/cache /app/logs /app/output

# Set permissions
RUN chmod +x ./scripts/*.sh

# Expose ports
EXPOSE 8002 8003

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=180s --retries=3 \
    CMD curl -f http://localhost:8003/health || exit 1

# Environment variables for V2
ENV MODEL_PATH=/app/models/outfit_anyone_v2.pth
ENV API_PORT=8002
ENV HEALTH_PORT=8003
ENV WORKERS=4
ENV BATCH_SIZE=2
ENV ENABLE_SAFETY_FILTER=true
ENV ENABLE_FACE_PRESERVATION=true
ENV LOG_LEVEL=INFO
ENV CACHE_DIR=/app/cache
ENV TEMP_DIR=/app/temp
ENV OUTPUT_DIR=/app/output

# V2 specific optimizations
ENV PYTORCH_CUDA_ALLOC_CONF=max_split_size_mb:512
ENV CUDA_LAUNCH_BLOCKING=0
ENV TORCH_USE_CUDA_DSA=1

# Start command
CMD ["python3", "src/api_server.py"]