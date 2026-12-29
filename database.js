const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const dbPath = path.join(__dirname, "pos.db");
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            barcode TEXT UNIQUE,
            cost INTEGER NOT NULL DEFAULT 0,
            price INTEGER NOT NULL DEFAULT 0,
            stock INTEGER NOT NULL DEFAULT 0,
            expiry TEXT
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS sales (
            id TEXT PRIMARY KEY,
            date TEXT NOT NULL,
            items_json TEXT NOT NULL,
            subtotal INTEGER NOT NULL DEFAULT 0,
            discount INTEGER NOT NULL DEFAULT 0,
            total INTEGER NOT NULL DEFAULT 0,
            paid INTEGER NOT NULL DEFAULT 0,
            change_amount INTEGER NOT NULL DEFAULT 0,
            profit INTEGER NOT NULL DEFAULT 0
        )
    `);

    db.get("SELECT COUNT(*) AS count FROM products", (err, row) => {
        if (err || row.count > 0) return;
        const stmt = db.prepare(`
            INSERT INTO products (name, barcode, cost, price, stock, expiry)
            VALUES (?, ?, ?, ?, ?, ?)
        `);
        const seed = [
            ["ئاوی کانزایی بچووک", "5449000000996", 150, 250, 48, "2027-06-15"],
            ["شیر ١ لیتر", "6281001001234", 1150, 1500, 12, "2027-01-05"],
            ["نان و سەموون", "1000000000011", 350, 500, 30, "2026-12-31"],
            ["قاوەی ئامادە", "7613035991234", 500, 750, 25, "2027-09-20"],
            ["بسکویتی چۆکلێت", "8690504012345", 300, 500, 4, "2027-03-10"],
            ["زەیتی زەیتوون", "8410000123456", 6800, 8500, 9, "2028-01-01"]
        ];
        seed.forEach(item => stmt.run(item));
        stmt.finalize();
    });
});

module.exports = db;
