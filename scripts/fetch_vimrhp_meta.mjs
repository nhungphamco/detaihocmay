import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('data/vimrhp_fashion');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

async function downloadFile(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(dest, buf);
  console.log(`Saved ${dest} (${(buf.length / (1024 * 1024)).toFixed(2)} MB)`);
}

async function main() {
  const rootTree = await fetchJson('https://huggingface.co/api/datasets/trucmtnguyen/ViMRHP/tree/main');
  const annTree = await fetchJson('https://huggingface.co/api/datasets/trucmtnguyen/ViMRHP/tree/main/Annotation');

  console.log('=== Root files ===');
  for (const item of rootTree) {
    const mb = item.size ? (item.size / (1024 * 1024)).toFixed(2) + ' MB' : 'dir';
    console.log(`${item.path.padEnd(28)} ${mb}`);
  }

  console.log('\n=== Fashion Annotation files ===');
  for (const item of annTree.filter((x) => x.path.includes('Fashion'))) {
    const mb = item.size ? (item.size / (1024 * 1024)).toFixed(2) + ' MB' : 'dir';
    console.log(`${item.path.padEnd(36)} ${mb}`);
  }

  const base = 'https://huggingface.co/datasets/trucmtnguyen/ViMRHP/resolve/main/';
  const files = [
    ['ViMRHP.py', 'ViMRHP.py'],
    ['README.md', 'README.md'],
    ['Annotation/Fashion-train.json', 'Fashion-train.json'],
    ['Annotation/Fashion-dev.json', 'Fashion-dev.json'],
    ['Annotation/Fashion-test.json', 'Fashion-test.json'],
  ];

  console.log('\n=== Downloading metadata & Fashion JSONs ===');
  for (const [remote, local] of files) {
    await downloadFile(base + remote, path.join(OUT_DIR, local));
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
