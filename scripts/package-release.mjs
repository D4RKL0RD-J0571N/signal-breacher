import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
const version = pkg.version || '1.0.0';

const distDir = path.join(rootDir, 'dist');
if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  throw new Error(
    'Missing dist/index.html. Run `npm run build` before `npm run package:release`.'
  );
}

const releaseDir = path.join(rootDir, 'release');
const bundleName = `Signal-Breacher-v${version}-Web`;
const stagingRoot = path.join(releaseDir, 'staging');
const stagingBundleDir = path.join(stagingRoot, bundleName);
const zipPath = path.join(releaseDir, `${bundleName}.zip`);
const checksumPath = path.join(releaseDir, 'SHA256SUMS.txt');

fs.rmSync(stagingRoot, { recursive: true, force: true });
fs.rmSync(zipPath, { force: true });
fs.mkdirSync(stagingBundleDir, { recursive: true });

fs.cpSync(distDir, path.join(stagingBundleDir, 'dist'), { recursive: true });
for (const docFile of ['README.md', 'LICENSE']) {
  const src = path.join(rootDir, docFile);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(stagingBundleDir, docFile));
  }
}

if (process.platform === 'win32') {
  const escapedSrc = stagingBundleDir.replace(/'/g, "''");
  const escapedZip = zipPath.replace(/'/g, "''");
  execFileSync(
    'powershell',
    [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path '${escapedSrc}' -DestinationPath '${escapedZip}' -Force`,
    ],
    { stdio: 'inherit' }
  );
} else {
  execFileSync('zip', ['-r', zipPath, bundleName], {
    cwd: stagingRoot,
    stdio: 'inherit',
  });
}

fs.rmSync(stagingRoot, { recursive: true, force: true });

const zipBuffer = fs.readFileSync(zipPath);
const sha256 = createHash('sha256').update(zipBuffer).digest('hex');
fs.writeFileSync(checksumPath, `${sha256}  ${path.basename(zipPath)}\n`, 'utf8');

console.log(`Packaged ${path.relative(rootDir, zipPath)} (${zipBuffer.length} bytes)`);
console.log(`SHA-256: ${sha256}`);
