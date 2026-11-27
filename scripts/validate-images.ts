const fs = require('fs');
const path = require('path');

// 像素世界（相册）slug 列表，图片统一放在 public/pixel-art/<slug>.png
const pixelWorlds = [
  'new-zealand',
  'tokyo',
  'bali',
  'iceland',
  'morocco',
  'urban-portraits',
  'harvest',
  'little-ones',
];

interface ValidationResult {
  hasErrors: boolean;
  totalImages: number;
  validatedImages: number;
  errors: string[];
}

function validateImages(dryRun: boolean = false): ValidationResult {
  const pixelArtDir = path.join(process.cwd(), 'public', 'pixel-art');
  const result: ValidationResult = {
    hasErrors: false,
    totalImages: pixelWorlds.length,
    validatedImages: 0,
    errors: [],
  };

  console.log('🔍 Starting pixel art validation...');
  if (dryRun) {
    console.log('⚠️  Running in dry-run mode - will not fail the build\n');
  }

  pixelWorlds.forEach((slug) => {
    // 封面图
    const coverPath = path.join(pixelArtDir, `${slug}.png`);
    if (!fs.existsSync(coverPath)) {
      const error = `Pixel art missing: pixel-art/${slug}.png`;
      result.errors.push(error);
      console.error(`❌ ${error}`);
      result.hasErrors = true;
    } else {
      result.validatedImages++;
      console.log(`✅ ${slug}.png`);
    }

    // 补充场景图 -2 / -3 / -4
    for (let i = 2; i <= 4; i++) {
      const extraPath = path.join(pixelArtDir, slug, `${slug}-${i}.png`);
      if (!fs.existsSync(extraPath)) {
        const error = `Pixel art missing: pixel-art/${slug}/${slug}-${i}.png`;
        result.errors.push(error);
        console.error(`❌ ${error}`);
        result.hasErrors = true;
      } else {
        result.validatedImages++;
        console.log(`✅ ${slug}/${slug}-${i}.png`);
      }
    }
  });

  console.log('\n📊 Validation Summary:');
  console.log(`Total pixel worlds: ${result.totalImages}`);
  console.log(`Validated: ${result.validatedImages}`);
  console.log(`Missing: ${pixelWorlds.length * 4 - result.validatedImages}`);

  if (result.hasErrors) {
    console.log(`\n❌ Errors: ${result.errors.length}`);
    result.errors.forEach((error) => console.log(`  - ${error}`));

    if (!dryRun) {
      console.error('\n❌ Pixel art validation failed.');
      process.exit(1);
    } else {
      console.log('\n⚠️  Dry run completed with errors. Build will continue.');
    }
  } else {
    console.log('\n✅ All pixel art validated successfully!');
  }

  return result;
}

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
validateImages(dryRun);
