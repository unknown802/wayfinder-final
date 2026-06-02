const fs = require('fs');
const path = require('path');
const dir = 'controllers';
fs.readdirSync(dir).forEach(file => {
  if (file.endsWith('.js')) {
    const p = path.join(dir, file);
    let cnt = fs.readFileSync(p, 'utf8');
    cnt = cnt.replace(/\\`/g, '`');
    fs.writeFileSync(p, cnt);
    console.log('Fixed', p);
  }
});
