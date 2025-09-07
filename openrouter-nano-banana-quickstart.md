
# OpenRouter × Google “Nano Banana” (Gemini 2.5 Flash Image Preview) — Quickstart

**Last updated:** 2025‑09‑03 (Asia/Taipei)

這份文件教你如何透過 **OpenRouter** 調用 **Google「Nano Banana」= Gemini 2.5 Flash Image Preview**，把**圖片作為輸入**並**取得生成／編輯後的圖片**。

---

## TL;DR
- **模型代稱：** `google/gemini-2.5-flash-image-preview`（OpenRouter 模型頁面可查）  
- **端點：** `POST https://openrouter.ai/api/v1/chat/completions`（使用 Chat Completions 介面）  
- **輸入圖片：** `messages[].content[]` 中用 `{ "type": "image_url", "image_url": { "url": "<HTTP(S) 或 data URL>" } }`  
- **輸出圖片：** 設定 `"modalities": ["image","text"]` 後，回應會在 `choices[0].message.images[*].image_url.url`（Base64 data URL）  
- **建議順序：** 先給文字，再給圖片（可多張）

> OpenRouter 的影像 I/O 規格與 OpenAI Chat API 相近，但**必須**加上 `modalities` 才會輸出圖片。

---

## 1) 先備條件
1. 申請 OpenRouter API Key（免費／付費皆可）。
2. 確認模型頁面可用：`google/gemini-2.5-flash-image-preview`。  
3. （可選）在請求標頭加入：
   - `HTTP-Referer`: 你的站點 URL（讓你的應用顯示在 OpenRouter 排行）
   - `X-Title`: 你的應用名稱

---

## 2) 傳送「輸入圖片」給模型

OpenRouter 的 **Image Inputs** 指南：在 `messages[].content[]` 中混合 `text` 與 `image_url` 片段：

```jsonc
{
  "model": "google/gemini-2.5-flash-image-preview",
  "messages": [
    {
      "role": "user",
      "content": [
        { "type": "text", "text": "把這張人物照片的上衣改成深藍色，保留其他部分" },
        {
          "type": "image_url",
          "image_url": { "url": "https://example.com/photo.jpg" } // 也可用 data URL
        }
      ]
    }
  ]
}
```

也可用 Base64 data URL：`data:image/jpeg;base64,<BASE64資料>`。多張圖像就放**多個** `image_url` 片段，文字仍然建議放在最前。支援 `image/png`,`image/jpeg`,`image/webp`,`image/gif`。

---

## 3) 取得「回應圖片」

影像生成需在請求加上：

```jsonc
"modalities": ["image","text"]
```

回應結構中，圖片會出現在：

```jsonc
choices[0].message.images[*].image_url.url // Base64 data URL (通常是 data:image/png;base64,...)
```

你可以把 `image_url.url` 取出、去掉 `data:image/...;base64,` 前綴後解碼成檔案。

---

## 4) 最小可執行範例

### 4.1 cURL（文字生圖）
```bash
API_KEY="YOUR_OPENROUTER_API_KEY"

curl https://openrouter.ai/api/v1/chat/completions   -H "Authorization: Bearer $API_KEY"   -H "Content-Type: application/json"   -d '{
    "model": "google/gemini-2.5-flash-image-preview",
    "messages": [
      { "role": "user", "content": "Generate a photorealistic Scottish Terrier puppy wearing a red bow tie, studio lighting." }
    ],
    "modalities": ["image","text"]
  }' | jq -r '
    .choices[0].message.images[0].image_url.url
  ' > out_data_url.txt

# 轉存成 PNG
DATA_URL=$(cat out_data_url.txt)
BASE64_DATA=${DATA_URL#data:image/*;base64,}
echo "$BASE64_DATA" | base64 --decode > output.png
```

### 4.2 cURL（以圖生圖／編輯）
```bash
API_KEY="YOUR_OPENROUTER_API_KEY"
IMG="https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e"

curl https://openrouter.ai/api/v1/chat/completions   -H "Authorization: Bearer $API_KEY"   -H "Content-Type: application/json"   -d "{
    "model": "google/gemini-2.5-flash-image-preview",
    "messages": [{
      "role": "user",
      "content": [
        {"type": "text", "text": "把人物上衣改成深藍色，背景輕微模糊"},
        {"type": "image_url", "image_url": {"url": "$IMG"}}
      ]
    }],
    "modalities": ["image","text"]
  }" | jq -r '.choices[0].message.images[0].image_url.url' > out_data_url.txt

# 轉存
DATA_URL=$(cat out_data_url.txt)
BASE64_DATA=${DATA_URL#data:image/*;base64,}
echo "$BASE64_DATA" | base64 --decode > edited.png
```

### 4.3 Node.js（以圖生圖，含存檔）
```js
import fs from "node:fs/promises";

const API_KEY = process.env.OPENROUTER_API_KEY;
const resp = await fetch("https://openrouter.ai/api/v1/chat/completions", {
  method: "POST",
  headers: {
    "Authorization": `Bearer ${API_KEY}`,
    "Content-Type": "application/json",
    // 可選：
    // "HTTP-Referer": "https://your.app",
    // "X-Title": "Your App Name"
  },
  body: JSON.stringify({
    model: "google/gemini-2.5-flash-image-preview",
    messages: [{
      role: "user",
      content: [
        { type: "text", text: "Replace the T-shirt with a navy hoodie; keep lighting consistent." },
        { type: "image_url", image_url: { url: "https://example.com/person.jpg" } }
      ]
    }],
    modalities: ["image","text"]
  })
});

const data = await resp.json();
const dataUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
if (!dataUrl) throw new Error("No image in response");
const base64 = dataUrl.split(",")[1];
await fs.writeFile("result.png", Buffer.from(base64, "base64"));
console.log("Saved result.png");
```

### 4.4 Python（Base64 輸入、保存輸出）
```python
import base64, requests, os

API_KEY = os.environ["OPENROUTER_API_KEY"]
def to_data_url(path, mime="image/jpeg"):
    with open(path, "rb") as f:
        b64 = base64.b64encode(f.read()).decode("utf-8")
    return f"data:{mime};base64,{b64}"

payload = {
    "model": "google/gemini-2.5-flash-image-preview",
    "messages": [{
        "role": "user",
        "content": [
            {"type": "text", "text": "Swap the wall color to warm gray and keep reflections realistic."},
            {"type": "image_url", "image_url": { "url": to_data_url("room.jpg", "image/jpeg") }}
        ]
    }],
    "modalities": ["image","text"]
}
resp = requests.post(
    "https://openrouter.ai/api/v1/chat/completions",
    headers={"Authorization": f"Bearer {API_KEY}", "Content-Type": "application/json"},
    json=payload
)
resp.raise_for_status()
data = resp.json()
data_url = data["choices"][0]["message"]["images"][0]["image_url"]["url"]
b64 = data_url.split(",")[1]
with open("out.png", "wb") as f:
    f.write(base64.b64decode(b64))
print("Saved out.png")
```

---

## 5) 多圖合成與「一致性」工作流
- **多圖合成**：在同一個 `content` 陣列放入多個 `image_url`，並用文字描述融合方式（如把產品 A 放進場景 B，或把人物挪到新背景）。
- **角色一致性**：以同一主角多次迭代時，保留相同人物圖作為條件輸入，並描述需**保留的關鍵特徵**（髮型、臉部輪廓、配件），再逐步修改其他元素。

---

## 6) 常見問題（Troubleshooting）
- **回應沒有圖片**：
  1. 模型是否支援影像輸出（`output_modalities` 含 `"image"`）？
  2. 請求是否有 `"modalities": ["image","text"]`？
  3. 提示詞是否要求生成／編輯圖片？  
- **多張輸入圖片**：按片段分多個 `image_url` 即可，注意影像大小限制與供應商上限。  
- **資料安全**：避免上傳敏感個資圖片；Google 端會以 SynthID 隱形浮水印標示 AI 生成／編修。

---

## 7) 參考文件
- OpenRouter **Image Inputs**（如何在 `messages` 傳圖像；含 URL 與 Base64 範例）  
  https://openrouter.ai/docs/features/multimodal/images
- OpenRouter **Image Generation**（如何讓回應輸出圖片；回應 `images` 結構與 data URL）  
  https://openrouter.ai/docs/features/multimodal/image-generation
- OpenRouter **API Reference**（請求與回應 schema、`image_url` 型別、標頭）  
  https://openrouter.ai/docs/api-reference/overview
- 模型頁：**google/gemini-2.5-flash-image-preview**（費率、狀態與資訊）  
  https://openrouter.ai/google/gemini-2.5-flash-image-preview
