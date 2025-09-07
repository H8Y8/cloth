# 行動網頁虛擬試穿 MVP 設計文件

## 概述

本設計文件詳述了行動網頁虛擬試穿 MVP 的技術架構、組件設計和實作策略。採用 Hybrid 架構結合 VTON 引擎與 Nano Banana API，實現高品質、快速的虛擬試穿體驗。

### 核心設計原則
- **Mobile-first**: 優先考慮 iOS Safari 的使用體驗
- **成本效益**: 每次試穿成本控制在 US$0.20 以內
- **品質保證**: 達到指定的視覺真實度和臉部一致性標準
- **安全合規**: 內建水印、內容審核和隱私保護

## 架構設計

### 系統架構圖

```mermaid
graph TB
    subgraph "前端層 (PWA)"
        A[Next.js 14 App Router]
        B[圖片壓縮 & EXIF 處理]
        C[進度追蹤 & UI 狀態管理]
    end
    
    subgraph "API Gateway"
        D[負載均衡 & 限流]
        E[身份驗證 & 授權]
        F[請求路由]
    end
    
    subgraph "核心服務層"
        G[上傳服務]
        H[預處理服務]
        I[VTON 引擎服務]
        J[Nano Banana 整合服務]
        K[後處理服務]
    end
    
    subgraph "AI 處理層"
        L[OutfitAnyone/TryOnDiffusion]
        M[Google Nano Banana API]
        N[SAM2 分割服務]
        O[MediaPipe 姿勢檢測]
    end
    
    subgraph "儲存層"
        P[R2/Supabase Storage]
        Q[Redis 快取 & 佇列]
        R[PostgreSQL 元數據]
    end
    
    subgraph "監控 & 安全"
        S[內容審核服務]
        T[水印服務]
        U[監控 & 日誌]
    end
    
    A --> D
    D --> G
    G --> P
    H --> N
    H --> O
    I --> L
    J --> M
    K --> T
    
    G --> H --> I --> J --> K
    
    Q --> I
    Q --> J
    R --> G
    S --> H
    U --> D
```

### 技術方案決策

#### 雙段式處理架構

**選擇 VTON + Nano Banana 雙段式的原因：**

1. **專業化分工**: VTON 引擎專精於幾何貼合與布料紋理，Nano Banana 專精於臉部一致性和光影融合
2. **成本控制**: 避免使用單一大模型的高昂推理成本
3. **品質保證**: 雙段式處理能更好地控制各階段的品質指標
4. **靈活性**: 可以根據需求調整各段的參數和模型版本

**為何不用單一大模型直出：**
- 成本考量：大模型推理成本通常超過 US$0.50/次，遠超預算
- 控制精度：單一模型難以同時優化幾何貼合、紋理保真和臉部一致性
- 延遲問題：大模型推理時間通常超過 15 秒，不符合 8 秒要求
- 風險分散：雙段式架構提供更好的降級和重試策略

## 組件與介面設計

### 1. 前端組件 (PWA)

#### 技術棧
- **框架**: Next.js 14 App Router + TypeScript
- **樣式**: Tailwind CSS + Headless UI
- **狀態管理**: Zustand + React Query
- **圖片處理**: Canvas API + WASM 壓縮庫

#### 核心組件

```typescript
// 主要組件結構
interface VirtualTryOnApp {
  PhotoUpload: React.FC<PhotoUploadProps>
  ProductSelection: React.FC<ProductSelectionProps>
  ProcessingStatus: React.FC<ProcessingStatusProps>
  ResultViewer: React.FC<ResultViewerProps>
  EditingPanel: React.FC<EditingPanelProps>
}

// 圖片處理配置
interface ImageProcessingConfig {
  maxWidth: 1280
  maxHeight: 1280
  quality: 0.85
  format: 'webp' | 'jpeg'
  exifRotation: boolean
}
```

#### iOS Safari 優化策略

1. **記憶體管理**:
   - 圖片處理使用 Canvas 分塊處理
   - 及時釋放不需要的 ImageData 物件
   - 實作記憶體使用監控和警告

2. **檔案上傳優化**:
   - 支援 `accept="image/*"` 和 `capture="environment"`
   - 實作拖放上傳和剪貼簿貼上
   - 前端壓縮減少上傳時間

### 2. API 服務層

#### 上傳服務 (Upload Service)

```json
{
  "endpoint": "POST /api/upload",
  "input": {
    "fileType": "person_photo | product_image",
    "contentType": "image/jpeg | image/png | image/webp",
    "fileSize": "number (bytes)"
  },
  "output": {
    "uploadUrl": "string (signed URL)",
    "fileId": "string (UUID)",
    "expiresAt": "string (ISO 8601)"
  }
}
```

#### VTON 預處理服務

```json
{
  "endpoint": "POST /api/vton/prepare",
  "input": {
    "personPhotoId": "string",
    "productImageId": "string"
  },
  "output": {
    "personMask": "string (URL)",
    "productMask": "string (URL)",
    "keypoints": "array<{x: number, y: number}>",
    "previewOverlay": "string (URL)",
    "qualityScore": "number (0-1)",
    "suggestions": "array<string>"
  }
}
```

#### VTON 執行服務

```json
{
  "endpoint": "POST /api/vton/run",
  "input": {
    "jobId": "string",
    "personPhotoId": "string",
    "productImageId": "string",
    "personMask": "string",
    "productMask": "string"
  },
  "output": {
    "jobId": "string",
    "intermediateUrl": "string",
    "estimatedTime": "number (seconds)"
  }
}
```

#### Nano Banana 美化服務

```json
{
  "endpoint": "POST /api/nano/beautify",
  "input": {
    "intermediateUrl": "string",
    "personUrl": "string",
    "prompts": [
      "保留同一張臉與髮際線",
      "讓衣領與手臂交界自然並補上陰影",
      "背景保持原樣"
    ],
    "options": {
      "faceConsistency": true,
      "lightingAdjustment": true,
      "backgroundPreservation": true
    }
  },
  "output": {
    "jobId": "string",
    "resultUrls": ["string", "string", "string"],
    "processingTime": "number (seconds)"
  }
}
```

#### 任務狀態追蹤

```json
{
  "endpoint": "GET /api/jobs/:jobId (SSE)",
  "output": {
    "status": "queued | running | beautifying | done | failed",
    "progress": "number (0-100)",
    "currentStep": "string",
    "estimatedTimeRemaining": "number (seconds)",
    "error": "string | null"
  }
}
```

### 3. AI 處理管線

#### VTON 引擎配置

**OutfitAnyone vs TryOnDiffusion 選擇標準:**

| 指標 | OutfitAnyone | TryOnDiffusion |
|------|--------------|----------------|
| 推理速度 | ~6 秒 | ~4 秒 |
| 紋理保真度 | 較高 | 中等 |
| 幾何準確性 | 中等 | 較高 |
| GPU 記憶體需求 | 8GB | 6GB |
| 授權成本 | 開源 | 商業授權 |

**建議選擇**: OutfitAnyone (開源、紋理品質佳)

#### 處理流程詳述

1. **預處理階段** (2-3 秒):
   - 輸入: 1280×1280 人像照片 + 商品圖
   - SAM2 自動分割商品
   - MediaPipe 檢測人體關鍵點
   - 輸出: 遮罩圖 + 關鍵點座標

2. **VTON 處理階段** (4-6 秒):
   - 輸入: 原始照片 + 商品圖 + 遮罩
   - OutfitAnyone 生成試穿結果
   - 輸出: 1024×1024 中間結果圖

3. **Nano Banana 美化階段** (1-2 秒):
   - 輸入: 中間結果 + 原始人像 + 語意提示
   - Gemini 2.5 Flash 進行臉部一致性修正
   - 輸出: 3-4 張最終結果

#### 失敗重試策略

```mermaid
graph TD
    A[開始處理] --> B{預處理成功?}
    B -->|否| C[調整參數重試 1 次]
    C --> D{重試成功?}
    D -->|否| E[返回錯誤建議]
    B -->|是| F[VTON 處理]
    F --> G{VTON 成功?}
    G -->|否| H[降級到簡化模式]
    H --> I[Nano Banana 處理]
    G -->|是| I
    I --> J{美化成功?}
    J -->|否| K[返回 VTON 結果]
    J -->|是| L[返回最終結果]
```

## 資料模型

### 核心資料結構

```typescript
interface User {
  id: string
  deviceId: string
  ipAddress: string
  dailyUsageCount: number
  lastUsedAt: Date
  isBlocked: boolean
}

interface TryOnJob {
  id: string
  userId: string
  status: JobStatus
  personPhotoId: string
  productImageId: string
  intermediateResultUrl?: string
  finalResultUrls: string[]
  processingStartedAt: Date
  processingCompletedAt?: Date
  errorMessage?: string
  qualityMetrics: QualityMetrics
}

interface QualityMetrics {
  lpipsScore: number
  ssimScore: number
  arcfaceSimilarity: number
  processingTimeMs: number
  costUsd: number
}

interface ContentModerationResult {
  isApproved: boolean
  flags: string[]
  confidence: number
  reviewedAt: Date
}
```

### 儲存策略

1. **檔案儲存** (R2/Supabase):
   - 原始上傳檔案: 24 小時 TTL
   - 中間處理結果: 1 小時 TTL
   - 最終結果: 7 天 TTL
   - 簽名 URL: 15 分鐘有效期

2. **快取策略** (Redis):
   - 任務狀態: 1 小時 TTL
   - 使用者限流計數: 24 小時 TTL
   - 預處理結果: 30 分鐘 TTL

3. **元數據** (PostgreSQL):
   - 任務記錄: 永久保存 (用於分析)
   - 使用者統計: 永久保存
   - 審核記錄: 永久保存

## 錯誤處理

### 錯誤碼設計

```json
{
  "errorCodes": {
    "1001": "檔案格式不支援",
    "1002": "檔案大小超過限制",
    "1003": "圖片解析度過低",
    "1004": "未檢測到人體",
    "1005": "姿勢不適合試穿",
    "1006": "光線條件不佳",
    "1007": "商品圖分割失敗",
    "2001": "VTON 處理失敗",
    "2002": "臉部檢測失敗",
    "2003": "美化處理超時",
    "3001": "內容審核未通過",
    "3002": "檢測到未成年人",
    "3003": "檢測到名人臉孔",
    "4001": "使用次數超過限制",
    "4002": "IP 被封鎖",
    "5001": "系統暫時不可用"
  }
}
```

### 降級策略

1. **品質降級**: VTON 失敗時使用簡單的圖片合成
2. **功能降級**: Nano Banana 失敗時直接返回 VTON 結果
3. **效能降級**: 高負載時增加處理時間但保證品質

## 測試策略

### 自動化測試

1. **單元測試**: 各服務組件的功能測試
2. **整合測試**: API 端點的完整流程測試
3. **效能測試**: 負載測試和延遲測試
4. **品質測試**: 使用標準資料集的 LPIPS/SSIM/ArcFace 評估

### 品質評估流程

```bash
# 自動化品質評估腳本
python evaluate_quality.py \
  --test_dataset ./test_data/standard_50_pairs \
  --output_dir ./evaluation_results \
  --metrics lpips,ssim,arcface \
  --threshold_lpips 0.30 \
  --threshold_ssim 0.70 \
  --threshold_arcface 0.45
```

### A/B 測試設計

1. **模型比較**: OutfitAnyone vs TryOnDiffusion
2. **參數調優**: 不同的 Nano Banana 提示詞
3. **UI 優化**: 不同的進度顯示方式

## 安全與合規設計

### 內容審核管線

```mermaid
graph LR
    A[圖片上傳] --> B[基礎格式檢查]
    B --> C[NSFW 檢測]
    C --> D[人臉識別檢查]
    D --> E[年齡估算]
    E --> F{通過審核?}
    F -->|是| G[進入處理佇列]
    F -->|否| H[拒絕處理並記錄]
```

### 水印策略

1. **可見水印**: 在圖片右下角添加半透明 logo
2. **不可見水印**: 使用 SynthID 技術嵌入數位指紋
3. **元數據水印**: 在 EXIF 中記錄生成資訊

### 隱私保護

1. **資料加密**: 所有上傳檔案使用 AES-256 加密
2. **存取控制**: 基於 JWT 的身份驗證
3. **資料清理**: 自動化的檔案過期清理機制
4. **審計日誌**: 完整的操作記錄追蹤

## 效能優化

### 併發處理設計

1. **佇列管理**: Redis Stream 實作任務佇列
2. **負載均衡**: 基於 GPU 使用率的智慧路由
3. **快取策略**: 多層快取減少重複計算
4. **連接池**: 資料庫和 Redis 連接池優化

### 成本優化

1. **GPU 資源**: 使用 Spot Instance 降低成本
2. **儲存優化**: 自動壓縮和分層儲存
3. **API 成本**: Nano Banana 批次處理降低單次成本
4. **頻寬優化**: CDN 和圖片壓縮減少傳輸成本