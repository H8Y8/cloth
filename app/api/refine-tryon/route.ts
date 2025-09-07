import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const originalResult = formData.get('originalResult') as string
    const refinementPrompt = formData.get('refinementPrompt') as string

    if (!originalResult || !refinementPrompt) {
      return NextResponse.json(
        { error: 'Missing required parameters: originalResult and refinementPrompt' },
        { status: 400 }
      )
    }

    // Create the refinement prompt
    const prompt = `請根據以下用戶的修正要求，對虛擬試穿結果進行精細調整：

用戶修正要求：${refinementPrompt}

請基於提供的虛擬試穿結果圖片，應用用戶要求的修正，同時保持：
1. 人物的面部特徵、膚色、髮型、身體比例完全不變
2. 背景、光線、拍攝角度保持原樣
3. 衣物的合身度、材質紋理、顏色保持真實
4. 整體構圖和畫面品質

生成一張經過精細調整的高品質虛擬試穿圖片。`

    // Log API request details
    console.log('🚀 Starting refine-tryon API call with details:')
    console.log('- API Key:', process.env.OPENROUTER_API_KEY?.substring(0, 10) + '...')
    console.log('- Endpoint:', process.env.OPENROUTER_ENDPOINT)
    console.log('- Model:', process.env.OPENROUTER_MODEL)
    console.log('- Original result type:', typeof originalResult)
    console.log('- Original result length:', originalResult.length)
    console.log('- Refinement prompt:', refinementPrompt)
    console.log('- Generated prompt length:', prompt.length)

    // Prepare API request payload
    const requestPayload = {
      model: process.env.OPENROUTER_MODEL,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: prompt
            },
            {
              type: 'image_url',
              image_url: {
                url: originalResult
              }
            }
          ]
        }
      ],
      modalities: ["image", "text"], // 🔥 CRITICAL: This enables image output!
      max_tokens: 1000, // Increased for better responses
      temperature: 0.3 // Slightly higher for more creative refinements
    }
    
    console.log('📤 Request payload structure:', {
      model: requestPayload.model,
      hasModalities: !!requestPayload.modalities,
      modalities: requestPayload.modalities,
      messageCount: requestPayload.messages.length,
      contentItemsCount: requestPayload.messages[0].content.length,
      maxTokens: requestPayload.max_tokens,
      temperature: requestPayload.temperature
    })

    // Call OpenRouter API directly
    const openrouterResponse = await fetch(process.env.OPENROUTER_ENDPOINT + '/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': process.env.YOUR_SITE_URL || 'http://localhost:3002',
        'X-Title': 'Virtual Try-On Refinement'
      },
      body: JSON.stringify(requestPayload)
    })

    if (!openrouterResponse.ok) {
      const error = await openrouterResponse.text()
      console.error('OpenRouter API error:', error)
      return NextResponse.json(
        { error: 'API call failed', details: error },
        { status: 500 }
      )
    }

    const data = await openrouterResponse.json()
    console.log('📥 OpenRouter API Response Details:')
    console.log('- Status:', openrouterResponse.status)
    console.log('- Status Text:', openrouterResponse.statusText)
    console.log('- Response structure:', {
      hasChoices: !!data.choices,
      choicesLength: data.choices?.length || 0,
      hasMessage: !!data.choices?.[0]?.message,
      hasImages: !!data.choices?.[0]?.message?.images,
      imagesLength: data.choices?.[0]?.message?.images?.length || 0,
      messageContentType: typeof data.choices?.[0]?.message?.content,
      messageKeys: data.choices?.[0]?.message ? Object.keys(data.choices[0].message) : []
    })
    console.log('- Full response:', JSON.stringify(data, null, 2))

    // Extract the generated image from the response
    let generatedImageUrl = null
    let imageExtractionMethod = 'none'
    
    console.log('🔍 Starting image extraction process...')
    
    if (data.choices && data.choices[0] && data.choices[0].message) {
      const message = data.choices[0].message
      
      // Method 1: Check for images array (most common for Gemini 2.5 Flash)
      if (message.images && message.images.length > 0 && message.images[0].image_url?.url) {
        generatedImageUrl = message.images[0].image_url.url
        imageExtractionMethod = 'images_array'
        console.log('✅ Image found via method 1: images array')
      }
      // Method 2: Check if the response contains an image in content array
      else if (message.content && Array.isArray(message.content)) {
        const imageContent = message.content.find((item: any) => 
          item.type === 'image_url' || (item.type === 'text' && item.text?.includes('data:image'))
        )
        
        if (imageContent) {
          if (imageContent.type === 'image_url' && imageContent.image_url?.url) {
            generatedImageUrl = imageContent.image_url.url
            imageExtractionMethod = 'content_array_image_url'
            console.log('✅ Image found via method 2: content array image_url')
          } else if (imageContent.text && imageContent.text.includes('data:image')) {
            // Extract base64 data from text
            const match = imageContent.text.match(/data:image\/[^;]+;base64,[A-Za-z0-9+/]+=*/)
            if (match) {
              generatedImageUrl = match[0]
              imageExtractionMethod = 'content_array_text_match'
              console.log('✅ Image found via method 2: content array text match')
            }
          }
        }
      }
      // Method 3: Check string content
      else if (typeof message.content === 'string' && message.content.includes('data:image')) {
        const match = message.content.match(/data:image\/[^;]+;base64,[A-Za-z0-9+/]+=*/)
        if (match) {
          generatedImageUrl = match[0]
          imageExtractionMethod = 'string_content_match'
          console.log('✅ Image found via method 3: string content match')
        }
      }
    }
    
    console.log('🔍 Image extraction results:', {
      method: imageExtractionMethod,
      hasImage: !!generatedImageUrl,
      imageLength: generatedImageUrl?.length || 0,
      imagePreview: generatedImageUrl?.substring(0, 50) + '...'
    })
    
    // Fallback to a clear error indicator if no image is generated
    if (!generatedImageUrl) {
      console.warn('⚠️ No generated image found in API response, using error placeholder')
      generatedImageUrl = generateErrorPlaceholder('未能生成圖片：API 回應中沒有找到圖片數據')
    }

    const refinedResult = {
      success: !!generatedImageUrl && !generatedImageUrl.includes('error-placeholder'),
      generatedImageUrl,
      description: `Refined image with applied correction: ${refinementPrompt}`,
      refinementApplied: refinementPrompt,
      processingTime: Date.now(),
      advice: generatedImageUrl && !generatedImageUrl.includes('error-placeholder') 
        ? '✨ AI 圖片精修已完成！效果看起來很棒！' 
        : '❌ 圖片精修失敗，請稍後重試',
      debug: {
        imageExtractionMethod,
        hasOriginalImage: !!originalResult,
        originalImageLength: originalResult.length,
        apiResponseStructure: {
          hasChoices: !!data.choices,
          hasMessage: !!data.choices?.[0]?.message,
          hasImages: !!data.choices?.[0]?.message?.images,
          hasContent: !!data.choices?.[0]?.message?.content
        }
      }
    }

    console.log('📤 Final result:', {
      success: refinedResult.success,
      hasImage: !!refinedResult.generatedImageUrl,
      imageType: refinedResult.generatedImageUrl?.startsWith('data:image/') ? 'base64' : 'other',
      extractionMethod: imageExtractionMethod
    })

    return NextResponse.json({
      result: refinedResult
    })

  } catch (error) {
    console.error('Refinement API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Helper function to generate error placeholder image
function generateErrorPlaceholder(errorMessage: string): string {
  const errorSvg = `
    <svg width="400" height="500" viewBox="0 0 400 500" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="errorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#fef2f2;stop-opacity:1" />
          <stop offset="50%" style="stop-color:#fee2e2;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#fecaca;stop-opacity:1" />
        </linearGradient>
        <linearGradient id="errorBorder" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style="stop-color:#ef4444;stop-opacity:1" />
          <stop offset="100%" style="stop-color:#dc2626;stop-opacity:1" />
        </linearGradient>
      </defs>
      
      <!-- Background -->
      <rect width="400" height="500" fill="url(#errorGrad)"/>
      
      <!-- Border -->
      <rect x="2" y="2" width="396" height="496" fill="none" stroke="url(#errorBorder)" stroke-width="4" rx="20"/>
      
      <!-- Error icon -->
      <circle cx="200" cy="150" r="40" fill="#ef4444" fill-opacity="0.2"/>
      <circle cx="200" cy="150" r="30" fill="#ef4444" fill-opacity="0.3"/>
      <text x="200" y="165" font-family="Arial, sans-serif" font-size="40" fill="#dc2626" text-anchor="middle">⚠️</text>
      
      <!-- Error title -->
      <text x="200" y="230" font-family="Arial, sans-serif" font-size="18" font-weight="bold" fill="#dc2626" text-anchor="middle">圖片處理失敗</text>
      
      <!-- Error message -->
      <text x="200" y="260" font-family="Arial, sans-serif" font-size="12" fill="#7f1d1d" text-anchor="middle">${errorMessage}</text>
      
      <!-- Suggestions -->
      <text x="200" y="320" font-family="Arial, sans-serif" font-size="14" fill="#991b1b" text-anchor="middle">建議解決方案：</text>
      <text x="200" y="340" font-family="Arial, sans-serif" font-size="12" fill="#7f1d1d" text-anchor="middle">1. 檢查網路連線</text>
      <text x="200" y="355" font-family="Arial, sans-serif" font-size="12" fill="#7f1d1d" text-anchor="middle">2. 確認圖片格式正確</text>
      <text x="200" y="370" font-family="Arial, sans-serif" font-size="12" fill="#7f1d1d" text-anchor="middle">3. 稍後重新嘗試</text>
      
      <!-- Debug info -->
      <rect x="50" y="420" width="300" height="60" rx="10" fill="#7f1d1d" fill-opacity="0.1"/>
      <text x="200" y="440" font-family="Arial, sans-serif" font-size="10" fill="#7f1d1d" text-anchor="middle">除錯資訊：</text>
      <text x="200" y="455" font-family="Arial, sans-serif" font-size="9" fill="#7f1d1d" text-anchor="middle">API 回應中未包含圖片資料</text>
      <text x="200" y="470" font-family="Arial, sans-serif" font-size="9" fill="#7f1d1d" text-anchor="middle">請檢查 modalities 參數設定</text>
    </svg>
  `
  
  // Convert SVG to base64 with error indicator in data URL
  const svgBase64 = btoa(unescape(encodeURIComponent(errorSvg)))
  return `data:image/svg+xml;base64,${svgBase64}#error-placeholder`
}