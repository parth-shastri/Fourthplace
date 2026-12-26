import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const sourceDirectory = process.argv[2];
if (!sourceDirectory) throw new Error('Supply the directory that contains the uploaded artboards.');
const assets = path.join(root, 'frontend/public/assets');
const manifestPath = path.join(root, 'frontend/src/lib/image-assets.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const sources = JSON.parse(fs.readFileSync(path.join(root, 'docs/editorial-sources.json'), 'utf8'));

function build(source, folder, name, description) {
  const directory = path.join(assets, folder);
  fs.mkdirSync(directory, { recursive: true });
  const [width, height] = execFileSync('magick', ['identify', '-format', '%w %h', source], { encoding: 'utf8' }).trim().split(' ').map(Number);
  const variants = [];
  for (const size of [640, 1280, width].filter((value, index, values) => value <= width && values.indexOf(value) === index).sort((a, b) => a - b)) {
    const file = name + (size === width ? '' : '-' + size) + '.webp';
    execFileSync('magick', [source, '-filter', 'Lanczos', '-resize', String(size), '-strip', '-quality', '90', path.join(directory, file)]);
    variants.push({ src: '/assets/' + folder + '/' + file, width: size });
  }
  const key = '/assets/' + folder + '/' + name + '.webp';
  manifest[key] = { sourceWidth: width, sourceHeight: height, width, height, engine: 'Source image, Lanczos variants', description, variants };
  return key;
}

for (const source of sources) {
  build(path.join(sourceDirectory, source.source), 'editorial', source.name, source.description);
}

const gradeManifest = process.argv[3];
if (gradeManifest) {
  for (const source of JSON.parse(fs.readFileSync(gradeManifest, 'utf8'))) {
    build(source.path, 'mood', source.name, source.description || 'Warm photo treatment of the existing café photograph');
  }
}

const footerSource = process.argv[4];
if (footerSource) {
  const target = path.join(assets, 'footer-courtyard-wash.png');
  fs.copyFileSync(footerSource, target);
  const key = build(target, 'enhanced', 'footer-courtyard-wash', 'The café furniture, plants, roof, and rope-hung lights in watercolor');
  manifest['/assets/footer-courtyard-wash.png'] = manifest[key];
  delete manifest[key];
}

fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
