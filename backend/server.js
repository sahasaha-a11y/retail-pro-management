const express = require("express");
const cors = require("cors");
const db = require("./database/db");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Ensure seeded accounts have clean test passwords
db.prepare("UPDATE users SET password_hash = 'admin123' WHERE email = 'admin@retailpro.com'").run();
db.prepare("UPDATE users SET password_hash = 'cashier123' WHERE email = 'cashier@retailpro.com'").run();

function requireAdmin(req, res, next) {
  const userId = Number(req.header("x-user-id"));
  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(401).json({ error: "Authentication required." });
  }
  const user = db.prepare("SELECT id, role FROM users WHERE id = ?").get(userId);
  if (!user || user.role !== "admin") {
    return res.status(403).json({ error: "Admin privileges required for inventory changes." });
  }
  next();
}

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const user = db
    .prepare("SELECT id, full_name, email, password_hash, role FROM users WHERE email = ?")
    .get(String(email).trim().toLowerCase());

  if (!user || user.password_hash !== String(password)) {
    return res.status(401).json({ error: "Invalid email or password." });
  }

  return res.json({
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
  });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", database: "sqlite" });
});

app.get("/api/products", (req, res) => {
  const rows = db.prepare("SELECT * FROM products ORDER BY id ASC").all();
  res.json(rows);
});

app.get("/api/sales", (req, res) => {
  const rows = db.prepare("SELECT * FROM sales ORDER BY id DESC").all();
  res.json(rows);
});

app.get("/api/sales/:id", (req, res) => {
  const saleId = Number(req.params.id);
  if (!Number.isInteger(saleId) || saleId <= 0) {
    return res.status(400).json({ error: "Invalid sale ID." });
  }

  const sale = db.prepare("SELECT * FROM sales WHERE id = ?").get(saleId);
  if (!sale) {
    return res.status(404).json({ error: "Sale transaction not found." });
  }

  const items = db.prepare(`
    SELECT si.*, p.name as product_name, p.sku 
    FROM sale_items si
    JOIN products p ON si.product_id = p.id
    WHERE si.sale_id = ?
  `).all(saleId);

  res.json({ ...sale, items });
});

app.post("/api/products", (req, res) => {
  const {
    sku,
    name,
    category_id = null,
    cost_price = 0,
    selling_price,
    stock_quantity = 0,
    reorder_level = 5,
  } = req.body;

  if (!sku || !sku.trim() || !name || !name.trim()) {
    return res.status(400).json({ error: "SKU and product name are required." });
  }

  const price = Number(selling_price);
  const cost = Number(cost_price);
  const stock = Number(stock_quantity);
  const reorder = Number(reorder_level);

  if (Number.isNaN(price) || price < 0) {
    return res.status(400).json({ error: "Selling price must be a valid non-negative number." });
  }
  if (!Number.isInteger(stock) || stock < 0) {
    return res.status(400).json({ error: "Stock quantity must be a whole number (0 or more)." });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO products (sku, name, category_id, cost_price, selling_price, stock_quantity, reorder_level)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      sku.trim(),
      name.trim(),
      category_id ? Number(category_id) : null,
      Number.isNaN(cost) ? 0 : cost,
      price,
      stock,
      Number.isInteger(reorder) && reorder >= 0 ? reorder : 5
    );

    const created = db
      .prepare("SELECT * FROM products WHERE id = ?")
      .get(result.lastInsertRowid);
    return res.status(201).json(created);
  } catch (err) {
    if (err.message && err.message.includes("UNIQUE constraint failed: products.sku")) {
      return res.status(409).json({ error: `SKU '${sku.trim()}' already exists.` });
    }
    return res.status(400).json({ error: err.message });
  }
});

app.patch("/api/products/:id/stock", (req, res) => {
  const productId = Number(req.params.id);
  const delta = Number(req.body.delta);

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).json({ error: "Invalid product ID." });
  }
  if (!Number.isInteger(delta) || delta === 0) {
    return res.status(400).json({ error: "Delta must be a non-zero whole number (e.g., +10 or -1)." });
  }

  const product = db.prepare("SELECT * FROM products WHERE id = ?").get(productId);
  if (!product) {
    return res.status(404).json({ error: "Product not found." });
  }

  const nextStock = product.stock_quantity + delta;
  if (nextStock < 0) {
    return res.status(400).json({ error: "Stock quantity cannot go below zero." });
  }

  db.prepare("UPDATE products SET stock_quantity = ? WHERE id = ?").run(nextStock, productId);
  const updated = db.prepare("SELECT * FROM products WHERE id = ?").get(productId);
  return res.json(updated);
});

app.post("/api/sales", (req, res) => {
  const {
    cashier_id = 2, // defaults to seeded Cashier User (id = 2)
    items = [],
    tax = 0,
    discount = 0,
    payment_method = "cash",
  } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Sale must include at least one item." });
  }

  const validPaymentMethods = ["cash", "card", "mobile_money"];
  if (!validPaymentMethods.includes(payment_method)) {
    return res.status(400).json({ error: "Invalid payment method." });
  }

  const getProductStmt = db.prepare(
    "SELECT id, name, selling_price, stock_quantity FROM products WHERE id = ?"
  );
  const updateStockStmt = db.prepare(
    "UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?"
  );
  const insertSaleStmt = db.prepare(`
    INSERT INTO sales (
      receipt_number, cashier_id, subtotal, tax, discount, total_amount, payment_method
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertSaleItemStmt = db.prepare(`
    INSERT INTO sale_items (
      sale_id, product_id, unit_price, quantity, subtotal
    ) VALUES (?, ?, ?, ?, ?)
  `);

  const processCheckout = db.transaction(() => {
    let subtotal = 0;
    const preparedItems = [];

    for (const item of items) {
      const qty = Number(item.quantity);
      if (!item.product_id || !Number.isInteger(qty) || qty <= 0) {
        throw new Error("Each item requires a valid product_id and positive integer quantity.");
      }

      const product = getProductStmt.get(item.product_id);
      if (!product) {
        throw new Error(`Product ID ${item.product_id} not found.`);
      }

      if (product.stock_quantity < qty) {
        throw new Error(
          `Insufficient stock for ${product.name} (available: ${product.stock_quantity}, requested: ${qty}).`
        );
      }

      const lineSubtotal = Number((product.selling_price * qty).toFixed(2));
      subtotal = Number((subtotal + lineSubtotal).toFixed(2));

      preparedItems.push({
        product_id: product.id,
        name: product.name,
        unit_price: product.selling_price,
        quantity: qty,
        subtotal: lineSubtotal,
      });
    }

    const safeTax = Number(tax) || 0;
    const safeDiscount = Number(discount) || 0;
    const totalAmount = Number(Math.max(0, subtotal + safeTax - safeDiscount).toFixed(2));
    const receiptNumber = `RCPT-${Date.now()}`;

    const saleResult = insertSaleStmt.run(
      receiptNumber,
      cashier_id,
      subtotal,
      safeTax,
      safeDiscount,
      totalAmount,
      payment_method
    );

    const saleId = saleResult.lastInsertRowid;

    for (const line of preparedItems) {
      insertSaleItemStmt.run(
        saleId,
        line.product_id,
        line.unit_price,
        line.quantity,
        line.subtotal
      );
      updateStockStmt.run(line.quantity, line.product_id);
    }

    return {
      id: saleId,
      receipt_number: receiptNumber,
      cashier_id,
      subtotal,
      tax: safeTax,
      discount: safeDiscount,
      total_amount: totalAmount,
      payment_method,
      items: preparedItems,
    };
  });

  try {
    const receipt = processCheckout();
    return res.status(201).json(receipt);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Retail Pro backend running on http://localhost:${PORT}`);
});