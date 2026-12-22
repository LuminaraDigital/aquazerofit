// Run after replacing a transparent portrait-hd.webp or variant-hd.webp.
// The web HD files are the masters. Chat and selection must show the same person.
import sharp from 'sharp';
import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../', import.meta.url));
const web = path.join(root, 'apps/web/public/coaches');
const android = path.join(root, 'apps/android/app/src/main/assets/coaches');
// Face centre X and crop top Y in a 300-unit-wide preview, measured from
// the top left. A raised fist can be higher than the head (e.g. Sanzō).
const faces = {
  akin: [122, 0],
  anderson: [162, 0],
  bjorn: [134, 0],
  carlos: [125, 0],
  craig: [147, 2],
  danial: [129, 0],
  dmitry: [145, 0],
  fabio: [151, 0],
  frank: [148, 0],
  gaius: [142, 0],
  george: [139, 0],
  jacare: [144, 4],
  jisu: [154, 0],
  kazushi: [143, 0],
  king: [122, 0],
  kwon: [141, 0],
  leon: [146, 0],
  mataemon: [173, 0],
  mike: [135, 0],
  ogun: [138, 0],
  paul: [128, 0],
  randall: [138, 0],
  reinier: [154, 0],
  rhys: [149, 0],
  rolando: [147, 0],
  ryoto: [132, 0],
  sanzo: [173, 36],
  sergio: [141, 0],
  terry: [143, 0],
  usman: [149, 0],
  uthman: [160, 0],
  zhang: [134, 0],
};

for (const [id, [x, y]] of Object.entries(faces)) {
  const src = path.join(web, id);
  const dest = path.join(android, id);
  await mkdir(dest, { recursive: true });
  if (id === 'akin') {
    for (const pose of ['guard.webp', 'lift.webp']) {
      await copyFile(path.join(src, pose), path.join(dest, pose));
    }
  }
  for (const file of await readdir(src)) {
    if (!['portrait-hd.webp', 'variant-hd.webp'].includes(file)) continue;
    const master = path.join(src, file);
    const image = sharp(master);
    const { width, height, hasAlpha } = await image.metadata();
    if (!hasAlpha || height < 1080) throw new Error('Expected transparent HD art at ' + master);
    const output = file.replace('-hd', '');
    await copyFile(master, path.join(dest, output));
    await image.clone().resize({ height: 1080 }).webp({ quality: 90 }).toFile(path.join(src, output));
    if (output !== 'portrait.webp') continue;
    const scale = width / 300;
    const side = Math.round((id === 'uthman' ? 130 : 106) * scale);
    const crop = { left: Math.round(x * scale - side / 2), top: Math.round(y * scale), width: side, height: side };
    const avatar = path.join(src, 'avatar.webp');
    await image.extract(crop).resize(320).webp({ quality: 94 }).toFile(avatar);
    await copyFile(avatar, path.join(dest, 'avatar.webp'));
  }
}
