const fetch = require('node-fetch');

async function testUpdate() {
    const email = 'sarahsps@jamps.ltd';
    const body = {
        email,
        name: 'Sarah Updated',
        bio: 'This is a test bio',
        avatarUrl: 'https://example.com/avatar.png',
        githubUrl: 'github.com/sarahsps',
        skills: 'Testing, Debugging',
        location: 'Earth',
        website: 'https://sarah.jamps.ltd'
    };

    console.log('Testing Developer Profile PATCH...');
    try {
        const res = await fetch('http://localhost:3000/api/developer/profile', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });

        const data = await res.json();
        console.log('Response Status:', res.status);
        console.log('Response Body:', data);
    } catch (error) {
        console.error('Fetch error:', error);
    }
}

testUpdate();
