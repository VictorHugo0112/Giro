from flask import Flask, jsonify, request
from flask_cors import CORS
import sqlite3
from pathlib import Path
from datetime import datetime

app = Flask(__name__)
CORS(app)
DB = Path(__file__).with_name("giro.db")

def connect():
    db = sqlite3.connect(DB)
    db.row_factory = sqlite3.Row
    return db

def init_db():
    with connect() as db:
        db.executescript("""
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT DEFAULT 'Geral',
            price REAL NOT NULL DEFAULT 0,
            cost REAL NOT NULL DEFAULT 0,
            stock INTEGER NOT NULL DEFAULT 0,
            min_stock INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS sales (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            total REAL NOT NULL,
            payment TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS sale_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sale_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL,
            unit_price REAL NOT NULL,
            unit_cost REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS movements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            kind TEXT NOT NULL,
            quantity INTEGER NOT NULL,
            note TEXT DEFAULT '',
            created_at TEXT NOT NULL
        );
        """)
        count = db.execute("SELECT COUNT(*) FROM products").fetchone()[0]
        if count == 0:
            demo = [
                ("Pão de forma 450g", "Padaria", 9.90, 6.20, 0, 8),
                ("Leite integral 1L", "Laticínios", 5.49, 3.70, 6, 15),
                ("Azeite extravirgem 500ml", "Mercearia", 34.90, 25.00, 4, 6),
                ("Café especial 250g", "Mercearia", 18.90, 12.00, 8, 10),
                ("Arroz branco 5kg", "Mercearia", 27.90, 21.00, 17, 8),
                ("Refrigerante cola 2L", "Bebidas", 9.50, 6.00, 16, 8),
            ]
            db.executemany("INSERT INTO products(name,category,price,cost,stock,min_stock) VALUES(?,?,?,?,?,?)", demo)

@app.get("/api/health")
def health():
    return jsonify(status="ok", app="Giro API")

@app.get("/api/products")
def products():
    with connect() as db:
        rows = db.execute("SELECT * FROM products ORDER BY name").fetchall()
    return jsonify([dict(r) for r in rows])

@app.post("/api/products")
def create_product():
    data = request.get_json(silent=True) or {}
    required = ["name", "price", "cost", "stock", "min_stock"]
    if any(k not in data for k in required) or not str(data["name"]).strip():
        return jsonify(error="Preencha nome, preço, custo, estoque e estoque mínimo."), 400
    try:
        values = (str(data["name"]).strip(), data.get("category", "Geral"),
                  float(data["price"]), float(data["cost"]),
                  int(data["stock"]), int(data["min_stock"]))
        if min(values[2], values[3], values[4], values[5]) < 0:
            raise ValueError()
    except (ValueError, TypeError):
        return jsonify(error="Informe valores numéricos válidos e não negativos."), 400
    with connect() as db:
        cur = db.execute("""INSERT INTO products(name,category,price,cost,stock,min_stock)
                            VALUES(?,?,?,?,?,?)""", values)
        product = db.execute("SELECT * FROM products WHERE id=?", (cur.lastrowid,)).fetchone()
    return jsonify(dict(product)), 201

@app.put("/api/products/<int:product_id>")
def update_product(product_id):
    data = request.get_json(silent=True) or {}
    fields = ["name", "category", "price", "cost", "stock", "min_stock"]
    with connect() as db:
        old = db.execute("SELECT * FROM products WHERE id=?", (product_id,)).fetchone()
        if not old:
            return jsonify(error="Produto não encontrado."), 404
        values = {k: data.get(k, old[k]) for k in fields}
        try:
            values["name"] = str(values["name"]).strip()
            for k in ["price", "cost"]:
                values[k] = float(values[k])
            for k in ["stock", "min_stock"]:
                values[k] = int(values[k])
            if not values["name"] or min(values["price"], values["cost"], values["stock"], values["min_stock"]) < 0:
                raise ValueError()
        except (ValueError, TypeError):
            return jsonify(error="Dados inválidos."), 400
        db.execute("""UPDATE products SET name=?,category=?,price=?,cost=?,stock=?,min_stock=? WHERE id=?""",
                   (*[values[k] for k in fields], product_id))
        row = db.execute("SELECT * FROM products WHERE id=?", (product_id,)).fetchone()
    return jsonify(dict(row))

@app.post("/api/sales")
def create_sale():
    data = request.get_json(silent=True) or {}
    items = data.get("items", [])
    payment = str(data.get("payment", "Pix"))
    if not items:
        return jsonify(error="Adicione pelo menos um produto."), 400
    with connect() as db:
        try:
            db.execute("BEGIN")
            total = 0
            normalized = []
            for item in items:
                pid, qty = int(item["product_id"]), int(item["quantity"])
                if qty <= 0:
                    raise ValueError("Quantidade inválida.")
                p = db.execute("SELECT * FROM products WHERE id=?", (pid,)).fetchone()
                if not p:
                    raise ValueError("Produto não encontrado.")
                if p["stock"] < qty:
                    raise ValueError(f"Estoque insuficiente: {p['name']}.")
                total += p["price"] * qty
                normalized.append((p, qty))
            cur = db.execute("INSERT INTO sales(total,payment,created_at) VALUES(?,?,?)",
                             (total, payment, datetime.now().isoformat(timespec="seconds")))
            sale_id = cur.lastrowid
            for p, qty in normalized:
                db.execute("INSERT INTO sale_items(sale_id,product_id,quantity,unit_price,unit_cost) VALUES(?,?,?,?,?)",
                           (sale_id, p["id"], qty, p["price"], p["cost"]))
                db.execute("UPDATE products SET stock=stock-? WHERE id=?", (qty, p["id"]))
                db.execute("INSERT INTO movements(product_id,kind,quantity,note,created_at) VALUES(?,?,?,?,?)",
                           (p["id"], "Saída", qty, f"Venda #{sale_id}", datetime.now().isoformat(timespec="seconds")))
            return jsonify(id=sale_id, total=round(total, 2), payment=payment), 201
        except (ValueError, KeyError, TypeError) as exc:
            db.rollback()
            return jsonify(error=str(exc)), 400

@app.get("/api/sales")
def sales():
    with connect() as db:
        rows = db.execute("SELECT * FROM sales ORDER BY id DESC LIMIT 100").fetchall()
    return jsonify([dict(r) for r in rows])

@app.post("/api/movements")
def movement():
    data = request.get_json(silent=True) or {}
    try:
        pid, qty = int(data["product_id"]), int(data["quantity"])
        kind = data["kind"]
        if qty <= 0 or kind not in ("Entrada", "Saída"):
            raise ValueError()
    except (KeyError, ValueError, TypeError):
        return jsonify(error="Movimentação inválida."), 400
    with connect() as db:
        p = db.execute("SELECT * FROM products WHERE id=?", (pid,)).fetchone()
        if not p:
            return jsonify(error="Produto não encontrado."), 404
        if kind == "Saída" and p["stock"] < qty:
            return jsonify(error="Estoque insuficiente."), 400
        delta = qty if kind == "Entrada" else -qty
        db.execute("UPDATE products SET stock=stock+? WHERE id=?", (delta, pid))
        db.execute("INSERT INTO movements(product_id,kind,quantity,note,created_at) VALUES(?,?,?,?,?)",
                   (pid, kind, qty, data.get("note", ""), datetime.now().isoformat(timespec="seconds")))
    return jsonify(status="ok")

@app.get("/api/movements")
def movements():
    with connect() as db:
        rows = db.execute("""SELECT m.*,p.name product_name FROM movements m
                             JOIN products p ON p.id=m.product_id ORDER BY m.id DESC LIMIT 100""").fetchall()
    return jsonify([dict(r) for r in rows])

@app.get("/api/dashboard")
def dashboard():
    with connect() as db:
        product_rows = db.execute("SELECT * FROM products").fetchall()
        sales_rows = db.execute("SELECT * FROM sales").fetchall()
        profit = db.execute("""SELECT COALESCE(SUM((si.unit_price-si.unit_cost)*si.quantity),0)
                               FROM sale_items si""").fetchone()[0]
        low = [dict(p) for p in product_rows if p["stock"] <= p["min_stock"]]
        total_sales = sum(s["total"] for s in sales_rows)
        return jsonify(total_sales=round(total_sales,2), sales_count=len(sales_rows),
                       gross_profit=round(profit,2),
                       average_ticket=round(total_sales/len(sales_rows),2) if sales_rows else 0,
                       inventory_value=round(sum(p["cost"]*p["stock"] for p in product_rows),2),
                       units=sum(p["stock"] for p in product_rows), low_stock=low)

@app.get("/api/results")
def results():
    with connect() as db:
        rows = db.execute("""SELECT s.id,s.total,s.payment,s.created_at,
                             COALESCE(SUM((i.unit_price-i.unit_cost)*i.quantity),0) profit
                             FROM sales s LEFT JOIN sale_items i ON i.sale_id=s.id
                             GROUP BY s.id ORDER BY s.id DESC""").fetchall()
    return jsonify([dict(r) for r in rows])

if __name__ == "__main__":
    init_db()
    app.run(debug=True, port=5000)
