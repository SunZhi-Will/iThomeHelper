/**
 * 生成不同尺寸的圖示檔案
 * 使用Node.js和sharp套件來處理圖示
 */

const fs = require('fs');
const path = require('path');

// 如果沒有sharp套件，使用簡單的複製方式
const generateIcons = () => {
  // 使用新設計的LOGO
  const svgPath = path.join(__dirname, '../src/assets/logo-minimal.svg');
  const outputDir = path.join(__dirname, '../src/assets');

  // 讀取SVG內容
  const svgContent = fs.readFileSync(svgPath, 'utf8');

  // 生成不同尺寸的SVG
  const sizes = [16, 48, 128];

  sizes.forEach(size => {
    // 修改SVG的viewBox和尺寸
    const modifiedSvg = svgContent
      .replace(/width="128"/, `width="${size}"`)
      .replace(/height="128"/, `height="${size}"`)
      .replace(/viewBox="0 0 128 128"/, `viewBox="0 0 128 128"`);

    // 寫入檔案
    const outputPath = path.join(outputDir, `icon${size}.svg`);
    fs.writeFileSync(outputPath, modifiedSvg);

    console.log(`Generated icon${size}.svg`);
  });

  // 複製為PNG檔案（如果需要的話）
  sizes.forEach(size => {
    const svgPath = path.join(outputDir, `icon${size}.svg`);
    const pngPath = path.join(outputDir, `icon${size}.png`);

    // 這裡可以添加SVG轉PNG的邏輯
    // 目前先複製SVG檔案
    fs.copyFileSync(svgPath, pngPath);
    console.log(`Generated icon${size}.png`);
  });
};

// 執行圖示生成
try {
  generateIcons();
  console.log('圖示生成完成！');
} catch (error) {
  console.error('圖示生成失敗:', error);
}
