const fs = require('fs');
const content = fs.readFileSync('src/app/developer/dashboard/page.tsx', 'utf8');
const lines = content.split('\n');
const line = lines[821]; // 822 in 1-indexed
console.log('Line 822 (0-indexed 821):');
console.log(JSON.stringify(line));
console.log('Hex:');
console.log(Buffer.from(line).toString('hex'));
