// =====================================
// LEXORA FOOD - ADMIN PANEL
// =====================================

let dailyChart = null;
let monthlyChart = null;


// =====================================
// 1. SATIŞ STATİSTİKASI
// =====================================

function updateStatistics(orders) {
    const totalOrders = orders.length;

    const deliveredOrders = orders.filter(
        order => order.status === "Çatdırıldı"
    );

    const totalSales = deliveredOrders.reduce(
        (sum, order) => sum + Number(order.total || 0), 0
    );

    const today = new Date().toLocaleDateString("en-CA");

    const todaySales = deliveredOrders
        .filter(order => {
            const date = new Date(order.createdAt);

            return !isNaN(date.getTime()) &&
                date.toLocaleDateString("en-CA") === today;
        })
        .reduce((sum, order) => sum + Number(order.total || 0), 0);

    const expectedSales = orders
        .filter(order =>
            order.status !== "Çatdırıldı" &&
            order.status !== "Ləğv edildi"
        )
        .reduce((sum, order) => sum + Number(order.total || 0), 0);

    const pendingOrders = orders.filter(order =>
        order.status !== "Çatdırıldı" &&
        order.status !== "Ləğv edildi"
    ).length;

    document.getElementById("totalOrders").textContent = totalOrders;
    document.getElementById("totalSales").textContent =
        totalSales.toFixed(2) + " AZN";
    document.getElementById("todaySales").textContent =
        todaySales.toFixed(2) + " AZN";
    document.getElementById("expectedSales").textContent =
        expectedSales.toFixed(2) + " AZN";
    document.getElementById("pendingOrders").textContent = pendingOrders;
}


// =====================================
// 2. GÜNDƏLİK VƏ AYLIQ QRAFİKLƏR
// =====================================

function updateSalesCharts(orders) {

    if (typeof Chart === "undefined") {
        console.error("Chart.js yüklənmədi!");
        return;
    }

    const deliveredOrders = orders.filter(
        order => order.status === "Çatdırıldı"
    );

    // Son 7 gün
    const dailyLabels = [];
    const dailyValues = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setHours(0, 0, 0, 0);
        date.setDate(date.getDate() - i);

        const key = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");

        dailyLabels.push(
            date.toLocaleDateString("az-AZ", {
                day: "2-digit",
                month: "short"
            })
        );

        const total = deliveredOrders
            .filter(order => {
                const d = new Date(order.createdAt);
                if (isNaN(d.getTime())) return false;

                const orderKey = [
                    d.getFullYear(),
                    String(d.getMonth() + 1).padStart(2, "0"),
                    String(d.getDate()).padStart(2, "0")
                ].join("-");

                return orderKey === key;
            })
            .reduce((sum, order) => sum + Number(order.total || 0), 0);

        dailyValues.push(total);
    }

    // Son 6 ay
    const monthlyLabels = [];
    const monthlyValues = [];

    for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setDate(1);
        date.setMonth(date.getMonth() - i);

        const year = date.getFullYear();
        const month = date.getMonth();

        monthlyLabels.push(
            date.toLocaleDateString("az-AZ", {
                month: "short",
                year: "numeric"
            })
        );

        const total = deliveredOrders
            .filter(order => {
                const d = new Date(order.createdAt);

                return !isNaN(d.getTime()) &&
                    d.getFullYear() === year &&
                    d.getMonth() === month;
            })
            .reduce((sum, order) => sum + Number(order.total || 0), 0);

        monthlyValues.push(total);
    }

    const dailyCanvas = document.getElementById("dailyChart");
    const monthlyCanvas = document.getElementById("monthlyChart");

    if (!dailyCanvas || !monthlyCanvas) {
        console.error("Qrafik canvas elementləri tapılmadı!");
        return;
    }

    if (dailyChart) dailyChart.destroy();
    if (monthlyChart) monthlyChart.destroy();

    // Gündəlik qrafik
    dailyChart = new Chart(dailyCanvas, {
        type: "line",
        data: {
            labels: dailyLabels,
            datasets: [{
                label: "Gündəlik satış (AZN)",
                data: dailyValues,
                borderColor: "#b44cff",
                backgroundColor: "rgba(180, 76, 255, 0.15)",
                fill: true,
                tension: 0.35
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: "#ffffff" }
                }
            },
            scales: {
                x: {
                    ticks: { color: "#aaa8bd" }
                },
                y: {
                    beginAtZero: true,
                    ticks: { color: "#aaa8bd" }
                }
            }
        }
    });

    // Aylıq qrafik
    monthlyChart = new Chart(monthlyCanvas, {
        type: "bar",
        data: {
            labels: monthlyLabels,
            datasets: [{
                label: "Aylıq satış (AZN)",
                data: monthlyValues,
                backgroundColor: "#a33be9",
                borderRadius: 7
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: "#ffffff" }
                }
            },
            scales: {
                x: {
                    ticks: { color: "#aaa8bd" }
                },
                y: {
                    beginAtZero: true,
                    ticks: { color: "#aaa8bd" }
                }
            }
        }
    });
}


// =====================================
// 3. SİFARİŞLƏRİ YÜKLƏ
// =====================================

async function loadOrders() {
    const ordersContainer = document.getElementById("orders");

    try {
        const response = await fetch("/api/orders");
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error("Sifarişlər yüklənmədi");
        }

        const orders = data.orders || [];

        updateStatistics(orders);
        updateSalesCharts(orders);

        if (orders.length === 0) {
            ordersContainer.innerHTML = "<p>Hələ sifariş yoxdur.</p>";
            return;
        }

        ordersContainer.innerHTML = orders.map(order => `
            <div class="order-card">

                <h3>Sifariş #${escapeHTML(order.id)}</h3>

                <p><b>Müştəri:</b> ${escapeHTML(order.customer)}</p>
                <p><b>Telefon:</b> ${escapeHTML(order.phone)}</p>
                <p><b>Ünvan:</b> ${escapeHTML(order.address)}</p>
                <p><b>Məbləğ:</b> ${escapeHTML(order.total)} AZN</p>
                <p><b>Status:</b> ${escapeHTML(order.status)}</p>
                <p><b>Tarix:</b> ${escapeHTML(order.createdAt)}</p>

                <h4>Məhsullar:</h4>

                <ul>
                    ${order.items.map(item => `
                        <li>
                            ${escapeHTML(item.name)} ×
                            ${escapeHTML(item.quantity)}
                        </li>
                    `).join("")}
                </ul>

                <p>
    <b>Təyin edilmiş kuryer:</b>
    ${escapeHTML(order.courier?.name || "Hələ təyin edilməyib")}
</p>

<label>Kuryer seç:</label>

<select id="courier-${Number(order.id)}">
    <option value="">Kuryer seçin</option>
    <option value="courier1">Kuryer 1</option>
    <option value="courier2">Kuryer 2</option>
    <option value="courier3">Kuryer 3</option>
</select>

<button onclick="assignCourier(${Number(order.id)})">
    🛵 KURYERƏ TƏYİN ET
</button>
                <label>Statusu dəyiş:</label>

                <select onchange="updateStatus(${Number(order.id)}, this.value)">
                    <option value="Yeni sifariş" ${order.status === "Yeni sifariş" ? "selected" : ""}>Yeni sifariş</option>
                    <option value="Hazırlanır" ${order.status === "Hazırlanır" ? "selected" : ""}>Hazırlanır</option>
                    <option value="Yoldadır" ${order.status === "Yoldadır" ? "selected" : ""}>Yoldadır</option>
                    <option value="Çatdırıldı" ${order.status === "Çatdırıldı" ? "selected" : ""}>Çatdırıldı</option>
                    <option value="Ləğv edildi" ${order.status === "Ləğv edildi" ? "selected" : ""}>Ləğv edildi</option>
                </select>

                <button
                    class="delete-order-btn"
                    onclick="deleteOrder('${escapeHTML(order.id)}')">
                    🗑️ SİFARİŞİ SİL
                </button>

            </div>
        `).join("");

    } catch (error) {
        ordersContainer.textContent =
            "Sifarişləri yükləmək mümkün olmadı.";

        console.error(error);
    }
}


// =====================================
// 4. SİFARİŞ STATUSUNU DƏYİŞ
// =====================================

// KURYERİ SİFARİŞƏ TƏYİN ET
async function assignCourier(orderId) {
    const select = document.getElementById(`courier-${orderId}`);
    const courierId = select.value;

    if (!courierId) {
        alert("Əvvəl kuryer seç!");
        return;
    }

    try {
        const response = await fetch(
            `/api/orders/${orderId}/courier`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ courierId })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Təyinat alınmadı.");
        }

        alert("Kuryer sifarişə təyin edildi! 🛵");
        loadOrders();

    } catch (error) {
        alert(error.message);
    }
}
async function updateStatus(id, status) {
    try {
        const response = await fetch(`/api/orders/${id}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ status })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Status dəyişmədi.");
        }

        alert("Sifariş statusu yeniləndi!");
        loadOrders();

    } catch (error) {
        alert(error.message);
        console.error(error);
    }
}


// =====================================
// 5. HTML TƏHLÜKƏSİZLİYİ
// =====================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// =====================================
// 6. SİFARİŞİ SİL
// =====================================

async function deleteOrder(id) {
    const confirmed = confirm(
        "Bu sifarişi silmək istədiyinə əminsən?"
    );

    if (!confirmed) return;

    try {
        const response = await fetch(
            `/api/orders/${encodeURIComponent(id)}`,
            { method: "DELETE" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Sifariş silinmədi.");
        }

        alert("Sifariş uğurla silindi!");
        loadOrders();

    } catch (error) {
        alert(error.message);
        console.error(error);
    }
}


// =====================================
// 7. PANELİ BAŞLAT
// =====================================

loadOrders();