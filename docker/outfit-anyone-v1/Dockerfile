# OutfitAnyone V1 Docker Container
# Base image with CUDA support
FROM nvidia/cuda:11.8-devel-ubuntu20.04

# Set environment variables
ENV DEBIAN_FRONTEND=noninteractive
ENV PYTHONUNBUFFERED=1
ENV CUDA_VISIBLE_DEVICES=0

# Install system dependencies
RUN apt-get update && apt-get install -y \
    python3.8 \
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

# Install PyTorch with CUDA support
RUN pip3 install torch==1.13.1+cu117 torchvision==0.14.1+cu117 torchaudio==0.13.1 \
    --extra-index-url https://download.pytorch.org/whl/cu117

# Install additional ML dependencies
RUN pip3 install \
    diffusers==0.21.4 \
    transformers==4.24.0 \
    accelerate==0.23.0 \
    xformers==0.0.22 \
    controlnet-aux==0.0.7 \
    opencv-python-headless==4.8.1.78 \
    Pillow==9.5.0 \
    numpy==1.24.3 \
    scipy==1.10.1 \
    scikit-image==0.21.0 \
    matplotlib==3.7.2 \
    einops==0.7.0 \
    omegaconf==2.3.0 \
    safetensors==0.4.0 \
    huggingface-hub==0.17.3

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
EXPOSE 8000 8001

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=120s --retries=3 \
    CMD curl -f http://localhost:8001/health || exit 1

# Environment variables for the application
ENV MODEL_PATH=/app/models/outfit_anyone_v1.pth
ENV API_PORT=8000
ENV HEALTH_PORT=8001
ENV WORKERS=2
ENV BATCH_SIZE=1
ENV ENABLE_SAFETY_FILTER=true
ENV LOG_LEVEL=INFO
ENV CACHE_DIR=/app/cache
ENV TEMP_DIR=/app/temp
ENV OUTPUT_DIR=/app/output

# Start command
CMD ["python3", "src/api_server.py"]