import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

/** Computes lowercase SHA-256 hex digest for a file on disk. */
function hashFileSha256(filePath) {
  const buf = fs.readFileSync(filePath);
  return { sha256: createHash('sha256').update(buf).digest('hex'), bytes: buf.length };
}

/** Creates a zip archive from a directory or wildcard source path across Windows/POSIX. */
function createZipArchive(sourcePath, cwdDir, zipArg, destZipPath) {
  fs.rmSync(destZipPath, { force: true });
  if (process.platform === 'win32') {
    const escapedSrc = sourcePath.replace(/'/g, "''");
    const escapedZip = destZipPath.replace(/'/g, "''");
    execFileSync(
      'powershell',
      [
        '-NoProfile',
        '-Command',
        `Compress-Archive -Path '${escapedSrc}' -DestinationPath '${escapedZip}' -Force`,
      ],
      { stdio: 'inherit' }
    );
    return;
  }
  execFileSync('zip', ['-r', destZipPath, zipArg], { cwd: cwdDir, stdio: 'inherit' });
}

/** Copies README.md and LICENSE if present into targetDir. */
function copyReleaseDocs(targetDir) {
  for (const docFile of ['README.md', 'LICENSE']) {
    const src = path.join(rootDir, docFile);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(targetDir, docFile));
    }
  }
}

/** Writes zero-dependency Windows, macOS/Linux launchers and README into portableDir. */
function writePortableLaunchers(portableDir, version) {
  const batContent = [
    '@echo off',
    'setlocal',
    'title Signal Breacher Portable Server',
    'cd /d "%~dp0"',
    'echo Starting Signal Breacher v' + version + ' on http://127.0.0.1:4173 ...',
    'echo Keep this window open while playing. Press Ctrl+C or close window to stop.',
    'powershell -NoProfile -ExecutionPolicy Bypass -Command ^',
    '"$root = (Resolve-Path \'.\\dist\').Path; ^',
    '$mime = @{ \'.html\'=\'text/html; charset=utf-8\'; \'.js\'=\'application/javascript; charset=utf-8\'; \'.css\'=\'text/css; charset=utf-8\'; \'.png\'=\'image/png\'; \'.jpg\'=\'image/jpeg\'; \'.svg\'=\'image/svg+xml\'; \'.json\'=\'application/json\'; \'.mp3\'=\'audio/mpeg\'; \'.ogg\'=\'audio/ogg\'; \'.wav\'=\'audio/wav\'; \'.ico\'=\'image/x-icon\'; \'.woff2\'=\'font/woff2\' }; ^',
    '$l = [System.Net.HttpListener]::new(); $l.Prefixes.Add(\'http://127.0.0.1:4173/\'); $l.Start(); ^',
    'Start-Process \'http://127.0.0.1:4173/\'; ^',
    'try { while ($l.IsListening) { $ctx = $l.GetContext(); $rel = $ctx.Request.Url.AbsolutePath.TrimStart(\'/\'); if (-not $rel) { $rel = \'index.html\' }; $fp = Join-Path $root ($rel -replace \'/\', \'\\\'); if (-not (Test-Path $fp -PathType Leaf)) { $fp = Join-Path $root \'index.html\' }; $ext = [System.IO.Path]::GetExtension($fp).ToLowerInvariant(); $ctx.Response.ContentType = if ($mime.ContainsKey($ext)) { $mime[$ext] } else { \'application/octet-stream\' }; $bytes = [System.IO.File]::ReadAllBytes($fp); $ctx.Response.ContentLength64 = $bytes.Length; $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length); $ctx.Response.Close(); } } finally { $l.Stop() }"',
    '',
  ].join('\r\n');

  const shContent = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    'cd "$(dirname "$0")"',
    'URL="http://127.0.0.1:4173/"',
    'echo "Starting Signal Breacher v' + version + ' at $URL (Ctrl+C to stop)..."',
    'if command -v open >/dev/null 2>&1; then (sleep 1 && open "$URL") &',
    'elif command -v xdg-open >/dev/null 2>&1; then (sleep 1 && xdg-open "$URL") & fi',
    'if command -v python3 >/dev/null 2>&1; then',
    '  exec python3 -m http.server 4173 --bind 127.0.0.1 --directory dist',
    'elif command -v npx >/dev/null 2>&1; then',
    '  exec npx --yes serve -l 4173 dist',
    'else',
    '  echo "Install python3 or Node.js to serve ./dist over HTTP." >&2',
    '  exit 1',
    'fi',
    '',
  ].join('\n');

  const readmeContent = [
    `SIGNAL BREACHER v${version} — PORTABLE DISTRIBUTION`,
    '====================================================',
    '',
    'Why a local HTTP launcher?',
    'Modern browsers block ES module imports from file:// URLs, so Signal Breacher',
    'ships with lightweight one-click local launchers serving the ./dist folder.',
    '',
    '- Windows: Double-click play-windows.bat (uses built-in Windows PowerShell; no install needed).',
    '- macOS / Linux: Run ./play-mac-linux.sh (uses python3 or npx serve).',
    '- Static hosts / itch.io: Upload the contents of ./dist/ directly.',
    '',
  ].join('\n');

  fs.writeFileSync(path.join(portableDir, 'play-windows.bat'), batContent, 'utf8');
  const shPath = path.join(portableDir, 'play-mac-linux.sh');
  fs.writeFileSync(shPath, shContent, 'utf8');
  try {
    fs.chmodSync(shPath, 0o755);
  } catch {
    // Ignore on filesystems without POSIX mode bits
  }
  fs.writeFileSync(path.join(portableDir, 'PORTABLE_README.txt'), readmeContent, 'utf8');
}

/** Packages root-level itch.io HTML5 archive (`release/Signal-Breacher-v<ver>-Itchio.zip`). */
function packageItchArchive(distDir, releaseDir, version) {
  const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  if (!indexHtml.includes('./assets/')) {
    throw new Error('dist/index.html must reference relative ./assets/ paths for itch.io hosting.');
  }
  const zipName = `Signal-Breacher-v${version}-Itchio.zip`;
  const zipPath = path.join(releaseDir, zipName);
  createZipArchive(path.join(distDir, '*'), distDir, '.', zipPath);
  const { sha256, bytes } = hashFileSha256(zipPath);
  fs.writeFileSync(path.join(releaseDir, 'ITCH_SHA256SUMS.txt'), `${sha256}  ${zipName}\n`, 'utf8');
  console.log(`Packaged itch.io root archive: ${path.relative(rootDir, zipPath)} (${bytes} bytes)`);
  console.log(`SHA-256: ${sha256}`);
  return { zipName, sha256 };
}

/** Clears a directory safely even if Windows Explorer holds an open handle on the folder itself. */
function emptyDirectory(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    return;
  }
  try {
    fs.rmSync(dirPath, { recursive: true, force: true, maxRetries: 4 });
    fs.mkdirSync(dirPath, { recursive: true });
  } catch (err) {
    if (err && (err.code === 'EBUSY' || err.code === 'EPERM')) {
      for (const entry of fs.readdirSync(dirPath)) {
        fs.rmSync(path.join(dirPath, entry), { recursive: true, force: true, maxRetries: 4 });
      }
      return;
    }
    throw err;
  }
}

/** Packages standalone unpacked portable folder + zip (`release/Signal-Breacher-v<ver>-Portable*`). */
function packagePortableBundle(distDir, releaseDir, version) {
  const portableName = `Signal-Breacher-v${version}-Portable`;
  const portableDir = path.join(releaseDir, portableName);
  const zipName = `${portableName}.zip`;
  const zipPath = path.join(releaseDir, zipName);

  emptyDirectory(portableDir);
  fs.cpSync(distDir, path.join(portableDir, 'dist'), { recursive: true, force: true });
  copyReleaseDocs(portableDir);
  writePortableLaunchers(portableDir, version);

  createZipArchive(portableDir, releaseDir, portableName, zipPath);
  const { sha256, bytes } = hashFileSha256(zipPath);
  console.log(`Packaged portable folder: ${path.relative(rootDir, portableDir)}/`);
  console.log(`Packaged portable archive: ${path.relative(rootDir, zipPath)} (${bytes} bytes)`);
  console.log(`SHA-256: ${sha256}`);
  return { zipName, sha256 };
}

/** Packages standard Web archive (`release/Signal-Breacher-v<ver>-Web.zip`). */
function packageWebBundle(distDir, releaseDir, version) {
  const bundleName = `Signal-Breacher-v${version}-Web`;
  const stagingRoot = path.join(releaseDir, 'staging');
  const stagingBundleDir = path.join(stagingRoot, bundleName);
  const zipName = `${bundleName}.zip`;
  const zipPath = path.join(releaseDir, zipName);

  fs.rmSync(stagingRoot, { recursive: true, force: true });
  fs.mkdirSync(stagingBundleDir, { recursive: true });
  fs.cpSync(distDir, path.join(stagingBundleDir, 'dist'), { recursive: true });
  copyReleaseDocs(stagingBundleDir);

  createZipArchive(stagingBundleDir, stagingRoot, bundleName, zipPath);
  fs.rmSync(stagingRoot, { recursive: true, force: true });
  const { sha256, bytes } = hashFileSha256(zipPath);
  console.log(`Packaged ${path.relative(rootDir, zipPath)} (${bytes} bytes)`);
  console.log(`SHA-256: ${sha256}`);
  return { zipName, sha256 };
}

/** Packages signed release APK if present, otherwise falls back to installable debug APK. */
function packageAndroidApk(releaseDir, version, required) {
  const releaseApk = path.join(rootDir, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
  const debugApk = path.join(rootDir, 'android', 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
  const apkSrc = fs.existsSync(releaseApk) ? releaseApk : fs.existsSync(debugApk) ? debugApk : null;
  if (!apkSrc) {
    if (required) {
      throw new Error('Missing compiled APK under android/app/build/outputs/apk/. Run Gradle assembleRelease or assembleDebug first.');
    }
    return null;
  }
  const suffix = apkSrc === releaseApk ? 'Android' : 'Android-debug';
  const outName = `Signal-Breacher-v${version}-${suffix}.apk`;
  const outPath = path.join(releaseDir, outName);
  fs.copyFileSync(apkSrc, outPath);
  const { sha256, bytes } = hashFileSha256(outPath);
  console.log(`Packaged Android APK: ${path.relative(rootDir, outPath)} (${bytes} bytes)`);
  console.log(`SHA-256: ${sha256}`);
  return { zipName: outName, sha256 };
}

/** Entrypoint selecting Web, Itch, Portable, Android, or All release targets. */
function main() {
  const args = new Set(process.argv.slice(2));
  const runAll = args.has('--all');
  const runItch = runAll || args.has('--itch');
  const runPortable = runAll || args.has('--portable');
  const runAndroid = runAll || args.has('--android');
  const runWeb = runAll || (!runItch && !runPortable && !runAndroid);

  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const version = pkg.version || '1.0.0';
  const distDir = path.join(rootDir, 'dist');
  const releaseDir = path.join(rootDir, 'release');

  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    throw new Error('Missing dist/index.html. Run `npm run build` before packaging.');
  }
  fs.mkdirSync(releaseDir, { recursive: true });

  const checksumLines = [];
  if (runWeb) {
    const res = packageWebBundle(distDir, releaseDir, version);
    checksumLines.push(`${res.sha256}  ${res.zipName}`);
  }
  if (runPortable) {
    const res = packagePortableBundle(distDir, releaseDir, version);
    checksumLines.push(`${res.sha256}  ${res.zipName}`);
  }
  if (runItch) {
    const res = packageItchArchive(distDir, releaseDir, version);
    checksumLines.push(`${res.sha256}  ${res.zipName}`);
  }
  if (runAndroid) {
    const res = packageAndroidApk(releaseDir, version, args.has('--android') && !runAll);
    if (res) {
      checksumLines.push(`${res.sha256}  ${res.zipName}`);
    }
  }

  if (checksumLines.length > 0 && (runWeb || runPortable || runAndroid || runAll)) {
    fs.writeFileSync(
      path.join(releaseDir, 'SHA256SUMS.txt'),
      `${checksumLines.join('\n')}\n`,
      'utf8'
    );
  }
}

main();
