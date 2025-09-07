/**
 * Frontend Image Processing Utilities
 * 
 * Handles image compression, EXIF processing, and optimization
 * specifically optimized for iOS Safari and mobile browsers.
 */

// EXIF orientation constants
const EXIF_ORIENTATION_VALUES = {
  1: 0,     // Normal
  3: 180,   // Rotate 180°
  6: 90,    // Rotate 90° CW
  8: 270,   // Rotate 90° CCW
} as const

export interface ImageProcessingOptions {
  maxWidth?: number
  maxHeight?: number
  quality?: number
  format?: 'jpeg' | 'webp' | 'png'
  preserveExif?: boolean
  autoOrient?: boolean
}

export interface ProcessedImageResult {
  file: File
  dataUrl: string
  width: number
  height: number
  size: number
  compressionRatio: number
  orientation?: number
  exifData?: any
}

/**
 * Comprehensive image processing function
 */
export async function processImage(
  file: File,
  options: ImageProcessingOptions = {}
): Promise<ProcessedImageResult> {
  const {
    maxWidth = 1280,
    maxHeight = 1280,
    quality = 0.8,
    format = 'jpeg',
    preserveExif = false,
    autoOrient = true
  } = options

  // Extract EXIF data before processing
  const exifData = await extractExifData(file)
  const orientation = exifData?.orientation || 1

  // Load image
  const img = await loadImageFromFile(file)
  
  // Calculate new dimensions
  const { width, height } = calculateOptimalDimensions(
    img.naturalWidth,
    img.naturalHeight,
    maxWidth,
    maxHeight
  )

  // Create canvas and process image
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')!

  // Handle orientation
  if (autoOrient && orientation !== 1) {
    const { canvasWidth, canvasHeight } = getRotatedDimensions(width, height, orientation)
    canvas.width = canvasWidth
    canvas.height = canvasHeight
    
    // Apply rotation transform
    applyOrientationTransform(ctx, orientation, canvasWidth, canvasHeight)
    ctx.drawImage(img, 0, 0, width, height)
  } else {
    canvas.width = width
    canvas.height = height
    ctx.drawImage(img, 0, 0, width, height)
  }

  // Apply iOS Safari optimizations
  optimizeForIOS(ctx, canvas)

  // Convert to desired format
  const mimeType = `image/${format}`
  const dataUrl = canvas.toDataURL(mimeType, quality)
  
  // Convert to File
  const processedFile = await dataUrlToFile(dataUrl, file.name, mimeType)

  // Calculate compression ratio
  const compressionRatio = file.size > 0 ? processedFile.size / file.size : 1

  return {
    file: processedFile,
    dataUrl,
    width: canvas.width,
    height: canvas.height,
    size: processedFile.size,
    compressionRatio,
    orientation: autoOrient ? 1 : orientation,
    exifData: preserveExif ? exifData : undefined
  }
}

/**
 * Extract EXIF data from image file
 */
export async function extractExifData(file: File): Promise<any> {
  return new Promise((resolve) => {
    const reader = new FileReader()
    
    reader.onload = (e) => {
      const arrayBuffer = e.target?.result as ArrayBuffer
      if (!arrayBuffer) {
        resolve(null)
        return
      }

      try {
        const exifData = parseExifFromArrayBuffer(arrayBuffer)
        resolve(exifData)
      } catch (error) {
        console.warn('Failed to parse EXIF data:', error)
        resolve(null)
      }
    }

    reader.onerror = () => resolve(null)
    reader.readAsArrayBuffer(file)
  })
}

/**
 * Simple EXIF parser for orientation data
 */
function parseExifFromArrayBuffer(buffer: ArrayBuffer): any {
  const view = new DataView(buffer)
  
  // Check for JPEG format
  if (view.getUint16(0) !== 0xFFD8) {
    return null
  }

  let offset = 2
  let marker = view.getUint16(offset)
  
  while (offset < view.byteLength) {
    if (marker === 0xFFE1) { // EXIF marker
      const exifLength = view.getUint16(offset + 2)
      const exifData = parseExifSegment(view, offset + 4, exifLength - 2)
      return exifData
    }
    
    // Move to next segment
    const segmentLength = view.getUint16(offset + 2)
    offset += 2 + segmentLength
    
    if (offset < view.byteLength) {
      marker = view.getUint16(offset)
    } else {
      break
    }
  }
  
  return null
}

/**
 * Parse EXIF segment for orientation
 */
function parseExifSegment(view: DataView, offset: number, length: number): any {
  try {
    // Check for EXIF identifier
    const exifIdentifier = String.fromCharCode(...new Uint8Array(view.buffer, offset, 4))
    if (exifIdentifier !== 'Exif') {
      return null
    }
    
    // Skip to TIFF header
    const tiffOffset = offset + 6
    const byteOrder = view.getUint16(tiffOffset)
    const isLittleEndian = byteOrder === 0x4949
    
    // Get IFD offset
    const ifdOffset = tiffOffset + view.getUint32(tiffOffset + 4, isLittleEndian)
    
    // Read IFD entries
    const entryCount = view.getUint16(ifdOffset, isLittleEndian)
    
    for (let i = 0; i < entryCount; i++) {
      const entryOffset = ifdOffset + 2 + (i * 12)
      const tag = view.getUint16(entryOffset, isLittleEndian)
      
      // Orientation tag is 0x0112
      if (tag === 0x0112) {
        const orientation = view.getUint16(entryOffset + 8, isLittleEndian)
        return { orientation }
      }
    }
  } catch (error) {
    console.warn('Error parsing EXIF segment:', error)
  }
  
  return null
}

/**
 * Load image from file
 */
function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image'))
    }
    
    img.src = url
  })
}

/**
 * Calculate optimal dimensions maintaining aspect ratio
 */
function calculateOptimalDimensions(
  originalWidth: number,
  originalHeight: number,
  maxWidth: number,
  maxHeight: number
): { width: number; height: number } {
  let { width, height } = { width: originalWidth, height: originalHeight }

  // Scale down if larger than max dimensions
  if (width > maxWidth) {
    height = (height * maxWidth) / width
    width = maxWidth
  }

  if (height > maxHeight) {
    width = (width * maxHeight) / height
    height = maxHeight
  }

  // Ensure even dimensions for better encoding
  width = Math.floor(width / 2) * 2
  height = Math.floor(height / 2) * 2

  return { width, height }
}

/**
 * Get canvas dimensions after rotation
 */
function getRotatedDimensions(
  width: number,
  height: number,
  orientation: number
): { canvasWidth: number; canvasHeight: number } {
  if (orientation === 6 || orientation === 8) {
    return { canvasWidth: height, canvasHeight: width }
  }
  return { canvasWidth: width, canvasHeight: height }
}

/**
 * Apply orientation transform to canvas context
 */
function applyOrientationTransform(
  ctx: CanvasRenderingContext2D,
  orientation: number,
  canvasWidth: number,
  canvasHeight: number
): void {
  switch (orientation) {
    case 3: // 180° rotation
      ctx.translate(canvasWidth, canvasHeight)
      ctx.rotate(Math.PI)
      break
    case 6: // 90° CW rotation
      ctx.translate(canvasWidth, 0)
      ctx.rotate(Math.PI / 2)
      break
    case 8: // 90° CCW rotation
      ctx.translate(0, canvasHeight)
      ctx.rotate(-Math.PI / 2)
      break
  }
}

/**
 * Apply iOS Safari specific optimizations
 */
function optimizeForIOS(ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement): void {
  // Enable image smoothing for better quality
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  
  // iOS Safari memory optimization
  if (canvas.width * canvas.height > 2048 * 2048) {
    console.warn('Large canvas detected - may cause memory issues on iOS Safari')
  }
}

/**
 * Convert data URL to File object
 */
async function dataUrlToFile(dataUrl: string, fileName: string, mimeType: string): Promise<File> {
  const response = await fetch(dataUrl)
  const buffer = await response.arrayBuffer()
  
  // Generate new filename with correct extension
  const extension = mimeType.split('/')[1]
  const nameWithoutExt = fileName.replace(/\.[^/.]+$/, '')
  const newFileName = `${nameWithoutExt}.${extension}`
  
  return new File([buffer], newFileName, { type: mimeType })
}

/**
 * Batch process multiple images
 */
export async function batchProcessImages(
  files: File[],
  options: ImageProcessingOptions = {},
  onProgress?: (processed: number, total: number) => void
): Promise<ProcessedImageResult[]> {
  const results: ProcessedImageResult[] = []
  
  for (let i = 0; i < files.length; i++) {
    try {
      const result = await processImage(files[i], options)
      results.push(result)
      onProgress?.(i + 1, files.length)
    } catch (error) {
      console.error(`Failed to process image ${files[i].name}:`, error)
      throw error
    }
  }
  
  return results
}

/**
 * Validate image before processing
 */
export function validateImageFile(file: File): { valid: boolean; error?: string } {
  // Check file type
  if (!file.type.startsWith('image/')) {
    return { valid: false, error: 'File must be an image' }
  }

  // Check supported formats
  const supportedFormats = ['image/jpeg', 'image/png', 'image/webp']
  if (!supportedFormats.includes(file.type)) {
    return { valid: false, error: 'Unsupported image format' }
  }

  // Check file size (50MB limit)
  const maxSize = 50 * 1024 * 1024
  if (file.size > maxSize) {
    return { valid: false, error: 'File size must be less than 50MB' }
  }

  return { valid: true }
}

/**
 * Get image metadata without full processing
 */
export async function getImageMetadata(file: File): Promise<{
  width: number
  height: number
  size: number
  type: string
  orientation?: number
  hasExif: boolean
}> {
  const img = await loadImageFromFile(file)
  const exifData = await extractExifData(file)
  
  return {
    width: img.naturalWidth,
    height: img.naturalHeight,
    size: file.size,
    type: file.type,
    orientation: exifData?.orientation,
    hasExif: !!exifData
  }
}

/**
 * Create optimized thumbnail
 */
export async function createThumbnail(
  file: File,
  size: number = 256
): Promise<ProcessedImageResult> {
  return processImage(file, {
    maxWidth: size,
    maxHeight: size,
    quality: 0.7,
    format: 'jpeg',
    autoOrient: true
  })
}