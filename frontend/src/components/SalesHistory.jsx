import { useState } from "react";

const API_URL = "http://localhost:5000";

export default function SalesHistory({ sales }) {
  const [selectedSale, setSelectedSale] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [error, setError] = useState("");

  const totalRevenue = sales.reduce((sum, s) => sum + Number(s.total_amount), 0);

  async function handleViewReceipt(saleId) {
    try {
      setError("");
      setLoadingDetails(true);
      const res = await fetch(`${API_URL}/api/sales/${saleId}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch receipt details.");
      setSelectedSale(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoadingDetails(false);
    }
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <h2>Transaction Log</h2>
        <h3 style={{ color: "seagreen" }}>Total Revenue: ${totalRevenue.toFixed(2)}</h3>
      </div>

      {error && <p style={{ color: "crimson" }}>{error}</p>}

      {sales.length === 0 ? (
        <p>No transactions recorded yet.</p>
      ) : (
        <table width="100%" cellPadding="8" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ borderBottom: "2px solid #ccc", textAlign: "left" }}>
              <th>Receipt #</th>
              <th>Date & Time</th>
              <th>Cashier ID</th>
              <th>Payment Method</th>
              <th>Total Amount</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => (
              <tr key={s.id} style={{ borderBottom: "1px solid #eee" }}>
                <td><strong>{s.receipt_number}</strong></td>
                <td>{new Date(s.created_at).toLocaleString()}</td>
                <td>Cashier #{s.cashier_id}</td>
                <td style={{ textTransform: "capitalize" }}>{s.payment_method.replace("_", " ")}</td>
                <td>${Number(s.total_amount).toFixed(2)}</td>
                <td>
                  <button onClick={() => handleViewReceipt(s.id)}>View Details</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Modal Popup for Receipt Details & Printing */}
      {selectedSale && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000,
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: "1.5rem",
              borderRadius: 8,
              width: 420,
              maxWidth: "90%",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            }}
          >
            <div style={{ textAlign: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0 }}>Retail Pro Store</h2>
              <p style={{ margin: 0, fontSize: 14, color: "#666" }}>Receipt: {selectedSale.receipt_number}</p>
              <p style={{ margin: 0, fontSize: 12, color: "#888" }}>
                {new Date(selectedSale.created_at).toLocaleString()}
              </p>
            </div>

            <hr style={{ margin: "12px 0" }} />

            <table width="100%" cellPadding="4" style={{ borderCollapse: "collapse", fontSize: 14 }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #ddd", textAlign: "left" }}>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Subtotal</th>
                </tr>
              </thead>
              <tbody>
                {selectedSale.items?.map((item) => (
                  <tr key={item.id} style={{ borderBottom: "1px solid #f9f9f9" }}>
                    <td>{item.product_name}</td>
                    <td>{item.quantity}</td>
                    <td>${Number(item.unit_price).toFixed(2)}</td>
                    <td>${Number(item.subtotal).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <hr style={{ margin: "12px 0" }} />

            <div style={{ fontSize: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Subtotal:</span>
                <span>${Number(selectedSale.subtotal).toFixed(2)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Payment Method:</span>
                <span style={{ textTransform: "capitalize" }}>{selectedSale.payment_method.replace("_", " ")}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold", fontSize: 16, marginTop: 6 }}>
                <span>Total Amount:</span>
                <span>${Number(selectedSale.total_amount).toFixed(2)}</span>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button onClick={handlePrint} style={{ flex: 1, backgroundColor: "#0284c7", color: "#fff", border: "none" }}>
                Print Receipt
              </button>
              <button onClick={() => setSelectedSale(null)} style={{ flex: 1 }}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}