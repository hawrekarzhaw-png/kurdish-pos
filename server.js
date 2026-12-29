const express = require("express");
const path = require("path");
const db = require("./database");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/products", (req, res) => {
    db.all("SELECT * FROM products ORDER BY id DESC", (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post("/api/products", (req, res) => {
    const { name, barcode, cost = 0, price = 0, stock = 0, expiry = "" } = req.body;
    db.run(
        `INSERT INTO products (name, barcode, cost, price, stock, expiry) VALUES (?, ?, ?, ?, ?, ?)`,
        [name, barcode, cost, price, stock, expiry],
        function (err) {
            if (err) return res.status(400).json({ error: err.message });
            res.status(201).json({ id: this.lastID, name, barcode, cost, price, stock, expiry });
        }
    );
});

app.put("/api/products/:id", (req, res) => {
    const { name, barcode, cost = 0, price = 0, stock = 0, expiry = "" } = req.body;
    db.run(
        `UPDATE products SET name=?, barcode=?, cost=?, price=?, stock=?, expiry=? WHERE id=?`,
        [name, barcode, cost, price, stock, expiry, req.params.id],
        function (err) {
            if (err) return res.status(400).json({ error: err.message });
            res.json({ updated: this.changes });
        }
    );
});

app.delete("/api/products/:id", (req, res) => {
    db.run("DELETE FROM products WHERE id = ?", [req.params.id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ deleted: this.changes });
    });
});

app.get("/api/sales", (req, res) => {
    db.all("SELECT * FROM sales ORDER BY date DESC", (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows.map(r => ({
            ...r,
            items: JSON.parse(r.items_json || "[]"),
            change: r.change_amount
        })));
    });
});

app.post("/api/sales", (req, res) => {
    const { id, date, items = [], subtotal = 0, discount = 0, total = 0, paid = 0, change = 0, profit = 0 } = req.body;

    db.serialize(() => {
        db.run(
            `INSERT INTO sales (id, date, items_json, subtotal, discount, total, paid, change_amount, profit)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, date, JSON.stringify(items), subtotal, discount, total, paid, change, profit],
            function (err) {
                if (err) return res.status(400).json({ error: err.message });

                const stmt = db.prepare("UPDATE products SET stock = MAX(0, stock - ?) WHERE id = ?");
                items.forEach(item => stmt.run(item.qty, item.id));
                stmt.finalize();

                res.status(201).json({ ok: true, id });
            }
        );
    });
});

app.delete("/api/sales", (req, res) => {
    db.run("DELETE FROM sales", function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ deleted: this.changes });
    });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
