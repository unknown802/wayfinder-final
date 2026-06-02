const fs = require('fs');
const files = [
  'src/pages/Landmarks/Landmarks.jsx',
  'src/pages/Routes/RoutesPage.jsx',
  'src/pages/QRCodes/QRCodes.jsx'
];
files.forEach(f => {
  let content = fs.readFileSync(f, 'utf8');
  // Match literal backslash followed by backtick and replace with backtick
  content = content.replace(/\\`/g, '`');
  fs.writeFileSync(f, content);
  console.log('Fixed', f);
});
