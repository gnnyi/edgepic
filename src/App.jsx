import { useState, useRef, useEffect } from 'react'

function App() {
  const [originalImage, setOriginalImage] = useState(null)
  const [compressedImage, setCompressedImage] = useState(null)
  const [originalSize, setOriginalSize] = useState(0)
  const [compressedSize, setCompressedSize] = useState(0)
  const [quality, setQuality] = useState(0.8)
  const [format, setFormat] = useState('image/jpeg')
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    return () => {
      if (originalImage && originalImage.startsWith('blob:')) {
        URL.revokeObjectURL(originalImage)
      }
    }
  }, [originalImage])

  useEffect(() => {
    return () => {
      if (compressedImage && compressedImage.startsWith('blob:')) {
        URL.revokeObjectURL(compressedImage)
      }
    }
  }, [compressedImage])

  const compressImage = async (file, quality, format) => {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = (e) => {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          const ctx = canvas.getContext('2d')
          
          canvas.width = img.width
          canvas.height = img.height
          
          ctx.drawImage(img, 0, 0)
          
          canvas.toBlob((blob) => {
            resolve({
              blob,
              url: URL.createObjectURL(blob),
              size: blob.size
            })
          }, format, quality)
        }
        img.src = e.target.result
      }
      reader.readAsDataURL(file)
    })
  }

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return
    
    setOriginalSize(file.size)
    const originalUrl = URL.createObjectURL(file)
    setOriginalImage(originalUrl)
    
    const compressed = await compressImage(file, quality, format)
    setCompressedImage(compressed.url)
    setCompressedSize(compressed.size)
  }

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = () => {
    setIsDragging(false)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    handleFile(file)
  }

  const handleFileInput = (e) => {
    const file = e.target.files[0]
    handleFile(file)
  }

  const handleQualityChange = async (newQuality) => {
    setQuality(newQuality)
    if (originalImage) {
      const response = await fetch(originalImage)
      const blob = await response.blob()
      const file = new File([blob], 'image', { type: blob.type })
      const compressed = await compressImage(file, newQuality, format)
      setCompressedImage(compressed.url)
      setCompressedSize(compressed.size)
    }
  }

  const handleFormatChange = async (newFormat) => {
    setFormat(newFormat)
    if (originalImage) {
      const response = await fetch(originalImage)
      const blob = await response.blob()
      const file = new File([blob], 'image', { type: blob.type })
      const compressed = await compressImage(file, quality, newFormat)
      setCompressedImage(compressed.url)
      setCompressedSize(compressed.size)
    }
  }

  const downloadImage = async () => {
    if (!compressedImage) return
    
    try {
      // Fetch the blob from the blob URL
      const response = await fetch(compressedImage)
      const blob = await response.blob()
      
      // Create a new object URL from the blob
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.style.display = 'none'
      a.href = url
      
      // Get the correct file extension
      const ext = format.split('/')[1]
      a.download = `compressed.${ext}`
      
      // Append to body, click, and cleanup
      document.body.appendChild(a)
      a.click()
      
      // Cleanup
      setTimeout(() => {
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      }, 100)
    } catch (error) {
      console.error('Download failed:', error)
    }
  }

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i]
  }

  const compressionRate = originalSize > 0 
    ? Math.round((1 - compressedSize / originalSize) * 100) 
    : 0

  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      {/* Apple-style Header */}
      <header className="border-b border-gray-100 bg-white/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-[22px] font-semibold tracking-tight">EdgePic</span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-16 lg:py-24">
        {!originalImage ? (
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6 bg-gradient-to-b from-gray-900 via-gray-800 to-gray-600 bg-clip-text text-transparent leading-[1.1]">
              隐私优先<br className="hidden sm:block"/>图片压缩工具
            </h1>
            <p className="text-xl md:text-2xl text-gray-500 mb-16 leading-relaxed max-w-2xl mx-auto font-normal">
              所有处理均在浏览器本地完成<br/>
              零上传 · 零服务器 · 零隐私风险
            </p>

            <div
              className={`group relative overflow-hidden rounded-3xl border-2 border-dashed transition-all duration-500 ease-expo ${isDragging ? 'border-gray-900 bg-gray-50 scale-[1.02] shadow-2xl shadow-gray-900/10' : 'border-gray-200 hover:border-gray-400 hover:bg-gray-50/50 hover:shadow-xl hover:shadow-gray-900/5'}`}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileInput}
                className="hidden"
              />
              <div className="py-24 md:py-32 flex flex-col items-center justify-center cursor-pointer">
                <div className="w-20 h-20 mb-8 rounded-full bg-gray-100 flex items-center justify-center group-hover:scale-110 group-hover:bg-gray-900 transition-all duration-400 ease-spring">
                  <svg className="w-7 h-7 text-gray-500 group-hover:text-white transition-colors duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <p className="text-2xl font-semibold text-gray-900 mb-3 tracking-tight">
                  拖拽图片到这里
                </p>
                <p className="text-lg text-gray-500 mb-10">
                  或点击选择文件
                </p>
                <p className="text-xs text-gray-400 font-medium uppercase tracking-[0.15em]">
                  支持 JPG、PNG、WebP
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid lg:grid-cols-12 gap-12 items-start">
              
              <div className="lg:col-span-8 space-y-8">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-sm font-semibold text-gray-900">原图</span>
                      <span className="text-xs font-mono text-gray-500">{formatBytes(originalSize)}</span>
                    </div>
                    <div className="relative aspect-[4/3] rounded-2xl bg-gray-50 border border-gray-100 overflow-hidden flex items-center justify-center shadow-sm hover:shadow-md transition-shadow duration-300">
                      <img src={originalImage} alt="Original" className="max-w-full max-h-full object-contain p-4" />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-sm font-semibold text-gray-900">压缩后</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-green-600 bg-green-50 px-2.5 py-1 rounded-full">
                          -{compressionRate}%
                        </span>
                        <span className="text-xs font-mono text-gray-500">{formatBytes(compressedSize)}</span>
                      </div>
                    </div>
                    <div className="relative aspect-[4/3] rounded-2xl bg-gray-50 border border-gray-100 overflow-hidden flex items-center justify-center ring-1 ring-black/5 shadow-sm hover:shadow-md transition-shadow duration-300">
                      <img src={compressedImage} alt="Compressed" className="max-w-full max-h-full object-contain p-4" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-4">
                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-8 sticky top-24">
                  <div className="space-y-8">
                    
                    <div className="text-center p-8 bg-gray-50 rounded-2xl border border-gray-100">
                      <p className="text-sm text-gray-500 mb-2 font-medium">已节省空间</p>
                      <p className="text-4xl font-bold text-gray-900 tracking-tight">
                        {formatBytes(originalSize - compressedSize)}
                      </p>
                    </div>

                    <div className="space-y-5">
                      <div className="flex justify-between items-center">
                        <label className="text-sm font-semibold text-gray-900">压缩质量</label>
                        <span className="text-sm font-mono text-gray-500 bg-gray-100 px-3 py-1 rounded-lg">{Math.round(quality * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0.1"
                        max="1"
                        step="0.05"
                        value={quality}
                        onChange={(e) => handleQualityChange(parseFloat(e.target.value))}
                        className="w-full accent-black cursor-pointer"
                      />
                    </div>

                    <div className="space-y-4">
                      <label className="text-sm font-semibold text-gray-900 block">输出格式</label>
                      <div className="grid grid-cols-3 gap-2">
                        {['image/jpeg', 'image/png', 'image/webp'].map((fmt) => (
                          <button
                            key={fmt}
                            onClick={() => handleFormatChange(fmt)}
                            className={`px-4 py-3 rounded-xl text-xs font-semibold transition-all duration-200 ${format === fmt ? 'bg-gray-900 text-white shadow-lg shadow-gray-900/20 scale-105' : 'bg-gray-100 text-gray-700 hover:bg-gray-200 active:scale-95'}`}
                          >
                            {fmt.split('/')[1].toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-6 mt-6 border-t border-gray-100 flex flex-col gap-3">
                      <button
                        onClick={downloadImage}
                        className="w-full px-8 py-4 bg-gray-900 text-white rounded-full font-semibold hover:bg-gray-800 transition-all duration-200 active:scale-95 shadow-lg shadow-gray-900/20 hover:shadow-xl hover:shadow-gray-900/25 flex items-center justify-center gap-2.5"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                        </svg>
                        下载图片
                      </button>
                      
                      <button
                        onClick={() => {
                          setOriginalImage(null)
                          setCompressedImage(null)
                          setOriginalSize(0)
                          setCompressedSize(0)
                        }}
                        className="w-full px-8 py-4 bg-gray-100 text-gray-900 rounded-full font-semibold hover:bg-gray-200 transition-all duration-200 active:scale-95"
                      >
                        处理下一张
                      </button>
                    </div>

                  </div>
                </div>
              </div>

            </div>
          </div>
        )}
      </main>

      <footer className="py-10 text-center border-t border-gray-50 mt-auto">
        <p className="text-xs text-gray-400 tracking-wide">
          EdgePic © 2026 · 隐私优先的图片压缩工具
        </p>
      </footer>
    </div>
  )
}

export default App
