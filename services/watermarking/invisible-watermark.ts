import Sharp from 'sharp'
import crypto from 'crypto'
import {
  IInvisibleWatermarkService,
  ImageData,
  InvisibleWatermarkConfig,
  InvisibleWatermarkExtraction,
  WatermarkVerificationResult,
  EmbeddingLocation,
  WatermarkMetadata,
  TamperingDetection,
  TamperedRegion,
  BoundingBox,
} from './types'

/**
 * SynthID Invisible Watermark Service
 * 
 * Implements invisible watermarking techniques including SynthID-inspired
 * methods, DCT-based embedding, LSB steganography, and frequency domain
 * watermarking for robust, imperceptible content authentication.
 */
export class InvisibleWatermarkService implements IInvisibleWatermarkService {
  private readonly MAX_PAYLOAD_SIZE = 1024 // Maximum payload size in bytes
  private readonly MIN_IMAGE_SIZE = 256 // Minimum image dimension for watermarking
  private readonly DCT_BLOCK_SIZE = 8 // Block size for DCT watermarking
  private readonly FREQUENCY_BINS = 64 // Number of frequency bins for analysis

  async embedWatermark(
    imageData: ImageData,
    config: InvisibleWatermarkConfig
  ): Promise<ImageData> {
    if (!config.enabled) {
      return imageData
    }

    try {
      console.log(`Embedding invisible watermark in image ${imageData.imageId} using ${config.type}`)
      
      // Validate configuration
      this.validateConfig(config, imageData)
      
      // Load and prepare image
      const sourceBuffer = await this.loadImageBuffer(imageData)
      let image = Sharp(sourceBuffer)
      
      const metadata = await image.metadata()
      if (!metadata.width || !metadata.height) {
        throw new Error('Invalid image dimensions')
      }

      // Convert to RGB for processing
      const rgbBuffer = await image
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })

      // Embed watermark based on type
      let watermarkedBuffer: Buffer
      let embeddingLocations: EmbeddingLocation[] = []

      switch (config.type) {
        case 'synthid':
          ({ buffer: watermarkedBuffer, locations: embeddingLocations } = 
            await this.embedSynthIDWatermark(rgbBuffer.data, config, metadata.width, metadata.height))
          break
        case 'dct':
          ({ buffer: watermarkedBuffer, locations: embeddingLocations } = 
            await this.embedDCTWatermark(rgbBuffer.data, config, metadata.width, metadata.height))
          break
        case 'lsb':
          ({ buffer: watermarkedBuffer, locations: embeddingLocations } = 
            await this.embedLSBWatermark(rgbBuffer.data, config, metadata.width, metadata.height))
          break
        case 'frequency':
          ({ buffer: watermarkedBuffer, locations: embeddingLocations } = 
            await this.embedFrequencyWatermark(rgbBuffer.data, config, metadata.width, metadata.height))
          break
        default:
          throw new Error(`Unsupported watermark type: ${config.type}`)
      }

      // Convert back to image format
      const resultBuffer = await Sharp(watermarkedBuffer, {
        raw: {
          width: metadata.width,
          height: metadata.height,
          channels: 4
        }
      })
        .png({ quality: 90 })
        .toBuffer()

      // Generate verification key
      const verificationKey = this.generateVerificationKey(config, imageData.imageId)

      return {
        imageId: `${imageData.imageId}_watermarked`,
        url: `${imageData.url}_watermarked`,
        buffer: resultBuffer,
        format: 'png',
        width: metadata.width,
        height: metadata.height,
        size: resultBuffer.length,
        checksum: this.calculateChecksum(resultBuffer),
        metadata: {
          ...imageData.metadata,
          invisibleWatermark: true,
          watermarkType: config.type,
          watermarkStrength: config.strength,
          verificationKey,
          embeddingLocations,
          originalImageId: imageData.imageId
        }
      }

    } catch (error) {
      console.error('Failed to embed invisible watermark:', error)
      throw new Error(`Invisible watermark embedding failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async extractWatermark(
    imageData: ImageData,
    key?: string
  ): Promise<InvisibleWatermarkExtraction> {
    try {
      console.log(`Extracting invisible watermark from image ${imageData.imageId}`)
      
      // Load image
      const sourceBuffer = await this.loadImageBuffer(imageData)
      const image = Sharp(sourceBuffer)
      const metadata = await image.metadata()
      
      if (!metadata.width || !metadata.height) {
        throw new Error('Invalid image dimensions')
      }

      // Convert to RGB for processing
      const rgbBuffer = await image
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })

      // Try different watermark types if type is not specified
      const watermarkTypes = ['synthid', 'dct', 'lsb', 'frequency'] as const
      
      for (const type of watermarkTypes) {
        try {
          const extraction = await this.extractByType(
            rgbBuffer.data,
            type,
            metadata.width,
            metadata.height,
            key
          )
          
          if (extraction.detected && extraction.confidence > 0.5) {
            return extraction
          }
        } catch (error) {
          console.warn(`Failed to extract ${type} watermark:`, error)
          continue
        }
      }

      // No watermark detected with sufficient confidence
      return {
        detected: false,
        confidence: 0,
        locations: []
      }

    } catch (error) {
      console.error('Failed to extract invisible watermark:', error)
      return {
        detected: false,
        confidence: 0,
        locations: []
      }
    }
  }

  async verifyWatermark(
    imageData: ImageData,
    expectedPayload: string,
    key?: string
  ): Promise<WatermarkVerificationResult> {
    try {
      console.log(`Verifying invisible watermark in image ${imageData.imageId}`)
      
      // Extract watermark
      const extraction = await this.extractWatermark(imageData, key)
      
      if (!extraction.detected) {
        return {
          verified: false,
          confidence: 0,
          integrityScore: 0,
          tampering: {
            detected: true,
            confidence: 0.8,
            regions: [],
            methods: ['watermark_removal']
          }
        }
      }

      // Verify payload matches
      const payloadMatches = extraction.payload === expectedPayload
      const confidence = payloadMatches ? extraction.confidence : extraction.confidence * 0.3
      
      // Analyze image for tampering
      const tamperingAnalysis = await this.analyzeTampering(imageData, extraction)
      
      // Calculate integrity score
      const integrityScore = this.calculateIntegrityScore(
        extraction,
        tamperingAnalysis,
        payloadMatches
      )

      return {
        verified: payloadMatches && confidence > 0.7,
        confidence,
        payload: extraction.payload,
        metadata: imageData.metadata?.watermarkMetadata as WatermarkMetadata,
        integrityScore,
        tampering: tamperingAnalysis
      }

    } catch (error) {
      console.error('Failed to verify invisible watermark:', error)
      return {
        verified: false,
        confidence: 0,
        integrityScore: 0,
        tampering: {
          detected: true,
          confidence: 1.0,
          regions: [],
          methods: ['verification_error']
        }
      }
    }
  }

  // Private watermark embedding methods

  private async embedSynthIDWatermark(
    imageBuffer: Buffer,
    config: InvisibleWatermarkConfig,
    width: number,
    height: number
  ): Promise<{ buffer: Buffer; locations: EmbeddingLocation[] }> {
    // SynthID-inspired implementation using neural network-like approach
    console.log('Embedding SynthID-style watermark')
    
    const locations: EmbeddingLocation[] = []
    const channels = 4 // RGBA
    const totalPixels = width * height
    
    // Create payload bits
    const payloadBits = this.stringToBits(config.payload)
    const keyBits = this.stringToBits(config.keyDerivation || 'default-key')
    
    // Create pseudo-random sequence based on key
    const pseudoRandomSequence = this.generatePseudoRandomSequence(keyBits, totalPixels)
    
    // Embed in frequency domain-like manner
    const blockSize = 16
    let bitIndex = 0
    
    for (let y = 0; y < height - blockSize; y += blockSize) {
      for (let x = 0; x < width - blockSize; x += blockSize) {
        if (bitIndex >= payloadBits.length * config.redundancy) break
        
        // Calculate region strength based on content
        const regionStrength = this.calculateRegionStrength(
          imageBuffer, x, y, blockSize, width, channels
        )
        
        if (regionStrength > 0.3) { // Only embed in suitable regions
          this.embedBitInRegion(
            imageBuffer, x, y, blockSize, width, channels,
            payloadBits[bitIndex % payloadBits.length],
            config.strength * regionStrength,
            pseudoRandomSequence[Math.floor((y/blockSize) * (width/blockSize) + x/blockSize)]
          )
          
          locations.push({
            region: { x, y, width: blockSize, height: blockSize },
            strength: config.strength * regionStrength,
            redundancy: 1
          })
          
          bitIndex++
        }
      }
    }
    
    return { buffer: imageBuffer, locations }
  }

  private async embedDCTWatermark(
    imageBuffer: Buffer,
    config: InvisibleWatermarkConfig,
    width: number,
    height: number
  ): Promise<{ buffer: Buffer; locations: EmbeddingLocation[] }> {
    // DCT-based watermarking
    console.log('Embedding DCT-based watermark')
    
    const locations: EmbeddingLocation[] = []
    const channels = 4
    const payloadBits = this.stringToBits(config.payload)
    
    let bitIndex = 0
    
    // Process image in 8x8 blocks (DCT block size)
    for (let y = 0; y < height - this.DCT_BLOCK_SIZE; y += this.DCT_BLOCK_SIZE) {
      for (let x = 0; x < width - this.DCT_BLOCK_SIZE; x += this.DCT_BLOCK_SIZE) {
        if (bitIndex >= payloadBits.length) break
        
        // Extract 8x8 block
        const block = this.extractBlock(imageBuffer, x, y, this.DCT_BLOCK_SIZE, width, channels)
        
        // Apply mock DCT and embed bit in mid-frequency coefficients
        const modifiedBlock = this.embedBitInDCTBlock(
          block,
          payloadBits[bitIndex],
          config.strength
        )
        
        // Write back modified block
        this.writeBlock(imageBuffer, x, y, this.DCT_BLOCK_SIZE, width, channels, modifiedBlock)
        
        locations.push({
          region: { x, y, width: this.DCT_BLOCK_SIZE, height: this.DCT_BLOCK_SIZE },
          strength: config.strength,
          redundancy: 1
        })
        
        bitIndex++
      }
    }
    
    return { buffer: imageBuffer, locations }
  }

  private async embedLSBWatermark(
    imageBuffer: Buffer,
    config: InvisibleWatermarkConfig,
    width: number,
    height: number
  ): Promise<{ buffer: Buffer; locations: EmbeddingLocation[] }> {
    // Least Significant Bit steganography
    console.log('Embedding LSB watermark')
    
    const locations: EmbeddingLocation[] = []
    const channels = 4
    const payloadBits = this.stringToBits(config.payload)
    
    // Embed header with payload length
    const headerBits = this.numberToBits(payloadBits.length, 32)
    const allBits = [...headerBits, ...payloadBits]
    
    let bitIndex = 0
    const step = Math.max(1, Math.floor((width * height * channels) / (allBits.length * config.redundancy)))
    
    for (let i = 0; i < imageBuffer.length && bitIndex < allBits.length; i += step) {
      // Skip alpha channel for better compatibility
      if (i % 4 === 3) continue
      
      // Modify LSB
      const bit = allBits[bitIndex % allBits.length]
      imageBuffer[i] = (imageBuffer[i] & 0xFE) | bit
      
      if (bitIndex % (width * 4) === 0) {
        const y = Math.floor(bitIndex / (width * 4))
        locations.push({
          region: { x: 0, y, width: width, height: 1 },
          strength: config.strength,
          redundancy: config.redundancy
        })
      }
      
      bitIndex++
    }
    
    return { buffer: imageBuffer, locations }
  }

  private async embedFrequencyWatermark(
    imageBuffer: Buffer,
    config: InvisibleWatermarkConfig,
    width: number,
    height: number
  ): Promise<{ buffer: Buffer; locations: EmbeddingLocation[] }> {
    // Frequency domain watermarking
    console.log('Embedding frequency domain watermark')
    
    const locations: EmbeddingLocation[] = []
    const payloadBits = this.stringToBits(config.payload)
    
    // Process image in larger blocks for frequency analysis
    const blockSize = 32
    let bitIndex = 0
    
    for (let y = 0; y < height - blockSize; y += blockSize) {
      for (let x = 0; x < width - blockSize; x += blockSize) {
        if (bitIndex >= payloadBits.length) break
        
        // Simulate frequency domain modification
        this.embedBitInFrequencyBlock(
          imageBuffer, x, y, blockSize, width, 4,
          payloadBits[bitIndex],
          config.strength
        )
        
        locations.push({
          region: { x, y, width: blockSize, height: blockSize },
          strength: config.strength,
          redundancy: 1
        })
        
        bitIndex++
      }
    }
    
    return { buffer: imageBuffer, locations }
  }

  // Private watermark extraction methods

  private async extractByType(
    imageBuffer: Buffer,
    type: string,
    width: number,
    height: number,
    key?: string
  ): Promise<InvisibleWatermarkExtraction> {
    const locations: EmbeddingLocation[] = []
    let extractedBits: number[] = []
    let confidence = 0

    switch (type) {
      case 'synthid':
        ({ bits: extractedBits, confidence, locations: locations.splice(0) } = 
          this.extractSynthIDWatermark(imageBuffer, width, height, key))
        break
      case 'dct':
        ({ bits: extractedBits, confidence, locations: locations.splice(0) } = 
          this.extractDCTWatermark(imageBuffer, width, height))
        break
      case 'lsb':
        ({ bits: extractedBits, confidence, locations: locations.splice(0) } = 
          this.extractLSBWatermark(imageBuffer, width, height))
        break
      case 'frequency':
        ({ bits: extractedBits, confidence, locations: locations.splice(0) } = 
          this.extractFrequencyWatermark(imageBuffer, width, height))
        break
      default:
        throw new Error(`Unsupported extraction type: ${type}`)
    }

    // Convert bits to payload
    const payload = extractedBits.length > 0 ? this.bitsToString(extractedBits) : undefined
    
    return {
      detected: confidence > 0.3,
      payload,
      confidence,
      type,
      strength: confidence,
      locations
    }
  }

  private extractSynthIDWatermark(
    imageBuffer: Buffer,
    width: number,
    height: number,
    key?: string
  ): { bits: number[]; confidence: number; locations: EmbeddingLocation[] } {
    const locations: EmbeddingLocation[] = []
    const extractedBits: number[] = []
    let totalConfidence = 0
    let blockCount = 0
    
    const blockSize = 16
    const keyBits = this.stringToBits(key || 'default-key')
    const pseudoRandomSequence = this.generatePseudoRandomSequence(keyBits, width * height)
    
    for (let y = 0; y < height - blockSize; y += blockSize) {
      for (let x = 0; x < width - blockSize; x += blockSize) {
        const sequenceIndex = Math.floor((y/blockSize) * (width/blockSize) + x/blockSize)
        const bit = this.extractBitFromRegion(
          imageBuffer, x, y, blockSize, width, 4,
          pseudoRandomSequence[sequenceIndex]
        )
        
        if (bit !== -1) {
          extractedBits.push(bit)
          totalConfidence += 0.8
          locations.push({
            region: { x, y, width: blockSize, height: blockSize },
            strength: 0.8,
            redundancy: 1
          })
        }
        blockCount++
      }
    }
    
    return {
      bits: extractedBits,
      confidence: blockCount > 0 ? totalConfidence / blockCount : 0,
      locations
    }
  }

  private extractDCTWatermark(
    imageBuffer: Buffer,
    width: number,
    height: number
  ): { bits: number[]; confidence: number; locations: EmbeddingLocation[] } {
    const locations: EmbeddingLocation[] = []
    const extractedBits: number[] = []
    let totalConfidence = 0
    let blockCount = 0
    
    for (let y = 0; y < height - this.DCT_BLOCK_SIZE; y += this.DCT_BLOCK_SIZE) {
      for (let x = 0; x < width - this.DCT_BLOCK_SIZE; x += this.DCT_BLOCK_SIZE) {
        const block = this.extractBlock(imageBuffer, x, y, this.DCT_BLOCK_SIZE, width, 4)
        const bit = this.extractBitFromDCTBlock(block)
        
        if (bit !== -1) {
          extractedBits.push(bit)
          totalConfidence += 0.7
          locations.push({
            region: { x, y, width: this.DCT_BLOCK_SIZE, height: this.DCT_BLOCK_SIZE },
            strength: 0.7,
            redundancy: 1
          })
        }
        blockCount++
      }
    }
    
    return {
      bits: extractedBits,
      confidence: blockCount > 0 ? totalConfidence / blockCount : 0,
      locations
    }
  }

  private extractLSBWatermark(
    imageBuffer: Buffer,
    width: number,
    height: number
  ): { bits: number[]; confidence: number; locations: EmbeddingLocation[] } {
    const locations: EmbeddingLocation[] = []
    const extractedBits: number[] = []
    
    // Extract header to get payload length
    const headerBits: number[] = []
    for (let i = 0; i < 128 && i < imageBuffer.length; i += 4) { // Skip alpha
      headerBits.push(imageBuffer[i] & 1)
    }
    
    if (headerBits.length < 32) {
      return { bits: [], confidence: 0, locations: [] }
    }
    
    const payloadLength = this.bitsToNumber(headerBits.slice(0, 32))
    if (payloadLength > this.MAX_PAYLOAD_SIZE * 8 || payloadLength <= 0) {
      return { bits: [], confidence: 0, locations: [] }
    }
    
    // Extract payload
    for (let i = 128; i < imageBuffer.length && extractedBits.length < payloadLength; i += 4) {
      extractedBits.push(imageBuffer[i] & 1)
    }
    
    locations.push({
      region: { x: 0, y: 0, width, height },
      strength: 1.0,
      redundancy: 1
    })
    
    return {
      bits: extractedBits,
      confidence: extractedBits.length === payloadLength ? 0.9 : 0.3,
      locations
    }
  }

  private extractFrequencyWatermark(
    imageBuffer: Buffer,
    width: number,
    height: number
  ): { bits: number[]; confidence: number; locations: EmbeddingLocation[] } {
    const locations: EmbeddingLocation[] = []
    const extractedBits: number[] = []
    let totalConfidence = 0
    let blockCount = 0
    
    const blockSize = 32
    
    for (let y = 0; y < height - blockSize; y += blockSize) {
      for (let x = 0; x < width - blockSize; x += blockSize) {
        const bit = this.extractBitFromFrequencyBlock(
          imageBuffer, x, y, blockSize, width, 4
        )
        
        if (bit !== -1) {
          extractedBits.push(bit)
          totalConfidence += 0.6
          locations.push({
            region: { x, y, width: blockSize, height: blockSize },
            strength: 0.6,
            redundancy: 1
          })
        }
        blockCount++
      }
    }
    
    return {
      bits: extractedBits,
      confidence: blockCount > 0 ? totalConfidence / blockCount : 0,
      locations
    }
  }

  // Helper methods

  private async loadImageBuffer(imageData: ImageData): Promise<Buffer> {
    if (imageData.buffer) {
      return imageData.buffer
    }
    
    // Mock implementation - in production would fetch from URL
    return Buffer.alloc(1024 * 1024, 128) // Gray image
  }

  private validateConfig(config: InvisibleWatermarkConfig, imageData: ImageData): void {
    if (!config.payload || config.payload.length === 0) {
      throw new Error('Watermark payload cannot be empty')
    }
    
    if (config.payload.length > this.MAX_PAYLOAD_SIZE) {
      throw new Error(`Payload too large: ${config.payload.length} > ${this.MAX_PAYLOAD_SIZE}`)
    }
    
    if (imageData.width < this.MIN_IMAGE_SIZE || imageData.height < this.MIN_IMAGE_SIZE) {
      throw new Error(`Image too small for watermarking: ${imageData.width}x${imageData.height}`)
    }
    
    if (config.strength < 0 || config.strength > 1) {
      throw new Error(`Invalid watermark strength: ${config.strength}`)
    }
  }

  private stringToBits(str: string): number[] {
    const bits: number[] = []
    for (let i = 0; i < str.length; i++) {
      const charCode = str.charCodeAt(i)
      for (let j = 7; j >= 0; j--) {
        bits.push((charCode >> j) & 1)
      }
    }
    return bits
  }

  private bitsToString(bits: number[]): string {
    let result = ''
    for (let i = 0; i < bits.length; i += 8) {
      let charCode = 0
      for (let j = 0; j < 8 && i + j < bits.length; j++) {
        charCode = (charCode << 1) | bits[i + j]
      }
      if (charCode > 0 && charCode < 256) {
        result += String.fromCharCode(charCode)
      }
    }
    return result
  }

  private numberToBits(num: number, bitCount: number): number[] {
    const bits: number[] = []
    for (let i = bitCount - 1; i >= 0; i--) {
      bits.push((num >> i) & 1)
    }
    return bits
  }

  private bitsToNumber(bits: number[]): number {
    let result = 0
    for (const bit of bits) {
      result = (result << 1) | bit
    }
    return result
  }

  private generatePseudoRandomSequence(keyBits: number[], length: number): number[] {
    const sequence: number[] = []
    let seed = this.bitsToNumber(keyBits.slice(0, 32))
    
    for (let i = 0; i < length; i++) {
      seed = (seed * 1103515245 + 12345) % (2 ** 31)
      sequence.push(seed % 256)
    }
    
    return sequence
  }

  private calculateRegionStrength(
    buffer: Buffer, x: number, y: number, size: number, width: number, channels: number
  ): number {
    let variance = 0
    let mean = 0
    const pixels = size * size
    
    // Calculate mean
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        const idx = ((y + dy) * width + (x + dx)) * channels
        mean += buffer[idx] // Use red channel
      }
    }
    mean /= pixels
    
    // Calculate variance
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        const idx = ((y + dy) * width + (x + dx)) * channels
        const diff = buffer[idx] - mean
        variance += diff * diff
      }
    }
    variance /= pixels
    
    return Math.min(1.0, Math.sqrt(variance) / 128)
  }

  private embedBitInRegion(
    buffer: Buffer, x: number, y: number, size: number, width: number, channels: number,
    bit: number, strength: number, key: number
  ): void {
    const modification = (bit ? strength : -strength) * (key / 255) * 10
    
    for (let dy = 0; dy < size; dy += 2) {
      for (let dx = 0; dx < size; dx += 2) {
        const idx = ((y + dy) * width + (x + dx)) * channels
        if (idx < buffer.length - 2) {
          buffer[idx + 1] = Math.max(0, Math.min(255, buffer[idx + 1] + modification)) // Green channel
        }
      }
    }
  }

  private extractBitFromRegion(
    buffer: Buffer, x: number, y: number, size: number, width: number, channels: number,
    key: number
  ): number {
    let sum = 0
    let count = 0
    
    for (let dy = 0; dy < size; dy += 2) {
      for (let dx = 0; dx < size; dx += 2) {
        const idx = ((y + dy) * width + (x + dx)) * channels
        if (idx < buffer.length - 2) {
          sum += buffer[idx + 1] * (key / 255) // Weight by key
          count++
        }
      }
    }
    
    return count > 0 ? (sum / count > 128 ? 1 : 0) : -1
  }

  private extractBlock(
    buffer: Buffer, x: number, y: number, size: number, width: number, channels: number
  ): number[] {
    const block: number[] = []
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        const idx = ((y + dy) * width + (x + dx)) * channels
        block.push(buffer[idx]) // Red channel
      }
    }
    return block
  }

  private writeBlock(
    buffer: Buffer, x: number, y: number, size: number, width: number, channels: number, block: number[]
  ): void {
    let blockIdx = 0
    for (let dy = 0; dy < size; dy++) {
      for (let dx = 0; dx < size; dx++) {
        const idx = ((y + dy) * width + (x + dx)) * channels
        if (idx < buffer.length && blockIdx < block.length) {
          buffer[idx] = Math.max(0, Math.min(255, block[blockIdx]))
        }
        blockIdx++
      }
    }
  }

  private embedBitInDCTBlock(block: number[], bit: number, strength: number): number[] {
    const modifiedBlock = [...block]
    // Modify mid-frequency coefficients (simplified DCT approach)
    const midFreqIndices = [9, 10, 17, 18] // Approximate mid-frequency positions in 8x8 block
    
    const modification = bit ? strength * 20 : -strength * 20
    for (const idx of midFreqIndices) {
      if (idx < modifiedBlock.length) {
        modifiedBlock[idx] = Math.max(0, Math.min(255, modifiedBlock[idx] + modification))
      }
    }
    
    return modifiedBlock
  }

  private extractBitFromDCTBlock(block: number[]): number {
    // Extract from mid-frequency coefficients
    const midFreqIndices = [9, 10, 17, 18]
    let sum = 0
    
    for (const idx of midFreqIndices) {
      if (idx < block.length) {
        sum += block[idx]
      }
    }
    
    const average = sum / midFreqIndices.length
    return average > 128 ? 1 : 0
  }

  private embedBitInFrequencyBlock(
    buffer: Buffer, x: number, y: number, size: number, width: number, channels: number,
    bit: number, strength: number
  ): void {
    // Simplified frequency domain embedding
    const modification = (bit ? strength : -strength) * 15
    
    // Modify blue channel in a pattern
    for (let dy = 0; dy < size; dy += 4) {
      for (let dx = 0; dx < size; dx += 4) {
        const idx = ((y + dy) * width + (x + dx)) * channels + 2 // Blue channel
        if (idx < buffer.length) {
          buffer[idx] = Math.max(0, Math.min(255, buffer[idx] + modification))
        }
      }
    }
  }

  private extractBitFromFrequencyBlock(
    buffer: Buffer, x: number, y: number, size: number, width: number, channels: number
  ): number {
    let sum = 0
    let count = 0
    
    for (let dy = 0; dy < size; dy += 4) {
      for (let dx = 0; dx < size; dx += 4) {
        const idx = ((y + dy) * width + (x + dx)) * channels + 2 // Blue channel
        if (idx < buffer.length) {
          sum += buffer[idx]
          count++
        }
      }
    }
    
    return count > 0 ? (sum / count > 128 ? 1 : 0) : -1
  }

  private async analyzeTampering(
    imageData: ImageData,
    extraction: InvisibleWatermarkExtraction
  ): Promise<TamperingDetection> {
    // Mock tampering detection
    const regions: TamperedRegion[] = []
    
    // Check if extraction confidence is low (indicating possible tampering)
    const tamperingDetected = extraction.confidence < 0.6
    
    if (tamperingDetected) {
      regions.push({
        boundingBox: { x: 0, y: 0, width: imageData.width, height: imageData.height },
        severity: 1.0 - extraction.confidence,
        method: 'watermark_degradation',
        confidence: 0.8
      })
    }
    
    return {
      detected: tamperingDetected,
      confidence: tamperingDetected ? 0.8 : 0.1,
      regions,
      methods: tamperingDetected ? ['compression', 'filtering', 'resizing'] : []
    }
  }

  private calculateIntegrityScore(
    extraction: InvisibleWatermarkExtraction,
    tampering: TamperingDetection,
    payloadMatches: boolean
  ): number {
    let score = 0.5 // Base score
    
    if (extraction.detected) score += 0.2
    if (payloadMatches) score += 0.3
    if (extraction.confidence > 0.7) score += 0.2
    if (!tampering.detected) score += 0.2
    
    return Math.min(1.0, Math.max(0.0, score))
  }

  private generateVerificationKey(config: InvisibleWatermarkConfig, imageId: string): string {
    const data = `${config.type}:${config.payload}:${config.strength}:${imageId}:${Date.now()}`
    return crypto.createHash('sha256').update(data).digest('hex').substring(0, 32)
  }

  private calculateChecksum(buffer: Buffer): string {
    return crypto.createHash('md5').update(buffer).digest('hex')
  }
}