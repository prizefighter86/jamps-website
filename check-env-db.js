require('dotenv').config();
const url = process.env.DATABASE_URL;
if (!url) {
    console.log('DATABASE_URL is not set');
} else {
    try {
        const parsed = new URL(url.replace('postgresql://', 'http://')); // simplified parsing
        console.log('Database Host:', parsed.hostname);
        console.log('Database Name:', parsed.pathname.substring(1));
    } catch (e) {
        console.log('Error parsing URL:', e.message);
    }
}
