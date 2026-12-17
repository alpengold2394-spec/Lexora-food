const productForm = document.getElementById("productForm");
const productsList = document.getElementById("productsList");
const productMessage = document.getElementById("productMessage");

const imageInput = document.getElementById("productImage");
const imagePreview = document.getElementById("imagePreview");

// Şəkil önizləməsi
imageInput.addEventListener("change", () => {
    const file = imageInput.files[0];

    if (!file) {
        imagePreview.style.display = "none";
        imagePreview.removeAttribute("src");
        return;
    }

    imagePreview.src = URL.createObjectURL(file);
    imagePreview.style.display = "block";
});

// Məhsulları göstər
async function loadProducts() {
    try {
        const response = await fetch("/api/products");
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Məhsullar yüklənmədi.");
        }

        productsList.innerHTML = "";

        if (!data.products.length) {
            productsList.textContent = "Hələ məhsul yoxdur.";
            return;
        }

        data.products.forEach(product => {
            const card = document.createElement("div");
            card.className = "product-card";

            const image = document.createElement("img");
            image.src = product.image || "https://placehold.co/400x250?text=LEXORA+FOOD";
            image.alt = product.name;

            const name = document.createElement("h3");
            name.textContent = product.name;

            const category = document.createElement("p");
            category.textContent = "Kateqoriya: " + product.category;

            const description = document.createElement("p");
            description.textContent = product.description || "";

            const price = document.createElement("p");
            price.className = "product-price";
            price.textContent = Number(product.price).toFixed(2) + " AZN";

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "Məhsulu sil";
            deleteButton.addEventListener("click", () => deleteProduct(product.id));

            card.append(image, name, category, description, price, deleteButton);
            productsList.appendChild(card);
        });

    } catch (error) {
        productsList.textContent = error.message;
    }
}

// Məhsul əlavə et
productForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("productName").value.trim();
    const price = Number(document.getElementById("productPrice").value);
    const category = document.getElementById("productCategory").value.trim();
    const description = document.getElementById("productDescription").value.trim();
    const imageFile = imageInput.files[0];

    if (!name || !category || !Number.isFinite(price) || price <= 0) {
        productMessage.textContent = "Məlumatları düzgün daxil et.";
        return;
    }

    try {
        let imageUrl = "";

        // Əvvəl şəkli serverə yüklə
        if (imageFile) {
            const formData = new FormData();
            formData.append("image", imageFile);

            const uploadResponse = await fetch("/api/upload", {
                method: "POST",
                body: formData
            });

            const uploadData = await uploadResponse.json();

            if (!uploadResponse.ok || !uploadData.success) {
                throw new Error(uploadData.message || "Şəkil yüklənmədi.");
            }

            imageUrl = uploadData.image;
        }

        // Sonra məhsulu əlavə et
        const response = await fetch("/api/products", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                price,
                category,
                image: imageUrl,
                description
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Məhsul əlavə edilmədi.");
        }

        productMessage.textContent = "Məhsul uğurla əlavə edildi!";
        productForm.reset();
        imagePreview.style.display = "none";
        imagePreview.removeAttribute("src");

        await loadProducts();

    } catch (error) {
        productMessage.textContent = error.message;
    }
});

// Məhsulu sil
async function deleteProduct(id) {
    if (!confirm("Bu məhsulu silmək istəyirsən?")) return;

    try {
        const response = await fetch("/api/products/" + encodeURIComponent(id), {
            method: "DELETE"
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Məhsul silinmədi.");
        }

        productMessage.textContent = "Məhsul silindi.";
        await loadProducts();

    } catch (error) {
        productMessage.textContent = error.message;
    }
}

loadProducts();