/* =====================================================
   SWEET's KITCHEN & COLLECTIONS
   COMPLETE MAIN WEBSITE JAVASCRIPT

   FEATURES
   1. Supabase connection
   2. Dark and light mode
   3. Mobile navigation
   4. Shopping cart
   5. Add, increase, decrease and remove products
   6. Product search
   7. Category filtering
   8. Customer profile and logout
   9. Paystack checkout
   10. Secure notification token storage
   11. My Orders navigation
   12. Separate Flash Sale section
===================================================== */


/* =====================================================
   1. SUPABASE CONNECTION
===================================================== */

const SUPABASE_URL =
    "https://vbrlprrbtumonmroybdv.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_jOGj9C6m_fFryLL8yrcQmw_5wyZoidy";

if (!window.supabase) {
    console.error(
        "Supabase library is missing. Check the Supabase CDN script."
    );
} else {
    window.sweetSupabase = window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_PUBLISHABLE_KEY,
        {
            auth: {
                persistSession: true,
                autoRefreshToken: true,
                detectSessionInUrl: true
            }
        }
    );
}


/* =====================================================
   2. MAIN WEBSITE INITIALIZATION
===================================================== */

function initializeSweetWebsite() {

    if (window.sweetWebsiteInitialized) return;

    window.sweetWebsiteInitialized = true;

    const supabaseClient = window.sweetSupabase;


/* =================================================
   MASTER STOREFRONT PRODUCT VISIBILITY
================================================= */

let storefrontProductsHidden = false;

let storefrontVisibilityInitialized = false;

let storefrontVisibilityCheckPromise = null;


/* =================================================
   HIDE OR SHOW ALL PRODUCT SECTIONS
================================================= */

function applyStorefrontVisibility() {

    const productsSection =
        document.getElementById("products");

    const newArrivalsSection =
        document.getElementById("newArrivalsSection");

    const newArrivalsGrid =
        document.getElementById("newArrivalsGrid");

    const flashSaleSection =
        document.getElementById("flashSaleSection");


    /*
       Keep product sections hidden until
       Supabase confirms the saved setting.
    */

    const shouldHideProducts =
        !storefrontVisibilityInitialized ||
        storefrontProductsHidden;


    // FEATURED PRODUCTS

    if (productsSection) {
        productsSection.hidden = shouldHideProducts;
    }


    // NEW ARRIVALS

    const hasNewArrivalProducts =
        newArrivalsGrid &&
        newArrivalsGrid.querySelector(
            ".new-arrival-product-card"
        ) !== null;

    if (newArrivalsSection) {

        newArrivalsSection.hidden =
            shouldHideProducts ||
            !hasNewArrivalProducts;

    }


    // FLASH SALES

    if (flashSaleSection && shouldHideProducts) {
        flashSaleSection.hidden = true;
    }

}


/* =================================================
   LOAD THE SAVED SETTING FROM SUPABASE
================================================= */

function loadStorefrontVisibility() {

    if (!supabaseClient) {

        console.error(
            "Supabase is unavailable. Storefront products will remain hidden."
        );

        storefrontProductsHidden = true;

        storefrontVisibilityInitialized = true;

        applyStorefrontVisibility();

        return Promise.resolve();
    }


    /*
       If another visibility check is already running,
       wait for that same request instead of starting
       another one.
    */

    if (storefrontVisibilityCheckPromise) {
        return storefrontVisibilityCheckPromise;
    }


    storefrontVisibilityCheckPromise = (async function () {

        try {

            const { data, error } = await supabaseClient
                .from("storefront_settings")
                .select("products_hidden")
                .eq("id", "main")
                .maybeSingle();


            if (error) {
                throw error;
            }


            if (!data) {

                throw new Error(
                    "The storefront visibility setting was not found."
                );

            }


            const previousStatus =
                storefrontProductsHidden;

            const wasAlreadyInitialized =
                storefrontVisibilityInitialized;


            storefrontProductsHidden =
                data.products_hidden === true;

            storefrontVisibilityInitialized = true;


            applyStorefrontVisibility();


            /*
               IMPORTANT:

               When the admin switches ON:
               Hide the sections immediately.
               DO NOT reload the page.

               When the admin switches OFF:
               Reload once so the products can
               load again from Supabase.
            */

            if (
                wasAlreadyInitialized &&
                previousStatus === true &&
                storefrontProductsHidden === false
            ) {

                console.log(
                    "Storefront is active again. Reloading products..."
                );

                window.location.reload();

                return;
            }


            console.log(
                "Storefront visibility:",
                storefrontProductsHidden
                    ? "ALL PRODUCTS HIDDEN"
                    : "PRODUCTS VISIBLE"
            );


        } catch (error) {

            console.error(
                "STOREFRONT VISIBILITY ERROR:",
                error
            );


            /*
               Fail safely.
               Do not display products if the setting
               cannot be verified.
            */

            storefrontProductsHidden = true;

            storefrontVisibilityInitialized = true;

            applyStorefrontVisibility();


        } finally {

            storefrontVisibilityCheckPromise = null;

        }

    })();


    return storefrontVisibilityCheckPromise;

}


/* =================================================
   INITIAL STOREFRONT VISIBILITY CHECK
================================================= */

loadStorefrontVisibility();


/* =================================================
   CHECK FOR ADMIN CHANGES EVERY 10 SECONDS
================================================= */

window.setInterval(function () {

    if (!document.hidden) {

        loadStorefrontVisibility();

    }

}, 10000);



    /* =================================================
       3. CURRENCY FORMATTER
    ================================================= */

    function formatMoney(amount) {

        const value = Number(amount);

        if (!Number.isFinite(value)) {
            return "GH₵0.00";
        }

        return "GH₵" + value.toLocaleString("en-GH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

   
/* =========================================================
   3A. PRODUCT OPTION GROUPS AND VARIATIONS
========================================================= */

// Cache product option groups and variation combinations.
// This prevents unnecessary repeated Supabase requests.

const productOptionGroupsCache = new Map();

const productVariationsCache = new Map();


/* LOAD OPTION GROUPS FOR A PRODUCT */

async function loadProductOptionGroups(productId) {

    if (!productId || !supabaseClient) {
        return [];
    }

    if (productOptionGroupsCache.has(productId)) {
        return productOptionGroupsCache.get(productId);
    }

    const { data, error } = await supabaseClient
        .from("product_option_groups")
        .select(`
            id,
            product_id,
            option_name,
            option_values,
            is_required,
            sort_order
        `)
        .eq("product_id", productId)
        .order("sort_order", {
            ascending: true
        });

    if (error) {
        console.error(
            "PRODUCT OPTION GROUPS ERROR:",
            error
        );

        throw error;
    }

    const groups = data || [];

    productOptionGroupsCache.set(
        productId,
        groups
    );

    return groups;
}


/* LOAD ACTIVE VARIATION COMBINATIONS FOR A PRODUCT */

async function loadProductVariations(productId) {

    if (!productId || !supabaseClient) {
        return [];
    }

    if (productVariationsCache.has(productId)) {
        return productVariationsCache.get(productId);
    }

    const { data, error } = await supabaseClient
        .from("product_variations")
        .select(`
            id,
            product_id,
            options,
            sku,
            price,
            stock,
            is_active
        `)
        .eq("product_id", productId)
        .eq("is_active", true);

    if (error) {
        console.error(
            "PRODUCT VARIATIONS ERROR:",
            error
        );

        throw error;
    }

    const variations = data || [];

    productVariationsCache.set(
        productId,
        variations
    );

    return variations;
}


/* LOAD ALL VARIATION DATA FOR ONE PRODUCT */

async function loadProductVariationData(productId) {

    if (!productId) {
        throw new Error(
            "Cannot load product variations without a product ID."
        );
    }

    const [
        optionGroups,
        variations
    ] = await Promise.all([

        loadProductOptionGroups(productId),

        loadProductVariations(productId)

    ]);

    return {
        optionGroups,
        variations
    };
}


/* CLEAR CACHED VARIATION DATA */

function clearProductVariationCache(productId = null) {

    if (productId) {

        productOptionGroupsCache.delete(productId);

        productVariationsCache.delete(productId);

        return;
    }

    productOptionGroupsCache.clear();

    productVariationsCache.clear();
}

   
/* ======================================
   PRODUCT STOCK DISPLAY
====================================== */

function createStockDisplay(stock) {
    const stockElement = document.createElement("p");
    stockElement.className = "product-stock";

    if (stock === null || stock === undefined || stock === "") {
        stockElement.textContent = "Stock information unavailable";
        stockElement.classList.add("stock-unavailable");
        return stockElement;
    }

    const quantity = Number(stock);

    if (!Number.isFinite(quantity) || quantity < 0) {
        stockElement.textContent = "Stock information unavailable";
        stockElement.classList.add("stock-unavailable");
    } else if (quantity === 0) {
        stockElement.textContent = "Out of stock";
        stockElement.classList.add("out-of-stock");
    } else if (quantity <= 5) {
        stockElement.textContent = `Low stock: ${quantity} left`;
        stockElement.classList.add("low-stock");
    } else {
        stockElement.textContent = `Available: ${quantity}`;
        stockElement.classList.add("in-stock");
    }

    return stockElement;
}



    /* =================================================
       4. CONNECT SUPABASE PRODUCT IDS
    ================================================= */

    

async function connectStoreProductIds() {

       // Check the master storefront visibility setting first.
    await loadStorefrontVisibility();

    // Stop loading products when the admin has hidden them.
    if (storefrontProductsHidden) {

        console.log(
            "Product loading skipped: storefront products are hidden."
        );

        return;
    }
   
    if (!supabaseClient) {
        console.error("Supabase connection is unavailable.");
        return;
    }

    const { data, error } = await supabaseClient
        .from("store_products")
        .select("id, name, description, price, category, image_url, stock, is_new_arrival")
        .eq("is_active", true);

    if (error) {
        console.error("Could not load store products:", error);
        throw error;
    }

    const productsGrid = document.getElementById("productsGrid");

    if (!productsGrid) {
        console.error("Products grid was not found.");
        return;
    }

    const products = data || [];

    /* =========================================
   LOAD PRODUCT IMAGES AND VIDEOS
========================================= */

const productMediaMap = new Map();

if (products.length > 0) {

    const productIds = products.map(product => product.id);

    const { data: mediaData, error: mediaError } =
        await supabaseClient
            .from("product_media")
            .select("product_id, media_type, media_url, sort_order, is_primary")
            .in("product_id", productIds)
            .order("sort_order", { ascending: true });

    if (mediaError) {

        console.error(
            "Could not load product media:",
            mediaError
        );

    } else {

        (mediaData || []).forEach(media => {

            if (!productMediaMap.has(media.product_id)) {
                productMediaMap.set(media.product_id, []);
            }

            productMediaMap.get(media.product_id).push(media);

        });
    }
}

/* GET THE BEST MEDIA FOR A PRODUCT */

function getProductCardMedia(product) {

    const media = productMediaMap.get(product.id) || [];

    const image =
        media.find(item =>
            item.media_type === "image" && item.media_url
        );

    const video =
        media.find(item =>
            item.media_type === "video" && item.media_url
        );

    if (product.image_url) {
        return {
            type: "image",
            url: product.image_url
        };
    }

    if (image) {
        return {
            type: "image",
            url: image.media_url
        };
    }

    if (video) {
        return {
            type: "video",
            url: video.media_url
        };
    }

    return null;
}

/* DISPLAY PRODUCT CARD MEDIA */

function renderProductCardMedia(container, product) {

    if (!container) return;

    container.querySelectorAll("img, video").forEach(element => {
        element.remove();
    });

    const media = getProductCardMedia(product);

    if (!media) return;

    if (media.type === "video") {

        const video = document.createElement("video");

        video.src = media.url;
        video.muted = true;
        video.loop = true;
        video.autoplay = true;
        video.playsInline = true;
        video.preload = "metadata";
        video.setAttribute("aria-label", product.name || "Product video");

        container.prepend(video);

    } else {

        const image = document.createElement("img");

        image.src = media.url;
        image.alt = product.name || "Product image";
        image.loading = "lazy";

        container.prepend(image);
    }
}

    function normalize(value) {
        return String(value || "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");
    }

   // ================================================
// INDEPENDENT HORIZONTAL PRODUCT ROWS
// ================================================

function unwrapProductRows(grid) {
    if (!grid) return;

    Array.from(
        grid.querySelectorAll(":scope > .product-row")
    ).forEach(row => {

        while (row.firstChild) {
            grid.insertBefore(row.firstChild, row);
        }

        row.remove();
    });
}

function arrangeProductsIntoRows(grid, cardsPerRow = 8) {

    if (!grid) return;

    // Prevent nested rows when products reload.
    unwrapProductRows(grid);

    // Collect only direct product cards.
    const cards = Array.from(grid.children).filter(child =>
        child.classList &&
        child.classList.contains("product-card")
    );

    // Create independent rows containing up to 8 products.
    for (let index = 0; index < cards.length; index += cardsPerRow) {

        const row = document.createElement("div");

        row.className = "product-row";

        row.setAttribute("role", "group");

        row.setAttribute(
            "aria-label",
            `Product row ${Math.floor(index / cardsPerRow) + 1}`
        );

        cards.slice(index, index + cardsPerRow).forEach(card => {
            row.appendChild(card);
        });

        grid.appendChild(row);
    }
}

   // ======================================
// DISPLAY PRODUCT STOCK QUANTITY
// ======================================

function createStockDisplay(stock) {
    const stockElement = document.createElement("p");
    stockElement.className = "product-stock";

    if (stock === null || stock === undefined || stock === "") {
        stockElement.textContent = "Stock information unavailable";
        stockElement.classList.add("stock-unavailable");
        return stockElement;
    }

    const quantity = Number(stock);

    if (!Number.isFinite(quantity) || quantity < 0) {
        stockElement.textContent = "Stock information unavailable";
        stockElement.classList.add("stock-unavailable");
    } else if (quantity === 0) {
        stockElement.textContent = "Out of stock";
        stockElement.classList.add("out-of-stock");
    } else if (quantity <= 5) {
        stockElement.textContent = `Low stock: ${quantity} left`;
        stockElement.classList.add("low-stock");
    } else {
        stockElement.textContent = `Available: ${quantity}`;
        stockElement.classList.add("in-stock");
    }

    return stockElement;
}


function updateProductStock(card, stock) {
    let stockElement = card.querySelector(".product-stock");

    if (!stockElement) {
        stockElement = document.createElement("p");
        stockElement.className = "product-stock";

        const description = card.querySelector(".product-description");
        const productInfo = card.querySelector(".product-info");

        if (description) {
            description.insertAdjacentElement(
                "afterend",
                stockElement
            );
        } else if (productInfo) {
            productInfo.appendChild(stockElement);
        } else {
            card.appendChild(stockElement);
        }
    }

    const updatedStock = createStockDisplay(stock);

    stockElement.textContent = updatedStock.textContent;
    stockElement.className = updatedStock.className;
}


    // Permanent connections for the six existing HTML product cards.
    const PRODUCT_CARD_IDS = {
        airfryer: "7ae8e8dd-00f5-48e5-94ce-d0c495996168",
        blender: "bba08aa0-d7b7-4678-bf70-3b8e6631b8cf",
        kettle: "3c7c050f-7108-43d4-bf8c-a0445c973a8f",
        cutleryset: "6996946d-e1ef-4983-ae59-59d84b9e1385",
        bowls: "cdac8cef-49c4-460b-b2a0-c5260607b704",
        juicermixer: "7e34ba9a-ebdf-461d-87db-429e9c37be77"
    };

    // Remove previously generated database cards before reloading.
    productsGrid
        .querySelectorAll(".database-product-card")
        .forEach(card => card.remove());

    const existingCards = Array.from(
        productsGrid.querySelectorAll(
            ".product-card:not(.flash-sale-card):not(.database-product-card)"
        )
    );

    const usedProductIds = new Set();

    // Update the six existing product cards from Supabase.
    existingCards.forEach(card => {
        const button = card.querySelector(".add-to-cart");

        if (!button) return;

        // Use the original HTML name to identify its permanent database ID.
        const originalName =
            button.dataset.name ||
            card.dataset.name ||
            card.querySelector("h3")?.textContent ||
            "";

        const productId =
            card.dataset.productId ||
            PRODUCT_CARD_IDS[normalize(originalName)];

        if (!productId) return;

        const product = products.find(
            item => String(item.id) === String(productId)
        );

        if (!product) {
    console.warn(
        "Product is inactive, hidden or unavailable:",
        originalName
    );

    // Do not display products that are not active in Supabase.
    card.remove();

    return;
}

        usedProductIds.add(product.id);

        // Keep the card connected to its permanent database ID.
        card.dataset.productId = product.id;
        card.dataset.name = product.name || "";
        card.dataset.category = product.category || "";

        button.dataset.productId = product.id;
        button.dataset.name = product.name || "";
        button.dataset.price = String(Number(product.price || 0));
        button.dataset.originalPrice = String(Number(product.price || 0));

        // Update product name.
        const heading = card.querySelector("h3");

        if (heading) {
            heading.textContent = product.name || "Unnamed product";
        }

        // Update product description.
        const description = card.querySelector(".product-description");

        if (description) {
            description.textContent = product.description || "";
        }

       // Display actual Supabase stock quantity.
       updateProductStock(card, product.stock);

        // Update product category.
        const category = card.querySelector(".products-category");

        if (category) {
            category.textContent = product.category || "Other";
        }

        // Update product image or video.
        const imageContainer = card.querySelector(".product-image");
       
        if (imageContainer) {
           renderProductCardMedia(imageContainer, product);
        }

        // Update displayed price.
        const price = card.querySelector(
            ".product-buttom strong, .product-bottom strong"
        );

        if (price) {
            price.textContent =
                `GH₵${Number(product.price || 0).toLocaleString("en-GH")}`;
        }

        // Update stock status.
        const isOutOfStock =
            product.stock !== null &&
            product.stock !== undefined &&
            Number(product.stock) <= 0;

        button.dataset.databaseOutOfStock = String(isOutOfStock);
        button.disabled = isOutOfStock;
        button.textContent = isOutOfStock
            ? "Out of Stock"
            : "Add to cart";
    });

    // Add any additional products created through the admin dashboard.
    products.forEach(product => {
        if (usedProductIds.has(product.id)) return;

        const card = document.createElement("article");
        card.className = "product-card database-product-card";

        card.dataset.productId = product.id;
        card.dataset.category = product.category || "";
        card.dataset.name = product.name || "";

        const imageContainer = document.createElement("div");
        imageContainer.className = "product-image";
        
        // Display the correct product image or video.
        renderProductCardMedia(imageContainer, product);

        const favouriteButton = document.createElement("button");
        favouriteButton.type = "button";
        favouriteButton.className = "favourite-button";
        favouriteButton.setAttribute(
            "aria-label",
            `Add ${product.name} to favourites`
        );
        favouriteButton.textContent = "💖";

        imageContainer.appendChild(favouriteButton);

        const productInfo = document.createElement("div");
        productInfo.className = "product-info";

        const category = document.createElement("p");
        category.className = "products-category";
        category.textContent = product.category || "Other";

        const heading = document.createElement("h3");
        heading.textContent = product.name || "Unnamed product";

        const description = document.createElement("p");
        description.className = "product-description";
        description.textContent = product.description || "";

        const stockDisplay = createStockDisplay(product.stock);
       
       productInfo.append(
          category,
          heading,
          description,
          stockDisplay
       );

        const productBottom = document.createElement("div");
        productBottom.className = "product-buttom";

        const price = document.createElement("strong");
        price.textContent =
            `GH₵${Number(product.price || 0).toLocaleString("en-GH")}`;

        const addButton = document.createElement("button");
        addButton.type = "button";
        addButton.className = "add-to-cart";
        addButton.textContent = "Add to cart";
        addButton.dataset.name = product.name || "";
        addButton.dataset.price = String(Number(product.price || 0));
        addButton.dataset.productId = product.id;
        addButton.dataset.originalPrice = String(Number(product.price || 0));

        const isOutOfStock =
            product.stock !== null &&
            product.stock !== undefined &&
            Number(product.stock) <= 0;

        addButton.dataset.databaseOutOfStock = String(isOutOfStock);

        if (isOutOfStock) {
            addButton.disabled = true;
            addButton.textContent = "Out of Stock";
        }

        productBottom.append(price, addButton);
        card.append(imageContainer, productInfo, productBottom);

        productsGrid.appendChild(card);
    });

       // =========================================
    // DISPLAY PRODUCTS MARKED AS NEW ARRIVALS
    // =========================================

    const newArrivalsSection =
        document.getElementById("newArrivalsSection");

    const newArrivalsGrid =
        document.getElementById("newArrivalsGrid");

    if (newArrivalsSection && newArrivalsGrid) {

        // Remove previous New Arrival cards before reloading.
        newArrivalsGrid
            .querySelectorAll(".new-arrival-product-card")
            .forEach(card => card.remove());

        // Get active products marked as New Arrivals.
        const newArrivalProducts = products.filter(product =>
            product.is_new_arrival === true
        );

        newArrivalProducts.forEach(product => {

            // Find the product's existing card in the normal catalogue.
            const originalCard = Array.from(
                productsGrid.querySelectorAll(".product-card")
            ).find(card =>
                String(card.dataset.productId) === String(product.id)
            );

            if (!originalCard) {
                console.warn(
                    "New Arrival card not found:",
                    product.name
                );
                return;
            }

            // Clone the original card to preserve its product details.
            const arrivalCard = originalCard.cloneNode(true);

            arrivalCard.classList.add("new-arrival-product-card");

            // Add the NEW badge to the product image.
            const imageContainer =
                arrivalCard.querySelector(".product-image");

            if (imageContainer) {

                const badge = document.createElement("span");

                badge.className = "new-arrival-badge";
                badge.textContent = "NEW";

                imageContainer.prepend(badge);
            }

            newArrivalsGrid.appendChild(arrivalCard);

           // Remove the original from Sweet Products.
           // It will now appear only in New Arrivals.
           originalCard.remove();
        });

        // Hide the section when there are no New Arrivals.
        newArrivalsSection.hidden =
            newArrivalProducts.length === 0;
    }

   // ================================================
// ARRANGE FEATURED PRODUCTS AND NEW ARRIVALS
// ================================================

// Featured Products: maximum 8 cards per row.
arrangeProductsIntoRows(productsGrid, 8);

// New Arrivals: separate independent scrolling rows.
if (newArrivalsGrid) {
    arrangeProductsIntoRows(newArrivalsGrid, 8);
}

console.log("Independent product rows created:", {
    featuredRows: productsGrid.querySelectorAll(
        ":scope > .product-row"
    ).length,

    newArrivalRows: newArrivalsGrid
        ? newArrivalsGrid.querySelectorAll(
            ":scope > .product-row"
        ).length
        : 0
});

    console.log(
        "Store products loaded successfully:",
        products.length
    );
}



    // IMPORTANT: Flash Sales will wait for this promise.
    const productIdsReady = connectStoreProductIds();


    /* =================================================
       5. DARK AND LIGHT MODE
    ================================================= */

    const themeToggle =
        document.getElementById("themeToggle");

    const themeIcon =
        document.getElementById("themeIcon");

    function applyTheme(theme) {

        const isDark = theme === "dark";

        document.body.classList.toggle("dark-mode", isDark);

        if (themeIcon) {
            themeIcon.textContent = isDark
                ? "light_mode"
                : "dark_mode";
        }

        if (themeToggle) {

            themeToggle.setAttribute(
                "aria-label",
                isDark ? "Switch to light mode" : "Switch to dark mode"
            );

            themeToggle.setAttribute(
                "title",
                isDark ? "Switch to light mode" : "Switch to dark mode"
            );
        }
    }

    let savedTheme = "light";

    try {
        savedTheme =
            localStorage.getItem("sweetTheme") || "light";
    } catch (error) {
        console.warn("Could not load saved theme:", error);
    }

    applyTheme(savedTheme);

    if (themeToggle) {

        themeToggle.addEventListener("click", function () {

            const isDark =
                document.body.classList.contains("dark-mode");

            const newTheme = isDark ? "light" : "dark";

            applyTheme(newTheme);

            try {
                localStorage.setItem("sweetTheme", newTheme);
            } catch (error) {
                console.warn("Could not save theme:", error);
            }
        });
    }


    /* =================================================
       6. MOBILE NAVIGATION
    ================================================= */

    const menuButton =
        document.getElementById("menuButton");

    const navMenu =
        document.getElementById("nav");

    if (menuButton && navMenu) {

        menuButton.setAttribute("aria-expanded", "false");

        menuButton.addEventListener("click", function () {

            navMenu.classList.toggle("show");

            const isOpen = navMenu.classList.contains("show");

            menuButton.setAttribute(
                "aria-expanded",
                String(isOpen)
            );
        });

        navMenu.querySelectorAll("a").forEach(function (link) {

            link.addEventListener("click", function () {

                navMenu.classList.remove("show");

                menuButton.setAttribute(
                    "aria-expanded",
                    "false"
                );
            });
        });
    }


    /* =================================================
       7. SHOPPING CART
    ================================================= */

    let cart = [];

    const cartOverlay =
        document.getElementById("cartOverlay");

    const cartItem =
        document.getElementById("cartItem");

    const cartButton =
        document.getElementById("cartButton");

    const closeCart =
        document.getElementById("closeCart");

    const cartTotal =
        document.getElementById("cartTotal");

    const cartCount =
        document.getElementById("cartCount");

    const checkoutButton =
        document.getElementById("checkoutButton");


    function openCart() {
        if (cartOverlay) {
            cartOverlay.classList.add("show");
        }
    }


    function closeCartWindow() {
        if (cartOverlay) {
            cartOverlay.classList.remove("show");
        }
    }


    if (cartButton) {
        cartButton.addEventListener("click", openCart);
    }

    if (closeCart) {
        closeCart.addEventListener("click", closeCartWindow);
    }

    if (cartOverlay) {

        cartOverlay.addEventListener("click", function (event) {

            if (event.target === cartOverlay) {
                closeCartWindow();
            }
        });
    }

    document.addEventListener("keydown", function (event) {

        if (event.key === "Escape") {
            closeCartWindow();
        }
    });


    /* =================================================
       8. UPDATE CART DISPLAY
    ================================================= */

    
function updateCart() {

    if (!cartItem || !cartCount || !cartTotal) {

        console.error(
            "Cart HTML is incomplete. Check cartItem, cartCount and cartTotal."
        );

        return;
    }

    cartItem.innerHTML = "";

    if (cart.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.className = "empty-cart";
        emptyMessage.textContent = "Your cart is empty.";

        cartItem.appendChild(emptyMessage);

        cartCount.textContent = "0";
        cartTotal.textContent = formatMoney(0);

        if (checkoutButton) {
            checkoutButton.disabled = true;
        }

        return;
    }

    let total = 0;
    let numberOfItems = 0;

    cart.forEach(function (item, index) {

        const itemPrice = Number(item.price) || 0;
        const itemQuantity = Number(item.quantity) || 0;

        total += itemPrice * itemQuantity;
        numberOfItems += itemQuantity;

        const cartItemElement = document.createElement("div");

        cartItemElement.className = "cart-item";

        const itemInfo = document.createElement("div");

        itemInfo.className = "cart-item-info";

        // PRODUCT NAME

        const itemName = document.createElement("h3");

        itemName.textContent = item.name || "Product";

        itemInfo.appendChild(itemName);


        // SELECTED PRODUCT OPTIONS

        if (
            item.options &&
            typeof item.options === "object" &&
            !Array.isArray(item.options)
        ) {

            const optionEntries = Object.entries(item.options)
                .filter(function ([name, value]) {

                    return (
                        String(name).trim() !== "" &&
                        String(value).trim() !== ""
                    );

                });

            if (optionEntries.length > 0) {

                const optionsElement = document.createElement("p");

                optionsElement.className = "cart-item-options";

                optionsElement.textContent = optionEntries
                    .map(function ([name, value]) {

                        return `${name}: ${value}`;

                    })
                    .join(" | ");

                itemInfo.appendChild(optionsElement);
            }
        }


        // PRODUCT PRICE

        const itemPriceElement = document.createElement("p");

        itemPriceElement.className = "cart-item-price";

        itemPriceElement.textContent = formatMoney(itemPrice);

        itemInfo.appendChild(itemPriceElement);


        // QUANTITY CONTROLS

        const quantityControls = document.createElement("div");

        quantityControls.className = "quantity-controls";


        const decreaseButton = document.createElement("button");

        decreaseButton.type = "button";
        decreaseButton.className = "decrease";
        decreaseButton.dataset.index = index;
        decreaseButton.textContent = "−";

        decreaseButton.setAttribute(
            "aria-label",
            "Decrease quantity"
        );


        const quantityNumber = document.createElement("span");

        quantityNumber.textContent = itemQuantity;


        const increaseButton = document.createElement("button");

        increaseButton.type = "button";
        increaseButton.className = "increase";
        increaseButton.dataset.index = index;
        increaseButton.textContent = "+";

        increaseButton.setAttribute(
            "aria-label",
            "Increase quantity"
        );


        quantityControls.appendChild(decreaseButton);
        quantityControls.appendChild(quantityNumber);
        quantityControls.appendChild(increaseButton);


        // REMOVE BUTTON

        const removeButton = document.createElement("button");

        removeButton.type = "button";
        removeButton.className = "remove-item";
        removeButton.dataset.index = index;
        removeButton.textContent = "Remove";


        // ADD ELEMENTS TO CART ITEM

        cartItemElement.appendChild(itemInfo);
        cartItemElement.appendChild(quantityControls);
        cartItemElement.appendChild(removeButton);

        cartItem.appendChild(cartItemElement);

    });


    // UPDATE CART COUNT AND TOTAL

    cartCount.textContent = numberOfItems;

    cartTotal.textContent = formatMoney(total);


    // ENABLE CHECKOUT

    if (checkoutButton) {
        checkoutButton.disabled = false;
    }

}

   
/* =========================================================
   9. ADD PRODUCTS TO CART
========================================================= */

function addProductToCart(button, quantity = 1) {

    // Prevent purchases when the storefront is hidden.
    if (storefrontProductsHidden) {
        alert(
            "Our store is temporarily updating its products. Please check back shortly."
        );
        return;
    }

    if (!button || button.disabled) return;


    /* ================================================
       VALIDATE QUANTITY
    ================================================ */

    const requestedQuantity = Number(quantity);

    if (
        !Number.isInteger(requestedQuantity) ||
        requestedQuantity < 1
    ) {
        alert("Please select a valid product quantity.");
        return;
    }


    /* ================================================
       GET PRODUCT INFORMATION
    ================================================ */

    const name = (button.dataset.name || "").trim();

    const price = Number(button.dataset.price);

    const productId =
        button.dataset.productId ||
        button.dataset.id ||
        null;

    if (
        !name ||
        !Number.isFinite(price) ||
        price <= 0
    ) {
        alert("This product has invalid information.");
        return;
    }


    /* ================================================
       GET PRODUCT STOCK
    ================================================ */

    const hasStockLimit =
        button.dataset.stock !== undefined &&
        button.dataset.stock !== "";

    const stockLimit = hasStockLimit
        ? Number(button.dataset.stock)
        : null;

    if (
        hasStockLimit &&
        (
            !Number.isFinite(stockLimit) ||
            stockLimit < 0
        )
    ) {
        alert("This product has invalid stock information.");
        return;
    }


    /* ================================================
       GET SELECTED PRODUCT VARIATION
    ================================================ */

    const requiresVariation =
        button.dataset.requiresVariation === "true";

    const variationId =
        button.dataset.variationId || null;

    let selectedOptions = {};

    try {
        selectedOptions = button.dataset.options
            ? JSON.parse(button.dataset.options)
            : {};

    } catch (error) {
        console.error(
            "Invalid product variation options:",
            error
        );

        alert(
            "The selected product options are invalid. Please try again."
        );

        return;
    }

    // A variable product must have a selected variation.
    if (requiresVariation && !variationId) {

        if (
            !button.classList.contains("product-details-add")
        ) {
            const productCard =
                button.closest(".product-card");

            if (productCard) {
                openProductDetails(productCard);
                return;
            }
        }

        alert(
            "Please select all required product options before adding this product to your cart."
        );

        return;
    }


    /* ================================================
       FIND THE SAME PRODUCT AND VARIATION IN CART
    ================================================ */

    const existingProduct = cart.find(function (item) {

        const sameProduct =
            String(item.productId || "") ===
            String(productId || "");

        const sameVariation =
            String(item.variationId || "") ===
            String(variationId || "");

        if (productId) {
            return sameProduct && sameVariation;
        }

        return (
            !item.productId &&
            !productId &&
            sameVariation &&
            item.name === name
        );
    });


    /* ================================================
       VALIDATE AVAILABLE STOCK
    ================================================ */

    const alreadyInCart =
        existingProduct?.quantity || 0;

    if (
        hasStockLimit &&
        alreadyInCart + requestedQuantity > stockLimit
    ) {
        alert(
            `Only ${Math.max(0, stockLimit - alreadyInCart)} more units are available.`
        );

        return;
    }


    /* ================================================
       UPDATE EXISTING CART ITEM
    ================================================ */

    if (existingProduct) {

        existingProduct.price = price;

        existingProduct.quantity += requestedQuantity;

        existingProduct.stock = stockLimit;

        existingProduct.options = selectedOptions;

        existingProduct.flashSaleId =
            button.dataset.flashSaleId || null;

        existingProduct.originalPrice =
            Number(button.dataset.originalPrice) || price;

    } else {

        /* ============================================
           ADD NEW CART ITEM
        ============================================ */

        cart.push({

            productId: productId,

            variationId: variationId,

            options: selectedOptions,

            name: name,

            price: price,

            quantity: requestedQuantity,

            stock: stockLimit,

            flashSaleId:
                button.dataset.flashSaleId || null,

            originalPrice:
                Number(button.dataset.originalPrice) || price

        });
    }


    /* ================================================
       REFRESH CART DISPLAY
    ================================================ */

    updateCart();


    /* ================================================
       SHOW ADD-TO-CART CONFIRMATION
    ================================================ */

    const originalText =
        button.dataset.originalText || "Add to Cart";

    button.dataset.originalText = originalText;

    button.textContent = "Added to Cart";

    window.setTimeout(function () {

        if (!button.disabled) {
            button.textContent = originalText;
        }

    }, 1000);
}


/* ================================================
   ADD-TO-CART BUTTON EVENT LISTENER
================================================ */

document.addEventListener("click", function (event) {

    const target = event.target;

    if (!target.closest) return;

    const button =
        target.closest(".add-to-cart");

    if (!button) return;

    const quantity =
        Number(button.dataset.quantity) || 1;

    addProductToCart(button, quantity);

});

    
/* =================================================
   10. CART QUANTITY AND REMOVE BUTTONS
================================================= */

if (cartItem) {

    cartItem.addEventListener("click", function (event) {

        const target = event.target;

        if (!target.closest) return;

        const button = target.closest(
            ".increase, .decrease, .remove-item"
        );

        if (!button || !cartItem.contains(button)) {
            return;
        }

        const index = Number(button.dataset.index);

        if (
            !Number.isInteger(index) ||
            !cart[index]
        ) {
            return;
        }

        const item = cart[index];

        if (button.classList.contains("increase")) {

            const availableStock = Number(item.stock);

            if (
                !Number.isFinite(availableStock) ||
                availableStock < 0
            ) {
                alert(
                    "Stock information is unavailable. Please refresh the product and try again."
                );
                return;
            }

            if (item.quantity >= availableStock) {
                alert(
                    `Only ${availableStock} item(s) are available in stock.`
                );
                return;
            }

            item.quantity++;

        } else if (button.classList.contains("decrease")) {

            item.quantity--;

            if (item.quantity <= 0) {
                cart.splice(index, 1);
            }

        } else if (button.classList.contains("remove-item")) {

            cart.splice(index, 1);
        }

        updateCart();
    });
}

updateCart();



    
/* =================================================
   11. PRODUCT SEARCH AND CATEGORY FILTERING
================================================= */

const searchInput =
    document.getElementById("searchInput");

const searchButton =
    document.getElementById("searchButton");

const categoryButtons =
    document.querySelectorAll(".category-btn");

const productSection =
    document.getElementById("products");

const productsGrid =
    document.getElementById("productsGrid");

let selectedCategory = "all";

let searchMessage =
    document.getElementById("searchMessage");

// Keep the original catalogue order.
// This prevents filtering from permanently changing product order.

   let originalProductOrder = [];

if (!searchMessage && productsGrid) {

    searchMessage = document.createElement("p");

    searchMessage.id = "searchMessage";
    searchMessage.textContent = "No matching products found.";
    searchMessage.style.textAlign = "center";
    searchMessage.style.padding = "20px";
    searchMessage.style.display = "none";

    productsGrid.insertAdjacentElement(
        "afterend",
        searchMessage
    );
}


/* =================================================
   FILTER PRODUCTS AND REBUILD ROWS OF EIGHT
================================================= */

function filterProducts() {

    const searchTerm = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    if (!productsGrid) return;
   
   // Refresh the catalogue references after Supabase loads products.
   // This also detects when the original product cards are replaced.
   const currentCatalogueCards = Array.from(
      productsGrid.querySelectorAll(
         ".product-card:not(.flash-sale-card)"
      )
   );
   
   const catalogueNeedsRefresh =
      currentCatalogueCards.length !== originalProductOrder.length ||
      originalProductOrder.some(card => !productsGrid.contains(card));
   
   if (catalogueNeedsRefresh) {
      originalProductOrder = currentCatalogueCards;
   }

    let matchingProducts = 0;

    const visibleCards = [];
    const hiddenCards = [];

    // Check every catalogue product in its original order.
    originalProductOrder.forEach(function (card) {

        const productName = (
            card.dataset.name ||
            card.querySelector("h3")?.textContent ||
            ""
        ).trim().toLowerCase();

        const productCategory = (
            card.dataset.category || ""
        ).trim().toLowerCase();

        const displayedCategory = (
            card.querySelector(".products-category")?.textContent ||
            ""
        ).trim().toLowerCase();

        const matchesSearch =
            searchTerm === "" ||
            productName.includes(searchTerm) ||
            productCategory.includes(searchTerm) ||
            displayedCategory.includes(searchTerm);

        const matchesCategory =
            selectedCategory === "all" ||
            productCategory === selectedCategory ||
            displayedCategory === selectedCategory;

        if (matchesSearch && matchesCategory) {

            card.style.removeProperty("display");

            visibleCards.push(card);
            matchingProducts++;

        } else {

            card.style.setProperty(
                "display",
                "none",
                "important"
            );

            hiddenCards.push(card);
        }
    });


    // Remove existing product-row wrappers.
    // The product cards themselves are preserved.
    productsGrid
        .querySelectorAll(":scope > .product-row")
        .forEach(function (row) {
            row.remove();
        });


    // Create fresh horizontal rows containing
    // a maximum of 8 products each.
    function createProductRows(cards, hideRows = false) {

        for (let index = 0; index < cards.length; index += 8) {

            const row = document.createElement("div");

            row.className = "product-row";

            row.dataset.rowNumber = String(
                Math.floor(index / 8) + 1
            );

            row.setAttribute("role", "group");

            row.setAttribute(
                "aria-label",
                `Product row ${Math.floor(index / 8) + 1}`
            );

            if (hideRows) {
                row.hidden = true;
            }

            cards.slice(index, index + 8).forEach(function (card) {
                row.appendChild(card);
            });

            productsGrid.appendChild(row);
        }
    }


    // Display matching products in rows of eight.
    createProductRows(visibleCards);

    // Keep non-matching products hidden but available
    // for the next category or search selection.
    createProductRows(hiddenCards, true);


    // Display the no-results message when necessary.
    if (searchMessage) {

        searchMessage.style.display =
            matchingProducts === 0 ? "block" : "none";
    }
}


/* =================================================
   SEARCH AND SCROLL
================================================= */

function searchAndScroll() {

    filterProducts();

    if (productSection) {

        productSection.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}


if (searchButton) {

    searchButton.addEventListener(
        "click",
        searchAndScroll
    );
}


if (searchInput) {

    searchInput.addEventListener(
        "input",
        filterProducts
    );

    searchInput.addEventListener(
        "keydown",
        function (event) {

            if (event.key === "Enter") {

                event.preventDefault();

                searchAndScroll();
            }
        }
    );
}


/* =================================================
   CATEGORY BUTTONS
================================================= */

categoryButtons.forEach(function (button) {

    button.addEventListener("click", function () {

        selectedCategory = (
            button.dataset.category || "all"
        ).trim().toLowerCase();

        categoryButtons.forEach(function (categoryButton) {

            categoryButton.classList.remove("active");
        });

        button.classList.add("active");

        filterProducts();

        if (productSection) {

            productSection.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }
    });
});



    /* =================================================
       12. FLASH SALE PRODUCTS
       Updates existing product cards AND keeps
       the separate Flash Sale section.
    ================================================= */

    const flashSaleSection =
        document.getElementById("flashSaleSection");

    const flashSaleGrid =
        document.getElementById("flashSaleGrid");

    const flashSaleMessage =
        document.getElementById("flashSaleMessage");



/* =================================================
   PRODUCT DETAILS POPUP
   NORMAL PRODUCTS + PRODUCT VARIATIONS
   NEW ARRIVALS + FLASH SALE PRODUCTS
================================================= */


/* =================================================
   1. CREATE PRODUCT DETAILS POPUP
================================================= */

const productDetailsOverlay = document.createElement("div");

productDetailsOverlay.className = "product-details-overlay";
productDetailsOverlay.id = "productDetailsOverlay";
productDetailsOverlay.hidden = true;

productDetailsOverlay.innerHTML = `
    <div class="product-details-modal"
         role="dialog"
         aria-modal="true"
         aria-labelledby="productDetailsName">

        <button type="button"
                class="product-details-close"
                aria-label="Close product details">
            &times;
        </button>

        <div class="product-details-layout">

            <div class="product-details-image" id="productDetailsMedia">
            
                <img id="productDetailsImage"
                   src=""
                   alt="Product image">
                   
                <video id="productDetailsVideo"
                   controls
                   playsinline
                   preload="metadata"
                   hidden>
                </video>
                
            </div>

            <div class="product-details-information">

                <span id="productDetailsCategory"
                      class="product-details-category">
                </span>

                <h2 id="productDetailsName"></h2>

                <div id="productDetailsPrice"
                     class="product-details-price">
                </div>

                <div id="productDetailsDescription"
                     class="product-details-description">
                </div>

                <div id="productDetailsOptions"
                     class="product-details-options">
                </div>

                <div class="product-details-quantity">

                    <label>Quantity</label>

                    <div class="product-details-quantity-controls">

                        <button type="button"
                                id="productDetailsDecrease"
                                aria-label="Decrease quantity">
                            −
                        </button>

                        <span id="productDetailsQuantityValue">1</span>

                        <button type="button"
                                id="productDetailsIncrease"
                                aria-label="Increase quantity">
                            +
                        </button>

                    </div>

                </div>

                <p id="productDetailsStock"
                   class="product-details-stock">
                </p>

                <div id="productDetailsCartArea"
                     class="product-details-cart-area">
                </div>

            </div>

        </div>

    </div>
`;

document.body.appendChild(productDetailsOverlay);


/* =================================================
   2. POPUP ELEMENTS
================================================= */

const productDetailsClose =
    productDetailsOverlay.querySelector(".product-details-close");

const productDetailsImage =
    document.getElementById("productDetailsImage");

const productDetailsVideo =
    document.getElementById("productDetailsVideo");

const productDetailsName =
    document.getElementById("productDetailsName");

const productDetailsCategory =
    document.getElementById("productDetailsCategory");

const productDetailsPrice =
    document.getElementById("productDetailsPrice");

const productDetailsDescription =
    document.getElementById("productDetailsDescription");

const productDetailsOptions =
    document.getElementById("productDetailsOptions");

const productDetailsStock =
    document.getElementById("productDetailsStock");

const productDetailsCartArea =
    document.getElementById("productDetailsCartArea");

const productDetailsDecrease =
    document.getElementById("productDetailsDecrease");

const productDetailsIncrease =
    document.getElementById("productDetailsIncrease");

const productDetailsQuantityValue =
    document.getElementById("productDetailsQuantityValue");


/* =================================================
   3. PRODUCT DETAILS STATE
================================================= */

let productDetailsSelectedQuantity = 1;

let productDetailsMaxStock = null;

let productDetailsAddButton = null;

let productDetailsCurrentProduct = null;

let productDetailsOptionGroups = [];

let productDetailsVariations = [];

let productDetailsSelectedOptions = {};

let productDetailsSelectedVariation = null;

let productDetailsFlashSaleMultiplier = 1;


/* =================================================
   4. UPDATE PRODUCT PRICE
================================================= */

function updateProductDetailsPrice(basePrice) {

    const price = Number(basePrice);

    productDetailsPrice.replaceChildren();

    if (!Number.isFinite(price) || price <= 0) {

        productDetailsPrice.textContent = "Price unavailable";

        return;
    }

    const displayedPrice = Number(
        (price * productDetailsFlashSaleMultiplier).toFixed(2)
    );

    const currentPrice = document.createElement("strong");

    currentPrice.textContent = formatMoney(displayedPrice);

    productDetailsPrice.appendChild(currentPrice);

    if (productDetailsFlashSaleMultiplier < 1) {

        const oldPrice = document.createElement("span");

        oldPrice.className = "product-details-original-price";

        oldPrice.textContent = formatMoney(price);

        productDetailsPrice.appendChild(oldPrice);
    }
}


/* =================================================
   5. UPDATE PRODUCT QUANTITY
================================================= */

function updateProductDetailsQuantity() {

    productDetailsQuantityValue.textContent =
        productDetailsSelectedQuantity;

    productDetailsDecrease.disabled =
        productDetailsSelectedQuantity <= 1;

    productDetailsIncrease.disabled =
        productDetailsMaxStock !== null &&
        productDetailsSelectedQuantity >= productDetailsMaxStock;

    if (productDetailsAddButton) {

        productDetailsAddButton.dataset.quantity =
            String(productDetailsSelectedQuantity);
    }
}


/* =================================================
   6. RESET PRODUCT QUANTITY
================================================= */

function resetProductDetailsQuantity() {

    productDetailsSelectedQuantity = 1;

    updateProductDetailsQuantity();
}


/* =================================================
   7. QUANTITY BUTTON EVENTS
================================================= */

productDetailsDecrease.addEventListener("click", function () {

    if (productDetailsSelectedQuantity > 1) {

        productDetailsSelectedQuantity--;

        updateProductDetailsQuantity();
    }
});


productDetailsIncrease.addEventListener("click", function () {

    if (
        productDetailsMaxStock === null ||
        productDetailsSelectedQuantity < productDetailsMaxStock
    ) {

        productDetailsSelectedQuantity++;

        updateProductDetailsQuantity();
    }
});


/* =================================================
   8. DISPLAY PRODUCT STOCK
================================================= */

function updateProductDetailsStock(stock) {

    const quantity = Number(stock);

    productDetailsMaxStock =
        Number.isFinite(quantity) && quantity >= 0
            ? quantity
            : null;

    if (productDetailsMaxStock === null) {

        productDetailsStock.textContent =
            "Stock information unavailable";

    } else if (quantity === 0) {

        productDetailsStock.textContent = "Out of stock";

    } else if (quantity <= 5) {

        productDetailsStock.textContent =
            `Low stock: ${quantity} left`;

    } else {

        productDetailsStock.textContent =
            `Available: ${quantity}`;
    }

    if (productDetailsAddButton) {

        productDetailsAddButton.dataset.stock =
            productDetailsMaxStock === null
                ? ""
                : String(productDetailsMaxStock);

        productDetailsAddButton.disabled =
            productDetailsMaxStock === 0;

        if (productDetailsMaxStock === 0) {

            productDetailsAddButton.textContent = "Out of Stock";

        } else {

            productDetailsAddButton.textContent = "Add to cart";
        }
    }

    updateProductDetailsQuantity();
}


/* =================================================
   9. MATCH SELECTED OPTIONS TO A VARIATION
================================================= */

function findMatchingProductVariation(selectedOptions) {

    const selectedEntries = Object.entries(selectedOptions)
        .filter(([key, value]) =>
            String(value).trim() !== ""
        );

    if (!selectedEntries.length) {
        return null;
    }

    return productDetailsVariations.find(variation => {

        const variationOptions = variation.options || {};

        const variationEntries = Object.entries(variationOptions);

        if (variationEntries.length !== selectedEntries.length) {
            return false;
        }

        return selectedEntries.every(([selectedName, selectedValue]) => {

            const matchingEntry = variationEntries.find(
                ([variationName]) =>
                    String(variationName).trim().toLowerCase() ===
                    String(selectedName).trim().toLowerCase()
            );

            return matchingEntry &&
                String(matchingEntry[1]).trim().toLowerCase() ===
                String(selectedValue).trim().toLowerCase();
        });
    }) || null;
}


/* =================================================
   10. UPDATE SELECTED PRODUCT VARIATION
================================================= */

function updateSelectedProductVariation() {

    const selectedOptions = {};

    productDetailsOptions
        .querySelectorAll(".product-variation-select")
        .forEach(select => {

            selectedOptions[select.dataset.optionName] =
                select.value;
        });

    productDetailsSelectedOptions = selectedOptions;

    const missingRequiredOption =
        productDetailsOptionGroups.some(group => {

            const selectedValue =
                selectedOptions[group.option_name];

            return group.is_required !== false &&
                !String(selectedValue || "").trim();
        });

    if (missingRequiredOption) {

        productDetailsSelectedVariation = null;

        productDetailsAddButton.disabled = true;

        productDetailsAddButton.textContent =
            "Select Options";

        productDetailsStock.textContent =
            "Please select all required options.";

        productDetailsMaxStock = 0;

        updateProductDetailsQuantity();

        return;
    }

    const variation =
        findMatchingProductVariation(selectedOptions);

    productDetailsSelectedVariation = variation;

    if (!variation) {

        productDetailsAddButton.disabled = true;

        productDetailsAddButton.textContent =
            "Combination Unavailable";

        productDetailsStock.textContent =
            "This combination is currently unavailable.";

        productDetailsMaxStock = 0;

        updateProductDetailsQuantity();

        return;
    }

    const variationPrice = Number(variation.price);

    if (!Number.isFinite(variationPrice) || variationPrice <= 0) {

        productDetailsAddButton.disabled = true;

        productDetailsAddButton.textContent =
            "Price Unavailable";

        productDetailsStock.textContent =
            "The price for this combination is unavailable.";

        productDetailsMaxStock = 0;

        updateProductDetailsQuantity();

        return;
    }

    /* UPDATE VARIATION PRICE */

    updateProductDetailsPrice(variationPrice);


    /* UPDATE VARIATION STOCK */

    updateProductDetailsStock(variation.stock);


    /* UPDATE ADD TO CART BUTTON */

    productDetailsAddButton.dataset.variationId =
        variation.id;

    productDetailsAddButton.dataset.options =
        JSON.stringify(selectedOptions);

    productDetailsAddButton.dataset.requiresVariation =
        "true";

    productDetailsAddButton.dataset.price =
        String(
            Number(
                (
                    variationPrice *
                    productDetailsFlashSaleMultiplier
                ).toFixed(2)
            )
        );

    productDetailsAddButton.dataset.originalPrice =
        String(variationPrice);

    productDetailsAddButton.disabled =
        Number(variation.stock) <= 0;

    if (Number(variation.stock) <= 0) {

        productDetailsAddButton.textContent = "Out of Stock";

    } else {

        productDetailsAddButton.textContent = "Add to cart";
    }

    updateProductDetailsQuantity();
}


/* =================================================
   11. CREATE PRODUCT OPTION SELECTORS
================================================= */

function renderProductOptionSelectors() {

    productDetailsOptions.replaceChildren();

    productDetailsSelectedOptions = {};

    if (!productDetailsOptionGroups.length) {
        return;
    }

    const heading = document.createElement("h3");

    heading.className = "product-variation-heading";

    heading.textContent = "Choose Product Options";

    productDetailsOptions.appendChild(heading);


    productDetailsOptionGroups.forEach(group => {

        const wrapper = document.createElement("div");

        wrapper.className = "product-variation-group";


        const label = document.createElement("label");

        label.textContent =
            group.option_name +
            (group.is_required !== false ? " *" : "");

        const select = document.createElement("select");

        select.className = "product-variation-select";

        select.dataset.optionName = group.option_name;

        select.required = group.is_required !== false;


        const placeholder = document.createElement("option");

        placeholder.value = "";

        placeholder.textContent =
            `Select ${group.option_name}`;

        select.appendChild(placeholder);


        const values = Array.isArray(group.option_values)
            ? group.option_values
            : [];


        values.forEach(value => {

            const option = document.createElement("option");

            option.value = String(value);

            option.textContent = String(value);

            select.appendChild(option);
        });


        select.addEventListener("change", function () {

            updateSelectedProductVariation();
        });


        wrapper.append(label, select);

        productDetailsOptions.appendChild(wrapper);
    });
}


/* =================================================
   12. CREATE PRODUCT ADD TO CART BUTTON
================================================= */

function createProductDetailsAddButton(originalButton) {

    productDetailsCartArea.replaceChildren();

    productDetailsAddButton = null;

    if (!originalButton) {

        productDetailsCartArea.textContent =
            "This product cannot currently be purchased.";

        return;
    }

    const button = originalButton.cloneNode(true);

    button.classList.add("product-details-add");

    button.disabled = true;

    button.dataset.quantity = "1";

    productDetailsAddButton = button;

    productDetailsCartArea.appendChild(button);
}


/* =================================================
   13. LOAD PRODUCT VARIATIONS
================================================= */

async function loadProductDetailsVariations(productId) {

    productDetailsOptions.replaceChildren();

    productDetailsVariations = [];

    productDetailsOptionGroups = [];

    productDetailsSelectedVariation = null;

    if (!productId) {
        return;
    }

    try {

        const variationData =
            await loadProductVariationData(productId);

        productDetailsOptionGroups =
            variationData.optionGroups || [];

        productDetailsVariations =
            variationData.variations || [];


        if (!productDetailsOptionGroups.length) {

            productDetailsOptions.replaceChildren();

            return;
        }


        if (!productDetailsVariations.length) {

            productDetailsOptions.textContent =
                "Product options are currently unavailable.";

            productDetailsStock.textContent =
                "No active product combinations are available.";

            if (productDetailsAddButton) {

                productDetailsAddButton.disabled = true;

                productDetailsAddButton.textContent =
                    "Unavailable";
            }

            productDetailsMaxStock = 0;

            updateProductDetailsQuantity();

            return;
        }


        renderProductOptionSelectors();

        if (productDetailsAddButton) {

            productDetailsAddButton.disabled = true;

            productDetailsAddButton.textContent =
                "Select Options";
        }

        productDetailsStock.textContent =
            "Select your preferred product options.";

        productDetailsMaxStock = 0;

        updateProductDetailsQuantity();

    } catch (error) {

        console.error(
            "Could not load product variations:",
            error
        );

        productDetailsOptions.textContent =
            "Unable to load product options. Please try again.";

        if (productDetailsAddButton) {

            productDetailsAddButton.disabled = true;

            productDetailsAddButton.textContent =
                "Options Unavailable";
        }

        productDetailsStock.textContent =
            "Product options could not be loaded.";

        productDetailsMaxStock = 0;

        updateProductDetailsQuantity();
    }
}


/* =================================================
   14. OPEN PRODUCT DETAILS
================================================= */

async function openProductDetails(card) {

    if (!card || storefrontProductsHidden) return;

    const cartButton =
        card.querySelector(".add-to-cart");

    if (!cartButton) return;


    const productName =
        cartButton.dataset.name ||
        card.dataset.name ||
        card.querySelector("h3")?.textContent ||
        "Product";


    const category =
        card.dataset.category ||
        card.querySelector(".products-category")?.textContent ||
        "Other";


    const description =
        card.querySelector(".product-description")?.textContent ||
        card.querySelector(".flash-sale-details > p")?.textContent ||
        "";


    const image =
        card.querySelector("img");


    const productId =
        cartButton.dataset.productId ||
        card.dataset.productId ||
        null;


    const currentPrice =
        Number(cartButton.dataset.price);


    const originalPrice =
        Number(cartButton.dataset.originalPrice);


    const stock =
        card.querySelector(".product-stock");


    /* RESET PRODUCT STATE */

    productDetailsSelectedQuantity = 1;

    productDetailsMaxStock = null;

    productDetailsOptionGroups = [];

    productDetailsVariations = [];

    productDetailsSelectedOptions = {};

    productDetailsSelectedVariation = null;


    /* DETERMINE FLASH SALE DISCOUNT */

    productDetailsFlashSaleMultiplier = 1;

    if (
        Number.isFinite(originalPrice) &&
        originalPrice > 0 &&
        Number.isFinite(currentPrice) &&
        currentPrice > 0 &&
        currentPrice < originalPrice
    ) {

        productDetailsFlashSaleMultiplier =
            currentPrice / originalPrice;
    }


    /* =========================================
   PRODUCT IMAGE AND VIDEO
========================================= */

const cardVideo = card.querySelector("video");

const cardImage = card.querySelector("img");

/* RESET BOTH MEDIA ELEMENTS */

productDetailsVideo.pause();

productDetailsVideo.removeAttribute("src");

productDetailsVideo.load();

productDetailsVideo.hidden = true;

productDetailsImage.removeAttribute("src");

productDetailsImage.hidden = true;


/* DISPLAY VIDEO IF AVAILABLE */

if (cardVideo && cardVideo.src) {

    productDetailsVideo.src = cardVideo.src;

    productDetailsVideo.hidden = false;

    productDetailsVideo.load();

}

/* OTHERWISE DISPLAY IMAGE */

else if (cardImage && cardImage.src) {

    productDetailsImage.src = cardImage.src;

    productDetailsImage.alt = productName;

    productDetailsImage.hidden = false;
}


    /* PRODUCT NAME */

    productDetailsName.textContent = productName;


    /* PRODUCT CATEGORY */

    productDetailsCategory.textContent = category;


    /* PRODUCT DESCRIPTION */

    productDetailsDescription.textContent =
        description.trim() ||
        "A full description for this product is not available yet.";


    /* PRODUCT PRICE */

    updateProductDetailsPrice(
        Number.isFinite(originalPrice) && originalPrice > 0
            ? originalPrice
            : currentPrice
    );


    /* PRODUCT STOCK */

    productDetailsStock.textContent =
        stock?.textContent ||
        "Stock information unavailable";


    /* PRODUCT OPTIONS */

    productDetailsOptions.replaceChildren();


    /* CREATE ADD TO CART BUTTON */

    createProductDetailsAddButton(cartButton);


    /* INITIALIZE NORMAL PRODUCT STOCK */

    const stockText = stock?.textContent || "";

    const stockMatch = stockText.match(
        /(?:Available:\s*|Low stock:\s*)(\d+)|(\d+)\s*left/i
    );

    const normalStock =
        /out of stock/i.test(stockText)
            ? 0
            : stockMatch
                ? Number(stockMatch[1] || stockMatch[2])
                : null;


    if (productDetailsAddButton) {

        productDetailsAddButton.dataset.productId =
            productId || "";

        productDetailsAddButton.dataset.name =
            productName;

        productDetailsAddButton.dataset.requiresVariation =
            "false";

        productDetailsAddButton.dataset.price =
            String(
                Number.isFinite(currentPrice)
                    ? currentPrice
                    : 0
            );

        productDetailsAddButton.dataset.originalPrice =
            String(
                Number.isFinite(originalPrice)
                    ? originalPrice
                    : currentPrice
            );

        if (cartButton.dataset.flashSaleId) {

            productDetailsAddButton.dataset.flashSaleId =
                cartButton.dataset.flashSaleId;
        }

        updateProductDetailsStock(normalStock);
    }


    updateProductDetailsQuantity();


    /* SHOW POPUP */

    productDetailsOverlay.hidden = false;

    document.body.classList.add("product-details-open");

    productDetailsClose.focus();


    /* LOAD VARIATION DATA */

    if (productId) {

        await loadProductDetailsVariations(productId);
    }
}


/* =================================================
   15. CLOSE PRODUCT DETAILS
================================================= */

function closeProductDetails() {

    productDetailsOverlay.hidden = true;

    document.body.classList.remove("product-details-open");
}


productDetailsClose.addEventListener(
    "click",
    closeProductDetails
);


/* =================================================
   16. CLOSE WHEN CUSTOMER CLICKS OUTSIDE
================================================= */

productDetailsOverlay.addEventListener("click", function(event) {

    if (event.target === productDetailsOverlay) {

        closeProductDetails();
    }
});


/* =================================================
   17. CLOSE WITH ESCAPE KEY
================================================= */

document.addEventListener("keydown", function(event) {

    if (
        event.key === "Escape" &&
        !productDetailsOverlay.hidden
    ) {

        closeProductDetails();
    }
});


/* =================================================
   18. OPEN WHEN CUSTOMER CLICKS A PRODUCT CARD
================================================= */

document.addEventListener("click", function(event) {

    const card = event.target.closest(".product-card");

    if (!card) return;

    if (
        event.target.closest(
            "button, a, input, select, textarea, label"
        )
    ) {
        return;
    }

    openProductDetails(card);
});


console.log("Product Details popup with variations initialized.");




    function normalizeFlashSaleText(value) {

        return String(value || "")
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");
    }


    /* =================================================
       12A. RESTORE ORIGINAL PRODUCT CARD PRICES
    ================================================= */

    function restoreOriginalProductCards() {

        const productCards = document.querySelectorAll(
            ".product-card:not(.flash-sale-card)"
        );

        productCards.forEach(card => {

            const button = card.querySelector(".add-to-cart");

            if (!button) return;

            const originalPrice = Number(
                button.dataset.originalPrice
            );

            if (
                !Number.isFinite(originalPrice) ||
                originalPrice <= 0
            ) {
                return;
            }

            button.dataset.price = String(originalPrice);

            delete button.dataset.flashSaleId;

            const priceElement = card.querySelector(
                ".product-buttom strong, .product-bottom strong"
            );

            if (priceElement) {
                priceElement.textContent =
                    formatMoney(originalPrice);
            }

            card.querySelectorAll(
                ".product-card-original-price"
            ).forEach(element => element.remove());

            card.querySelectorAll(
                ".product-card-sale-badge"
            ).forEach(element => element.remove());

            // Re-enable products unless the database says they are out of stock.
            if (button.dataset.databaseOutOfStock !== "true") {
                button.disabled = false;

                if (button.dataset.originalText) {
                    button.textContent = button.dataset.originalText;
                }
            }
        });
    }


    /* =================================================
       12B. APPLY FLASH SALES TO EXISTING PRODUCT CARDS
    ================================================= */

    function updateExistingProductCardsWithFlashSales(sales) {

        restoreOriginalProductCards();

        const productCards = document.querySelectorAll(
            ".product-card:not(.flash-sale-card)"
        );

        sales.forEach(sale => {

            const product = sale.product;

            if (!product) return;

            const discount = Number(
                sale.discount_percentage
            );

            const originalPrice = Number(product.price);

            if (
                !Number.isFinite(discount) ||
                discount <= 0 ||
                discount >= 100 ||
                !Number.isFinite(originalPrice) ||
                originalPrice <= 0
            ) {
                return;
            }

            let matchingCard = null;

            productCards.forEach(card => {

                if (matchingCard) return;

                const button = card.querySelector(".add-to-cart");

                if (!button) return;

                const existingProductId =
                    button.dataset.productId;

                const cardName =
                    button.dataset.name ||
                    card.dataset.name ||
                    card.querySelector("h3")?.textContent ||
                    "";

                const cardCategory =
                    card.dataset.category || "";

                const sameProductId =
                    existingProductId &&
                    existingProductId === String(product.id);

                const sameName =
                    normalizeFlashSaleText(cardName) ===
                    normalizeFlashSaleText(product.name);

                const sameCategory =
                    normalizeFlashSaleText(cardCategory) ===
                    normalizeFlashSaleText(product.category);

                if (
                    sameProductId ||
                    (sameName && sameCategory)
                ) {
                    matchingCard = card;
                }
            });

            if (!matchingCard) {

                console.warn(
                    "Could not find existing product card for Flash Sale:",
                    product.name
                );

                return;
            }

            const button =
                matchingCard.querySelector(".add-to-cart");

            if (!button) return;

            const discountedPrice = Number(
                (
                    originalPrice *
                    (1 - discount / 100)
                ).toFixed(2)
            );

            button.dataset.productId = product.id;

            button.dataset.originalPrice =
                String(originalPrice);

            button.dataset.price =
                String(discountedPrice);

            button.dataset.flashSaleId = sale.id;

            const priceElement = matchingCard.querySelector(
                ".product-buttom strong, .product-bottom strong"
            );

            if (priceElement) {

                priceElement.textContent =
                    formatMoney(discountedPrice);

                const oldPrice =
                    document.createElement("span");

                oldPrice.className =
                    "flash-sale-original product-card-original-price";

                oldPrice.textContent =
                    formatMoney(originalPrice);

                priceElement.insertAdjacentElement(
                    "afterend",
                    oldPrice
                );
            }

            let imageContainer = matchingCard.querySelector(
                ".product-image, .product-img"
            );

            if (!imageContainer) {

                const image = matchingCard.querySelector("img");

                if (image) {
                    imageContainer = image.parentElement;
                }
            }

            if (imageContainer) {

                imageContainer.style.position = "relative";

                const badge =
                    document.createElement("span");

                badge.className =
                    "flash-sale-badge product-card-sale-badge";

                badge.textContent = `${discount}% OFF`;

                imageContainer.appendChild(badge);
            }

            if (
                product.stock !== null &&
                product.stock !== undefined &&
                Number(product.stock) <= 0
            ) {
                button.disabled = true;
                button.dataset.databaseOutOfStock = "true";
                button.textContent = "Out of Stock";
            }

            console.log(
                "Existing product card updated:",
                product.name,
                formatMoney(discountedPrice)
            );
        });
    }


    /* =================================================
       12C. RENDER SEPARATE FLASH SALE SECTION
    ================================================= */

   /* =================================================
   FLASH SALE COUNTDOWN TIMER
================================================= */

function updateFlashSaleCountdowns() {

    const countdowns = document.querySelectorAll(
        ".flash-sale-countdown"
    );

    let expiredSaleFound = false;

    countdowns.forEach(timer => {

        const endTime = new Date(
            timer.dataset.endsAt
        ).getTime();

        if (!Number.isFinite(endTime)) {
            timer.textContent = "Expiry time unavailable";
            return;
        }

        const remaining = endTime - Date.now();

        if (remaining <= 0) {

            timer.textContent = "Flash Sale Ended";

            const card = timer.closest(".flash-sale-card");

            const button = card?.querySelector(".add-to-cart");

            if (button) {
                button.disabled = true;
                button.textContent = "Sale Ended";
            }

            // Request a refresh only once for this expired card.
            if (
                card &&
                card.dataset.expiryRefreshRequested !== "true"
            ) {
                card.dataset.expiryRefreshRequested = "true";
                expiredSaleFound = true;
            }

            return;
        }

        const totalSeconds = Math.floor(remaining / 1000);

        const hours = Math.floor(totalSeconds / 3600);

        const minutes = Math.floor(
            (totalSeconds % 3600) / 60
        );

        const seconds = totalSeconds % 60;

        const formattedTime = [
            String(hours).padStart(2, "0"),
            String(minutes).padStart(2, "0"),
            String(seconds).padStart(2, "0")
        ].join(":");

        timer.textContent = `Ends in ${formattedTime}`;
    });

    // Reload the Flash Sales from Supabase after expiry.
    if (expiredSaleFound) {
        loadStoreFlashSales();
    }
}

    function renderStoreFlashSales(sales) {

        flashSaleGrid.replaceChildren();

        if (!sales.length) {

            flashSaleSection.hidden = true;

            if (flashSaleMessage) {
                flashSaleMessage.hidden = true;
            }

            return;
        }

       // Keep the section hidden while products are rendering.
       flashSaleSection.hidden = true;
       
       if (flashSaleMessage) {
          flashSaleMessage.hidden = true;
       }

        sales.forEach(function (sale) {

            const product = sale.product;

            const originalPrice =
                Number(product.price);

            const discount =
                Number(sale.discount_percentage);

            const discountedPrice = Number(
                (
                    originalPrice *
                    (1 - discount / 100)
                ).toFixed(2)
            );

            const card =
                document.createElement("article");

            card.className =
                "flash-sale-card product-card";

            card.dataset.name = product.name || "";
            card.dataset.category = product.category || "";


            const badge =
                document.createElement("span");

            badge.className = "flash-sale-badge";
            badge.textContent = `${discount}% OFF`;


            const image =
                document.createElement("img");

            image.src = product.image_url || "";
            image.alt = product.name || "Flash sale product";
            image.loading = "lazy";

            image.onerror = function () {
                image.style.display = "none";
            };


            const details =
                document.createElement("div");

            details.className = "flash-sale-details";


            const name =
                document.createElement("h3");

            name.textContent = product.name || "Product";


            const description =
                document.createElement("p");

            description.textContent =
                product.description || "";


            const prices =
                document.createElement("div");

            prices.className = "flash-sale-prices";


            
           const salePrice =
              document.createElement("span");
           
           salePrice.className = "flash-sale-price";
           
           salePrice.textContent =
              formatMoney(discountedPrice);
           
           
           const oldPrice =
              document.createElement("span");
           
           oldPrice.className = "flash-sale-original";
           
           oldPrice.textContent =
              formatMoney(originalPrice);
           
           
           prices.appendChild(salePrice);
           prices.appendChild(oldPrice);
           
           
           // ======================================
           // FLASH SALE COUNTDOWN DISPLAY
           // ======================================
           
           const countdown = document.createElement("div");
           
           countdown.className = "flash-sale-countdown";
           
           countdown.dataset.endsAt = sale.ends_at;


// Calculate initial remaining time

const endTime = new Date(sale.ends_at).getTime();

if (Number.isFinite(endTime)) {

    const remaining = Math.max(
        0,
        Math.ceil((endTime - Date.now()) / 1000)
    );

    const hours = Math.floor(remaining / 3600);

    const minutes = Math.floor(
        (remaining % 3600) / 60
    );

    const seconds = remaining % 60;

    countdown.textContent =
        remaining > 0
            ? hours > 0
                ? `Sale ends in ${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
                : `Sale ends in ${minutes}:${String(seconds).padStart(2, "0")}`
            : "Sale ended";

} else {

    countdown.textContent = "Time unavailable";

}


// ======================================
// ADD TO CART BUTTON
// ======================================

const button =
    document.createElement("button");

button.type = "button";

button.className =
    "add-to-cart flash-sale-add";

button.textContent = "Add to Cart";

button.dataset.name = product.name || "";

button.dataset.price = String(discountedPrice);

button.dataset.productId = product.id;

button.dataset.flashSaleId = sale.id;

button.dataset.originalPrice =
    String(originalPrice);


if (
    product.stock !== null &&
    product.stock !== undefined &&
    Number(product.stock) <= 0
) {

    button.disabled = true;

    button.textContent = "Out of Stock";

}


// ======================================
// APPEND FLASH SALE CARD ELEMENTS
// ======================================

const stockDisplay =
    createStockDisplay(product.stock);


details.appendChild(name);

details.appendChild(description);

details.appendChild(stockDisplay);

details.appendChild(prices);

details.appendChild(countdown);

details.appendChild(button);


card.appendChild(badge);

card.appendChild(image);

card.appendChild(details);


flashSaleGrid.appendChild(card);

});

filterProducts();

updateFlashSaleCountdowns();

console.log(
    `${sales.length} active Flash Sale product(s) loaded.`
);

}

   updateFlashSaleCountdowns();
   
   window.setInterval(updateFlashSaleCountdowns, 1000);



    

/* =========================================
   12D. LOAD FLASH SALES FROM SUPABASE
========================================= */

async function loadStoreFlashSales() {

    // ALWAYS HIDE FLASH SALES FIRST
    if (flashSaleSection) {
        flashSaleSection.hidden = true;
    }

    if (flashSaleMessage) {
        flashSaleMessage.hidden = true;
    }

    // Do not load when storefront products are hidden
    if (storefrontProductsHidden) {

        if (flashSaleGrid) {
            flashSaleGrid.replaceChildren();
        }

        return;
    }

    // Check required HTML elements
    if (!flashSaleSection || !flashSaleGrid) {

        console.warn("Flash Sale HTML elements are missing.");

        return;
    }

    // Check Supabase connection
    if (!supabaseClient) {

        console.error("Supabase connection is unavailable.");

        return;
    }

    try {

        const { data, error } = await supabaseClient
            .from("store_flash_sales")
            .select(`
                id,
                product_id,
                discount_percentage,
                starts_at,
                ends_at,
                is_active,
                product:store_products (
                    id,
                    name,
                    description,
                    price,
                    category,
                    image_url,
                    stock,
                    is_active
                )
            `)
            .eq("is_active", true);

        if (error) {
            throw error;
        }

        const now = Date.now();

        // CHECK ONLY VALID AND CURRENTLY ACTIVE SALES
        const activeSales = (data || []).filter(sale => {

            const start = new Date(sale.starts_at).getTime();

            const end = new Date(sale.ends_at).getTime();

            const product = sale.product;

            return (

                sale.is_active === true &&

                Number.isFinite(start) &&
                Number.isFinite(end) &&

                now >= start &&
                now < end &&

                product &&
                product.is_active === true &&

                Number(product.price) > 0 &&

                Number(sale.discount_percentage) > 0 &&
                Number(sale.discount_percentage) < 100

            );

        });

        // NO ACTIVE FLASH SALES: KEEP EVERYTHING HIDDEN
        if (activeSales.length === 0) {

            restoreOriginalProductCards();

            flashSaleGrid.replaceChildren();

            flashSaleSection.hidden = true;

            if (flashSaleMessage) {
                flashSaleMessage.hidden = true;
            }

            console.log("No active Flash Sales available.");

            return;
        }

        // UPDATE EXISTING PRODUCT CARDS
        updateExistingProductCardsWithFlashSales(activeSales);

        // RENDER VALID FLASH SALES
        renderStoreFlashSales(activeSales);

        // DISPLAY ONLY WHEN VALID SALES EXIST
       // AND THE STOREFRONT PRODUCTS ARE VISIBLE.
       flashSaleSection.hidden =
          !storefrontVisibilityInitialized ||
          storefrontProductsHidden;

        console.log(
            `${activeSales.length} active Flash Sale(s) loaded.`
        );

    } catch (error) {

        console.error(
            "Flash Sale loading failed:",
            error
        );

        restoreOriginalProductCards();

        flashSaleGrid.replaceChildren();

        // NEVER SHOW AN ERROR OR EMPTY FLASH SALE SECTION
        flashSaleSection.hidden = true;

        if (flashSaleMessage) {
            flashSaleMessage.hidden = true;
        }

    }

}




    /* =================================================
       12E. START FLASH SALES AFTER PRODUCT IDS LOAD
    ================================================= */

    productIdsReady
        .then(function () {
            return loadStoreFlashSales();
        })
        .catch(function (error) {

            console.error(
                "Product and Flash Sale initialization failed:",
                error
            );
        });


    /* =================================================
       12F. AUTOMATIC FLASH SALE REFRESH
    ================================================= */

    window.setInterval(function () {

        if (!document.hidden) {
            loadStoreFlashSales();
        }

       // Update every Flash Sale countdown every second.
       updateFlashSaleCountdowns();
       
       window.setInterval(function () {
          
          if (!document.hidden) {
             updateFlashSaleCountdowns();
          }
       }, 1000);

    }, 60000);


    
// ==========================================
// 13. CUSTOMER PROFILE
// PROFILE PICTURE UPLOAD + DISPLAY + REMOVE
// ==========================================

(() => {
    const client = window.sweetSupabase;

    if (!client) {
        console.error("Supabase client not found.");
        return;
    }

    // HTML ELEMENTS
    const profileButton = document.getElementById("profileButton");
    const profileArea = document.getElementById("profileArea");
    const profileMenu = document.getElementById("profileMenu");
   const guestProfileContent =
    document.getElementById("guestProfileContent");
   
   const authenticatedProfileContent =
      document.getElementById("authenticatedProfileContent");

    const profileName = document.getElementById("profileName");
    const profileNameDisplay = document.getElementById("profileNameDisplay");
    const profileEmail = document.getElementById("profileEmail");

    const profilePicture = document.getElementById("profilePicture");
    const profilePicturePreview = document.getElementById("profilePicturePreview");
    const profileIcon = document.getElementById("profileIcon");

    const profilePictureInput = document.getElementById("profilePictureInput");
    const removeProfilePicture = document.getElementById("removeProfilePicture");
    const profilePictureMessage = document.getElementById("profilePictureMessage");

    const logoutButton = document.getElementById("logoutButton");

    const BUCKET_NAME = "profile-pictures";
    const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

    let currentUser = null;

    // ======================================
    // DISPLAY PROFILE PICTURE
    // ======================================

    function displayProfilePicture(url) {
        if (url) {
            profilePicture.src = url;
            profilePicturePreview.src = url;

            profilePicture.hidden = false;
            profilePicturePreview.hidden = false;

            if (profileIcon) {
                profileIcon.hidden = true;
            }

            if (removeProfilePicture) {
                removeProfilePicture.hidden = false;
            }

        } else {
            profilePicture.removeAttribute("src");
            profilePicturePreview.removeAttribute("src");

            profilePicture.hidden = true;
            profilePicturePreview.hidden = true;

            if (profileIcon) {
                profileIcon.hidden = false;
            }

            if (removeProfilePicture) {
                removeProfilePicture.hidden = true;
            }
        }
    }

    // ======================================
    // SHOW MESSAGE
    // ======================================

    function showProfileMessage(message, isError = false) {
        if (!profilePictureMessage) return;

        profilePictureMessage.textContent = message;
        profilePictureMessage.style.color = isError ? "red" : "green";
    }

    // ======================================
    // SIGNED OUT DISPLAY
    // ======================================
   
   
   function showSignedOut() {
      currentUser = null;
      
      // Display guest profile name
      if (profileName) {
         profileName.textContent = "Sign in";
      }
      
      // Show guest menu
      if (guestProfileContent) {
         guestProfileContent.hidden = false;
      }
      
      // Hide authenticated customer menu
      if (authenticatedProfileContent) {
         authenticatedProfileContent.hidden = true;
      }
      
      if (profileNameDisplay) {
         profileNameDisplay.textContent = "My Account";
      }
      
      if (profileEmail) {
         profileEmail.textContent = "";
      }
      
      if (logoutButton) {
         logoutButton.hidden = true;
      }
      
      displayProfilePicture(null);
      
      if (profilePictureMessage) {
         profilePictureMessage.textContent = "";
      }
   }


    
   // ======================================
  // SIGNED IN DISPLAY
 // ======================================
   
   function showSignedIn(user) {
      currentUser = user;
      
      // Hide guest menu
      if (guestProfileContent) {
         guestProfileContent.hidden = true;
      }
      
      // Show authenticated customer menu
      if (authenticatedProfileContent) {
         authenticatedProfileContent.hidden = false;
      }
      
      // Get customer's name
      const fullName =
         user.user_metadata?.full_name ||
         user.user_metadata?.name ||
         user.email?.split("@")[0] ||
         "Customer";
      
      const firstName = fullName.trim().split(/\s+/)[0];
      
      // Display customer's name
      if (profileName) {
         profileName.textContent = firstName;
      }
      
      if (profileNameDisplay) {
         profileNameDisplay.textContent = firstName;
      }
      
      // Display customer's email
      if (profileEmail) {
         profileEmail.textContent = user.email || "";
      }
      
      // Show logout button
      if (logoutButton) {
         logoutButton.hidden = false;
      }
      
      // Display customer's profile picture
      const avatarUrl = user.user_metadata?.avatar_url || null;
      
      displayProfilePicture(avatarUrl);
      
      // Clear previous messages
      if (profilePictureMessage) {
         profilePictureMessage.textContent = "";
      }
   }

    // ======================================
    // PROFILE MENU TOGGLE
    // ======================================

    if (profileButton && profileMenu) {
        profileButton.addEventListener("click", () => {
            const isOpen = !profileMenu.hidden;

            profileMenu.hidden = isOpen;

            profileButton.setAttribute(
                "aria-expanded",
                String(!isOpen)
            );
        });
    }

    // Close menu when clicking outside
    document.addEventListener("click", (event) => {
        if (
            profileArea &&
            !profileArea.contains(event.target) &&
            profileMenu
        ) {
            profileMenu.hidden = true;

            if (profileButton) {
                profileButton.setAttribute("aria-expanded", "false");
            }
        }
    });

    // ======================================
    // UPLOAD PROFILE PICTURE
    // ======================================

    if (profilePictureInput) {
        profilePictureInput.addEventListener("change", async () => {
            const file = profilePictureInput.files[0];

            if (!file) return;

            try {
                if (!currentUser) {
                    throw new Error("Please sign in before uploading a picture.");
                }

                const allowedTypes = [
                    "image/jpeg",
                    "image/png",
                    "image/webp"
                ];

                if (!allowedTypes.includes(file.type)) {
                    throw new Error("Please select a JPG, PNG, or WEBP image.");
                }

                if (file.size > MAX_FILE_SIZE) {
                    throw new Error("Image must not exceed 5MB.");
                }

                showProfileMessage("Uploading picture...");

                const extension = {
                    "image/jpeg": "jpg",
                    "image/png": "png",
                    "image/webp": "webp"
                }[file.type];

                const userId = currentUser.id;

                // Each customer has their own folder.
                const filePath =
                    `${userId}/avatar-${Date.now()}.${extension}`;

                const oldPath = currentUser.user_metadata?.avatar_path;

                // Upload to Supabase Storage
                const { error: uploadError } = await client.storage
                    .from(BUCKET_NAME)
                    .upload(filePath, file, {
                        cacheControl: "3600",
                        upsert: false,
                        contentType: file.type
                    });

                if (uploadError) {
                    throw uploadError;
                }

                // Get public image URL
                const { data: publicData } = client.storage
                    .from(BUCKET_NAME)
                    .getPublicUrl(filePath);

                const avatarUrl = publicData.publicUrl;

                // Save picture information in user metadata
                const { data: updateData, error: updateError } =
                    await client.auth.updateUser({
                        data: {
                            avatar_url: avatarUrl,
                            avatar_path: filePath
                        }
                    });

                if (updateError) {
                    // Remove newly uploaded file if metadata update fails
                    await client.storage
                        .from(BUCKET_NAME)
                        .remove([filePath]);

                    throw updateError;
                }

                // Update current user information
                currentUser = updateData.user;

                showSignedIn(currentUser);

                // Remove previous picture after successful update
                if (oldPath && oldPath !== filePath) {
                    await client.storage
                        .from(BUCKET_NAME)
                        .remove([oldPath]);
                }

                showProfileMessage("Profile picture updated successfully!");

            } catch (error) {
                console.error("Profile picture upload error:", error);

                showProfileMessage(
                    error.message || "Could not upload profile picture.",
                    true
                );

            } finally {
                profilePictureInput.value = "";
            }
        });
    }

    // ======================================
    // REMOVE PROFILE PICTURE
    // ======================================

    if (removeProfilePicture) {
        removeProfilePicture.addEventListener("click", async () => {
            if (!currentUser) return;

            try {
                showProfileMessage("Removing picture...");

                const oldPath = currentUser.user_metadata?.avatar_path;

                // Clear saved avatar information
                const { data, error } = await client.auth.updateUser({
                    data: {
                        avatar_url: null,
                        avatar_path: null
                    }
                });

                if (error) throw error;

                currentUser = data.user;

                displayProfilePicture(null);

                if (oldPath) {
                    const { error: deleteError } = await client.storage
                        .from(BUCKET_NAME)
                        .remove([oldPath]);

                    if (deleteError) {
                        console.error(
                            "Could not delete old image:",
                            deleteError
                        );
                    }
                }

                showProfileMessage("Profile picture removed.");

            } catch (error) {
                console.error("Remove picture error:", error);

                showProfileMessage(
                    error.message || "Could not remove picture.",
                    true
                );
            }
        });
    }

    // ======================================
    // LOG OUT
    // ======================================

    if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;

        const { error } = await client.auth.signOut();

        logoutButton.disabled = false;

        if (error) {
            console.error("Logout error:", error);
            showProfileMessage("Could not log out. Please try again.", true);
            return;
        }

        showSignedOut();

        if (profileMenu) {
            profileMenu.hidden = true;
        }

        if (profileButton) {
            profileButton.setAttribute("aria-expanded", "false");
        }
    });
}

    // ======================================
    // CHECK EXISTING LOGIN SESSION
    // ======================================

    async function refreshProfile() {
        const { data, error } = await client.auth.getSession();

        if (error) {
            console.error("Session error:", error);
            showSignedOut();
            return;
        }

        if (data.session?.user) {
            showSignedIn(data.session.user);
        } else {
            showSignedOut();
        }
    }

    // Listen for login/logout changes
    client.auth.onAuthStateChange((event, session) => {
        if (session?.user) {
            showSignedIn(session.user);
        } else {
            showSignedOut();
        }
    });

   // ==========================================
// AUTHENTICATION + 5-MINUTE INACTIVITY LOGOUT
// ==========================================

const INACTIVITY_LIMIT = 5 * 60 * 1000;
let inactivityTimer = null;
let customerIsSignedIn = false;

function resetInactivityTimer() {

    if (!customerIsSignedIn) return;

    clearTimeout(inactivityTimer);

    inactivityTimer = setTimeout(async () => {

        try {
            const { error } = await client.auth.signOut();

            if (error) {
                console.error("Automatic logout failed:", error);
                return;
            }

            alert(
                "You have been logged out due to 5 minutes of inactivity. Please sign in again."
            );

            window.location.replace("./login.html?reason=timeout");

        } catch (error) {
            console.error("Automatic logout error:", error);
        }

    }, INACTIVITY_LIMIT);
}

// Detect customer activity
[
    "mousemove",
    "mousedown",
    "keydown",
    "scroll",
    "touchstart",
    "click"
].forEach(eventName => {
    document.addEventListener(eventName, resetInactivityTimer, {
        passive: true
    });
});

// Listen for login/logout changes
client.auth.onAuthStateChange((event, session) => {

    customerIsSignedIn = Boolean(session?.user);

    clearTimeout(inactivityTimer);

    if (session?.user) {
        showSignedIn(session.user);
        resetInactivityTimer();
    } else {
        showSignedOut();
    }

});

    // Load profile when page opens
    refreshProfile();

})();

   
/* =================================================
   14. PAYSTACK CHECKOUT + NOTIFICATION TOKEN
================================================= */

(function setupPaystackCheckout() {

    const paymentOverlay =
        document.getElementById("paymentOverlay");

    const closePayment =
        document.getElementById("closePayment");

    const closePaymentBottom =
        document.getElementById("closePaymentBottom");

    const paymentNetwork =
        document.getElementById("paymentNetwork");

   /* =========================================
   PAYMENT METHOD ELEMENTS
========================================= */

const paymentMethod =
    document.getElementById("paymentMethod");

const paystackNetworkGroup =
    document.getElementById("paystackNetworkGroup");

const manualMomoFields =
    document.getElementById("manualMomoFields");

const momoSenderName =
    document.getElementById("momoSenderName");

const momoTransactionId =
    document.getElementById("momoTransactionId");


/* =========================================
   MANUAL MOMO RECEIVING ACCOUNT ELEMENTS
========================================= */

const manualMomoLoading =
    document.getElementById("manualMomoLoading");

const manualMomoAccountDetails =
    document.getElementById("manualMomoAccountDetails");

const manualMomoUnavailable =
    document.getElementById("manualMomoUnavailable");

const manualMomoReceivingNetwork =
    document.getElementById("manualMomoReceivingNetwork");

const manualMomoReceivingName =
    document.getElementById("manualMomoReceivingName");

const manualMomoReceivingNumber =
    document.getElementById("manualMomoReceivingNumber");

const manualMomoReceivingAmount =
    document.getElementById("manualMomoReceivingAmount");

const confirmPaymentButtonText =
    document.getElementById("confirmPaymentButtonText");

const confirmPaymentIcon =
    document.getElementById("confirmPaymentIcon");

    const paymentTotal =
        document.getElementById("paymentTotal");

    const paymentReference =
        document.getElementById("paymentReference");

    const customerEmail =
        document.getElementById("customerEmail");

    const customerName =
        document.getElementById("customerName");

    const customerPhone =
        document.getElementById("customerPhone");

    const customerCity =
        document.getElementById("customerCity");

    const customerDigitalAddress =
        document.getElementById("customerDigitalAddress");

    const deliveryAddress =
        document.getElementById("deliveryAddress");

    const deliveryLandmark =
        document.getElementById("deliveryLandmark");

    const deliveryInstructions =
        document.getElementById("deliveryInstructions");

    const confirmButton =
        document.getElementById("confirmPaymentInstructions");


    
/* =========================================
   CHECKOUT ELEMENT VALIDATION
========================================= */

if (
    !checkoutButton ||
    !paymentOverlay ||
    !paymentNetwork ||
    !paymentTotal ||
    !paymentReference ||
    !customerEmail ||
    !customerName ||
    !customerPhone ||
    !customerCity ||
    !deliveryAddress ||
    !confirmButton ||
    !paymentMethod ||
    !paystackNetworkGroup ||
    !manualMomoFields ||
    !momoSenderName ||
    !momoTransactionId ||
    !manualMomoLoading ||
    !manualMomoAccountDetails ||
    !manualMomoUnavailable ||
    !manualMomoReceivingNetwork ||
    !manualMomoReceivingName ||
    !manualMomoReceivingNumber ||
    !manualMomoReceivingAmount ||
    !confirmPaymentButtonText ||
    !confirmPaymentIcon
) {

    console.warn(
        "Checkout is unavailable because some payment HTML elements are missing."
    );

    return;
}



    /* =========================================
       CHECKOUT MONEY FORMAT
    ========================================= */

    function formatCheckoutMoney(amount) {

        return new Intl.NumberFormat("en-GH", {
            style: "currency",
            currency: "GHS",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }).format(amount);

    }


    

/* =========================================
   UPDATE CHECKOUT TOTAL

   Product subtotal
   Paystack service charge: 0.5%
   Manual Mobile Money service charge: FREE
   Delivery fee: FREE
========================================= */

function updateCheckoutTotal() {

    if (!Array.isArray(cart)) {
        return;
    }

    // Calculate product subtotal.
    const subtotal = cart.reduce(
        function (sum, item) {

            const price = Number(item.price) || 0;
            const quantity = Number(item.quantity) || 0;

            return sum + (price * quantity);

        },
        0
    );

    // Get selected payment method.
    const paymentMethodElement =
        document.getElementById("paymentMethod");

    const selectedPaymentMethod =
        paymentMethodElement
            ? paymentMethodElement.value
            : "paystack";

    // Apply 0.5% service charge to Paystack only.
    const serviceCharge =
        selectedPaymentMethod === "paystack"
            ? Math.round(subtotal * 0.005 * 100) / 100
            : 0;

    // Delivery is free.
    const deliveryFee = 0;

    // Calculate final total.
    const total =
        subtotal + serviceCharge + deliveryFee;

    // Update checkout breakdown elements.
    const subtotalElement =
        document.getElementById("checkoutSubtotal");

    const serviceChargeElement =
        document.getElementById("checkoutServiceCharge");

    const deliveryFeeElement =
        document.getElementById("checkoutDeliveryFee");

    if (subtotalElement) {
        subtotalElement.textContent =
            formatCheckoutMoney(subtotal);
    }

    if (serviceChargeElement) {
        serviceChargeElement.textContent =
            formatCheckoutMoney(serviceCharge);
    }

    if (deliveryFeeElement) {
        deliveryFeeElement.textContent =
            formatCheckoutMoney(deliveryFee);
    }

    // Update final payment amount.
    if (paymentTotal) {
        paymentTotal.textContent =
            formatCheckoutMoney(total);
    }

    // Update manual Mobile Money receiving amount.
    // This amount has no service charge.
    if (manualMomoReceivingAmount) {
        manualMomoReceivingAmount.textContent =
            formatCheckoutMoney(total);
    }

    return {
        subtotal: subtotal,
        serviceCharge: serviceCharge,
        deliveryFee: deliveryFee,
        total: total
    };
}





/* =========================================================
   PAYMENT SETTINGS — LOAD ADMIN PAYMENT DETAILS
========================================================= */

let manualMomoSettingsLoaded = false;
let paystackEnabled = true;
let paymentSettingsLoaded = false;
let manualMomoAvailable = false;


/* =========================================================
   LOAD PAYMENT SETTINGS FROM SUPABASE
========================================================= */

async function loadManualMomoReceivingDetails() {

    manualMomoLoading.hidden = false;
    manualMomoAccountDetails.hidden = true;
    manualMomoUnavailable.hidden = true;

    // Reset the loading status before fetching.
    paymentSettingsLoaded = false;
    manualMomoSettingsLoaded = false;
    manualMomoAvailable = false;

    try {

        const { data, error } = await supabaseClient
            .from("store_payment_settings")
            .select(`
                paystack_enabled,
                momo_enabled,
                is_enabled,
                momo_network,
                momo_account_name,
                momo_number
            `)
            .eq("id", true)
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!data) {
            throw new Error(
                "Payment settings were not found. Check Supabase permissions and the settings record."
            );
        }

        // PAYMENT SETTINGS HAVE BEEN SUCCESSFULLY LOADED.
        paymentSettingsLoaded = true;


        /* =========================================
           PAYSTACK AVAILABILITY
        ========================================= */

        paystackEnabled = data.paystack_enabled === true;

        const paystackOption =
            paymentMethod.querySelector(
                'option[value="paystack"]'
            );

        if (paystackOption) {

            paystackOption.disabled = !paystackEnabled;
            paystackOption.hidden = !paystackEnabled;

        }


        /* =========================================
           MANUAL MOBILE MONEY AVAILABILITY
        ========================================= */

        manualMomoAvailable =
            data.momo_enabled === true &&
            data.is_enabled === true &&
            Boolean(data.momo_network) &&
            Boolean(data.momo_account_name) &&
            Boolean(data.momo_number);


        // If Manual Mobile Money is disabled or incomplete.
        if (!manualMomoAvailable) {

            manualMomoSettingsLoaded = false;

            manualMomoUnavailable.hidden = false;

            return;
        }


        /* =========================================
           DISPLAY MOBILE MONEY RECEIVING DETAILS
        ========================================= */

        const networkNames = {
            mtn: "MTN Mobile Money",
            telecel: "Telecel Cash",
            at: "AT Money"
        };

        const network =
            String(data.momo_network).toLowerCase();

        manualMomoReceivingNetwork.textContent =
            networkNames[network] || data.momo_network;

        manualMomoReceivingName.textContent =
            data.momo_account_name;

        manualMomoReceivingNumber.textContent =
            data.momo_number;


        /* =========================================
           UPDATE PAYMENT AMOUNT
        ========================================= */

        const checkoutAmount = updateCheckoutTotal();

        manualMomoReceivingAmount.textContent =
            formatCheckoutMoney(
                checkoutAmount ? checkoutAmount.total : 0
            );


        /* =========================================
           MARK MANUAL MOMO SETTINGS AS LOADED
        ========================================= */

        manualMomoSettingsLoaded = true;

        manualMomoAccountDetails.hidden = false;

        manualMomoUnavailable.hidden = true;


        console.log(
            "PAYMENT SETTINGS LOADED:",
            {
                paystackEnabled: paystackEnabled,
                manualMomoAvailable: manualMomoAvailable
            }
        );


    } catch (error) {

        console.error(
            "Unable to load payment settings:",
            error
        );

        paymentSettingsLoaded = false;
        manualMomoSettingsLoaded = false;
        manualMomoAvailable = false;

        manualMomoUnavailable.hidden = false;


    } finally {

        manualMomoLoading.hidden = true;

    }

}






/* =========================================================
   PAYMENT METHOD SWITCHING
========================================================= */

async function updatePaymentMethodDisplay() {

    // Load payment settings before displaying available methods.
    if (!paymentSettingsLoaded) {
        await loadManualMomoReceivingDetails();
    }

    const manualMomoOption =
        paymentMethod.querySelector('option[value="manual_momo"]');

    // Control Manual Mobile Money availability.
    if (manualMomoOption) {
        manualMomoOption.disabled = !manualMomoAvailable;
        manualMomoOption.hidden = !manualMomoAvailable;
    }

    // Control Paystack availability.
    const paystackOption =
        paymentMethod.querySelector('option[value="paystack"]');

    if (paystackOption) {
        paystackOption.disabled = !paystackEnabled;
        paystackOption.hidden = !paystackEnabled;
    }

    // If the selected method is unavailable, select an available one.
    if (
        paymentMethod.value === "paystack" &&
        !paystackEnabled
    ) {
        paymentMethod.value =
            manualMomoAvailable ? "manual_momo" : "";
    }

    if (
        paymentMethod.value === "manual_momo" &&
        !manualMomoAvailable
    ) {
        paymentMethod.value =
            paystackEnabled ? "paystack" : "";
    }

    const selectedMethod = paymentMethod.value;

    const isManualMomo = selectedMethod === "manual_momo";

    paystackNetworkGroup.hidden = isManualMomo;
    manualMomoFields.hidden = !isManualMomo;

    paymentNetwork.required =
        selectedMethod === "paystack";

    momoSenderName.required = isManualMomo;
    momoTransactionId.required = isManualMomo;

    if (isManualMomo) {

        confirmPaymentButtonText.textContent =
            "Submit Mobile Money Payment";

        confirmPaymentIcon.hidden = true;

        if (!manualMomoSettingsLoaded) {
            await loadManualMomoReceivingDetails();
        }

    } else {

        confirmPaymentButtonText.textContent =
            "Pay Securely with Paystack";

        confirmPaymentIcon.hidden = false;
    }

    // Recalculate after the final available payment method is selected.
    updateCheckoutTotal();
}


// Listen for payment method changes.
paymentMethod.addEventListener(
    "change",
    async function () {

        await updatePaymentMethodDisplay();

    }
);


// Set the initial checkout payment method.
paymentMethod.value = "paystack";

updatePaymentMethodDisplay();



/* =========================================
   CLOSE CHECKOUT
========================================= */

function closePaymentWindow() {

    paymentOverlay.style.display = "none";
    paymentOverlay.hidden = true;

}


/* =========================================
   OPEN CHECKOUT
========================================= */

function openPaymentWindow() {

    if (storefrontProductsHidden) {

        alert(
            "Checkout is temporarily unavailable while our store updates its products."
        );

        return;
    }

    if (!cart || cart.length === 0) {

        alert(
            "Your cart is empty. Add products before checkout."
        );

        return;
    }

    // Recalculate checkout amount.

    updateCheckoutTotal();

    paymentReference.textContent =
        "Generated securely when checkout starts.";

    paymentNetwork.value = "";

    confirmButton.disabled = false;

    confirmButton.textContent =
        "Pay Securely with Paystack";

    paymentOverlay.hidden = false;
    paymentOverlay.style.display = "flex";

}


/* =========================================
   OPEN CHECKOUT BUTTON
========================================= */

checkoutButton.addEventListener(
    "click",
    function (event) {

        event.preventDefault();

        openPaymentWindow();

    }
);


/* =========================================
   CONFIRM PAYMENT
========================================= */

confirmButton.addEventListener(
    "click",
    async function (event) {

        event.preventDefault();

        if (!supabaseClient) {

            alert(
                "Payment service is unavailable. Please refresh the page."
            );

            return;
        }


        /* =========================================
           VALIDATE CUSTOMER INFORMATION
        ========================================= */

        if (
            !customerEmail.value.trim() ||
            !customerEmail.checkValidity() ||
            !customerName.value.trim() ||
            !customerPhone.value.trim() ||
            !customerCity.value.trim() ||
            !deliveryAddress.value.trim()
        ) {

            alert(
                "Please complete your name, valid email, phone number, town/city and exact delivery address."
            );

            return;
        }

       
/* =========================================
   VERIFY PAYMENT METHOD AVAILABILITY
========================================= */

if (!paymentSettingsLoaded) {

    await loadManualMomoReceivingDetails();

}

if (!paymentSettingsLoaded) {

    alert(
        "Payment settings could not be loaded. Please refresh the page and try again."
    );

    return;
}

if (!paystackEnabled && !manualMomoAvailable) {

    alert(
        "The store is currently not accepting online payments. Please contact the store."
    );

    return;
}

        
/* =========================================
   VALIDATE SELECTED PAYMENT METHOD
========================================= */

const selectedPaymentMethod = paymentMethod.value;

const network = paymentNetwork.value;

if (selectedPaymentMethod === "manual_momo") {

    if (!manualMomoSettingsLoaded) {

        alert(
            "The store's Mobile Money receiving details are unavailable. Please contact the store administrator."
        );

        await loadManualMomoReceivingDetails();

        return;
    }

    if (!momoSenderName.value.trim()) {

        alert(
            "Please enter the name registered to the Mobile Money account you are paying from."
        );

        momoSenderName.focus();

        return;
    }

    if (!momoTransactionId.value.trim()) {

        alert(
            "Please enter your Mobile Money transaction ID."
        );

        momoTransactionId.focus();

        return;
    }

} else if (selectedPaymentMethod === "paystack") {

    if (!["mtn", "telecel", "at"].includes(network)) {

        alert(
            "Please select your Mobile Money network."
        );

        return;
    }

} else {

    alert(
        "Please select a valid payment method."
    );

    return;
}



        /* =========================================
           VALIDATE CART
        ========================================= */

        if (!cart || cart.length === 0) {

            alert(
                "Your cart is empty."
            );

            return;
        }

        const missingProductId = cart.some(
            function (item) {
                return !item.productId;
            }
        );

        if (missingProductId) {

            alert(
                "Checkout is not ready yet. Some products are not connected to the Supabase product database. Please contact the store administrator."
            );

            console.error(
                "Checkout blocked: one or more cart products have no Supabase product ID."
            );

            return;
        }


        /* =========================================
           PREPARE PAYMENT BUTTON
        ========================================= */

        const originalButtonText =
            confirmButton.textContent;

        confirmButton.disabled = true;

        confirmButton.textContent =
            "Connecting to Paystack...";


        try {

            /* =========================================
               PREPARE PRODUCT ITEMS
            ========================================= */

            const items = cart.map(function (item) {

                return {

                    productId: item.productId,

                    variationId: item.variationId || null,

                    quantity: Number(item.quantity),

                    options: item.options || {}

                };

            });

           /* =========================================
   MANUAL MOBILE MONEY SUBMISSION
========================================= */

if (selectedPaymentMethod === "manual_momo") {

    const originalButtonText = confirmButton.innerHTML;

    confirmButton.disabled = true;
    confirmButton.textContent = "Submitting payment details...";

    try {

        const { data, error } =
            await supabaseClient.functions.invoke(
                "initialize-manual-momo",
                {
                    body: {
                        action: "initialize",

                        senderName: momoSenderName.value.trim(),

                        transactionId: momoTransactionId.value.trim(),

                        email: customerEmail.value.trim(),

                        customerName: customerName.value.trim(),

                        customerPhone: customerPhone.value.trim(),

                        deliveryTown: customerCity.value.trim(),

                        ghanaPostGPS: customerDigitalAddress
                            ? customerDigitalAddress.value.trim()
                            : "",

                        deliveryAddress: deliveryAddress.value.trim(),

                        deliveryLandmark: deliveryLandmark
                            ? deliveryLandmark.value.trim()
                            : "",

                        deliveryInstructions: deliveryInstructions
                            ? deliveryInstructions.value.trim()
                            : "",

                        items: items
                    }
                }
            );

        if (error) {
            throw error;
        }

        if (!data || !data.reference || !data.notification_token) {
            throw new Error(
                "The order was submitted, but the confirmation details could not be retrieved. Please contact the store."
            );
        }

        localStorage.setItem(
            "sweet_order_notification_" + data.reference,
            JSON.stringify({
                reference: data.reference,
                token: data.notification_token,
                savedAt: Date.now()
            })
        );

        alert(
            "Your order has been submitted successfully!\n\n" +
            "Order Reference: " + data.reference +
            "\n\nPayment Status: PENDING VERIFICATION\n\n" +
            "Your payment will be verified by the store administrator. Your order will only be marked as paid after confirmation."
        );

        paymentOverlay.classList.remove("active");

        momoSenderName.value = "";
        momoTransactionId.value = "";

    } catch (error) {

        console.error(
            "Manual Mobile Money submission failed:",
            error
        );

        const errorMessage =
            error?.context?.message ||
            error?.message ||
            "Unable to submit your Mobile Money payment details.";

        alert(errorMessage);

    } finally {

        confirmButton.disabled = false;
        confirmButton.innerHTML = originalButtonText;

    }

    return;
}

           if (!paystackEnabled) {
              
              alert(
                 "Paystack payments are currently disabled. Please select Manual Mobile Money if it is available."
              );
              
              await updatePaymentMethodDisplay();
              
              return;
           }
           
                /* =========================================
                   INITIALIZE PAYSTACK PAYMENT
                ========================================= */

                const { data, error } =
                    await supabaseClient.functions.invoke(
                        "initialize-paystack",
                        {
                            body: {

                                action: "initialize",

                                email:
                                    customerEmail.value.trim(),

                                customerName:
                                    customerName.value.trim(),

                                customerPhone:
                                    customerPhone.value.trim(),

                                // Customers enter their town/city directly.

                                deliveryTown:
                                    customerCity.value.trim(),

                                ghanaPostGPS:
                                    customerDigitalAddress
                                        ? customerDigitalAddress.value.trim()
                                        : "",

                                deliveryAddress:
                                    deliveryAddress.value.trim(),

                                deliveryLandmark:
                                    deliveryLandmark
                                        ? deliveryLandmark.value.trim()
                                        : "",

                                deliveryInstructions:
                                    deliveryInstructions
                                        ? deliveryInstructions.value.trim()
                                        : "",

                                network: network,

                                items: items

                            }
                        }
                    );


                /* =========================================
                   HANDLE EDGE FUNCTION ERRORS
                ========================================= */

                if (error) {

                    console.error(
                        "Checkout function error:",
                        error
                    );

                    if (error.context) {

                        try {

                            console.error(
                                "Server response:",
                                await error.context.clone().text()
                            );

                        } catch (readError) {

                            console.error(
                                "Could not read server response:",
                                readError
                            );

                        }

                    }

                    throw new Error(
                        data?.error ||
                        "Payment could not be initialized. Please check the payment server logs."
                    );

                }


                /* =========================================
                   VALIDATE PAYSTACK RESPONSE
                ========================================= */

                if (!data || !data.authorization_url) {

                    throw new Error(
                        data?.error ||
                        "Paystack did not return a payment link."
                    );

                }


                if (
                    !data.reference ||
                    !data.notification_token
                ) {

                    throw new Error(
                        "Payment started without notification access details. Please contact the store."
                    );

                }


                /* =========================================
                   SAVE ORDER NOTIFICATION TOKEN
                ========================================= */

                const notificationStorageKey =
                    "sweet_order_notification_" + data.reference;


                try {

                    localStorage.setItem(
                        notificationStorageKey,
                        JSON.stringify({

                            reference: data.reference,

                            token: data.notification_token,

                            savedAt: new Date().toISOString()

                        })
                    );

                } catch (storageError) {

                    console.error(
                        "Notification token could not be saved:",
                        storageError
                    );

                    throw new Error(
                        "Your order notification access could not be saved. Please enable browser storage and try again."
                    );

                }


                /* =========================================
                   UPDATE PAYMENT REFERENCE
                ========================================= */

                paymentReference.textContent =
                    data.reference;


                console.log(
                    "Payment initialized successfully.",
                    data.reference
                );

                console.log(
                    "Private order notification access saved."
                );


                /* =========================================
                   REDIRECT TO PAYSTACK
                ========================================= */

                window.location.href =
                    data.authorization_url;


            } catch (error) {

                console.error(
                    "Paystack checkout error:",
                    error
                );

                alert(
                    error.message ||
                    "Payment could not start. Please try again."
                );

                confirmButton.disabled = false;

                confirmButton.textContent =
                    originalButtonText;

            }

        }
    );


    /* =========================================
       CLOSE CHECKOUT BUTTONS
    ========================================= */

    if (closePayment) {

        closePayment.addEventListener(
            "click",
            closePaymentWindow
        );

    }


    if (closePaymentBottom) {

        closePaymentBottom.addEventListener(
            "click",
            closePaymentWindow
        );

    }


    /* =========================================
       CLOSE CHECKOUT WHEN BACKGROUND IS CLICKED
    ========================================= */

    paymentOverlay.addEventListener(
        "click",
        function (event) {

            if (event.target === paymentOverlay) {

                closePaymentWindow();

            }

        }
    );


    /* =========================================
       INITIALIZE CHECKOUT
    ========================================= */

    closePaymentWindow();

    console.log(
        "Checkout initialized: 0.5% service charge and free delivery."
    );

})();


           
    /* =================================================
       15. MY ORDERS + NOTIFICATION SYSTEM
       SINGLE CONSOLIDATED VERSION
    ================================================= */

    const myOrdersMenuLink =
        document.getElementById("myOrdersLink");

    const myOrdersSectionElement =
        document.getElementById("myOrders");

    const myOrdersList =
        document.getElementById("myOrdersList");

    const ordersMessage =
        document.getElementById("ordersMessage");

    const refreshOrdersBtn =
        document.getElementById("refreshOrdersBtn");

    const closeOrdersBtn =
        document.getElementById("closeOrdersBtn");

    const notificationButton =
        document.getElementById("notificationButton");

    const notificationMenu =
        document.getElementById("notificationMenu");

    const notificationList =
        document.getElementById("notificationList");

    const notificationCount =
        document.getElementById("notificationCount");

    const markAllNotificationsRead =
        document.getElementById("markAllNotificationsRead");

    const clearNotifications =
        document.getElementById("clearNotifications");

    const SWEET_NOTIFICATIONS_KEY =
        "sweet_customer_notifications";

    const SWEET_ORDER_STATUS_KEY =
        "sweet_order_status_snapshots";

    let customerNotifications = [];
    let orderStatusSnapshots = {};
    let notificationCheckInProgress = false;


    /* =================================================
       15A. LOAD SAVED NOTIFICATIONS
    ================================================= */

    try {
        customerNotifications = JSON.parse(
            localStorage.getItem(SWEET_NOTIFICATIONS_KEY) || "[]"
        );

        orderStatusSnapshots = JSON.parse(
            localStorage.getItem(SWEET_ORDER_STATUS_KEY) || "{}"
        );

        if (!Array.isArray(customerNotifications)) {
            customerNotifications = [];
        }

        if (
            !orderStatusSnapshots ||
            typeof orderStatusSnapshots !== "object" ||
            Array.isArray(orderStatusSnapshots)
        ) {
            orderStatusSnapshots = {};
        }

    } catch (error) {
        console.error("Notification storage error:", error);
        customerNotifications = [];
        orderStatusSnapshots = {};
    }


    /* =================================================
       15B. SAVE NOTIFICATIONS
    ================================================= */

    function saveCustomerNotifications() {
        try {
            localStorage.setItem(
                SWEET_NOTIFICATIONS_KEY,
                JSON.stringify(customerNotifications)
            );
        } catch (error) {
            console.error("Could not save notifications:", error);
        }
    }

    function saveOrderStatusSnapshots() {
        try {
            localStorage.setItem(
                SWEET_ORDER_STATUS_KEY,
                JSON.stringify(orderStatusSnapshots)
            );
        } catch (error) {
            console.error("Could not save order status:", error);
        }
    }


    
/* =================================================
   15C. GET SAVED ORDER REFERENCES AND TOKENS
================================================= */

function getSavedOrderNotifications() {

    const savedOrders = [];

    try {

        const keysToCheck = [];

        // Collect matching keys first to avoid changing
        // localStorage while looping through it.
        for (let i = 0; i < localStorage.length; i++) {

            const key = localStorage.key(i);

            if (
                key &&
                key.startsWith("sweet_order_notification_")
            ) {
                keysToCheck.push(key);
            }
        }

        keysToCheck.forEach(function (key) {

            try {

                const savedData = JSON.parse(
                    localStorage.getItem(key)
                );

                if (
                    savedData &&
                    savedData.reference &&
                    savedData.token
                ) {

                    savedOrders.push({
                        reference: String(savedData.reference).trim(),
                        token: String(savedData.token).trim(),
                        storageKey: key
                    });

                } else {

                    localStorage.removeItem(key);

                }

            } catch (error) {

                console.warn(
                    "Removing invalid saved order notification:",
                    key,
                    error
                );

                localStorage.removeItem(key);

            }

        });

    } catch (error) {

        console.error(
            "Could not read saved order notifications:",
            error
        );

    }

    return savedOrders;
}



    /* =================================================
       15D. GENERAL ORDER ELEMENT HELPER
    ================================================= */

    function createOrderElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined && text !== null) {
            element.textContent = text;
        }

        return element;
    }


    function formatOrderDate(dateValue) {
        if (!dateValue) return "Date unavailable";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleString("en-GH", {
            dateStyle: "medium",
            timeStyle: "short"
        });
    }


    function createStatusBadge(status) {
        const displayedStatus = String(status || "Pending")
            .replace(/_/g, " ");

        const normalizedStatus = displayedStatus
            .toLowerCase()
            .replace(/[^a-z0-9-]/g, "-");

        return createOrderElement(
            "span",
            `order-status-badge status-${normalizedStatus}`,
            displayedStatus
        );
    }


    /* =================================================
       15E. NOTIFICATION COUNTER
    ================================================= */

    function updateNotificationCount() {
        if (!notificationCount) return;

        const unreadCount = customerNotifications.filter(
            item => !item.read
        ).length;

        notificationCount.textContent = unreadCount;
        notificationCount.hidden = unreadCount === 0;

        if (notificationButton) {
            notificationButton.setAttribute(
                "aria-label",
                unreadCount > 0
                    ? `${unreadCount} unread notifications`
                    : "Notifications"
            );
        }
    }


    /* =================================================
       15F. DISPLAY NOTIFICATIONS IN THE BELL
    ================================================= */

    function renderCustomerNotifications() {
        if (!notificationList) return;

        notificationList.replaceChildren();

        if (customerNotifications.length === 0) {
            notificationList.appendChild(
                createOrderElement(
                    "p",
                    "empty-notifications",
                    "No notifications yet."
                )
            );

            updateNotificationCount();
            return;
        }

        customerNotifications.forEach(item => {
            const notificationItem = createOrderElement(
                "div",
                "notification-item"
            );

            if (!item.read) {
                notificationItem.classList.add("unread");
            }

            const icon = createOrderElement(
                "span",
                "notification-item-icon",
                "📦"
            );

            const content = createOrderElement(
                "div",
                "notification-item-content"
            );

            content.appendChild(
                createOrderElement(
                    "strong",
                    "",
                    item.title || "Order update"
                )
            );

            content.appendChild(
                createOrderElement(
                    "p",
                    "",
                    item.message || ""
                )
            );

            content.appendChild(
                createOrderElement(
                    "small",
                    "",
                    formatOrderDate(item.createdAt)
                )
            );

            notificationItem.append(icon, content);

            if (!item.read) {
                notificationItem.appendChild(
                    createOrderElement(
                        "span",
                        "notification-unread-dot"
                    )
                );
            }

            notificationList.appendChild(notificationItem);
        });

        updateNotificationCount();
    }


    /* =================================================
       15G. CREATE A NEW CUSTOMER NOTIFICATION
    ================================================= */

    function addCustomerNotification(
        title,
        message,
        reference
    ) {
        const notification = {
            id: `${reference}-${Date.now()}`,
            title,
            message,
            reference,
            createdAt: new Date().toISOString(),
            read: false
        };

        customerNotifications.unshift(notification);

        customerNotifications =
            customerNotifications.slice(0, 100);

        saveCustomerNotifications();
        renderCustomerNotifications();

        console.log(
            "Customer notification created:",
            notification
        );
    }

   
/* =================================================
   15G-1. LOAD REAL DATABASE NOTIFICATIONS
================================================= */

function mergeDatabaseNotifications(records) {
    if (!Array.isArray(records)) return;

    const notificationMap = new Map();

    // Preserve existing local notifications.
    customerNotifications
        .filter(item => item.source !== "database")
        .forEach(item => {
            notificationMap.set(String(item.id), item);
        });

    // Add or update notifications retrieved from Supabase.

   console.log("NOTIFICATIONS RECEIVED FROM DATABASE:", records);

console.table(
    records.map(item => ({
        title: item.title,
        reference: item.order_reference,
        is_read: item.is_read,
        created_at: item.created_at
    }))
);
   
    records.forEach(item => {
        if (!item || !item.id) return;

        notificationMap.set(String(item.id), {
            id: String(item.id),
            title: item.title || "Order update",
            message: item.message || "",
            reference: item.order_reference || "",
            createdAt: item.created_at || new Date().toISOString(),
            read: item.is_read === true,
            source: "database"
        });
    });

    customerNotifications = Array.from(notificationMap.values())
        .sort((a, b) =>
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime()
        )
        .slice(0, 100);

    saveCustomerNotifications();
    renderCustomerNotifications();
}


    /* =================================================
       15H. NOTIFICATION BELL OPEN AND CLOSE
    ================================================= */

    if (
        notificationButton &&
        notificationMenu &&
        notificationList
    ) {
        notificationButton.setAttribute(
            "aria-expanded",
            "false"
        );

        notificationButton.addEventListener(
            "click",
            function (event) {
                event.preventDefault();
                event.stopPropagation();

                const shouldOpen = notificationMenu.hidden;

                notificationMenu.hidden = !shouldOpen;

                notificationButton.setAttribute(
                    "aria-expanded",
                    String(shouldOpen)
                );

                if (shouldOpen) {
                    renderCustomerNotifications();
                }
            }
        );

        document.addEventListener("click", function (event) {
            if (
                !notificationMenu.contains(event.target) &&
                !notificationButton.contains(event.target)
            ) {
                notificationMenu.hidden = true;

                notificationButton.setAttribute(
                    "aria-expanded",
                    "false"
                );
            }
        });
    }


    
    /* =================================================
       15I. MARK ALL NOTIFICATIONS AS READ
    ================================================= */

    
if (markAllNotificationsRead) {
    markAllNotificationsRead.addEventListener(
        "click",
        async function (event) {

            event.preventDefault();

            if (customerNotifications.length === 0) {
                return;
            }

            try {

                // ==========================================
                // 1. CHECK CUSTOMER LOGIN SESSION
                // ==========================================

                const {
                    data: sessionData,
                    error: sessionError
                } = await supabaseClient.auth.getSession();

                if (sessionError) {
                    throw sessionError;
                }

                const session = sessionData?.session;

                // ==========================================
                // 2. MARK REGISTERED CUSTOMER NOTIFICATIONS
                // ==========================================

                if (session?.user) {

                    const {
                        data,
                        error
                    } = await supabaseClient.functions.invoke(
                        "manage-order-notifications",
                        {
                            body: {
                                action: "mark_all_read",
                                customer_type: "registered"
                            }
                        }
                    );

                    if (error || data?.success !== true) {
                        throw new Error(
                            data?.message ||
                            error?.message ||
                            "Could not update registered customer notifications."
                        );
                    }
                }

                // ==========================================
                // 3. MARK ALL SAVED GUEST ORDER NOTIFICATIONS
                // ==========================================

                const savedOrders =
                    getSavedOrderNotifications();

                for (const savedOrder of savedOrders) {

                    const {
                        data,
                        error
                    } = await supabaseClient.functions.invoke(
                        "manage-order-notifications",
                        {
                            body: {
                                action: "mark_all_read",
                                customer_type: "guest",
                                reference: savedOrder.reference,
                                notification_token: savedOrder.token
                            }
                        }
                    );

                    if (error || data?.success !== true) {
                        throw new Error(
                            data?.message ||
                            error?.message ||
                            "Could not update guest order notifications."
                        );
                    }
                }

                // ==========================================
                // 4. UPDATE THE LOCAL NOTIFICATION DISPLAY
                // ==========================================

                customerNotifications.forEach(item => {
                    item.read = true;
                });

                saveCustomerNotifications();
                renderCustomerNotifications();

            } catch (error) {

                console.error(
                    "Mark all notifications as read failed:",
                    error
                );

                alert(
                    "Could not update all notifications. Please try again."
                );
            }
        }
    );
}


    
    
/* =================================================
   15J. CLEAR ALL NOTIFICATIONS
================================================= */

if (clearNotifications) {
    clearNotifications.addEventListener(
        "click",
        async function (event) {

            event.preventDefault();

            if (customerNotifications.length === 0) {
                return;
            }

            if (!confirm(
                "Are you sure you want to clear all notifications?"
            )) {
                return;
            }

            clearNotifications.disabled = true;

            try {

                let registeredCleared = false;
                let guestCleared = 0;
                let guestFailed = 0;

                // ==========================================
                // 1. CHECK CUSTOMER SESSION
                // ==========================================

                const {
                    data: sessionData,
                    error: sessionError
                } = await supabaseClient.auth.getSession();

                if (sessionError) {
                    throw sessionError;
                }

                const session = sessionData?.session;

                // ==========================================
                // 2. CLEAR REGISTERED NOTIFICATIONS
                // ==========================================

                if (session?.user) {

                    const {
                        data,
                        error
                    } = await supabaseClient.functions.invoke(
                        "manage-order-notifications",
                        {
                            body: {
                                action: "clear",
                                customer_type: "registered"
                            }
                        }
                    );

                    if (error || data?.success !== true) {
                        throw new Error(
                            data?.message ||
                            error?.message ||
                            "Could not clear account notifications."
                        );
                    }

                    registeredCleared = true;
                }

                // ==========================================
                // 3. CLEAR GUEST NOTIFICATIONS INDEPENDENTLY
                // ==========================================

                const savedOrders =
                    getSavedOrderNotifications();

                for (const savedOrder of savedOrders) {

                    try {

                        const {
                            data,
                            error
                        } = await supabaseClient.functions.invoke(
                            "manage-order-notifications",
                            {
                                body: {
                                    action: "clear",
                                    customer_type: "guest",
                                    reference: savedOrder.reference,
                                    notification_token: savedOrder.token
                                }
                            }
                        );

                        if (error || data?.success !== true) {
                            guestFailed++;

                            console.warn(
                                "Guest notification clearing failed:",
                                savedOrder.reference,
                                data?.message || error?.message
                            );

                            continue;
                        }

                        guestCleared++;

                    } catch (guestError) {

                        guestFailed++;

                        console.warn(
                            "Guest notification clearing error:",
                            guestError
                        );
                    }
                }

                // ==========================================
                // 4. CLEAR LOCAL DISPLAY AFTER ACCOUNT SUCCESS
                // ==========================================

                if (registeredCleared || guestCleared > 0) {

                    // Remove only notifications that have been
                    // successfully cleared from the database.

                    const savedReferences = new Set(
                        savedOrders.map(order => order.reference)
                    );

                    customerNotifications =
                        customerNotifications.filter(item => {

                            if (item.source !== "database") {
                                return false;
                            }

                            if (
                                registeredCleared &&
                                !savedReferences.has(item.reference)
                            ) {
                                return false;
                            }

                            if (
                                savedReferences.has(item.reference) &&
                                guestCleared > 0
                            ) {
                                return false;
                            }

                            return true;
                        });

                    saveCustomerNotifications();
                    renderCustomerNotifications();

                } else {
                    throw new Error(
                        "No notifications could be cleared."
                    );
                }

                // ==========================================
                // 5. REPORT RESULT
                // ==========================================

                if (guestFailed > 0) {

                    alert(
                        "Your account notifications were cleared, " +
                        "but " + guestFailed +
                        " guest notification request(s) could not be cleared."
                    );

                }

            } catch (error) {

                console.error(
                    "Clear notifications failed:",
                    error
                );

                alert(
                    error.message ||
                    "Could not clear notifications. Please try again."
                );

            } finally {

                clearNotifications.disabled = false;

            }
        }
    );
}




    

/* =================================================
   15K. ORDER STATUS UPDATE CONTAINER
================================================= */

function createOrderNotificationContainer() {
    // Do not create a second order-updates panel.
    const existingContainer = document.getElementById(
        "orderNotificationContainer"
    );

    if (existingContainer) {
        existingContainer.remove();
    }

    return null;
}




    /* =================================================
       15L. DISPLAY ORDER STATUS UPDATES
    ================================================= */

    function displayOrderNotification(order, notification) {
        const list = document.getElementById(
            "orderNotificationList"
        );

        if (!list) return;

        const reference = String(
            notification.reference || order.reference || "unknown"
        );

        const safeId = reference.replace(
            /[^a-zA-Z0-9_-]/g,
            "-"
        );

        let card = document.getElementById(
            "notification-" + safeId
        );

        if (!card) {
            card = document.createElement("div");

            card.id = "notification-" + safeId;
            card.className = "order-notification-card";

            card.append(
                createOrderElement("p", "notification-reference"),
                createOrderElement("p", "notification-payment"),
                createOrderElement("p", "notification-status"),
                createOrderElement("small", "notification-updated")
            );

            list.appendChild(card);
        }

        card.querySelector(
            ".notification-reference"
        ).textContent = "Order reference: " + reference;

        card.querySelector(
            ".notification-payment"
        ).textContent =
            "Payment: " + (notification.payment_status || "Pending");

        card.querySelector(
            ".notification-status"
        ).textContent =
            "Delivery status: " + (notification.order_status || "Pending");

        card.querySelector(
            ".notification-updated"
        ).textContent =
            "Last updated: " + formatOrderDate(notification.updated_at);
    }


    /* =================================================
       15M. RENDER ONE COMPLETE ORDER
    ================================================= */

    function renderSingleOrder(order) {
        const card = createOrderElement(
            "article",
            "customer-order-card"
        );

        // Order header
        const header = createOrderElement(
            "div",
            "customer-order-header"
        );

        const referenceArea = createOrderElement(
            "div",
            "customer-order-reference"
        );

        referenceArea.append(
            createOrderElement("strong", "", "Order reference"),
            createOrderElement(
                "p",
                "",
                order.reference || "Unavailable"
            ),
            createOrderElement(
                "small",
                "",
                formatOrderDate(order.created_at)
            )
        );

        const statusArea = createOrderElement(
            "div",
            "customer-order-status"
        );

        const paymentStatus = createOrderElement(
            "div",
            "order-status-row"
        );

        paymentStatus.append(
            createOrderElement("span", "", "Payment"),
            createStatusBadge(order.payment_status)
        );

        const deliveryStatus = createOrderElement(
            "div",
            "order-status-row"
        );

        deliveryStatus.append(
            createOrderElement("span", "", "Delivery"),
            createStatusBadge(order.order_status)
        );

        statusArea.append(paymentStatus, deliveryStatus);
        header.append(referenceArea, statusArea);
        card.appendChild(header);


        // Customer details
        const customer = order.customer || {};

        const customerSection = createOrderElement(
            "div",
            "customer-order-details"
        );

        customerSection.append(
            createOrderElement("h4", "", "Customer details"),
            createOrderElement(
                "p",
                "",
                `Name: ${customer.name || "Not available"}`
            ),
            createOrderElement(
                "p",
                "",
                `Email: ${customer.email || "Not available"}`
            ),
            createOrderElement(
                "p",
                "",
                `Phone: ${customer.phone || "Not available"}`
            ),
            createOrderElement(
                "p",
                "",
                `Delivery address: ${order.delivery_address || "Not available"}`
            )
        );

        card.appendChild(customerSection);


        // Products ordered
        const productsSection = createOrderElement(
            "div",
            "customer-order-products"
        );

        productsSection.appendChild(
            createOrderElement("h4", "", "Products ordered")
        );

        const items = Array.isArray(order.items)
            ? order.items
            : [];

        if (items.length === 0) {
            productsSection.appendChild(
                createOrderElement(
                    "p",
                    "order-empty-items",
                    "No product details are available for this order."
                )
            );
        }

        items.forEach(item => {
            const productRow = createOrderElement(
                "div",
                "customer-order-product"
            );

            // Product image
            const image = document.createElement("img");

            image.className = "customer-order-product-image";
            image.alt = item.name || "Product image";
            image.loading = "lazy";

            const fallbackImage =
                "data:image/svg+xml;charset=UTF-8," +
                encodeURIComponent(
                    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="100%" height="100%" fill="#eeeeee"/><text x="50%" y="50%" text-anchor="middle" dominant-baseline="middle" fill="#777777" font-size="12">No image</text></svg>'
                );

            image.onerror = function () {
                image.onerror = null;
                image.src = fallbackImage;
            };

            image.src = item.image_url || fallbackImage;


            // Product information
            const information = createOrderElement(
                "div",
                "customer-order-product-info"
            );

            const unitPrice = Number(item.unitPrice) || 0;
            const lineTotal = Number(item.lineTotal) || 0;

            const originalPrice =
                Number(item.originalUnitPrice) || unitPrice;

            const discount =
                Number(item.discountPercentage) || 0;

            information.append(
                createOrderElement(
                    "h5",
                    "",
                    item.name || "Unnamed product"
                ),
                createOrderElement(
                    "p",
                    "",
                    `Quantity: ${Number(item.quantity) || 0}`
                )
            );

            if (
                discount > 0 &&
                originalPrice > unitPrice
            ) {
                information.append(
                    createOrderElement(
                        "p",
                        "order-original-price",
                        `Original price: ${formatMoney(originalPrice)}`
                    ),
                    createOrderElement(
                        "p",
                        "order-discount",
                        `${discount}% Flash Sale discount`
                    )
                );
            }

            information.appendChild(
                createOrderElement(
                    "p",
                    "order-unit-price",
                    `Unit price: ${formatMoney(unitPrice)}`
                )
            );

            const lineTotalElement = createOrderElement(
                "strong",
                "customer-order-line-total",
                formatMoney(lineTotal)
            );

            productRow.append(
                image,
                information,
                lineTotalElement
            );

            productsSection.appendChild(productRow);
        });

        card.appendChild(productsSection);


        // Payment summary
        const summary = createOrderElement(
            "div",
            "customer-order-summary"
        );

        summary.appendChild(
            createOrderElement("h4", "", "Payment summary")
        );

        const subtotal = Number(order.subtotal) || 0;
        const serviceCharge = Number(order.service_charge) || 0;
        const total = Number(order.total_amount) || 0;

        function addSummaryRow(label, amount, isTotal = false) {
            const row = createOrderElement(
                "div",
                isTotal
                    ? "customer-order-summary-row order-grand-total"
                    : "customer-order-summary-row"
            );

            row.append(
                createOrderElement("span", "", label),
                createOrderElement(
                    "strong",
                    "",
                    formatMoney(amount)
                )
            );

            summary.appendChild(row);
        }

        addSummaryRow("Subtotal", subtotal);
        addSummaryRow("Service charge", serviceCharge);
        addSummaryRow("Total amount", total, true);

        card.appendChild(summary);

        return card;
    }


    /* =================================================
       15N. RENDER ALL CUSTOMER ORDERS
    ================================================= */

    function renderCustomerOrders(orders) {
        if (!myOrdersList) {
            console.warn("myOrdersList was not found.");
            return;
        }

        myOrdersList.replaceChildren();

        if (!orders || orders.length === 0) {
            if (ordersMessage) {
                ordersMessage.hidden = false;
                ordersMessage.textContent =
                    "Your orders will appear here after checkout.";
            }

            return;
        }

        if (ordersMessage) {
            ordersMessage.hidden = true;
        }

        orders.forEach(order => {
            myOrdersList.appendChild(
                renderSingleOrder(order)
            );
        });
    }


    /* =================================================
       15O. OPEN AND CLOSE MY ORDERS POPUP
    ================================================= */

    function openMyOrdersPopup() {
        if (!myOrdersSectionElement) return;

        myOrdersSectionElement.hidden = false;

        document.body.classList.add("orders-popup-open");

        if (ordersMessage) {
            ordersMessage.hidden = false;
            ordersMessage.textContent = "Loading your orders...";
        }

        if (profileMenu) {
            profileMenu.hidden = true;
        }

        checkOrderNotifications();
    }

    function closeMyOrdersPopup() {
        if (!myOrdersSectionElement) return;

        myOrdersSectionElement.hidden = true;

        document.body.classList.remove("orders-popup-open");
    }

    if (myOrdersMenuLink && myOrdersSectionElement) {
        myOrdersMenuLink.addEventListener(
            "click",
            function (event) {
                event.preventDefault();
                openMyOrdersPopup();
            }
        );
    }

    if (closeOrdersBtn) {
        closeOrdersBtn.addEventListener(
            "click",
            closeMyOrdersPopup
        );
    }

    if (myOrdersSectionElement) {
        myOrdersSectionElement.addEventListener(
            "click",
            function (event) {
                if (event.target === myOrdersSectionElement) {
                    closeMyOrdersPopup();
                }
            }
        );
    }

    document.addEventListener("keydown", function (event) {
        if (
            event.key === "Escape" &&
            myOrdersSectionElement &&
            !myOrdersSectionElement.hidden
        ) {
            closeMyOrdersPopup();
        }
    });


    
/* =================================================
   15P. CHECK AND RETRIEVE COMPLETE ORDERS
================================================= */


async function checkOrderNotifications() {

    if (!supabaseClient || notificationCheckInProgress) {
        return;
    }

    notificationCheckInProgress = true;

    if (refreshOrdersBtn) {
        refreshOrdersBtn.disabled = true;
        refreshOrdersBtn.setAttribute("aria-busy", "true");
    }

    const retrievedOrders = [];
    const orderReferences = new Set();

    // Collect every database notification before merging.
    const allDatabaseNotifications = [];

    try {

        // ==========================================
// 1. RETRIEVE REGISTERED CUSTOMER ORDERS
// ==========================================

   const {
      data: { session },
      error: sessionError
   } = await supabaseClient.auth.getSession();
       
       console.log("MY ORDERS SESSION CHECK:", {
          hasSession: Boolean(session),
          userId: session?.user?.id || null,
          error: sessionError?.message || null
       });

const {
    data: accountData,
    error: accountError
} = await supabaseClient.functions.invoke(
    "get-my-orders"
);

console.log("REGISTERED ACCOUNT RESPONSE:", accountData);

if (accountError) {

    console.warn(
        "Account orders retrieval:",
        accountError.message
    );

} else if (accountData?.success === true) {

    console.log(
        "REGISTERED NOTIFICATIONS:",
        accountData.notifications
    );

    // Collect registered-customer notifications.
    if (Array.isArray(accountData.notifications)) {
        allDatabaseNotifications.push(
            ...accountData.notifications
        );
    }

    // Load registered-customer orders.
    if (Array.isArray(accountData.orders)) {

        accountData.orders.forEach(order => {

            if (!order.reference) return;

            retrievedOrders.push(order);

            orderReferences.add(order.reference);
        });
    }
}

        
// ==========================================
// 2. RETRIEVE GUEST CUSTOMER ORDERS
// ==========================================

const savedOrders = getSavedOrderNotifications();

for (const savedOrder of savedOrders) {

    try {

        const {
            data,
            error
        } = await supabaseClient.functions.invoke(
            "get-order-notifications",
            {
                body: {
                    reference: savedOrder.reference,
                    notification_token: savedOrder.token
                }
            }
        );

        // Handle rejected guest verification.
        if (error) {

            console.warn(
                "Guest order retrieval failed:",
                savedOrder.reference,
                error.message
            );

            const status = error.context?.status;

            if (status === 403 || status === 400 || status === 404) {

                if (savedOrder.storageKey) {

                    localStorage.removeItem(
                        savedOrder.storageKey
                    );

                    console.info(
                        "Removed invalid guest-order reference:",
                        savedOrder.reference
                    );
                }
            }

            continue;
        }

        // Validate the returned response.
        if (
            !data ||
            data.success !== true ||
            !data.order
        ) {

            console.warn(
                "Guest order response was invalid:",
                savedOrder.reference
            );

            continue;
        }

        // Collect guest-order notifications.
        if (Array.isArray(data.notifications)) {

            allDatabaseNotifications.push(
                ...data.notifications
            );
        }

        const order = data.order;

        const notification = data.notification;

        // Display the latest payment and delivery status.
        if (notification) {

            displayOrderNotification(
                order,
                notification
            );
        }

        // Add the guest order without duplicates.
        if (
            order.reference &&
            !orderReferences.has(order.reference)
        ) {

            retrievedOrders.push(order);

            orderReferences.add(order.reference);
        }

    } catch (error) {

        console.error(
            "Could not retrieve guest order:",
            savedOrder.reference,
            error
        );
    }
}


        // ==========================================
        // 3. MERGE ALL DATABASE NOTIFICATIONS ONCE
        // ==========================================

        mergeDatabaseNotifications(
            allDatabaseNotifications
        );

        // ==========================================
        // 4. SORT ORDERS BY DATE
        // ==========================================

        retrievedOrders.sort((a, b) =>
            new Date(b.created_at || 0) -
            new Date(a.created_at || 0)
        );

        // ==========================================
        // 5. DISPLAY CUSTOMER ORDERS
        // ==========================================

        renderCustomerOrders(retrievedOrders);

        const list = document.getElementById(
            "orderNotificationList"
        );

        if (list && list.children.length === 0) {
            list.textContent = "No order updates yet.";
        }

        if (
            retrievedOrders.length === 0 &&
            ordersMessage
        ) {

            ordersMessage.hidden = false;

            ordersMessage.textContent =
                "No orders were found for this account or browser.";
        }

    } catch (error) {

        console.error(
            "My Orders refresh failed:",
            error
        );

        if (ordersMessage) {

            ordersMessage.hidden = false;

            ordersMessage.textContent =
                "We could not retrieve your orders. Please refresh and try again.";
        }

    } finally {

        notificationCheckInProgress = false;

        if (refreshOrdersBtn) {

            refreshOrdersBtn.disabled = false;

            refreshOrdersBtn.removeAttribute("aria-busy");
        }
    }
}





    /* =================================================
       15Q. REFRESH ORDERS BUTTON
    ================================================= */

    if (refreshOrdersBtn) {
        refreshOrdersBtn.addEventListener(
            "click",
            function () {
                checkOrderNotifications();
            }
        );
    }


    /* =================================================
       15R. INITIALIZE NOTIFICATIONS AND ORDER UPDATES
    ================================================= */

    renderCustomerNotifications();

    if (myOrdersSectionElement) {
        createOrderNotificationContainer();
    }

    // Initial check when the website loads.
    checkOrderNotifications();


    /* =================================================
       15S. AUTOMATIC ORDER REFRESH
       Only ONE interval is created.
    ================================================= */

    window.setInterval(function () {
        if (!document.hidden) {
            checkOrderNotifications();
        }
    }, 15000);


    /* =================================================
       16. INITIALIZATION COMPLETE
    ================================================= */

    console.log(
        "SWEET's KITCHEN & COLLECTIONS website initialized successfully."
    );
}


/* =====================================================
   17. START WEBSITE AFTER HTML IS READY
===================================================== */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeSweetWebsite,
        { once: true }
    );

} else {

    initializeSweetWebsite();
}


/* =========================================
   CLARITA'S COLLECTION - 5 SECOND WELCOME POPUP
========================================= */

document.addEventListener("DOMContentLoaded", function () {

    const welcomePopupOverlay = document.getElementById("welcomePopupOverlay");
    const welcomePopupClose = document.getElementById("welcomePopupClose");
    const welcomePopupShop = document.getElementById("welcomePopupShop");

    if (!welcomePopupOverlay || !welcomePopupClose || !welcomePopupShop) {
        console.warn("Welcome popup elements could not be found.");
        return;
    }

    // Display the popup after 5 seconds.
    const welcomePopupTimer = setTimeout(function () {
        welcomePopupOverlay.hidden = false;
        document.body.style.overflow = "hidden";
    }, 5000);

    // Close the popup.
    function closeWelcomePopup() {
        clearTimeout(welcomePopupTimer);
        welcomePopupOverlay.hidden = true;
        document.body.style.overflow = "";
    }

    // Close button.
    welcomePopupClose.addEventListener("click", closeWelcomePopup);

    // Close when the customer clicks Start Shopping.
    welcomePopupShop.addEventListener("click", closeWelcomePopup);

    // Close when the customer clicks outside the popup card.
    welcomePopupOverlay.addEventListener("click", function (event) {
        if (event.target === welcomePopupOverlay) {
            closeWelcomePopup();
        }
    });

    // Close when the customer presses Escape.
    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape" && !welcomePopupOverlay.hidden) {
            closeWelcomePopup();
        }
    });

});
