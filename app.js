// داتای سەرەتایی کاڵاکان (تەنها بۆ یەکەم جار ئەگەر localStorage بەتاڵ بێت)
const DEFAULT_PRODUCTS = [
    { id: 1, name: "ئاوی کانزایی بچووک", barcode: "5449000000996", price: 250, cost: 150, stock: 48, expiry: "2027-06-15" },
    { id: 2, name: "شیر ١ لیتر", barcode: "6281001001234", price: 1500, cost: 1150, stock: 12, expiry: "2027-01-05" },
    { id: 3, name: "نان و سەموون", barcode: "1000000000011", price: 500, cost: 350, stock: 30, expiry: "2026-12-31" },
    { id: 4, name: "قاوەی ئامادە", barcode: "7613035991234", price: 750, cost: 500, stock: 25, expiry: "2027-09-20" },
    { id: 5, name: "بسکویتی چۆکلێت", barcode: "8690504012345", price: 500, cost: 300, stock: 4, expiry: "2027-03-10" },
    { id: 6, name: "زەیتی زەیتوون", barcode: "8410000123456", price: 8500, cost: 6800, stock: 9, expiry: "2028-01-01" }
];

const STORAGE_KEYS = {
    PRODUCTS: "kurdish_pos_products_v1",
    SALES: "kurdish_pos_sales_v1"
};

let products = loadProducts();
let cart = [];

// Elements
const productsGrid = document.getElementById("productsGrid");
const searchInput = document.getElementById("searchInput");
const cartItemsEl = document.getElementById("cartItems");
const subtotalEl = document.getElementById("subtotal");
const discountInput = document.getElementById("discountInput");
const totalAmountEl = document.getElementById("totalAmount");
const paidInput = document.getElementById("paidInput");
const changeAmountEl = document.getElementById("changeAmount");
const checkoutBtn = document.getElementById("checkoutBtn");
const clearCartBtn = document.getElementById("clearCartBtn");
const scanBtn = document.getElementById("scanBtn");

function loadProducts() {
    const raw = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (!raw) {
        localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(DEFAULT_PRODUCTS));
        return [...DEFAULT_PRODUCTS];
    }
    try {
        return JSON.parse(raw);
    } catch {
        return [...DEFAULT_PRODUCTS];
    }
}

function saveProducts() {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
}

function formatIQD(amount) {
    return `${Number(amount || 0).toLocaleString("en-US")} د.ع`;
}

function renderProducts(filterText = "") {
    const q = filterText.trim().toLowerCase();
    const filtered = products.filter(p =>
        p.name.toLowerCase().includes(q) || String(p.barcode).toLowerCase().includes(q)
    );

    if (filtered.length === 0) {
        productsGrid.innerHTML = `<p class="empty-msg">هیچ کاڵایەک نەدۆزرایەوە</p>`;
        return;
    }

    productsGrid.innerHTML = filtered.map(p => `
        <div class="product-card" onclick="addToCart(${p.id})">
            <h3>${p.name}</h3>
            <div class="price">${formatIQD(p.price)}</div>
            <small style="color:#64748b; display:block; margin-top:4px;">کۆگا: ${p.stock}</small>
        </div>
    `).join("");
}

window.addToCart = function (productId) {
    const product = products.find(p => p.id === productId);
    if (!product || product.stock <= 0) {
        alert("ئەم کاڵایە لە کۆگادا نەماوە!");
        return;
    }

    const existing = cart.find(item => item.id === productId);
    if (existing) {
        if (existing.qty >= product.stock) {
            alert("بڕی داواکراو لە کۆگا زیاترە!");
            return;
        }
        existing.qty += 1;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            cost: product.cost,
            qty: 1
        });
    }
    renderCart();
};

window.updateQty = function (productId, delta) {
    const item = cart.find(i => i.id === productId);
    const product = products.find(p => p.id === productId);
    if (!item || !product) return;

    const nextQty = item.qty + delta;
    if (nextQty <= 0) {
        cart = cart.filter(i => i.id !== productId);
    } else if (nextQty > product.stock) {
        alert("بڕی داواکراو لە کۆگا زیاترە!");
        return;
    } else {
        item.qty = nextQty;
    }
    renderCart();
};

function renderCart() {
    if (cart.length === 0) {
        cartItemsEl.innerHTML = `<p class="empty-msg">هیچ کاڵایەک لە وەسڵدا نییە</p>`;
        updateSummary();
        return;
    }

    cartItemsEl.innerHTML = cart.map(item => `
        <div style="display:flex; justify-content:space-between; align-items:center; padding:0.6rem 0; border-bottom:1px solid var(--border); gap:0.5rem;">
            <div>
                <div style="font-weight:600;">${item.name}</div>
                <small style="color:#64748b;">${formatIQD(item.price)} × ${item.qty}</small>
            </div>
            <div style="display:flex; align-items:center; gap:0.35rem;">
                <button onclick="updateQty(${item.id}, -1)" style="padding:0.2rem 0.55rem; cursor:pointer;">-</button>
                <span>${item.qty}</span>
                <button onclick="updateQty(${item.id}, 1)" style="padding:0.2rem 0.55rem; cursor:pointer;">+</button>
            </div>
        </div>
    `).join("");

    updateSummary();
}

function updateSummary() {
    const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    const discount = Math.max(0, Number(discountInput.value) || 0);
    const total = Math.max(0, subtotal - discount);
    const paid = Number(paidInput.value) || 0;
    const change = paid > 0 ? Math.max(0, paid - total) : 0;

    subtotalEl.textContent = formatIQD(subtotal);
    totalAmountEl.textContent = formatIQD(total);
    changeAmountEl.textContent = formatIQD(change);
}

function clearCart() {
    cart = [];
    discountInput.value = 0;
    paidInput.value = "";
    renderCart();
}

function checkout() {
    if (cart.length === 0) {
        alert("سەرەتا کاڵا زیاد بکە بۆ وەسڵەکە.");
        return;
    }

    const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    const discount = Math.max(0, Number(discountInput.value) || 0);
    const total = Math.max(0, subtotal - discount);
    const paid = Number(paidInput.value) || total;

    if (paid < total) {
        alert("پارەی دراو کەمترە لە کۆی وەسڵەکە!");
        return;
    }

    // کەمکردنەوەی بڕی کۆگا
    cart.forEach(item => {
        const prod = products.find(p => p.id === item.id);
        if (prod) prod.stock = Math.max(0, prod.stock - item.qty);
    });
    saveProducts();

    // تۆمارکردنی وەسڵ
    const sales = JSON.parse(localStorage.getItem(STORAGE_KEYS.SALES) || "[]");
    const profit = cart.reduce((sum, i) => sum + (i.price - i.cost) * i.qty, 0) - discount;

    sales.unshift({
        id: "INV-" + Date.now().toString().slice(-6),
        date: new Date().toISOString(),
        items: cart,
        subtotal,
        discount,
        total,
        paid,
        change: paid - total,
        profit
    });
    localStorage.setItem(STORAGE_KEYS.SALES, JSON.stringify(sales));

    alert(`وەسڵ تۆمار کرا! کۆتایی: ${formatIQD(total)} | باقی: ${formatIQD(paid - total)}`);
    clearCart();
    renderProducts(searchInput.value);
}

// Events
searchInput.addEventListener("input", e => renderProducts(e.target.value));
discountInput.addEventListener("input", updateSummary);
paidInput.addEventListener("input", updateSummary);
clearCartBtn.addEventListener("click", clearCart);
checkoutBtn.addEventListener("click", checkout);
scanBtn.addEventListener("click", () => {
    alert("خوێندنەوەی بارکۆد بە کامێرا لە قۆناغی داهاتوودا بە (html5-qrcode / BarcodeDetector) زیاد دەکەین.");
});

// Init
loadProducts()
renderCart();
