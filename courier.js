// =====================================
// LEXORA FOOD - KURYER PANELİ
// GİRİŞ + SİFARİŞLƏR + GPS XƏRİTƏSİ
// =====================================

// HTML elementləri
const startGps = document.getElementById("startGps");
const stopGps = document.getElementById("stopGps");
const gpsStatus = document.getElementById("gpsStatus");
const courierMessage = document.getElementById("courierMessage");
const orderIdInput = document.getElementById("orderId");
const assignedOrders = document.getElementById("assignedOrders");

const courierLogin = document.getElementById("courierLogin");
const courierPanel = document.getElementById("courierPanel");
const courierUsername = document.getElementById("courierUsername");
const courierPassword = document.getElementById("courierPassword");
const courierLoginBtn = document.getElementById("courierLoginBtn");
const courierLogoutBtn = document.getElementById("courierLogoutBtn");
const loginMessage = document.getElementById("loginMessage");

let isLoggedIn = false;
let watchId = null;
let courierMarker = null;
let lastSendTime = 0;
let map = null;


// =====================================
// TƏHLÜKƏSİZ HTML MƏTNİ
// =====================================

function escapeHTML(value) {
    const div = document.createElement("div");
    div.textContent = String(value ?? "");
    return div.innerHTML;
}


// =====================================
// GİRİŞ VƏ PANELİN GÖRÜNÜŞÜ
// =====================================

function setLoggedIn(value) {
    isLoggedIn = value;

    if (courierLogin) {
        courierLogin.style.display = value ? "none" : "block";
    }

    if (courierPanel) {
        courierPanel.style.display = value ? "block" : "none";
    }

    if (startGps) {
        startGps.disabled = !value;
    }

    if (stopGps) {
        stopGps.disabled = true;
    }
}


// =====================================
// SERVER CAVABINI OXU
// =====================================

async function readResponse(response) {
    const data = await response.json();

    if (!response.ok || !data.success) {
        throw new Error(data.message || "Sorğu uğursuz oldu.");
    }

    return data;
}


// =====================================
// KURYER GİRİŞİ
// =====================================

async function loginCourier() {
    const username = courierUsername?.value.trim();
    const password = courierPassword?.value;

    if (!username || !password) {
        loginMessage.textContent = "İstifadəçi adı və şifrəni daxil et.";
        return;
    }

    courierLoginBtn.disabled = true;
    loginMessage.textContent = "Giriş yoxlanılır...";

    try {
        const response = await fetch("/api/courier/login", {
            method: "POST",
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                username,
                password
            })
        });

        await readResponse(response);

        courierPassword.value = "";
        loginMessage.textContent = "";

        setLoggedIn(true);

        await loadAssignedOrders();

    } catch (error) {
        loginMessage.textContent = error.message;
    } finally {
        courierLoginBtn.disabled = false;
    }
}

courierLoginBtn?.addEventListener("click", loginCourier);

courierPassword?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        loginCourier();
    }
});


// =====================================
// KURYERİN SİFARİŞLƏRİ
// =====================================

async function loadAssignedOrders() {
    if (!isLoggedIn || !assignedOrders) return;

    assignedOrders.textContent = "Sifarişlər yüklənir...";

    try {
        const response = await fetch("/api/courier/orders", {
            credentials: "same-origin"
        });

        const data = await readResponse(response);

        if (!Array.isArray(data.orders) || data.orders.length === 0) {
            assignedOrders.textContent =
                "Sənə hələ sifariş təyin edilməyib.";
            return;
        }

        assignedOrders.innerHTML = data.orders.map(order => {
            const id = Number(order.id);

            return `
                <div class="assigned-order">
                    <h3>Sifariş #${id}</h3>
                    <p>Müştəri: ${escapeHTML(order.customer)}</p>
                    <p>Ünvan: ${escapeHTML(order.address)}</p>
                    <p>Status: ${escapeHTML(order.status)}</p>

                    <button
                        type="button"
                        class="select-order-btn"
                        data-order-id="${id}">
                        BU SİFARİŞİ SEÇ
                    </button>
                </div>
            `;
        }).join("");

    } catch (error) {
        assignedOrders.textContent = error.message;
    }
}


// Sifariş seçimi
assignedOrders?.addEventListener("click", event => {
    const button = event.target.closest(".select-order-btn");

    if (!button) return;

    const orderId = Number(button.dataset.orderId);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
        courierMessage.textContent = "Sifariş nömrəsi düzgün deyil.";
        return;
    }

    if (orderIdInput) {
        orderIdInput.value = orderId;
        courierMessage.textContent = `Sifariş #${orderId} seçildi.`;
    }
});


// =====================================
// ÇIXIŞ
// =====================================

function stopGpsTracking() {
    if (watchId !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
    }

    if (startGps) startGps.disabled = false;
    if (stopGps) stopGps.disabled = true;
}

courierLogoutBtn?.addEventListener("click", async () => {
    stopGpsTracking();

    try {
        await fetch("/api/courier/logout", {
            method: "POST",
            credentials: "same-origin"
        });
    } catch (error) {
        console.error("Çıxış xətası:", error);
    }

    setLoggedIn(false);

    if (assignedOrders) {
        assignedOrders.textContent = "";
    }

    if (loginMessage) {
        loginMessage.textContent = "Hesabdan çıxış edildi.";
    }

    if (courierMessage) {
        courierMessage.textContent = "";
    }

    if (gpsStatus) {
        gpsStatus.textContent = "GPS aktiv deyil.";
    }
});


// =====================================
// XƏRİTƏ
// =====================================

if (document.getElementById("map") && typeof L !== "undefined") {
    map = L.map("map").setView([40.4093, 49.8671], 13);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors"
    }).addTo(map);
}


// Kuryer işarəsi
const courierIcon = typeof L !== "undefined"
    ? L.divIcon({
        html: "🛵",
        className: "courier-marker",
        iconSize: [40, 40],
        iconAnchor: [20, 20]
    })
    : null;


// =====================================
// GPS-İ BAŞLAT
// =====================================

startGps?.addEventListener("click", () => {
    if (!isLoggedIn) {
        courierMessage.textContent = "Əvvəlcə kuryer hesabına daxil ol.";
        return;
    }

    const orderId = orderIdInput?.value.trim();

    if (!orderId || !/^\d+$/.test(orderId)) {
        courierMessage.textContent =
            "Əvvəl düzgün sifariş nömrəsi seç.";
        return;
    }

    if (!navigator.geolocation) {
        gpsStatus.textContent = "Bu cihaz GPS-i dəstəkləmir.";
        return;
    }

    if (watchId !== null) return;

    lastSendTime = 0;

    gpsStatus.textContent = "GPS icazəsi gözlənilir...";
    courierMessage.textContent = "";

    startGps.disabled = true;

    watchId = navigator.geolocation.watchPosition(
        async position => {
            if (!isLoggedIn) return;

            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            const accuracy = position.coords.accuracy;

            const courierPosition = [lat, lng];

            if (map && courierIcon) {
                if (courierMarker === null) {
                    courierMarker = L.marker(courierPosition, {
                        icon: courierIcon
                    }).addTo(map);

                    courierMarker.bindPopup("🛵 Kuryer mövqeyi");
                } else {
                    courierMarker.setLatLng(courierPosition);
                }

                map.setView(courierPosition, 16);
            }

            gpsStatus.textContent =
                "📍 GPS aktivdir. Mövqeyin xəritədə görünür!";

            if (Date.now() - lastSendTime < 5000) return;

            lastSendTime = Date.now();

            try {
                const response = await fetch(
                    "/api/courier/location/" + encodeURIComponent(orderId),
                    {
                        method: "POST",
                        credentials: "same-origin",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            lat,
                            lng,
                            accuracy
                        })
                    }
                );

                await readResponse(response);

                courierMessage.textContent =
                    "✅ GPS serverə göndərildi!";

            } catch (error) {
                courierMessage.textContent =
                    "❌ GPS xətası: " + error.message;
            }
        },

        error => {
            const messages = {
                1: "Mövqe icazəsi verilmədi.",
                2: "GPS mövqeyi müəyyən edilə bilmədi.",
                3: "GPS sorğusunun vaxtı bitdi."
            };

            gpsStatus.textContent = "GPS mövqeyi alınmadı.";
            courierMessage.textContent =
                messages[error.code] || "Naməlum GPS xətası.";

            stopGpsTracking();
        },

        {
            enableHighAccuracy: true,
            maximumAge: 3000,
            timeout: 15000
        }
    );
});


// =====================================
// GPS-İ DAYANDIR
// =====================================

stopGps?.addEventListener("click", () => {
    stopGpsTracking();

    gpsStatus.textContent = "GPS paylaşımı dayandırıldı.";
    courierMessage.textContent = "";
});


// =====================================
// SESSİYANI YOXLAMA
// =====================================

async function checkCourierSession() {
    try {
        const response = await fetch("/api/courier/check", {
            credentials: "same-origin"
        });

        const data = await readResponse(response);

        setLoggedIn(true);
        await loadAssignedOrders();

    } catch (error) {
        setLoggedIn(false);
    }
}


// Səhifə açılanda sessiyanı yoxla
setLoggedIn(false);
checkCourierSession();