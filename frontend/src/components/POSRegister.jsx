import { useState } from "react";

export default function POSRegister({
  products,
  cart,
  paymentMethod,
  setPaymentMethod,
  receipt,
  onAddToCart,
  onUpdateQty,
  onCheckout,
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const subtotal = cart.reduce(
    (sum, item) => sum + Number(item.selling_price) * item.quantity,
    0
  );

  const query = searchTerm.trim().toLowerCase();
  const filteredProducts = query
    ? products.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.sku.toLowerCase().includes(query)
      )
    : products;

  function handleSearchKeyDown(e) {
    if (e.key !== "Enter" || !query) return;
    const exactSkuMatch = products.find((p) => p.sku.toLowerCase() === query);
    if (exactSkuMatch && exactSkuMatch.stock_quantity > 0) {
      e.preventDefault();
      onAddToCart(exactSkuMatch);
      setSearchTerm("");
    }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "1.5rem", alignItems: "start" }}>
      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>Products</h2>
          <input
            type="text"
            placeholder="Search name or SKU (Enter for exact SKU)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            style={{ minWidth: 260 }}
          />
        </div>

        {filteredProducts.length === 0 ? (
          <p>No matching products found.</p>
        ) : (
          <table width="100%" cellPadding="8" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "2px solid #ccc", textAlign: "left" }}>
                <th>SKU</th>
                <th>Name</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => (
                <tr key={p.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td>{p.sku}</td>
                  <td>{p.name}</td>
                  <td>${Number(p.selling_price).toFixed(2)}</td>
                  <td>{p.stock_quantity}</td>
                  <td>
                    <button onClick={() => onAddToCart(p)} disabled={p.stock_quantity <= 0}>
                      Add
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section style={{ border: "1px solid #ddd", borderRadius: 8, padding: "1rem" }}>
        <h2>Current Cart</h2>
        {cart.length === 0 ? (
          <p>No items in cart.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0 }}>
            {cart.map((item) => (
              <li
                key={item.id}
                style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}
              >
                <span>
                  {item.name} (${Number(item.selling_price).toFixed(2)})
                </span>
                <span>
                  <button onClick={() => onUpdateQty(item.id, -1)}>-</button>
                  <strong style={{ margin: "0 8px" }}>{item.quantity}</strong>
                  <button onClick={() => onUpdateQty(item.id, 1)}>+</button>
                </span>
              </li>
            ))}
          </ul>
        )}

        <p style={{ marginTop: 12 }}>
          <strong>Subtotal:</strong> ${subtotal.toFixed(2)}
        </p>

        <label style={{ display: "block", margin: "12px 0" }}>
          Payment Method:{" "}
          <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
            <option value="cash">Cash</option>
            <option value="card">Card</option>
            <option value="mobile_money">Mobile Money</option>
          </select>
        </label>

        <button onClick={onCheckout} disabled={cart.length === 0} style={{ width: "100%", padding: "8px 0" }}>
          Complete Sale
        </button>

        {/* Cashier Receipt Confirmation Box */}
        {receipt && (
          <div
            className="printable-receipt"
            style={{
              marginTop: 20,
              padding: 16,
              background: "#ffffff",
              color: "#0f172a",
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
            }}
          >
            <div style={{ textAlign: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>Sale Confirmation</h3>
              <p style={{ margin: "2px 0 0", fontSize: 13, color: "#475569" }}>
                Receipt #{receipt.receipt_number}
              </p>
            </div>

            <table width="100%" cellPadding="4" style={{ borderCollapse: "collapse", fontSize: 13, marginBottom: 10 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #cbd5e1", textAlign: "left" }}>
                  <th>Item</th>
                  <th style={{ textAlign: "center" }}>Qty</th>
                  <th style={{ textAlign: "right" }}>Price</th>
                  <th style={{ textAlign: "right" }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {receipt.items?.map((item) => (
                  <tr key={item.product_id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td>{item.name}</td>
                    <td style={{ textAlign: "center" }}>{item.quantity}</td>
                    <td style={{ textAlign: "right" }}>${Number(item.unit_price).toFixed(2)}</td>
                    <td style={{ textAlign: "right" }}>${Number(item.subtotal).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ fontSize: 13, borderTop: "1px dashed #cbd5e1", paddingTop: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Payment Method:</span>
                <span style={{ textTransform: "capitalize", fontWeight: 500 }}>
                  {receipt.payment_method.replace("_", " ")}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, fontWeight: "bold", marginTop: 4 }}>
                <span>Total Paid:</span>
                <span>${Number(receipt.total_amount).toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              style={{
                marginTop: 12,
                width: "100%",
                padding: "8px 0",
                backgroundColor: "#0284c7",
                color: "#ffffff",
                border: "none",
                fontWeight: "bold",
              }}
            >
              Print Receipt
            </button>
          </div>
        )}
      </section>
    </div>
  );
}