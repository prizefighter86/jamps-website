
const sqlite3 = require('sqlite3');
const db = new sqlite3.Database('jamps.db');

db.serialize(() => {
    db.each("SELECT name FROM sqlite_master WHERE type='table'", (err, table) => {
        if (err) console.error(err);
        else console.log('Table:', table.name);
    });
});
db.close();
