let products = [];
let cart = [];

// SƏBƏT İNTERFEYSİ
const cartBox = document.createElement("div");

cartBox.id = "lexoraCart";

cartBox.innerHTML = `
    <button id="cartToggle">
        🛒 Səbət (<span id="cartCount">0</span>)
    </button>

    <div id="cartPanel">
        <h2>YOUR CART</h2>
        <button id="closeCart">✕</button>
        <div id="cartItems"></div>
        <h3>Ümumi: <span id="cartTotal">0.00</span> AZN</h3>
        <button id="checkoutBtn">SİFARİŞ ET →</button>
    </div>
`;

document.body.appendChild(cartBox);

// SƏBƏT DİZAYNI
const cartStyle = document.createElement("style");

cartStyle.textContent = `
#cartToggle {
    position: fixed;
    right: 20px;
    bottom: 20px;
    z-index: 1000;
    padding: 15px 22px;
    background: #ff168f;
    color: white;
    border: none;
    font-weight: bold;
    cursor: pointer;
    box-shadow: 0 0 20px #ff168f66;
}

#cartPanel {
    display: none;
    position: fixed;
    z-index: 999;
    right: 0;
    top: 0;
    width: min(380px, 100%);
    height: 100vh;
    box-sizing: border-box;
    overflow-y: auto;
    padding: 30px 20px;
    background: #0c111c;
    border-left: 2px solid #ff168f;
    box-shadow: 0 0 30px #000;
}

#cartPanel h2 {
    color: #ff168f;
    margin: 25px 0;
}

#closeCart {
    position: absolute;
    right: 20px;
    top: 20px;
    background: none;
    color: white;
    border: none;
    font-size: 25px;
    cursor: pointer;
}

.cart-item {
    padding: 15px 0;
    border-bottom: 1px solid #263345;
    display: flex;
    justify-content: space-between;
    gap: 10px;
    color: white;
}

.cart-item button {
    background: #ff168f;
    color: white;
    border: none;
    padding: 5px 10px;
    cursor: pointer;
}

#cartPanel h3 {
    margin: 25px 0;
    color: #21f5dc;
}

#checkoutBtn {
    width: 100%;
    padding: 15px;
    background: #21f5dc;
    color: #05070d;
    border: none;
    font-weight: bold;
    cursor: pointer;
}

#checkoutBtn:disabled {
    opacity: 0.5;
    cursor: wait;
}
`;

document.head.appendChild(cartStyle);

// ELEMENTLƏR
const cartToggle = document.getElementById("cartToggle");
const cartPanel = document.getElementById("cartPanel");
const cartCount = document.getElementById("cartCount");
const cartItems = document.getElementById("cartItems");
const cartTotal = document.getElementById("cartTotal");
const checkoutBtn = document.getElementById("checkoutBtn");

// SƏBƏTİ AÇ / BAĞLA
cartToggle.addEventListener("click", () => {
    cartPanel.style.display = "block";
});

document.getElementById("closeCart").addEventListener("click", () => {
    cartPanel.style.display = "none";
});

// MƏHSULLARI SERVERDƏN YÜKLƏ
async function loadProducts() {
    const container = document.querySelector(".products");

    try {
        const response = await fetch("/api/products");
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Məhsullar yüklənmədi.");
        }

        products = data.products || [];
        container.innerHTML = "";

        if (products.length === 0) {
            container.textContent = "Hazırda məhsul yoxdur.";
            return;
        }

        products.forEach(product => {
            const card = document.createElement("article");
            card.className = "product-card";

            const img = document.createElement("img");
            img.src = product.image || "https://placehold.co/500x350?text=LEXORA+FOOD";
            img.alt = product.name;

            img.onerror = () => {
                img.src = "https://placehold.co/500x350?text=LEXORA+FOOD";
            };

            const name = document.createElement("h3");
            name.textContent = product.name;

            const description = document.createElement("p");
            description.textContent = product.description || "";

            const category = document.createElement("p");
            category.textContent = product.category || "";

            const price = document.createElement("strong");
            price.textContent = Number(product.price).toFixed(2) + " AZN";

            const button = document.createElement("button");
            button.className = "add-btn";
            button.textContent = "+ ADD";

            button.addEventListener("click", () => {
                addToCart(product);

                button.textContent = "ADDED ✓";

                setTimeout(() => {
                    button.textContent = "+ ADD";
                }, 1000);
            });

            card.append(img, name, description, category, price, button);
            container.appendChild(card);
        });

    } catch (error) {
        console.error("Məhsul xətası:", error);
        container.textContent = "Məhsulları yükləmək mümkün olmadı.";
    }
}

// SƏBƏTƏ MƏHSUL ƏLAVƏ ET
function addToCart(product) {
    const existing = cart.find(item => item.id === product.id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            quantity: 1
        });
    }

    updateCart();
}

// SƏBƏTİ YENİLƏ
function updateCart() {
    cartItems.innerHTML = "";

    let total = 0;
    let count = 0;

    cart.forEach((item, index) => {
        total += item.price * item.quantity;
        count += item.quantity;

        const div = document.createElement("div");
        div.className = "cart-item";

        const name = document.createElement("span");
        name.textContent = `${item.name} x ${item.quantity}`;

        const remove = document.createElement("button");
        remove.textContent = "SİL";

        remove.addEventListener("click", () => {
            cart.splice(index, 1);
            updateCart();
        });

        div.append(name, remove);
        cartItems.appendChild(div);
    });

    cartCount.textContent = count;
    cartTotal.textContent = total.toFixed(2);
}

// SİFARİŞİ SERVERƏ GÖNDƏR
checkoutBtn.addEventListener("click", async () => {
    if (cart.length === 0) {
        alert("Səbətiniz boşdur!");
        return;
    }

    const name = prompt("Adınız və soyadınız:");
    if (!name || !name.trim()) return;

    const phone = prompt("Telefon nömrəniz:");
    if (!phone || !phone.trim()) return;

    const address = prompt("Çatdırılma ünvanınız:");
    if (!address || !address.trim()) return;

    const order = {
        customer: name.trim(),
        phone: phone.trim(),
        address: address.trim(),
        items: cart.map(item => ({
            id: item.id,
            name: item.name,
            quantity: item.quantity
        }))
    };

    checkoutBtn.disabled = true;
    checkoutBtn.textContent = "GÖNDƏRİLİR...";

    try {
        const response = await fetch("/api/orders", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(order)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Sifariş qəbul edilmədi.");
        }

        alert(
    "🎉 SİFARİŞİN QƏBUL EDİLDİ!\n\n" +
    "Sifariş nömrəsi: " + result.orderId +
    "\n\nİzləmə kodun:\n" + result.trackingToken +
    "\n\nSifarişini bu səhifədən izləyə bilərsən:\n" +
    window.location.origin + "/track.html"
);

        cart = [];
        updateCart();
        cartPanel.style.display = "none";

    } catch (error) {
        console.error("Sifariş xətası:", error);
        alert("Sifariş göndərilmədi: " + error.message);

    } finally {
        checkoutBtn.disabled = false;
        checkoutBtn.textContent = "SİFARİŞ ET →";
    }
});

// MENYUYA KEÇİD
document.querySelectorAll(".order-btn, .start-btn").forEach(button => {
    button.addEventListener("click", () => {
        document.getElementById("menu")
            .scrollIntoView({ behavior: "smooth" });
    });
});

document.querySelector(".menu-btn").addEventListener("click", () => {
    document.getElementById("menu")
        .scrollIntoView({ behavior: "smooth" });
});

// BAŞLANĞIC
loadProducts();