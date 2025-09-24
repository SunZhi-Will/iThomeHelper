const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

/**
 * 將圖片調整為1280x800尺寸並加上白色背景
 * @param {string} inputPath - 輸入圖片路徑
 * @param {string} outputPath - 輸出圖片路徑
 */
async function resizeImageWithWhiteBackground(inputPath, outputPath) {
  try {
    console.log(`處理圖片: ${inputPath}`);
    
    // 讀取原始圖片資訊
    const imageInfo = await sharp(inputPath).metadata();
    console.log(`原始尺寸: ${imageInfo.width}x${imageInfo.height}`);
    
    // 計算縮放比例，保持長寬比
    const targetWidth = 1280;
    const targetHeight = 800;
    const scaleX = targetWidth / imageInfo.width;
    const scaleY = targetHeight / imageInfo.height;
    const scale = Math.min(scaleX, scaleY); // 使用較小的比例以確保圖片完全適合目標尺寸
    
    const newWidth = Math.round(imageInfo.width * scale);
    const newHeight = Math.round(imageInfo.height * scale);
    
    console.log(`縮放後尺寸: ${newWidth}x${newHeight}`);
    
    // 創建白色背景
    const whiteBackground = sharp({
      create: {
        width: targetWidth,
        height: targetHeight,
        channels: 3,
        background: { r: 255, g: 255, b: 255 } // 白色背景
      }
    });
    
    // 調整圖片尺寸並合成到白色背景上
    const resizedImage = await sharp(inputPath)
      .resize(newWidth, newHeight, {
        fit: 'inside',
        withoutEnlargement: false
      })
      .png()
      .toBuffer();
    
    // 計算居中位置
    const left = Math.round((targetWidth - newWidth) / 2);
    const top = Math.round((targetHeight - newHeight) / 2);
    
    // 將調整後的圖片合成到白色背景上
    await whiteBackground
      .composite([{
        input: resizedImage,
        left: left,
        top: top
      }])
      .png()
      .toFile(outputPath);
    
    console.log(`✅ 完成處理: ${outputPath}`);
    console.log(`   最終尺寸: ${targetWidth}x${targetHeight}`);
    console.log(`   圖片位置: 居中 (${left}, ${top})`);
    console.log('');
    
  } catch (error) {
    console.error(`❌ 處理圖片失敗 ${inputPath}:`, error.message);
  }
}

/**
 * 處理image資料夾中的所有圖片
 */
async function processAllImages() {
  const imageDir = path.join(__dirname, '..', 'image');
  const outputDir = path.join(__dirname, '..', 'image', 'resized');
  
  // 創建輸出資料夾
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
    console.log('📁 創建輸出資料夾:', outputDir);
  }
  
  // 讀取image資料夾中的所有檔案
  const files = fs.readdirSync(imageDir);
  const imageFiles = files.filter(file => {
    const ext = path.extname(file).toLowerCase();
    return ['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'].includes(ext);
  });
  
  if (imageFiles.length === 0) {
    console.log('❌ 在image資料夾中沒有找到圖片檔案');
    return;
  }
  
  console.log(`🔍 找到 ${imageFiles.length} 張圖片需要處理:`);
  imageFiles.forEach(file => console.log(`   - ${file}`));
  console.log('');
  
  // 處理每張圖片
  for (const file of imageFiles) {
    const inputPath = path.join(imageDir, file);
    const outputPath = path.join(outputDir, `resized_${file}`);
    await resizeImageWithWhiteBackground(inputPath, outputPath);
  }
  
  console.log('🎉 所有圖片處理完成！');
  console.log(`📂 處理後的圖片保存在: ${outputDir}`);
}

// 執行處理
if (require.main === module) {
  processAllImages().catch(console.error);
}

module.exports = { resizeImageWithWhiteBackground, processAllImages };
