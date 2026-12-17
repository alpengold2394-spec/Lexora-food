const trackForm = document.getElementById("trackForm");
const trackingTokenInput = document.getElementById("trackingToken");
const trackResult = document.getElementById("trackResult");
const mapStatus = document.getElementById("mapStatus");

let trackingTimer = null;
let courierMarker = null;
let trackingToken = null;

// XƏRİTƏ
const map = L.map("courierMap").setView([39.376, 49.247], 13);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
}).addTo(map);

// KURYER İŞARƏSİ
const courierIcon = L.divIcon({
    html: "🛵",
    className: "courier-marker",
    iconSize: [40, 40],
    iconAnchor: [20, 20]
});

// STATUSU GÖSTƏR
function showOrderStatus(status) {
    trackResult.textContent =
        "📦 Sifarişin statusu: " + (status || "Məlumat yoxdur");
}

// GPS VƏ STATUS MƏLUMATINI AL
async function updateCourierLocation() {
    try {
        const response = await fetch(
            "/api/track/" +
            encodeURIComponent(trackingToken) +
            "/location"
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Məlumat alınmadı.");
        }

        // STATUSU HƏR DƏFƏ YENİLƏ
        showOrderStatus(data.status);

        if (!data.available) {
            mapStatus.textContent =
                "Kuryerin GPS mövqeyi hələ göndərilməyib.";
            return;
        }

        const lat = data.location.lat;
        const lng = data.location.lng;

        if (
            !Number.isFinite(lat) ||
            !Number.isFinite(lng)
        ) {
            throw new Error("GPS koordinatları yanlışdır.");
        }

        const position = [lat, lng];

        if (courierMarker === null) {
            courierMarker = L.marker(position, {
                icon: courierIcon
            }).addTo(map);

            courierMarker.bindPopup("🛵 Kuryer buradadır!");
        } else {
            courierMarker.setLatLng(position);
        }

        map.setView(position, 16);

        mapStatus.textContent =
            "🛵 Kuryerin mövqeyi yeniləndi.";

    } catch (error) {
        mapStatus.textContent = error.message;
    }
}

// SİFARİŞİ AXTAR
trackForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    trackingToken = trackingTokenInput.value.trim();

    clearInterval(trackingTimer);
    trackingTimer = null;

    if (courierMarker !== null) {
        map.removeLayer(courierMarker);
        courierMarker = null;
    }

    trackResult.textContent = "Sifariş axtarılır...";
    mapStatus.textContent = "GPS məlumatı gözlənilir...";

    await updateCourierLocation();

    trackingTimer = setInterval(() => {
        updateCourierLocation();
    }, 5000);
});