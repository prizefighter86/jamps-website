require('dotenv').config();
const { Client } = require('pg');

async function testConnection() {
    const client = new Client({
        connectionString: process.env.DATABASE_URL,
    });

    try {
        await client.connect();
        console.log('Successfully connected to the database!');
        const res = await client.query('SELECT current_database(), current_user');
        console.log('Database details:', res.rows[0]);
    } catch (err) {
        console.error('Connection error:', err.message);
        console.error('Stack:', err.stack);
    } finally {
        await client.end();
    }
}

testConnection();
