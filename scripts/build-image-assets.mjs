import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const root = process.cwd();
const assets = path.join(root, 'frontend/public/assets');
const binary = process.env.FP_UPSCALER_BIN;
const modelPath = process.env.FP_UPSCALER_MODELS;
const work = process.env.FP_IMAGE_WORK || '/tmp/fp-upscale-work';
if (!binary || !modelPath) throw new Error('Set FP_UPSCALER_BIN and FP_UPSCALER_MODELS.');
fs.mkdirSync(work, { recursive: true });
fs.mkdirSync(path.join(assets, 'enhanced'), { recursive: true });
const inputs = [
  'cafe-hero.webp',
  'footer-ink-wash.png',
  ...(fs.existsSync(path.join(assets, 'footer-courtyard-wash.png')) ? ['footer-courtyard-wash.png'] : []),
  ...fs.readdirSync(path.join(assets, 'photos')).map(name => 'photos/' + name),
  ...fs.readdirSync(path.join(assets, 'menu')).map(name => 'menu/' + name),
];
const manifestPath = path.join(root, 'frontend/src/lib/image-assets.json');
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {};
for (const relative of inputs) {
  const source = path.join(assets, relative);
  const name = path.parse(relative).name;
  const output = path.join(assets, 'enhanced', name+'.webp');
  const [width,height] = execFileSync('magick',['identify','-format','%w %h',source],{encoding:'utf8'}).trim().split(' ').map(Number);
  const printed = relative.startsWith('menu/');
  let master = source;
  const engine = printed || Math.max(width,height)>2048 ? 'Lanczos' : 'Real-ESRGAN x4plus';
  if (engine !== 'Lanczos') {
    master = path.join(work,name+'-4x.png');
    if (!fs.existsSync(master)) execFileSync(binary,['-i',source,'-o',master,'-m',modelPath,'-n','realesrgan-x4plus','-s','4','-t','192','-j','1:1:1'],{stdio:'ignore'});
  }
  const targetWidth = relative==='cafe-hero.webp' ? width*4 : width*2;
  execFileSync('magick',[master,'-filter','Lanczos','-resize',String(targetWidth),'-strip','-quality','90',output],{stdio:'ignore'});
  const variants=[];
  for (const size of (relative.startsWith('footer-') ? [640,1280,2172] : [640,1280])) {
    if (size>=targetWidth) continue;
    const filename=name+'-'+size+'.webp';
    execFileSync('magick',[output,'-filter','Lanczos','-resize',String(size),'-strip','-quality','87',path.join(assets,'enhanced',filename)],{stdio:'ignore'});
    variants.push({src:'/assets/enhanced/'+filename,width:size});
  }
  variants.push({src:'/assets/enhanced/'+name+'.webp',width:targetWidth});
  manifest['/assets/'+relative]={sourceWidth:width,sourceHeight:height,width:targetWidth,height:Math.round(height*targetWidth/width),engine,variants};
  console.log(relative+' -> '+targetWidth+' pixels, '+engine);
  fs.writeFileSync(path.join(root,'frontend/src/lib/image-assets.json'),JSON.stringify(manifest,null,2)+'\n');
}
