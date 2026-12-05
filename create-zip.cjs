const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const projectRoot = __dirname;
const zipPath = path.join(projectRoot, 'la-chica-de-los-plumones.zip');

// Remove existing zip if exists
if (fs.existsSync(zipPath)) {
  fs.unlinkSync(zipPath);
}

// Files/directories to exclude
const excludePatterns = [
  'node_modules',
  'dist',
  '.git',
  '.gitignore',
  '*.log',
  '*.zip',
  '.DS_Store',
  'create-zip.js',
  '.claude',
  'a176f67e-bad6-4431-bfbb-2b15cc440f8c.jsonl',
  'MEMORY.md'
];

function shouldExclude(relPath) {
  const normalized = relPath.replace(/\\/g, '/');
  return excludePatterns.some(pattern => {
    if (pattern.includes('*')) {
      const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
      return regex.test(normalized) || regex.test(normalized.split('/').pop() || '');
    }
    return normalized.startsWith(pattern + '/') || normalized === pattern;
  });
}

function getFiles(dir, baseDir = '') {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.join(baseDir, entry.name).replace(/\\/g, '/');

    if (shouldExclude(relPath)) continue;

    if (entry.isDirectory()) {
      files.push(...getFiles(fullPath, relPath));
    } else {
      files.push({ fullPath, relPath });
    }
  }

  return files;
}

console.log('Collecting files...');
const files = getFiles(projectRoot);
console.log(`Found ${files.length} files to include`);

// Create a temporary directory with the structure
const tempDir = path.join(projectRoot, '.zip-temp');
if (fs.existsSync(tempDir)) {
  fs.rmSync(tempDir, { recursive: true });
}
fs.mkdirSync(tempDir, { recursive: true });

for (const { fullPath, relPath } of files) {
  const destPath = path.join(tempDir, relPath);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.copyFileSync(fullPath, destPath);
}

console.log('Creating ZIP archive...');
try {
  // Use PowerShell to create the zip from the temp directory
  const psCommand = `Compress-Archive -Path "${tempDir}\\*" -DestinationPath "${zipPath}" -Force`;
  execSync(`powershell -Command "${psCommand}"`, { stdio: 'inherit' });
  console.log('ZIP created successfully!');
} catch (error) {
  console.error('Error creating ZIP:', error.message);
  process.exit(1);
} finally {
  // Clean up temp directory
  if (fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true });
  }
  // Clean up this script
  fs.unlinkSync(__filename);
}

console.log(`ZIP saved to: ${zipPath}`);
const stats = fs.statSync(zipPath);
console.log(`Size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);