import { useEffect, useState } from "react";
import POSRegister from "./components/POSRegister";
import InventoryManager from "./components/InventoryManager";
import SalesHistory from "./components/SalesHistory";
import LoginForm from "./components/LoginForm";

const API_URL = "http://localhost:5000";

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem("retail_pro_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [activeTab, setActiveTab] = useState("pos");
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    sku: "",
    name: "",
    cost_price: "",
    selling_price: "",
    stock_quantity: "10",
    reorder_level: "5",
  });

  async function loadData() {
    try {
      setError("");
      setLoading(true);
      const [resProd, resSales] = await Promise.all([
        fetch(`${API_URL}/api/products`),
        fetch(`${API_URL}/api/sales`),
      ]);
      const dataProd = await resProd.json();
      const dataSales = await resSales.json();

      if (!resProd.ok) throw new Error(dataProd.error || "Failed to load products");
      if (!resSales.ok) throw new Error(dataSales.error || "Failed to load sales");

      setProducts(dataProd);
      setSales(dataSales);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (currentUser) {
      loadData();
    }
  }, [currentUser]);

  function handleLoginSuccess(user) {
    localStorage.setItem("retail_pro_user", JSON.stringify(user));
    setCurrentUser(user);
    setActiveTab("pos");
    setError("");
    setNotice("");
  }

  function handleLogout() {
    localStorage.removeItem("retail_pro_user");
    setCurrentUser(null);
    setCart([]);
    setReceipt(null);
    setActiveTab("pos");
  }

  if (!currentUser) {
    return <LoginForm onLoginSuccess={handleLoginSuccess} />;
  }

  const isAdmin = currentUser.role === "admin";

  function handleAddToCart(product) {
    if (product.stock_quantity <= 0) return;
    setReceipt(null);
    setNotice("");
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock_quantity) return prev;
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  }

  function handleUpdateQty(productId, delta) {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.id !== productId) return item;
          const maxStock =
            products.find((p) => p.id === productId)?.stock_quantity ?? item.quantity;
          const nextQty = Math.min(maxStock, item.quantity + delta);
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  }

  async function handleCheckout() {
    if (cart.length === 0) return;
    try {
      setError("");
      setNotice("");
      const res = await fetch(`${API_URL}/api/sales`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cashier_id: currentUser.id,
          payment_method: paymentMethod,
          items: cart.map((item) => ({
            product_id: item.id,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");

      setReceipt(data);
      setCart([]);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreateProduct(e) {
    e.preventDefault();
    try {
      setError("");
      setNotice("");
      const res = await fetch(`${API_URL}/api/products`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": String(currentUser.id),
        },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not add product");

      setForm({
        sku: "",
        name: "",
        cost_price: "",
        selling_price: "",
        stock_quantity: "10",
        reorder_level: "5",
      });
      setNotice(`Added "${data.name}" (${data.sku}) to inventory.`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAdjustStock(productId, delta) {
    try {
      setError("");
      setNotice("");
      const res = await fetch(`${API_URL}/api/products/${productId}/stock`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": String(currentUser.id),
        },
        body: JSON.stringify({ delta }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Stock update failed");

      setNotice(`Updated stock for "${data.name}" to ${data.stock_quantity}.`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpdateProduct(productId, updatedFields) {
    try {
      setError("");
      setNotice("");
      const res = await fetch(`${API_URL}/api/products/${productId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "x-user-id": String(currentUser.id),
        },
        body: JSON.stringify(updatedFields),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update product");

      setNotice(`Updated "${data.name}" (${data.sku}).`);
      await loadData();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function handleDeleteProduct(product) {
    try {
      setError("");
      setNotice("");
      const res = await fetch(`${API_URL}/api/products/${product.id}`, {
        method: "DELETE",
        headers: {
          "x-user-id": String(currentUser.id),
        },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not delete product");

      setNotice(`Deleted "${product.name}" from inventory.`);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main style={{ fontFamily: "sans-serif", maxWidth: 1060, margin: "2rem auto", padding: "0 1rem" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24 }}>Retail Pro Management System</h1>
          <p style={{ margin: 0, fontSize: 13, color: "#475569" }}>
            Signed in as <strong>{currentUser.full_name}</strong> ({currentUser.role})
          </p>
        </div>

        <nav style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            onClick={() => setActiveTab("pos")}
            style={{ fontWeight: activeTab === "pos" ? "bold" : "normal" }}
          >
            POS Register
          </button>
          {isAdmin && (
            <button
              onClick={() => setActiveTab("inventory")}
              style={{ fontWeight: activeTab === "inventory" ? "bold" : "normal" }}
            >
              Inventory ({products.length})
            </button>
          )}
          <button
            onClick={() => setActiveTab("sales")}
            style={{ fontWeight: activeTab === "sales" ? "bold" : "normal" }}
          >
            Sales History ({sales.length})
          </button>
          <button onClick={handleLogout}>Sign Out</button>
        </nav>
      </header>

      {error && <p style={{ color: "crimson", marginBottom: 12 }}>{error}</p>}
      {notice && <p style={{ color: "seagreen", marginBottom: 12 }}>{notice}</p>}
      {loading && <p>Loading system data...</p>}

      {activeTab === "pos" && (
        <POSRegister
          products={products}
          cart={cart}
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
          receipt={receipt}
          onAddToCart={handleAddToCart}
          onUpdateQty={handleUpdateQty}
          onCheckout={handleCheckout}
        />
      )}

      {activeTab === "inventory" && isAdmin && (
        <InventoryManager
          products={products}
          form={form}
          setForm={setForm}
          onCreateProduct={handleCreateProduct}
          onUpdateProduct={handleUpdateProduct}
          onAdjustStock={handleAdjustStock}
          onDeleteProduct={handleDeleteProduct}
        />
      )}

      {activeTab === "sales" && <SalesHistory sales={sales} />}
    </main>
  );
}