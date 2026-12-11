export default function InventoryManager({
  products,
  form,
  setForm,
  onCreateProduct,
  onAdjustStock,
}) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1.6fr", gap: "1.5rem", alignItems: "start" }}>
      <section style={{ border: "1px solid #ddd", borderRadius: 8, padding: "1rem" }}>
        <h2>Add New Product</h2>
        <form onSubmit={onCreateProduct} style={{ display: "grid", gap: 10 }}>
          <input
            placeholder="SKU (e.g. SKU-104)"
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            required
          />
          <input
            placeholder="Product Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <input
            type="number"
            step="0.01"
            placeholder="Cost Price"
            value={form.cost_price}
            onChange={(e) => setForm({ ...form, cost_price: e.target.value })}
          />
          <input
            type="number"
            step="0.01"
            placeholder="Selling Price"
            value={form.selling_price}
            onChange={(e) => setForm({ ...form, selling_price: e.target.value })}
            required
          />
          <input
            type="number"
            placeholder="Initial Stock"
            value={form.stock_quantity}
            onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })}
            required
          />
          <input
            type="number"
            placeholder="Reorder Level"
            value={form.reorder_level}
            onChange={(e) => setForm({ ...form, reorder_level: e.target.value })}
          />
          <button type="submit">Save Product</button>
        </form>
      </section>

      <section>
        <h2>Stock Levels & Low-Stock Alerts</h2>
        <table width="100%" cellPadding="8" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #ccc", textAlign: "left" }}>
              <th>SKU</th>
              <th>Name</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Restock</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => {
              const isLow = p.stock_quantity <= p.reorder_level;
              return (
                <tr key={p.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td>{p.sku}</td>
                  <td>{p.name}</td>
                  <td>${Number(p.selling_price).toFixed(2)}</td>
                  <td>{p.stock_quantity}</td>
                  <td style={{ color: isLow ? "crimson" : "seagreen", fontWeight: "bold" }}>
                    {p.stock_quantity === 0 ? "Out of Stock" : isLow ? "Low Stock" : "In Stock"}
                  </td>
                  <td>
                    <button onClick={() => onAdjustStock(p.id, 10)}>+10</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}