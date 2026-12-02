/**
 * Re-applies New Architecture–safe image-picker fixes after npm install.
 * Source of truth: patches/react-native-image-picker-8.3.0/
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const pkgRoot = path.join(root, 'node_modules', 'react-native-image-picker');
const vendor = path.join(root, 'patches', 'react-native-image-picker-8.3.0');

const copies = [
  [
    path.join(vendor, 'android', 'ImagePickerModuleImpl.java'),
    path.join(
      pkgRoot,
      'android',
      'src',
      'main',
      'java',
      'com',
      'imagepicker',
      'ImagePickerModuleImpl.java',
    ),
  ],
  [
    path.join(vendor, 'android', 'Utils.java'),
    path.join(pkgRoot, 'android', 'src', 'main', 'java', 'com', 'imagepicker', 'Utils.java'),
  ],
  [
    path.join(vendor, 'js', 'native.ts'),
    path.join(pkgRoot, 'src', 'platforms', 'native.ts'),
  ],
];

if (!fs.existsSync(pkgRoot)) {
  console.warn('[apply-image-picker-fix] react-native-image-picker not installed; skip');
  process.exit(0);
}

for (const [from, to] of copies) {
  if (!fs.existsSync(from)) {
    console.error('[apply-image-picker-fix] missing vendor file', from);
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  console.log('[apply-image-picker-fix] applied', path.relative(root, to));
}
