
const fs = require('fs');
const path = require('path');

const envPath = path.join(process.cwd(), '.env');
const vars = [
    'NEXTAUTH_SECRET',
    'NEXTAUTH_URL',
    'GITHUB_TOKEN',
    'GITHUB_ORG',
    'DATABASE_URL'
];

if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    console.log('--- .env Check ---');
    vars.forEach(v => {
        const regex = new RegExp(`^${v}=`, 'm');
        console.log(`${v}: ${regex.test(content) ? 'SET' : 'MISSING'}`);
    });
} else {
    console.log('.env file not found');
}
