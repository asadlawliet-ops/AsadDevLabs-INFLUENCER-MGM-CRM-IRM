import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const apiDir = path.join(root, 'src', 'app', 'api');
const backupDir = path.join(root, '_api_backup');

const moved = fs.existsSync(apiDir);
if (moved) {
  if (fs.existsSync(backupDir)) {
    fs.rmSync(backupDir, { recursive: true, force: true });
  }
  fs.renameSync(apiDir, backupDir);
}

try {
  const nextBin = path.join(
    root,
    'node_modules',
    'next',
    'dist',
    'bin',
    'next'
  );
  const result = spawnSync(process.execPath, [nextBin, 'build'], {
    stdio: 'inherit',
    env: {
      ...process.env,
      GITHUB_PAGES: '1',
      NEXT_PUBLIC_BASE_PATH:
        process.env.NEXT_PUBLIC_BASE_PATH ?? '/AsadDevLabs-INFLUENCER-MGM-CRM-IRM',
    },
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
} finally {
  if (moved && fs.existsSync(backupDir)) {
    fs.renameSync(backupDir, apiDir);
  }
}
