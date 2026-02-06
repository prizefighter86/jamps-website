const fs = require('fs');
const content = fs.readFileSync('src/app/developer/dashboard/page.tsx', 'utf8');
const lines = content.split('\n');
for (let i = 1249; i < 1300; i++) {
    console.log(`${i + 1}|${lines[i]}|`);
}
