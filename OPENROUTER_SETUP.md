# OpenRouter API Setup Guide

## 🔑 Getting Your OpenRouter API Key

### Step 1: Sign Up for OpenRouter
1. Visit [OpenRouter.ai](https://openrouter.ai)
2. Click "Sign Up" and create a free account
3. Verify your email address

### Step 2: Get Your API Key
1. Go to [OpenRouter Keys](https://openrouter.ai/keys)
2. Click "Create Key"
3. Give it a name like "Virtual Try-On MVP"
4. Copy the API key (starts with `sk-or-...`)

### Step 3: Configure Your Environment

Create a `.env` file in your project root with:

```bash
# OpenRouter API Configuration
OPENROUTER_API_KEY="sk-or-v1-your-actual-api-key-here"
OPENROUTER_ENDPOINT="https://openrouter.ai/api/v1"
OPENROUTER_MODEL="google/gemini-2.5-flash-image-preview:free"

# Optional: Your site URL for analytics
YOUR_SITE_URL="http://localhost:3000"
```

## 🚀 Quick Test

### Test the API Connection

```bash
# Install dependencies
npm install

# Start the development server
npm run dev

# The app will be available at http://localhost:3000
```

### API Usage Limits

**Free Tier Limits:**
- ✅ **Model**: `google/gemini-2.5-flash-image-preview:free`
- ✅ **Cost**: FREE (no charges)
- ✅ **Rate Limit**: 200 requests/day
- ✅ **Max Tokens**: 2048 per request
- ✅ **Image Support**: Yes (base64 or URL)

## 🔧 Environment Variables Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENROUTER_API_KEY` | ✅ Yes | - | Your OpenRouter API key |
| `OPENROUTER_ENDPOINT` | ❌ No | `https://openrouter.ai/api/v1` | OpenRouter API endpoint |
| `OPENROUTER_MODEL` | ❌ No | `google/gemini-2.5-flash-image-preview:free` | Model to use |
| `YOUR_SITE_URL` | ❌ No | `http://localhost:3000` | Your site URL for analytics |

## 🧪 Testing the Integration

### 1. Check API Connection
```bash
curl -X POST "https://openrouter.ai/api/v1/chat/completions" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -d '{
    "model": "google/gemini-2.5-flash-image-preview:free",
    "messages": [{"role": "user", "content": "Hello, world!"}]
  }'
```

### 2. Test Image Processing
Upload an image through your app's interface and check the console logs for API responses.

## 🎯 Important Notes

### Image Format Support
- ✅ **Supported**: JPEG, PNG, WebP, GIF
- ✅ **Max Size**: 10MB per image
- ✅ **Input Methods**: Base64 data URLs, HTTP URLs
- ❌ **Not Supported**: Local file paths (convert to base64 first)

### Model Capabilities
The `google/gemini-2.5-flash-image-preview:free` model:
- ✅ Analyzes images and provides descriptions
- ✅ Understands visual content and context
- ✅ Can suggest improvements and modifications
- ❌ **Cannot generate/edit images directly** (text output only)

### For Image Generation
If you need actual image generation/editing, you'll need to:
1. Use Gemini's analysis output as a prompt
2. Send to an image generation service (DALL-E, Midjourney, etc.)
3. Or use a different OpenRouter model that supports image generation

## 🔍 Troubleshooting

### Common Issues

**"API Key not found"**
- Check your `.env` file exists in project root
- Verify the API key starts with `sk-or-`
- Restart your development server after adding the key

**"Model not found"**
- Verify the model name: `google/gemini-2.5-flash-image-preview:free`
- Check OpenRouter's model availability

**"Rate limit exceeded"**
- Free tier: 200 requests/day
- Wait for reset or upgrade to paid tier

**"Image too large"**
- Resize images to under 10MB
- Compress images before upload

## 📚 Next Steps

1. **✅ Set up your API key** (this guide)
2. **🔄 Test the integration** with a simple upload
3. **🎨 Customize prompts** in the editing templates
4. **🚀 Deploy to production** with your API key

## 💡 Pro Tips

- Monitor your usage at [OpenRouter Dashboard](https://openrouter.ai/activity)
- Use descriptive prompts for better results
- Implement client-side image compression to save bandwidth
- Cache responses to avoid duplicate API calls