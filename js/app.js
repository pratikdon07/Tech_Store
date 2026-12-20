/* TechStore - client-side JavaScript
   Handles the cart (saved in the browser), product details popup,
   the cart page and sending the checkout form to PHP. */

// Used if php/products.php cannot be reached (e.g. page opened without XAMPP).
const FALLBACK_PRODUCTS = [
  { id: 1, name: "MacBook Air 13-inch (M5 Chip)", price: 1099, image: "m4.jpeg",
    description: "Thin and light 13-inch laptop with the M5 chip." },
  { id: 2, name: "MacBook Air 15-inch (M5 Chip)", price: 1299, image: "m42.jpeg",
    description: "Larger 15-inch display laptop with the M5 chip." }
];

const CART_KEY = "techstore_cart";
let productsCache = null;

/* ---------- Products ---------- */
async function getProducts() {
  if (productsCache) return productsCache;
  try {
    const res = await fetch("php/products.php");
    if (!res.ok) throw new Error("bad response");
    const data = await res.json();
    productsCache = data.products;
  } catch (e) {
    productsCache = FALLBACK_PRODUCTS;
  }
  return productsCache;
}

/* ---------- Cart storage ---------- */
function loadCart() {
  try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; }
  catch (e) { return []; }
}
function saveCart(cart) {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
  updateCartCount();
}
function updateCartCount() {
  const total = loadCart().reduce((sum, l) => sum + l.qty, 0);
  document.querySelectorAll("#cartCount").forEach(el => el.textContent = total);
}

function addToCart(id) {
  const cart = loadCart();
  const line = cart.find(l => l.id === id);
  if (line) { line.qty = Math.min(line.qty + 1, 10); }
  else { cart.push({ id: id, qty: 1 }); }
  saveCart(cart);
  getProducts().then(list => {
    const p = list.find(x => Number(x.id) === id);
    showToast((p ? p.name : "Item") + " added to cart");
  });
}
function changeQty(id, delta) {
  const cart = loadCart();
  const line = cart.find(l => l.id === id);
  if (!line) return;
  line.qty += delta;
  saveCart(cart.filter(l => l.qty > 0));
  renderCart();
}
function removeItem(id) {
  saveCart(loadCart().filter(l => l.id !== id));
  renderCart();
}

/* ---------- Small UI helpers (toast + product popup) ---------- */
function injectUiStyles() {
  if (document.getElementById("ps-ui")) return;
  const s = document.createElement("style");
  s.id = "ps-ui";
  s.textContent = `
    .ps-toast{position:fixed;bottom:25px;left:50%;transform:translateX(-50%);
      background:#1e3a8a;color:#fff;padding:12px 22px;border-radius:8px;
      font-family:Arial,sans-serif;z-index:9999;box-shadow:0 4px 15px rgba(0,0,0,.25)}
    .ps-overlay{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;
      align-items:center;justify-content:center;z-index:9998}
    .ps-modal{background:#fff;border-radius:12px;padding:20px;max-width:380px;width:90%;
      text-align:center;font-family:Arial,sans-serif}
    .ps-modal img{width:100%;border-radius:10px}
    .ps-modal button{margin:6px;padding:10px 16px;border:0;border-radius:8px;cursor:pointer;
      background:#0071e3;color:#fff}
    .ps-modal button.ps-close{background:#777}`;
  document.head.appendChild(s);
}
function showToast(message) {
  injectUiStyles();
  const t = document.createElement("div");
  t.className = "ps-toast";
  t.textContent = message;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2000);
}
async function viewProduct(id) {
  injectUiStyles();
  const list = await getProducts();
  const p = list.find(x => Number(x.id) === id);
  if (!p) return;
  const overlay = document.createElement("div");
  overlay.className = "ps-overlay";
  overlay.innerHTML = `
    <div class="ps-modal">
      <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}">
      <h3>${escapeHtml(p.name)}</h3>
      <p>${escapeHtml(p.description || "")}</p>
      <p><strong>${formatPrice(p.price)}</strong></p>
      <button class="ps-add">Add to Cart</button>
      <button class="ps-close">Close</button>
    </div>`;
  overlay.querySelector(".ps-add").onclick = () => { addToCart(id); overlay.remove(); };
  overlay.querySelector(".ps-close").onclick = () => overlay.remove();
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };
  document.body.appendChild(overlay);
}

function formatPrice(n) {
  return "$" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------- Cart page ---------- */
async function renderCart() {
  const box = document.getElementById("cartItems");
  if (!box) return;
  const cart = loadCart();
  const list = await getProducts();
  if (cart.length === 0) {
    box.innerHTML = '<p class="empty">Your cart is empty. <a href="products.html">Browse products</a></p>';
    document.getElementById("cartTotal").textContent = formatPrice(0);
    document.getElementById("checkoutLink").style.display = "none";
    return;
  }
  document.getElementById("checkoutLink").style.display = "inline-block";
  let total = 0;
  let rows = "";
  cart.forEach(line => {
    const p = list.find(x => Number(x.id) === line.id);
    if (!p) return;
    const sub = p.price * line.qty;
    total += sub;
    rows += `<tr>
      <td><img src="${escapeHtml(p.image)}" alt="" width="60"> ${escapeHtml(p.name)}</td>
      <td>${formatPrice(p.price)}</td>
      <td><button onclick="changeQty(${line.id},-1)">-</button>
          <span class="qty">${line.qty}</span>
          <button onclick="changeQty(${line.id},1)">+</button></td>
      <td>${formatPrice(sub)}</td>
      <td><button class="remove" onclick="removeItem(${line.id})">Remove</button></td>
    </tr>`;
  });
  box.innerHTML = `<table class="cart-table">
    <thead><tr><th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th></th></tr></thead>
    <tbody>${rows}</tbody></table>`;
  document.getElementById("cartTotal").textContent = formatPrice(total);
}

/* ---------- Checkout page ---------- */
function initCheckout() {
  const form = document.getElementById("checkoutForm");
  if (!form) return;
  const msg = document.getElementById("formMessage");

  form.addEventListener("submit", async e => {
    e.preventDefault();
    msg.className = "";
    const cart = loadCart();
    const data = new FormData(form);

    // Client-side checks (convenience only - PHP validates again)
    if (cart.length === 0) return showMsg("Your cart is empty.", true);
    if (String(data.get("name")).trim().length < 2) return showMsg("Please enter your name.", true);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.get("email"))) return showMsg("Please enter a valid email.", true);
    if (!/^[0-9+\-\s]{7,15}$/.test(String(data.get("phone")).trim())) return showMsg("Please enter a valid phone number.", true);
    if (String(data.get("address")).trim().length < 5) return showMsg("Please enter your delivery address.", true);

    data.append("cart", JSON.stringify(cart));
    try {
      const res = await fetch("php/checkout.php", { method: "POST", body: data });
      const out = await res.json();
      if (!res.ok) return showMsg(out.error || "Order failed.", true);
      saveCart([]);
      form.reset();
      showMsg("Order #" + out.order_id + " placed! Total: " + formatPrice(out.total) +
              ". Payment is cash on delivery.", false);
    } catch (err) {
      showMsg("Could not reach the server. Is XAMPP (Apache + MySQL) running?", true);
    }
  });

  function showMsg(text, isError) {
    msg.textContent = text;
    msg.className = isError ? "error" : "success";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  updateCartCount();
  renderCart();
  initCheckout();
});
