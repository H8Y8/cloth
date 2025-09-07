# 行動網頁虛擬試穿 MVP 實作任務清單 (Nano Banana Only)

## 任務概述

**重要調整**: 本 MVP 專注於使用 Google Nano Banana (Gemini 2.5 Flash Image) API 作為唯一的虛擬試穿引擎。
移除複雜的 VTON 引擎、預處理服務等過度工程化組件，專注於最小可行性產品的快速實現。

**架構特色**:
- ✅ **無資料庫設計** - 不儲存任何用戶資料或圖片
- ✅ **即時處理** - 上傳後立即處理並顯示結果
- ✅ **用戶主控** - 生成結果後立即提供下載，由用戶決定是否保存
- ✅ **隱私友善** - 不收集、不儲存、不追蹤任何個人資料

**簡化流程**: 上傳照片 → Nano Banana 處理 → 顯示結果 + 下載鍵

## 📊 當前實作狀態

**整體進度: ~90% 完成** (架構完善，缺少關鍵整合)

- ✅ **已完成**: 基礎架構、資料模型、API 層、檔案管理、任務隊列、UI 組件
- ⚠️ **部分完成**: 資料庫部署、Nano Banana 整合、前端整合、編輯功能
- ❌ **待完成**: 真實 API 整合、使用者認證、端到端測試

**關鍵瓶頸**:
1. 資料庫遷移尚未部署
2. Nano Banana API 為 Mock 版本，需要真實 Google Gemini 2.5 Flash 整合
3. 缺少基本的使用者驗證系統
4. 需要完整的端到端流程測試

## 實作任務

- [x] 1. 建立專案基礎架構和開發環境
  - 初始化 Next.js 14 專案，配置 TypeScript、Tailwind CSS、ESLint
  - 設定 Docker 開發環境，包含 Redis、PostgreSQL
  - 配置 CI/CD 管線和程式碼品質檢查工具
  - 建立基本的資料夾結構和命名規範
  - _需求: 2.2, 2.3, 2.4_
  - **推薦 Agents**: `devops-automator`, `rapid-prototyper`

- ~~[x] 2. 實作核心資料模型和資料庫層~~ **[已移除 - 無資料庫設計]**
  - ~~設計並建立 PostgreSQL 資料庫 schema~~ **不需要**
  - ~~實作 User、TryOnJob、QualityMetrics 等核心資料模型~~ **不需要**
  - ~~建立資料庫遷移腳本和種子資料~~ **不需要**
  - ~~實作資料存取層 (Repository Pattern)~~ **不需要**

- ~~[x] 3. 建立資料存取層和 Repository 服務~~ **[已移除 - 無資料庫設計]**
  - ~~實作 User、TryOnJob、UploadedFile 的 Repository 類別~~ **不需要**
  - ~~建立資料庫連接池和事務管理~~ **不需要**
  - ~~實作分頁、排序和篩選功能~~ **不需要**

- [⚠️] 4. 簡化檔案處理服務 **[部分完成 - 簡化為即時處理]**
  - ~~整合 R2/Supabase Storage 作為檔案儲存後端~~ **不需要**
  - ✅ 實作前端檔案上傳和處理 (只在記憶體中)
  - ~~建立檔案加密和安全存取機制~~ **不需要**
  - ~~實作自動檔案清理和 TTL 管理~~ **不需要**
  - ✅ 撰寫檔案處理的單元測試
  - **推薦 Agents**: `frontend-developer`, `test-writer-fixer`

- [x] 5. 建立 API 路由和中介軟體層
  - 建立 Next.js API 路由結構 (app/api/)
  - 實作檔案上傳 API 端點
  - 建立任務處理和狀態查詢 API
  - 實作請求驗證和錯誤處理中介軟體
  - 建立 CORS 和安全標頭配置
  - _需求: 4.3, 4.4_
  - **推薦 Agents**: `backend-architect`, `api-tester`

- [x] 6. ~~實作內容審核和安全檢查服務~~ **MVP 階段簡化**
  - ~~建立 NSFW 內容檢測服務~~ **依賴 Nano Banana 內建機制**
  - ~~實作人臉識別和年齡估算功能~~ **延後**
  - ~~建立名人臉孔檢測機制~~ **延後**
  - 實作內容審核工作流程和決策邏輯
  - 撰寫內容審核服務的測試案例
  - _需求: 5.1, 5.2_

- [⚠️] 7. 簡化狀態管理系統 **[部分完成 - 簡化為前端狀態]**
  - ~~使用 Redis Stream 實作任務佇列~~ **不需要**
  - ~~建立任務狀態追蹤和進度更新機制~~ **簡化為前端 loading 狀態**
  - ~~實作 Server-Sent Events (SSE) 即時狀態推送~~ **不需要**
  - ✅ 實作基本的 API 錯誤處理邏輯
  - **推薦 Agents**: `frontend-developer`, `backend-architect`

- [x] 8. ~~開發圖片預處理服務~~ **已移除 - Nano Banana 直接處理**
  - ~~整合 SAM2 進行商品圖自動分割~~ **不需要**
  - ~~整合 MediaPipe/BlazePose 進行人體姿勢檢測~~ **不需要**
  - 保留基本的圖片格式轉換和壓縮功能 (前端處理)
  - 保留 EXIF 資料處理和圖片轉正

- [x] 9. ~~開發 VTON 引擎整合服務~~ **已移除 - 改用 Nano Banana**
  - ~~建立 OutfitAnyone 模型的 Docker 容器~~ **不需要**
  - ~~實作 VTON 處理 API 和任務佇列整合~~ **不需要**
  - ~~建立 GPU 資源管理和負載均衡~~ **不需要**

- [⚠️] 10. 整合 Nano Banana API 服務 **[核心功能 - 部分完成]**
  - ✅ 建立 Google Nano Banana API 的整合層 (框架已完成)
  - ✅ 實作語意編修提示詞的範本系統
  - ✅ 建立批次處理和成本優化機制
  - ✅ 實作 API 呼叫的錯誤處理和重試
  - ❌ **需要真實 Google Gemini 2.5 Flash API 整合** (目前為 Mock)
  - ✅ 撰寫 Nano Banana 整合的單元測試
  - _需求: 1.3, 6.1, 6.2, 6.3_
  - **推薦 Agents**: `ai-engineer`, `backend-architect`, `api-tester`, `finance-tracker`

- [x] 11. 完成 API 中介軟體實作
  - 實作 withValidation、withRateLimit、withCors 等中介軟體函數
  - 建立統一的錯誤處理和回應格式
  - 實作裝置 ID 追蹤和使用者識別 (無需 JWT)
  - 建立 CORS 和安全標頭配置
  - 撰寫中介軟體的單元測試
  - _需求: 4.3, 4.4, 5.2_
  - **推薦 Agents**: `backend-architect`, `test-writer-fixer`, `legal-compliance-checker`

- [x] 12. ~~實作水印和結果後處理服務~~ **MVP 階段簡化**
  - ~~建立可見水印添加功能~~ **Nano Banana 內建水印**
  - ~~整合 SynthID 不可見水印技術~~ **Nano Banana 內建**
  - 保留基本的結果圖片處理和格式轉換
  - ~~建立多張結果圖的生成和管理~~ **簡化為單張**
  - _需求: 5.1_
  - **推薦 Agents**: `ai-engineer` (若需要自定義水印)

- ~~[x] 13. 建立任務工作者 (Task Worker) 實作~~ **[已移除 - 無需資料庫和佇列]**
  - ~~實作 TaskWorker 類別和任務處理邏輯~~ **不需要**
  - ~~建立各種任務處理器~~ **不需要**
  - ~~實作任務佇列消費者和並發處理~~ **不需要**

- [⚠️] 14. 開發前端 PWA 應用程式核心組件 **[核心功能 - 部分完成]**
  - ✅ 建立 Next.js 14 App Router 的頁面結構
  - ✅ 實作響應式 UI 組件 (使用 Tailwind CSS 和 Headless UI)
  - ✅ 建立圖片上傳和預覽功能
  - ✅ 實作前端圖片壓縮和 EXIF 處理
  - ✅ 建立進度追蹤和狀態顯示 UI
  - ❌ **需要完善主頁面與最終整合**
  - _UI 設計參考: https://uiverse.io/ 提供優質 UI 組件範例_
  - _需求: 2.1, 2.2, 2.4_
  - **推薦 Agents**: `frontend-developer`, `ui-designer`, `mobile-app-builder`, `whimsy-injector`

- [x] 15. 實作 iOS Safari 優化功能 **[競爭優勢]**
  - 建立記憶體使用監控和警告系統
  - 實作離線殘留頁面和 PWA 功能
  - 優化觸控操作和手勢支援
  - 建立檔案拖放和剪貼簿上傳功能
  - 撰寫跨瀏覽器相容性測試
  - _需求: 2.3, 2.4, 2.5_
  - **推薦 Agents**: `mobile-app-builder`, `frontend-developer`, `performance-benchmarker`, `test-writer-fixer`

- [⚠️] 16. 建立語意編修功能 UI **[核心功能 - 部分完成]**
  - ✅ 實作 EditingPanel 組件和編修選項介面
  - ✅ 整合 Nano Banana 提示詞範本系統到前端
  - ✅ 建立即時預覽和比較功能
  - ✅ 實作編修歷史和復原機制
  - ✅ 建立編修參數調整控制項 (換色、調光、背景保留等)
  - ❌ **需要與真實 Nano Banana API 整合測試**
  - _需求: 6.1, 6.2, 6.3_
  - **推薦 Agents**: `frontend-developer`, `ui-designer`, `ux-researcher`, `whimsy-injector`

- [ ] **[更新]** 16.5. 完成關鍵 MVP 功能整合 **[緊急]**
  - ~~部署資料庫遷移~~ **不需要**
  - ❌ **設定真實的 Google Gemini 2.5 Flash API 金鑰和端點**
  - ~~實作基本的使用者驗證系統~~ **不需要**
  - ❌ **端到端流程測試** (上傳 → 處理 → 下載)
  - ❌ **簡化環境變數配置** (只需 Gemini API 金鑰)
  - **推薦 Agents**: `ai-engineer`, `test-writer-fixer`

- [ ] 17. ~~完善監控和分析系統~~ **MVP 階段簡化**
  - 保留基本的健康檢查端點
  - ~~實作外部 API 監控~~ **延後至 V1.5**
  - ~~實作使用者行為分析~~ **延後**
  - ~~建立效能指標收集~~ **延後**
  - 保留簡單的 Nano Banana API 錯誤處理
  - ~~整合監控儀表板~~ **延後**

- [ ] 18. ~~實作品質評估和測試系統~~ **MVP 階段移除**
  - ~~建立標準測試資料集~~ **手動測試足夠**
  - ~~實作 LPIPS、SSIM、ArcFace 評估~~ **延後至 V1.5**
  - ~~建立自動化品質評估~~ **延後**
  - 保留基本的功能測試和手動品質檢查
  - ~~實作效能基準測試~~ **延後**

- [ ] 19. ~~完善成本追蹤和分析系統~~ **MVP 階段簡化**
  - 實作統一的成本追蹤服務，整合所有外部 API 成本追蹤
  - 監控外部 API 成本（VTON API、Nano Banana、Storage API 調用費用）
  - 實作每次試穿的完整成本計算（VTON API、Nano Banana API、儲存成本、運算資源成本）
  - 建立成本報告和優化建議系統（API 調用優化、配額使用效率分析）
  - 實作成本預警和限制機制（API 預算超標、配額接近用盡）
  - 建立成本分析 API 端點和儀表板（即時成本監控、趨勢分析）
  - 撰寫成本分析的自動化測試
  - _需求: 4.1, 4.2_
  - **推薦 Agents**: `finance-tracker`, `analytics-reporter` (若需詳細分析)

- [ ] 20. 完善錯誤處理和降級機制
  - 擴展現有的錯誤處理中介軟體，加入更完整的錯誤碼系統
  - 實作 Nano Banana 服務的降級策略 (移除 VTON)
  - 建立前端使用者友善的錯誤提示和恢復建議
  - 實作智慧重試機制和錯誤恢復流程
  - 建立錯誤統計和分析系統
  - 撰寫錯誤處理的端到端測試
  - _需求: 4.4_
  - **推薦 Agents**: `backend-architect`, `frontend-developer`, `ux-researcher`, `test-writer-fixer`

- [ ] 21. 實作端到端整合測試 **[重要]**
  - 建立簡化的虛擬試穿流程測試 (上傳→Nano Banana→結果)
  - 擴展現有的 API 整合測試，涵蓋所有端點
  - ~~實作效能和負載測試~~ **簡化為基本響應時間測試**
  - ~~建立安全性測試~~ **MVP 階段簡化**
  - 實作測試資料管理和自動清理機制
  - 建立簡單的測試報告系統
  - _需求: 8.1, 8.2, 8.3, 8.4_
  - **推薦 Agents**: `test-writer-fixer`, `api-tester`, `performance-benchmarker`, `test-results-analyzer`

- [ ] 22. 完善部署和 DevOps 流程
  - 簡化 Docker 配置（移除 VTON 引擎容器）
  - 建立簡單的生產環境部署配置
  - 實作基本的部署和更新策略
  - 建立環境變數和秘密管理系統
  - ~~配置 CDN 和負載均衡器~~ **延後至擴展階段**
  - 建立基本的自動化部署管線
  - _需求: 4.2, 4.3_
  - **推薦 Agents**: `devops-automator`, `infrastructure-maintainer`, `legal-compliance-checker`

- [ ] 23. 進行最終整合和驗收測試 **[重要]**
  - 執行 MVP 功能驗收測試，驗證核心流程
  - 進行基本效能測試，確保 Nano Banana API 響應時間合理
  - ~~執行品質驗收測試~~ **手動檢查足夠**
  - 進行基本成本測試，確保 API 調用成本可控
  - ~~執行安全性審核~~ **依賴 Nano Banana 內建機制**
  - 建立基本的使用者文件
  - 進行生產環境的基本測試
  - _需求: 1.1, 1.2, 1.3, 8.1, 8.2, 8.3, 8.4_
  - **推薦 Agents**: `test-writer-fixer`, `project-shipper`, `performance-benchmarker`, `support-responder`

## 🔥 簡化後的核心待辦事項

### 立即優先級 (本週完成)
1. **Google Gemini 2.5 Flash API 整合** - 替換所有 Mock 調用
2. **端到端流程測試** - 確保上傳→處理→下載完整可用
3. **前端最終整合** - 確保所有 UI 組件正常協作
4. **部署配置** - 簡化環境設定，只需 Gemini API 金鑰

### 已大幅簡化移除的項目
- ❌ 所有資料庫相關功能 (PostgreSQL, Prisma, Repository 等)
- ❌ 用戶認證和會話管理
- ❌ 檔案儲存服務 (R2, Supabase Storage 等)
- ❌ 複雜的任務隊列和工作者系統
- ❌ 複雜的監控和分析系統
- ❌ 品質評估和測試系統

### 新的技術簡化優勢
- 🚀 **部署更簡單** - 無需資料庫和外部儲存設定
- 💰 **成本更低** - 只需 Gemini API 費用
- 🔒 **隱私更好** - 完全無狀態，不儲存任何資料
- ⚡ **速度更快** - 直接處理，無需複雜的任務調度
- 🛠️ **維護更容易** - 少了 80% 的基礎設施複雜度

## 🤖 Agents 使用指南

### 核心開發 Agents
- **`ai-engineer`** - Nano Banana API 整合、AI 功能開發
- **`backend-architect`** - API 設計、資料庫架構、中介軟體
- **`frontend-developer`** - React/Next.js UI、PWA 功能、使用者介面
- **`mobile-app-builder`** - iOS Safari 優化、觸控体驗
- **`test-writer-fixer`** - 測試撰寫、錯誤修復、品質保證

### 設計與体驗 Agents  
- **`ui-designer`** - 介面設計、組件系統
- **`ux-researcher`** - 使用者研究、体驗優化
- **`whimsy-injector`** - 互動趣味性、用戶愛感

### 運維與測試 Agents
- **`devops-automator`** - 部署自動化、CI/CD
- **`infrastructure-maintainer`** - 系統維護、效能優化
- **`api-tester`** - API 測試、整合測試
- **`performance-benchmarker`** - 效能基準測試

### 專案管理 Agents
- **`project-shipper`** - 產品發布管理、上線協調  
- **`experiment-tracker`** - A/B 測試、特性實驗
- **`studio-producer`** - 跨團隊協調、資源管理

### 支援與分析 Agents
- **`finance-tracker`** - 成本追蹤、預算控制
- **`analytics-reporter`** - 數據分析、效能報告
- **`support-responder`** - 客戶支援、用戶文件
- **`legal-compliance-checker`** - 法規合規、隱私政策

### 使用建議
1. **核心功能优先** - 先使用 `ai-engineer`, `backend-architect`, `frontend-developer`
2. **測試驅動** - 每個功能實現後立即使用 `test-writer-fixer`
3. **使用者体驗** - UI 實現後使用 `whimsy-injector` 提升趣味性
4. **產品發布** - 準備上線時使用 `project-shipper` 協調發布
5. **持續優化** - 使用分析和維護 agents 持續改進