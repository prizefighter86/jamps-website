import { NextResponse } from 'next/server';
import db from '@/lib/db';
import bcrypt from 'bcryptjs';

export async function POST(request: Request) {
    try {
        const { email, password, name } = await request.json();

        if (!email || !password) {
            return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
        }

        // Check existing
        const stmt = db.prepare('SELECT * FROM users WHERE email = ?');
        const existing = stmt.get(email);
        if (existing) {
            return NextResponse.json({ error: 'User already exists' }, { status: 400 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const id = crypto.randomUUID();

        const insert = db.prepare('INSERT INTO users (id, email, password, name) VALUES (?, ?, ?, ?)');
        insert.run(id, email, hashedPassword, name || email.split('@')[0]);

        return NextResponse.json({ message: 'User created' });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: 'Internal error' }, { status: 500 });
    }
}
