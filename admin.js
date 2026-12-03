
"use strict";

(() => {

/* =========================================================
   SWEET's KITCHEN & COLLECTIONS
   COMPLETE ADMIN DASHBOARD

   Supabase:
   - Authentication
   - Products
   - Product option groups
   - Product variations
   - Categories
   - Orders
   - Flash sales
   - Storefront visibility
   - Customer management

   Product image uploads:
   Supabase Storage: product-images
========================================================= */


/* =========================================================
   1. SUPABASE CONNECTION
========================================================= */

const SUPABASE_URL =
    "https://vbrlprrbtumonmroybdv.supabase.co";

const SUPABASE_PUBLIC_KEY =
    "sb_publishable_jOGj9C6m_fFryLL8yrcQmw_5wyZoidy";

if (!window.supabase) {
    throw new Error(
        "Supabase library failed to load. Check your internet connection."
    );
}

const supabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLIC_KEY
);



/* =========================================================
   2. GLOBAL VARIABLES
========================================================= */

let currentAdmin = null;

let allProducts = [];
let allOrders = [];
let allFlashSales = [];
let allCategories = [];
let storeCustomers = [];

let editingCategoryId = null;
let editingProductId = null;

let dashboardLoading = false;
let storefrontProductsHidden = false;
let storefrontControlSaving = false;
let customersLoading = false;

let productOptionGroups = [];
let productVariations = [];

let currentProductPreviewURL = null;

/* Currency formatting */

const CURRENCY = new Intl.NumberFormat("en-GH", {
    style: "currency",
    currency: "GHS",
    minimumFractionDigits: 2
});



/* =========================================================
   3. DOM ELEMENTS
========================================================= */

const $ = id => document.getElementById(id);


/* =========================================================
   ADMIN LOGIN AND DASHBOARD
========================================================= */

const loginPanel = $("loginPanel");
const dashboard = $("dashboard");

const adminLoginForm = $("adminLoginForm");
const adminEmail = $("adminEmail");
const adminPassword = $("adminPassword");
const loginButton = $("loginButton");
const loginMessage = $("loginMessage");

const adminName = $("adminName");
const adminEmailDisplay = $("adminEmailDisplay");
const logoutButton = $("logoutButton");

const pageTitle = $("pageTitle");
const refreshDashboardButton = $("refreshDashboardButton");
const globalMessage = $("globalMessage");


/* =========================================================
   MOBILE NAVIGATION
========================================================= */

const mobileMenuButton = $("mobileMenuButton");
const sidebar = $("sidebar");
const sidebarOverlay = $("sidebarOverlay");


/* =========================================================
   DASHBOARD STATISTICS
========================================================= */

const todayDate = $("todayDate");
const totalSales = $("totalSales");
const totalOrders = $("totalOrders");
const pendingOrders = $("pendingOrders");
const totalProducts = $("totalProducts");
const navPendingCount = $("navPendingCount");
const recentOrdersBody = $("recentOrdersBody");


/* =========================================================
   ORDERS
========================================================= */

const ordersTableBody = $("ordersTableBody");
const ordersMessage = $("ordersMessage");
const searchOrders = $("searchOrders");
const orderStatusFilter = $("orderStatusFilter");
const refreshOrdersButton = $("refreshOrdersButton");


/* =========================================================
   ORDER RECEIPTS
========================================================= */

const receiptTotalOrders = $("receiptTotalOrders");
const receiptPaidOrders = $("receiptPaidOrders");
const receiptUnpaidOrders = $("receiptUnpaidOrders");

const searchReceipts = $("searchReceipts");
const receiptPaymentFilter = $("receiptPaymentFilter");

const receiptsMessage = $("receiptsMessage");
const receiptsTableBody = $("receiptsTableBody");

const refreshReceiptsButton = $("refreshReceiptsButton");


/* =========================================================
   PRODUCTS
========================================================= */

const productsTableBody = $("productsTableBody");
const productsMessage = $("productsMessage");
const searchProducts = $("searchProducts");
const productCategoryFilter = $("productCategoryFilter");
const addProductButton = $("addProductButton");


/* =========================================================
   STOREFRONT VISIBILITY
========================================================= */

const storefrontVisibilityToggle = $("storefrontVisibilityToggle");
const storefrontControlStatus = $("storefrontControlStatus");
const storefrontControlDescription = $("storefrontControlDescription");
const storefrontControlMessage = $("storefrontControlMessage");


/* =========================================================
   CATEGORIES
========================================================= */

const categoriesTableBody = $("categoriesTableBody");
const categoriesMessage = $("categoriesMessage");
const addCategoryButton = $("addCategoryButton");

const categoryModal = $("categoryModal");
const categoryForm = $("categoryForm");
const categoryId = $("categoryId");
const categoryName = $("categoryName");
const categoryActive = $("categoryActive");
const categoryModalTitle = $("categoryModalTitle");
const categoryFormMessage = $("categoryFormMessage");
const saveCategoryButton = $("saveCategoryButton");


/* =========================================================
   PRODUCT MODAL
========================================================= */

const productModal = $("productModal");
const productForm = $("productForm");
const productModalTitle = $("productModalTitle");

const productId = $("productId");
const productName = $("productName");
const productDescription = $("productDescription");
const productCategory = $("productCategory");
const productPrice = $("productPrice");
const productStock = $("productStock");

const productImage = $("productImage");
const productImageFile = $("productImageFile");
const productImagePreview = $("productImagePreview");
const productMediaPreview = $("productMediaPreview");

let currentProductMediaPreviewURLs = [];

const productActive = $("productActive");
const productNewArrival = $("productNewArrival");
const productFormMessage = $("productFormMessage");
const saveProductButton = $("saveProductButton");


/* =========================================================
   PRODUCT VARIATIONS
========================================================= */

const productHasVariations = $("productHasVariations");
const productVariationSettings = $("productVariationSettings");
const addVariationOptionButton = $("addVariationOptionButton");
const variationOptionsContainer = $("variationOptionsContainer");
const generateVariationsButton = $("generateVariationsButton");
const variationGenerationMessage = $("variationGenerationMessage");
const variationInventorySection = $("variationInventorySection");
const productVariationsTableBody = $("productVariationsTableBody");


/* =========================================================
   FLASH SALES
========================================================= */

const addFlashSaleButton = $("addFlashSaleButton");
const flashSaleModal = $("flashSaleModal");
const flashSaleForm = $("flashSaleForm");

const saleProduct = $("saleProduct");
const saleDiscount = $("saleDiscount");
const saleStart = $("saleStart");
const saleEnd = $("saleEnd");

const saveFlashSaleButton = $("saveFlashSaleButton");
const salesMessage = $("salesMessage");
const flashSalesTableBody = $("flashSalesTableBody");


/* =========================================================
   4. GENERAL HELPERS
========================================================= */


/* =========================================================
   CURRENCY FORMATTING
========================================================= */

function formatMoney(amount) {
    return CURRENCY.format(Number(amount) || 0);
}


/* =========================================================
   DATE FORMATTING
========================================================= */

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return new Intl.DateTimeFormat("en-GH", {
        timeZone: "Africa/Accra",
        dateStyle: "medium",
        timeStyle: "short"
    }).format(date);
}


function todayInGhana() {
    return new Intl.DateTimeFormat("en-GH", {
        timeZone: "Africa/Accra",
        dateStyle: "full"
    }).format(new Date());
}


/* =========================================================
   MESSAGE HELPERS
========================================================= */

function showMessage(element, message, type = "info") {
    if (!element) return;

    element.textContent = message;
    element.className = `message show ${type}`;
}


function hideMessage(element) {
    if (!element) return;

    element.textContent = "";
    element.className = "message";
}


function showTableMessage(element, message) {
    if (!element) return;

    element.textContent = message;
    element.classList.add("show");
}


function hideTableMessage(element) {
    if (!element) return;

    element.textContent = "";
    element.classList.remove("show");
}


function showGlobalMessage(message) {
    if (!globalMessage) return;

    globalMessage.textContent = message;
    globalMessage.classList.add("show");
}


function clearGlobalMessage() {
    if (!globalMessage) return;

    globalMessage.textContent = "";
    globalMessage.classList.remove("show");
}


/* =========================================================
   BUTTON LOADING STATE
========================================================= */

function setButtonLoading(
    button,
    loading,
    loadingText = "Please wait..."
) {
    if (!button) return;

    if (loading) {

        if (!button.dataset.originalText) {
            button.dataset.originalText = button.textContent;
        }

        button.textContent = loadingText;
        button.disabled = true;

    } else {

        button.textContent =
            button.dataset.originalText || button.textContent;

        delete button.dataset.originalText;

        button.disabled = false;
    }
}


/* =========================================================
   TABLE CELL CREATION
========================================================= */

function createCell(text, className = "") {
    const cell = document.createElement("td");

    cell.textContent = text ?? "";

    if (className) {
        cell.className = className;
    }

    return cell;
}


/* =========================================================
   STATUS BADGE CREATION
========================================================= */

function createStatusBadge(status) {
    const badge = document.createElement("span");

    const safeStatus = String(status || "unknown")
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, "");

    badge.className = `status-badge ${safeStatus}`;

    badge.textContent = String(status || "unknown")
        .replaceAll("_", " ");

    return badge;
}


/* =========================================================
   EMPTY TABLE ROW
========================================================= */

function showEmptyRow(tbody, message, columns) {
    if (!tbody) return;

    tbody.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = columns;
    cell.className = "empty-cell";
    cell.textContent = message;

    row.appendChild(cell);
    tbody.appendChild(row);
}


/* =========================================================
   ACTION BUTTON CREATION
========================================================= */

function createActionButton(
    text,
    action,
    id,
    className = "secondary-button"
) {
    const button = document.createElement("button");

    button.type = "button";
    button.textContent = text;
    button.className = `small-button ${className}`;

    button.dataset.action = action;
    button.dataset.id = id;

    return button;
}


/* =========================================================
   PRODUCT IMAGE PREVIEW CLEANUP
========================================================= */

function revokeProductPreviewURL() {

    if (currentProductPreviewURL) {

        URL.revokeObjectURL(currentProductPreviewURL);

        currentProductPreviewURL = null;
    }
}


/* =========================================================
   5. MODAL FUNCTIONS
========================================================= */


/* =========================================================
   OPEN MODAL
========================================================= */

function openModal(modal) {
    if (!modal) return;

    modal.hidden = false;

    document.body.style.overflow = "hidden";
}


/* =========================================================
   CLOSE MODAL
========================================================= */

function closeModal(modal) {
    if (!modal) return;

    modal.hidden = true;

    document.body.style.overflow = "";
}


/* =========================================================
   CLOSE BUTTONS
========================================================= */

document.querySelectorAll("[data-close-modal]").forEach(button => {

    button.addEventListener("click", () => {

        closeModal(
            $(button.dataset.closeModal)
        );

    });

});


/* =========================================================
   CLOSE MODAL WHEN BACKDROP IS CLICKED
========================================================= */

document.querySelectorAll(".modal-backdrop").forEach(modal => {

    modal.addEventListener("click", event => {

        if (event.target === modal) {

            closeModal(modal);

        }

    });

});


/* =========================================================
   CLOSE MODALS WITH ESCAPE KEY
========================================================= */

document.addEventListener("keydown", event => {

    if (event.key !== "Escape") return;

    document.querySelectorAll(".modal-backdrop").forEach(closeModal);

    closeAdminOrderModal();

});



/* =========================================================
   6. LOGIN AND ADMIN VERIFICATION
========================================================= */

function showLogin() {
    if (dashboard) dashboard.hidden = true;
    if (loginPanel) loginPanel.hidden = false;

    currentAdmin = null;
}

function showDashboard(user) {
    currentAdmin = user;

    if (loginPanel) loginPanel.hidden = true;
    if (dashboard) dashboard.hidden = false;

    if (adminName) {
        adminName.textContent =
            user.user_metadata?.full_name ||
            user.user_metadata?.name ||
            "Administrator";
    }

    if (adminEmailDisplay) {
        adminEmailDisplay.textContent = user.email || "";
    }

    const avatar = document.querySelector(".admin-avatar");

    if (avatar) {
        avatar.textContent =
            adminName?.textContent?.trim()?.charAt(0)?.toUpperCase() || "A";
    }

    if (todayDate) {
        todayDate.textContent = todayInGhana();
    }

    navigateToSection("overview");
    loadDashboardData();
    loadPaystackSettings();
    loadMomoSettings();
}

async function verifyAdministrator(user) {
    const { data, error } = await supabase
        .from("store_admins")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (error) {
        throw new Error(
            "Administrator verification failed: " + error.message
        );
    }

    if (!data) {
        throw new Error(
            "This account is not registered as a store administrator."
        );
    }

    return true;
}

adminLoginForm?.addEventListener("submit", async event => {
    event.preventDefault();

    hideMessage(loginMessage);

    const email = adminEmail?.value.trim();
    const password = adminPassword?.value;

    if (!email || !password) {
        showMessage(
            loginMessage,
            "Please enter your email and password.",
            "error"
        );
        return;
    }

    setButtonLoading(loginButton, true, "Signing in...");

    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

        if (!data.user) {
            throw new Error("Unable to retrieve your account.");
        }

        await verifyAdministrator(data.user);

        showDashboard(data.user);

    } catch (error) {
        console.error("ADMIN LOGIN ERROR:", error);

        await supabase.auth.signOut();

        showMessage(
            loginMessage,
            error.message || "Login failed. Please try again.",
            "error"
        );

    } finally {
        setButtonLoading(loginButton, false);
    }
});

async function restoreAdminSession() {
    try {
        const { data, error } = await supabase.auth.getSession();

        if (error) throw error;

        const user = data.session?.user;

        if (!user) {
            showLogin();
            return;
        }

        await verifyAdministrator(user);
        showDashboard(user);

    } catch (error) {
        console.error("SESSION RESTORATION ERROR:", error);

        await supabase.auth.signOut();
        showLogin();
    }
}

logoutButton?.addEventListener("click", async () => {
    if (!window.confirm("Are you sure you want to sign out?")) return;

    const { error } = await supabase.auth.signOut();

    if (error) {
        showGlobalMessage(error.message);
        return;
    }

    closeSidebar();
    showLogin();

    if (adminPassword) adminPassword.value = "";
});




/* =========================================================
   7. STOREFRONT VISIBILITY CONTROL
========================================================= */

function renderStorefrontControl() {
    if (!storefrontVisibilityToggle) return;

    storefrontVisibilityToggle.checked = storefrontProductsHidden;

    if (storefrontProductsHidden) {
        if (storefrontControlStatus) {
            storefrontControlStatus.textContent = "PRODUCTS HIDDEN";
        }

        if (storefrontControlDescription) {
            storefrontControlDescription.textContent =
                "Customers cannot currently see storefront products.";
        }
    } else {
        if (storefrontControlStatus) {
            storefrontControlStatus.textContent = "STORE ACTIVE";
        }

        if (storefrontControlDescription) {
            storefrontControlDescription.textContent =
                "Your active products are visible to customers.";
        }
    }
}

async function loadStorefrontControl() {
    if (!storefrontVisibilityToggle) return;

    storefrontVisibilityToggle.disabled = true;

    try {
        const { data, error } = await supabase
            .from("storefront_settings")
            .select("products_hidden")
            .eq("id", "main")
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            throw new Error(
                "The storefront settings record was not found."
            );
        }

        storefrontProductsHidden = data.products_hidden === true;

        renderStorefrontControl();

        hideMessage(storefrontControlMessage);

    } catch (error) {
        console.error("STOREFRONT CONTROL ERROR:", error);

        showMessage(
            storefrontControlMessage,
            error.message || "Unable to load storefront settings.",
            "error"
        );

        if (storefrontControlStatus) {
            storefrontControlStatus.textContent = "STATUS UNAVAILABLE";
        }

    } finally {
        storefrontVisibilityToggle.disabled = false;
    }
}

async function updateStorefrontControl() {
    if (storefrontControlSaving || !storefrontVisibilityToggle) return;

    const previousStatus = storefrontProductsHidden;
    const newStatus = storefrontVisibilityToggle.checked;

    if (newStatus === previousStatus) return;

    const confirmed = window.confirm(
        newStatus
            ? "Hide ALL products from customers? Products will remain saved in the admin dashboard."
            : "Make your active products visible to customers again?"
    );

    if (!confirmed) {
        storefrontVisibilityToggle.checked = previousStatus;
        return;
    }

    storefrontControlSaving = true;
    storefrontVisibilityToggle.disabled = true;

    try {
        const { data, error } = await supabase
            .from("storefront_settings")
            .update({
                products_hidden: newStatus,
                updated_at: new Date().toISOString()
            })
            .eq("id", "main")
            .select("products_hidden")
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            throw new Error(
                "The setting was not updated. Check administrator permissions."
            );
        }

        storefrontProductsHidden = data.products_hidden === true;

        renderStorefrontControl();

        showMessage(
            storefrontControlMessage,
            storefrontProductsHidden
                ? "All storefront products have been hidden successfully."
                : "Storefront product visibility has been restored.",
            "success"
        );

    } catch (error) {
        storefrontProductsHidden = previousStatus;
        renderStorefrontControl();

        showMessage(
            storefrontControlMessage,
            error.message || "Unable to update storefront visibility.",
            "error"
        );

    } finally {
        storefrontControlSaving = false;
        storefrontVisibilityToggle.disabled = false;
    }
}

storefrontVisibilityToggle?.addEventListener(
    "change",
    updateStorefrontControl
);




/* =========================================================
   8. NAVIGATION AND MOBILE SIDEBAR
========================================================= */

const sectionTitles = {
    overview: "Dashboard Overview",
    orders: "Order Management",
    receipts: "Print Receipts",
    products: "Product Management",
    categories: "Category Management",
    "flash-sales": "Flash Sales",
    customers: "Customer Management"
};

async function navigateToSection(sectionName) {
    const target = $(`section-${sectionName}`);

    if (!target) {
        console.warn("Dashboard section not found:", sectionName);
        return;
    }

    document.querySelectorAll(".dashboard-section").forEach(section => {
        section.classList.remove("active-section");
    });

    target.classList.add("active-section");

    document.querySelectorAll("[data-section]").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.section === sectionName
        );
    });

    if (pageTitle) {
        pageTitle.textContent =
            sectionTitles[sectionName] || "Dashboard";
    }

    closeSidebar();

    if (sectionName === "customers") {
        await loadCustomers();
    }
}

document.querySelectorAll("[data-section]").forEach(button => {
    button.addEventListener("click", () => {
        navigateToSection(button.dataset.section);
    });
});

function openSidebar() {
    sidebar?.classList.add("open");
    sidebarOverlay?.classList.add("show");
}

function closeSidebar() {
    sidebar?.classList.remove("open");
    sidebarOverlay?.classList.remove("show");
}

mobileMenuButton?.addEventListener("click", () => {
    if (sidebar?.classList.contains("open")) {
        closeSidebar();
    } else {
        openSidebar();
    }
});

sidebarOverlay?.addEventListener("click", closeSidebar);




/* =========================================================
   9. DASHBOARD DATA AND STATISTICS
========================================================= */

async function loadDashboardData() {
    if (dashboardLoading || !currentAdmin) return;

    dashboardLoading = true;
    clearGlobalMessage();

    try {
        const results = await Promise.allSettled([
            loadCategories(),
            loadProducts(),
            loadOrders(),
            loadFlashSales(),
            loadStorefrontControl()
        ]);

        const failed = results.filter(
            result => result.status === "rejected"
        );

        updateDashboardStatistics();

        if (failed.length) {
            const messages = failed.map(
                result => result.reason?.message || "Unknown error"
            );

            showGlobalMessage(
                "Some dashboard information could not be loaded: " +
                messages.join(" | ")
            );
        }

    } catch (error) {
        console.error("DASHBOARD LOADING ERROR:", error);

        showGlobalMessage(
            "Dashboard loading failed: " + error.message
        );

    } finally {
        dashboardLoading = false;
    }
}

function updateDashboardStatistics() {
    const paidOrders = allOrders.filter(order =>
        String(order.payment_status || "").toLowerCase() === "paid"
    );

    const sales = paidOrders.reduce(
        (sum, order) => sum + Number(order.total_amount || 0),
        0
    );

    const pendingCount = allOrders.filter(order =>
        String(order.order_status || "").toLowerCase() === "pending"
    ).length;

    const activeProducts = allProducts.filter(
        product => product.is_active === true
    ).length;

    if (totalSales) totalSales.textContent = formatMoney(sales);
    if (totalOrders) totalOrders.textContent = allOrders.length;
    if (pendingOrders) pendingOrders.textContent = pendingCount;
    if (totalProducts) totalProducts.textContent = activeProducts;
    if (navPendingCount) navPendingCount.textContent = pendingCount;

    renderRecentOrders();
}




/* =========================================================
   10. CATEGORY MANAGEMENT
========================================================= */

async function loadCategories() {
    hideTableMessage(categoriesMessage);

    const { data, error } = await supabase
        .from("store_categories")
        .select("id, name, is_active, created_at")
        .order("name", { ascending: true });

    if (error) throw error;

    allCategories = data || [];

    renderCategories();
    updateProductCategoryOptions();
    updateCategoryFilter();
}

function renderCategories() {
    if (!categoriesTableBody) return;

    categoriesTableBody.replaceChildren();

    if (!allCategories.length) {
        showEmptyRow(
            categoriesTableBody,
            "No categories have been created yet.",
            4
        );
        return;
    }

    allCategories.forEach(category => {
        const row = document.createElement("tr");

        row.appendChild(createCell(category.name));
        row.appendChild(createCell(formatDate(category.created_at)));

        const statusCell = document.createElement("td");

        statusCell.appendChild(
            createStatusBadge(
                category.is_active ? "active" : "inactive"
            )
        );

        row.appendChild(statusCell);

        const actionCell = document.createElement("td");
        const group = document.createElement("div");

        group.className = "button-group";

        group.append(
            createActionButton("Edit", "edit-category", category.id),
            createActionButton(
                category.is_active ? "Deactivate" : "Activate",
                "toggle-category",
                category.id
            ),
            createActionButton(
                "Delete",
                "delete-category",
                category.id,
                "danger-button"
            )
        );

        actionCell.appendChild(group);
        row.appendChild(actionCell);

        categoriesTableBody.appendChild(row);
    });
}

function updateProductCategoryOptions() {
    if (!productCategory) return;

    const selected = productCategory.value;

    productCategory.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a category";

    productCategory.appendChild(placeholder);

    allCategories
        .filter(category => category.is_active)
        .forEach(category => {
            const option = document.createElement("option");

            option.value = category.name;
            option.textContent = category.name;

            productCategory.appendChild(option);
        });

    if (
        [...productCategory.options].some(
            option => option.value === selected
        )
    ) {
        productCategory.value = selected;
    }
}

function openNewCategoryModal() {
    editingCategoryId = null;

    categoryForm?.reset();

    if (categoryId) categoryId.value = "";
    if (categoryActive) categoryActive.checked = true;

    if (categoryModalTitle) {
        categoryModalTitle.textContent = "Add New Category";
    }

    if (saveCategoryButton) {
        saveCategoryButton.textContent = "Save Category";
    }

    hideMessage(categoryFormMessage);
    openModal(categoryModal);
}

addCategoryButton?.addEventListener(
    "click",
    openNewCategoryModal
);

function openEditCategoryModal(id) {
    const category = allCategories.find(item => item.id === id);

    if (!category) return;

    editingCategoryId = category.id;

    if (categoryId) categoryId.value = category.id;
    if (categoryName) categoryName.value = category.name;
    if (categoryActive) categoryActive.checked = category.is_active === true;

    if (categoryModalTitle) {
        categoryModalTitle.textContent = "Edit Category";
    }

    if (saveCategoryButton) {
        saveCategoryButton.textContent = "Update Category";
    }

    hideMessage(categoryFormMessage);
    openModal(categoryModal);
}

categoryForm?.addEventListener("submit", async event => {
    event.preventDefault();

    hideMessage(categoryFormMessage);

    const name = categoryName?.value.trim() || "";

    if (!name) {
        showMessage(
            categoryFormMessage,
            "Please enter a category name.",
            "error"
        );
        return;
    }

    const duplicate = allCategories.some(category =>
        category.name.toLowerCase() === name.toLowerCase() &&
        category.id !== editingCategoryId
    );

    if (duplicate) {
        showMessage(
            categoryFormMessage,
            "This category already exists.",
            "error"
        );
        return;
    }

    const categoryData = {
        name,
        is_active: categoryActive?.checked === true
    };

    setButtonLoading(saveCategoryButton, true, "Saving...");

    try {
        let result;

        if (editingCategoryId) {
            result = await supabase
                .from("store_categories")
                .update(categoryData)
                .eq("id", editingCategoryId);
        } else {
            result = await supabase
                .from("store_categories")
                .insert(categoryData);
        }

        if (result.error) throw result.error;

        const wasEditing = Boolean(editingCategoryId);

        editingCategoryId = null;

        closeModal(categoryModal);
        await loadCategories();

        showGlobalMessage(
            wasEditing
                ? "Category updated successfully."
                : "Category added successfully."
        );

    } catch (error) {
        showMessage(
            categoryFormMessage,
            error.message || "Unable to save category.",
            "error"
        );

    } finally {
        setButtonLoading(saveCategoryButton, false);
    }
});

async function toggleCategory(id) {
    const category = allCategories.find(item => item.id === id);

    if (!category) return;

    const { error } = await supabase
        .from("store_categories")
        .update({ is_active: !category.is_active })
        .eq("id", id);

    if (error) {
        showGlobalMessage(error.message);
        return;
    }

    await loadCategories();

    showGlobalMessage("Category status updated successfully.");
}

async function deleteCategory(id) {
    const category = allCategories.find(item => item.id === id);

    if (!category) return;

    const inUse = allProducts.some(product =>
        String(product.category || "").toLowerCase() ===
        category.name.toLowerCase()
    );

    if (inUse) {
        showGlobalMessage(
            "This category is assigned to existing products. Deactivate it instead, or change those products first."
        );
        return;
    }

    if (!window.confirm(
        `Permanently delete the category "${category.name}"?`
    )) return;

    const { error } = await supabase
        .from("store_categories")
        .delete()
        .eq("id", id);

    if (error) {
        showGlobalMessage(error.message);
        return;
    }

    await loadCategories();
    showGlobalMessage("Category deleted successfully.");
}

categoriesTableBody?.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const { action, id } = button.dataset;

    if (action === "edit-category") openEditCategoryModal(id);
    if (action === "toggle-category") await toggleCategory(id);
    if (action === "delete-category") await deleteCategory(id);
});




/* =========================================================
   11. PRODUCT IMAGE AND VIDEO UPLOADS
   CLOUDINARY STORAGE
========================================================= */

/* CLOUDINARY CONFIGURATION */

const CLOUDINARY_CLOUD_NAME = "q3gpx421";
const CLOUDINARY_UPLOAD_PRESET = "sweets_kitchen_media";
const CLOUDINARY_PRODUCT_FOLDER = "sweets-kitchen/products";

/* FILE SIZE LIMITS */

const MAX_PRODUCT_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_PRODUCT_VIDEO_SIZE = 50 * 1024 * 1024;

/* ALLOWED FILE TYPES */

const PRODUCT_IMAGE_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif"
];

const PRODUCT_VIDEO_TYPES = [
    "video/mp4",
    "video/webm",
    "video/quicktime"
];


/* DETERMINE MEDIA TYPE */

function getProductMediaType(file) {
    if (PRODUCT_IMAGE_TYPES.includes(file.type)) {
        return "image";
    }

    if (PRODUCT_VIDEO_TYPES.includes(file.type)) {
        return "video";
    }

    return null;
}


/* VALIDATE SELECTED MEDIA */

function validateProductMediaFile(file) {
    const mediaType = getProductMediaType(file);

    if (!mediaType) {
        throw new Error(
            `${file.name}: use JPG, PNG, WEBP, GIF, MP4, WEBM or MOV files.`
        );
    }

    const maxSize = mediaType === "image"
        ? MAX_PRODUCT_IMAGE_SIZE
        : MAX_PRODUCT_VIDEO_SIZE;

    if (file.size > maxSize) {
        throw new Error(
            mediaType === "image"
                ? `${file.name}: image size must not exceed 5 MB.`
                : `${file.name}: video size must not exceed 50 MB.`
        );
    }

    return mediaType;
}


/* UPLOAD MEDIA TO CLOUDINARY */

async function uploadProductMedia(file) {
    const mediaType = validateProductMediaFile(file);

    if (
        !CLOUDINARY_CLOUD_NAME ||
        !CLOUDINARY_UPLOAD_PRESET
    ) {
        throw new Error(
            "Cloudinary configuration is incomplete."
        );
    }

    const resourceType = mediaType === "video"
        ? "video"
        : "image";

    const uploadURL =
        `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;

    const formData = new FormData();

    formData.append("file", file);
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    formData.append("folder", CLOUDINARY_PRODUCT_FOLDER);

    const response = await fetch(uploadURL, {
        method: "POST",
        body: formData
    });

    let result;

    try {
        result = await response.json();
    } catch {
        throw new Error(
            `${file.name}: Cloudinary returned an invalid response.`
        );
    }

    if (!response.ok) {
        console.error("CLOUDINARY UPLOAD ERROR:", result);

        throw new Error(
            result.error?.message ||
            `${file.name}: upload to Cloudinary failed.`
        );
    }

    if (!result.secure_url) {
        throw new Error(
            `${file.name} uploaded, but Cloudinary did not return a secure URL.`
        );
    }

    return {
        media_type: mediaType,
        media_url: result.secure_url,
        sort_order: 0,
        is_primary: false
    };
}


/* CLEAR MEDIA PREVIEWS */

function clearProductMediaPreviews() {
    currentProductMediaPreviewURLs.forEach(url => {
        URL.revokeObjectURL(url);
    });

    currentProductMediaPreviewURLs = [];

    revokeProductPreviewURL();

    if (productMediaPreview) {
        productMediaPreview.replaceChildren();
    }

    if (productImagePreview) {
        productImagePreview.removeAttribute("src");
        productImagePreview.hidden = true;
    }
}


/* DISPLAY AN IMAGE OR VIDEO PREVIEW */

function appendProductMediaPreview(media) {
    if (!productMediaPreview) return;

    productMediaPreview.style.display = "grid";
    productMediaPreview.style.gridTemplateColumns =
        "repeat(auto-fill, minmax(120px, 1fr))";
    productMediaPreview.style.gap = "12px";

    const item = document.createElement("div");

    item.className = "product-media-preview-item";
    item.style.position = "relative";
    item.style.minWidth = "0";

    let element;

    if (media.media_type === "video") {
        element = document.createElement("video");

        element.controls = true;
        element.preload = "metadata";
        element.playsInline = true;

    } else {
        element = document.createElement("img");

        element.alt = media.name || "Product image preview";
        element.loading = "lazy";
    }

    element.src = media.url;
    element.className = "product-media-preview-content";

    element.style.display = "block";
    element.style.width = "100%";
    element.style.height = "120px";
    element.style.objectFit = "cover";
    element.style.borderRadius = "10px";

    item.appendChild(element);

    const label = document.createElement("span");

    label.className = "product-media-preview-label";
    label.textContent =
        media.media_type === "video" ? "VIDEO" : "IMAGE";

    label.style.display = "block";
    label.style.fontSize = "11px";
    label.style.fontWeight = "700";
    label.style.marginTop = "5px";

    item.appendChild(label);

    if (media.is_primary) {
        const primary = document.createElement("span");

        primary.className = "product-media-primary-label";
        primary.textContent = "MAIN IMAGE";

        primary.style.display = "inline-block";
        primary.style.fontSize = "10px";
        primary.style.fontWeight = "700";

        item.appendChild(primary);
    }

    productMediaPreview.appendChild(item);
}


/* PREVIEW NEWLY SELECTED FILES */

function renderSelectedProductMedia(files) {
    clearProductMediaPreviews();

    const selectedFiles = Array.from(files || []);

    selectedFiles.forEach((file, index) => {
        const mediaType = validateProductMediaFile(file);

        const previewURL = URL.createObjectURL(file);

        currentProductMediaPreviewURLs.push(previewURL);

        const firstImage = selectedFiles.findIndex(item =>
            getProductMediaType(item) === "image"
        );

        appendProductMediaPreview({
            url: previewURL,
            media_type: mediaType,
            name: file.name,
            is_primary: mediaType === "image" && index === firstImage
        });
    });

    const firstImageIndex = selectedFiles.findIndex(file =>
        getProductMediaType(file) === "image"
    );

    if (firstImageIndex !== -1 && productImagePreview) {
        productImagePreview.src =
            currentProductMediaPreviewURLs[firstImageIndex];

        productImagePreview.hidden = false;
    }
}


/* LOAD EXISTING PRODUCT MEDIA */

async function loadSavedProductMedia(
    productIdValue,
    fallbackImageUrl = ""
) {
    clearProductMediaPreviews();

    const { data, error } = await supabase
        .from("product_media")
        .select(`
            id,
            product_id,
            media_type,
            media_url,
            sort_order,
            is_primary,
            created_at
        `)
        .eq("product_id", productIdValue)
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: true });

    if (error) {
        console.error("PRODUCT MEDIA LOAD ERROR:", error);

        if (fallbackImageUrl) {
            appendProductMediaPreview({
                url: fallbackImageUrl,
                media_type: "image",
                is_primary: true
            });
        }

        return;
    }

    const mediaRows = data || [];

    if (mediaRows.length > 0) {
        mediaRows.forEach(media => {
            appendProductMediaPreview({
                url: media.media_url,
                media_type: media.media_type,
                is_primary: media.is_primary === true
            });
        });

        if (!productMediaPreview && productImagePreview) {
            const primaryImage = mediaRows.find(media =>
                media.media_type === "image" &&
                media.is_primary === true
            ) || mediaRows.find(media =>
                media.media_type === "image"
            );

            if (primaryImage) {
                productImagePreview.src = primaryImage.media_url;
                productImagePreview.hidden = false;
            }
        }

    } else if (fallbackImageUrl) {
        appendProductMediaPreview({
            url: fallbackImageUrl,
            media_type: "image",
            is_primary: true
        });

        if (productImagePreview) {
            productImagePreview.src = fallbackImageUrl;
            productImagePreview.hidden = false;
        }
    }
}


/* HANDLE SELECTED IMAGES AND VIDEOS */

productImageFile?.addEventListener("change", () => {
    const files = Array.from(productImageFile.files || []);

    try {
        files.forEach(validateProductMediaFile);

        renderSelectedProductMedia(files);

        hideMessage(productFormMessage);

    } catch (error) {
        productImageFile.value = "";

        clearProductMediaPreviews();

        showMessage(
            productFormMessage,
            error.message,
            "error"
        );
    }
});



/* =========================================================
   12. PRODUCT VARIATION MANAGEMENT
========================================================= */

function showVariationMessage(message, type = "info") {
    if (!variationGenerationMessage) return;

    variationGenerationMessage.textContent = message;
    variationGenerationMessage.className =
        `variation-message ${type}`;
}

function initializeVariationSettings() {
    if (!productHasVariations || !productVariationSettings) return;

    productVariationSettings.hidden =
        !productHasVariations.checked;

    if (productHasVariations.dataset.listenerAdded) return;

    productHasVariations.addEventListener("change", () => {
        const enabled = productHasVariations.checked;

        productVariationSettings.hidden = !enabled;

        if (!enabled) {
            productOptionGroups = [];
            productVariations = [];

            variationOptionsContainer?.replaceChildren();
            productVariationsTableBody?.replaceChildren();

            if (variationInventorySection) {
                variationInventorySection.hidden = true;
            }

            showVariationMessage("");
        }
    });

    productHasVariations.dataset.listenerAdded = "true";
}

function addVariationOptionGroup(
    name = "",
    values = "",
    required = true
) {
    if (!variationOptionsContainer) return;

    const group = document.createElement("div");
    group.className = "variation-option-group";

    const header = document.createElement("div");
    header.className = "variation-option-header";

    const heading = document.createElement("strong");
    heading.textContent = "Product Option";

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "variation-button danger";
    removeButton.textContent = "Remove";

    removeButton.addEventListener("click", () => {
        group.remove();

        showVariationMessage(
            "Option removed. Generate variations again after making changes.",
            "info"
        );
    });

    header.append(heading, removeButton);

    const fields = document.createElement("div");
    fields.className = "variation-option-fields";

    const nameWrapper = document.createElement("div");
    const nameLabel = document.createElement("label");

    nameLabel.textContent = "Option Name";

    const nameInput = document.createElement("input");

    nameInput.type = "text";
    nameInput.className = "variation-option-name";
    nameInput.placeholder = "e.g. Colour, Size, Storage";
    nameInput.value = name;
    nameInput.maxLength = 50;

    nameWrapper.append(nameLabel, nameInput);

    const valuesWrapper = document.createElement("div");
    const valuesLabel = document.createElement("label");

    valuesLabel.textContent = "Option Values";

    const valuesInput = document.createElement("input");

    valuesInput.type = "text";
    valuesInput.className = "variation-option-values";
    valuesInput.placeholder = "e.g. Black, White, Blue";
    valuesInput.value = values;

    valuesWrapper.append(valuesLabel, valuesInput);

    fields.append(nameWrapper, valuesWrapper);

    const requiredLabel = document.createElement("label");

    requiredLabel.className = "variation-toggle-row";

    const requiredInput = document.createElement("input");

    requiredInput.type = "checkbox";
    requiredInput.className = "variation-option-required";
    requiredInput.checked = required;

    const requiredText = document.createElement("span");
    requiredText.textContent = "Required option";

    requiredLabel.append(requiredInput, requiredText);

    group.append(header, fields, requiredLabel);

    variationOptionsContainer.appendChild(group);
}

function readVariationOptionGroups() {
    if (!variationOptionsContainer) {
        return {
            success: false,
            message: "Variation options section was not found."
        };
    }

    const elements = variationOptionsContainer.querySelectorAll(
        ".variation-option-group"
    );

    if (!elements.length) {
        return {
            success: false,
            message: "Add at least one product option."
        };
    }

    const groups = [];
    const usedNames = new Set();

    for (const element of elements) {
        const name = element
            .querySelector(".variation-option-name")
            ?.value.trim();

        const rawValues = element
            .querySelector(".variation-option-values")
            ?.value || "";

        const required = element
            .querySelector(".variation-option-required")
            ?.checked !== false;

        if (!name) {
            return {
                success: false,
                message: "Every option group must have a name."
            };
        }

        const normalizedName = name.toLowerCase();

        if (usedNames.has(normalizedName)) {
            return {
                success: false,
                message: `The option "${name}" has been added more than once.`
            };
        }

        usedNames.add(normalizedName);

        const values = [];
        const usedValues = new Set();

        rawValues.split(",").forEach(value => {
            const cleanValue = value.trim();
            const normalizedValue = cleanValue.toLowerCase();

            if (
                cleanValue &&
                !usedValues.has(normalizedValue)
            ) {
                usedValues.add(normalizedValue);
                values.push(cleanValue);
            }
        });

        if (values.length < 2) {
            return {
                success: false,
                message: `${name} must have at least two different values.`
            };
        }

        groups.push({
            option_name: name,
            option_values: values,
            is_required: required,
            sort_order: groups.length
        });
    }

    return {
        success: true,
        groups
    };
}

function generateVariationCombinations(groups) {
    let combinations = [{}];

    groups.forEach(group => {
        const next = [];

        combinations.forEach(existing => {
            group.option_values.forEach(value => {
                next.push({
                    ...existing,
                    [group.option_name]: value
                });
            });
        });

        combinations = next;
    });

    return combinations;
}

function variationOptionsKey(options) {
    const sorted = {};

    Object.keys(options || {})
        .sort()
        .forEach(key => {
            sorted[key] = options[key];
        });

    return JSON.stringify(sorted);
}

/*
 * IMPORTANT:
 * Check that the generated variation inventory still matches
 * the option names and values currently entered in the form.
 *
 * This prevents saving old combinations after someone edits
 * an option name or option value without generating again.
 */

function validateVariationCombinations(groups, variations) {
    const expected = generateVariationCombinations(groups);

    if (!expected.length) {
        return {
            success: false,
            message: "No valid variation combinations were generated."
        };
    }

    if (expected.length !== variations.length) {
        return {
            success: false,
            message: "Your option settings have changed. Click Generate Variations again before saving."
        };
    }

    const expectedKeys = new Set(
        expected.map(variationOptionsKey)
    );

    const actualKeys = new Set(
        variations.map(variation =>
            variationOptionsKey(variation.options)
        )
    );

    if (
        expectedKeys.size !== actualKeys.size ||
        [...expectedKeys].some(key => !actualKeys.has(key))
    ) {
        return {
            success: false,
            message: "Your generated variations do not match the current option settings. Generate variations again."
        };
    }

    return { success: true };
}

function renderProductVariations() {
    if (!productVariationsTableBody) return;

    productVariationsTableBody.replaceChildren();

    if (!productVariations.length) {
        if (variationInventorySection) {
            variationInventorySection.hidden = true;
        }
        return;
    }

    if (variationInventorySection) {
        variationInventorySection.hidden = false;
    }

    productVariations.forEach((variation, index) => {
        const row = document.createElement("tr");

        row.dataset.variationIndex = String(index);

        const descriptionCell = document.createElement("td");
        const description = document.createElement("strong");

        description.textContent = Object.entries(variation.options || {})
            .map(([name, value]) => `${name}: ${value}`)
            .join(" / ");

        descriptionCell.appendChild(description);

        const priceCell = document.createElement("td");
        const priceInput = document.createElement("input");

        priceInput.type = "number";
        priceInput.className = "variation-price";
        priceInput.min = "0";
        priceInput.step = "0.01";
        priceInput.required = true;
        priceInput.value = variation.price ?? 0;

        priceCell.appendChild(priceInput);

        const stockCell = document.createElement("td");
        const stockInput = document.createElement("input");

        stockInput.type = "number";
        stockInput.className = "variation-stock";
        stockInput.min = "0";
        stockInput.step = "1";
        stockInput.required = true;
        stockInput.value = variation.stock ?? 0;

        stockCell.appendChild(stockInput);

        const availabilityCell = document.createElement("td");
        const availabilityLabel = document.createElement("label");

        availabilityLabel.className = "variation-availability";

        const activeInput = document.createElement("input");

        activeInput.type = "checkbox";
        activeInput.className = "variation-active";
        activeInput.checked = variation.is_active !== false;

        const activeText = document.createElement("span");

        activeText.textContent =
            activeInput.checked ? "Available" : "Unavailable";

        activeInput.addEventListener("change", () => {
            activeText.textContent =
                activeInput.checked ? "Available" : "Unavailable";

            productVariations[index].is_active =
                activeInput.checked;
        });

        availabilityLabel.append(activeInput, activeText);
        availabilityCell.appendChild(availabilityLabel);

        row.append(
            descriptionCell,
            priceCell,
            stockCell,
            availabilityCell
        );

        productVariationsTableBody.appendChild(row);
    });
}

function collectProductVariations() {
    if (!productVariations.length) {
        return {
            success: false,
            message: "Generate at least one product variation."
        };
    }

    const collected = [];

    for (const variation of productVariations) {
        const price = Number(variation.price);
        const stock = Number(variation.stock);

        if (
            variation.price === "" ||
            !Number.isFinite(price) ||
            price < 0
        ) {
            return {
                success: false,
                message: "Every variation must have a valid price."
            };
        }

        if (
            variation.stock === "" ||
            !Number.isInteger(stock) ||
            stock < 0
        ) {
            return {
                success: false,
                message: "Every variation must have a whole-number stock of zero or more."
            };
        }

        collected.push({
            id: variation.id || null,
            product_id: variation.product_id || null,
            options: variation.options || {},
            sku: variation.sku || null,
            price,
            stock,
            is_active: variation.is_active !== false
        });
    }

    if (!collected.some(item => item.is_active)) {
        return {
            success: false,
            message: "At least one variation must be available."
        };
    }

    return {
        success: true,
        variations: collected
    };
}

function calculateVariationProductTotals(variations) {
    const active = variations.filter(item => item.is_active);

    if (!active.length) {
        return { price: 0, stock: 0 };
    }

    return {
        price: Math.min(
            ...active.map(item => Number(item.price))
        ),

        stock: active.reduce(
            (sum, item) => sum + Number(item.stock),
            0
        )
    };
}

function displaySavedVariationGroups(groups = []) {
    if (!variationOptionsContainer) return;

    variationOptionsContainer.replaceChildren();

    productOptionGroups = groups.map(group => ({
        id: group.id,
        product_id: group.product_id,
        option_name: group.option_name,
        option_values: Array.isArray(group.option_values)
            ? group.option_values
            : [],
        is_required: group.is_required !== false,
        sort_order: group.sort_order ?? 0
    }));

    productOptionGroups.forEach(group => {
        addVariationOptionGroup(
            group.option_name,
            group.option_values.join(", "),
            group.is_required
        );
    });
}

function resetProductVariationSettings() {
    productOptionGroups = [];
    productVariations = [];

    if (productHasVariations) {
        productHasVariations.checked = false;
    }

    if (productVariationSettings) {
        productVariationSettings.hidden = true;
    }

    if (variationOptionsContainer) {
        variationOptionsContainer.replaceChildren();
    }

    if (productVariationsTableBody) {
        productVariationsTableBody.replaceChildren();
    }

    if (variationInventorySection) {
        variationInventorySection.hidden = true;
    }

    showVariationMessage("");
}

initializeVariationSettings();

addVariationOptionButton?.addEventListener("click", () => {
    addVariationOptionGroup();

    showVariationMessage(
        "Enter the option name and its comma-separated values.",
        "info"
    );
});

generateVariationsButton?.addEventListener("click", () => {
    const result = readVariationOptionGroups();

    if (!result.success) {
        showVariationMessage(result.message, "error");
        return;
    }

    const combinations =
        generateVariationCombinations(result.groups);

    if (!combinations.length) {
        showVariationMessage(
            "No variation combinations could be generated.",
            "error"
        );
        return;
    }

    /*
     * Keep existing price, stock and availability values
     * whenever the same option combination already exists.
     */

    const existing = new Map();

    productVariations.forEach(variation => {
        existing.set(
            variationOptionsKey(variation.options),
            variation
        );
    });

    const defaultPrice = Number(productPrice?.value) || 0;
    const defaultStock = Number(productStock?.value) || 0;

    productOptionGroups = result.groups;

    productVariations = combinations.map(options => {
        const key = variationOptionsKey(options);
        const previous = existing.get(key);

        if (previous) return previous;

        return {
            id: null,
            product_id: editingProductId || null,
            options,
            sku: null,
            price: defaultPrice,
            stock: defaultStock,
            is_active: true
        };
    });

    renderProductVariations();

    showVariationMessage(
        `${productVariations.length} variation(s) generated successfully.`,
        "success"
    );
});

productVariationsTableBody?.addEventListener("input", event => {
    const row = event.target.closest("tr");

    if (!row) return;

    const index = Number(row.dataset.variationIndex);

    if (!Number.isInteger(index) || !productVariations[index]) {
        return;
    }

    if (event.target.classList.contains("variation-price")) {
        productVariations[index].price =
            event.target.value === ""
                ? ""
                : Number(event.target.value);
    }

    if (event.target.classList.contains("variation-stock")) {
        productVariations[index].stock =
            event.target.value === ""
                ? ""
                : Number(event.target.value);
    }
});

productVariationsTableBody?.addEventListener("change", event => {
    const row = event.target.closest("tr");

    if (!row) return;

    const index = Number(row.dataset.variationIndex);

    if (!Number.isInteger(index) || !productVariations[index]) {
        return;
    }

    if (event.target.classList.contains("variation-active")) {
        productVariations[index].is_active = event.target.checked;
    }
});


/* =========================================================
   13. PRODUCT VARIATION DATABASE OPERATIONS
========================================================= */

async function loadProductVariationData(productIdValue) {
    const [groupsResult, variationsResult] = await Promise.all([
        supabase
            .from("product_option_groups")
            .select("*")
            .eq("product_id", productIdValue)
            .order("sort_order", { ascending: true }),

        supabase
            .from("product_variations")
            .select("*")
            .eq("product_id", productIdValue)
            .order("created_at", { ascending: true })
    ]);

    if (groupsResult.error) throw groupsResult.error;
    if (variationsResult.error) throw variationsResult.error;

    return {
        groups: groupsResult.data || [],
        variations: variationsResult.data || []
    };
}

async function saveProductVariationData(productIdValue) {
    /*
     * Validate everything BEFORE changing the database.
     * This avoids deleting saved option groups when the
     * variation form contains invalid data.
     */

    const groupResult = readVariationOptionGroups();

    if (!groupResult.success) {
        throw new Error(groupResult.message);
    }

    const collected = collectProductVariations();

    if (!collected.success) {
        throw new Error(collected.message);
    }

    const combinationCheck = validateVariationCombinations(
        groupResult.groups,
        collected.variations
    );

    if (!combinationCheck.success) {
        throw new Error(combinationCheck.message);
    }

    const groupRows = groupResult.groups.map((group, index) => ({
        product_id: productIdValue,
        option_name: group.option_name,
        option_values: group.option_values,
        is_required: group.is_required,
        sort_order: index
    }));

    /*
     * Load the existing option groups before replacing them.
     */

    const { data: oldGroups, error: oldGroupsError } = await supabase
        .from("product_option_groups")
        .select("id")
        .eq("product_id", productIdValue);

    if (oldGroupsError) throw oldGroupsError;

    /*
     * Replace option group definitions.
     * Existing variation rows are retained and updated separately.
     */

    const { error: deleteGroupsError } = await supabase
        .from("product_option_groups")
        .delete()
        .eq("product_id", productIdValue);

    if (deleteGroupsError) throw deleteGroupsError;

    if (groupRows.length) {
        const { error: groupInsertError } = await supabase
            .from("product_option_groups")
            .insert(groupRows);

        if (groupInsertError) {
            /*
             * Best-effort restoration of the previous definitions
             * is not possible without the original full row data.
             * Report the failure clearly instead of continuing.
             */
            throw groupInsertError;
        }
    }

    const rows = collected.variations.map(variation => ({
        product_id: productIdValue,
        options: variation.options,
        sku: variation.sku,
        price: variation.price,
        stock: variation.stock,
        is_active: variation.is_active
    }));

    /*
     * Upsert by product_id + options.
     * Existing variation IDs are preserved for matching options.
     */

    const { error: variationSaveError } = await supabase
        .from("product_variations")
        .upsert(rows, {
            onConflict: "product_id,options"
        });

    if (variationSaveError) throw variationSaveError;

    /*
     * Any previously saved combinations that were removed
     * from the current option setup are deactivated.
     *
     * They are not deleted, helping preserve historical references.
     */

    const { data: savedRows, error: savedRowsError } = await supabase
        .from("product_variations")
        .select("id, options")
        .eq("product_id", productIdValue);

    if (savedRowsError) throw savedRowsError;

    const currentKeys = new Set(
        rows.map(row => variationOptionsKey(row.options))
    );

    const obsoleteIds = (savedRows || [])
        .filter(row => !currentKeys.has(
            variationOptionsKey(row.options)
        ))
        .map(row => row.id);

    if (obsoleteIds.length) {
        const { error: deactivateError } = await supabase
            .from("product_variations")
            .update({
                is_active: false,
                stock: 0
            })
            .in("id", obsoleteIds);

        if (deactivateError) throw deactivateError;
    }
}


/* =========================================================
   14. PRODUCT MANAGEMENT
========================================================= */

/* PRODUCT IMAGE FALLBACK */

function createNoImagePlaceholder() {
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg"
             width="160"
             height="160"
             viewBox="0 0 160 160">

            <rect width="160" height="160" fill="#f1f5f9"/>

            <rect x="35" y="35"
                  width="90" height="90"
                  rx="10"
                  fill="#e2e8f0"/>

            <circle cx="65" cy="65" r="10"
                    fill="#94a3b8"/>

            <path d="M42 112 L70 82 L88 100 L103 86 L120 112 Z"
                  fill="#94a3b8"/>

            <text x="80" y="145"
                  font-size="10"
                  text-anchor="middle"
                  fill="#64748b">
                No image
            </text>
        </svg>
    `;

    return "data:image/svg+xml;charset=UTF-8," +
        encodeURIComponent(svg);
}

async function loadProducts() {
    hideTableMessage(productsMessage);

    const { data, error } = await supabase
        .from("store_products")
        .select(`
            id,
            name,
            description,
            price,
            category,
            image_url,
            stock,
            is_active,
            is_new_arrival,
            created_at,
            updated_at
        `)
        .order("created_at", { ascending: false });

    if (error) throw error;

    allProducts = data || [];

    renderProducts();
    updateCategoryFilter();
    updateFlashSaleProductOptions();
}

function renderProducts() {
    if (!productsTableBody) return;

    const search = (searchProducts?.value || "")
        .trim()
        .toLowerCase();

    const category = productCategoryFilter?.value || "";

    const filtered = allProducts.filter(product => {
        const matchesSearch =
            String(product.name || "").toLowerCase().includes(search);

        const matchesCategory =
            !category || product.category === category;

        return matchesSearch && matchesCategory;
    });

    productsTableBody.replaceChildren();

    if (!filtered.length) {
        showEmptyRow(productsTableBody, "No products found.", 6);
        return;
    }

    filtered.forEach(product => {
        const row = document.createElement("tr");

        const productCell = document.createElement("td");
        const container = document.createElement("div");

        container.className = "table-product";

        const image = document.createElement("img");

        image.className = "admin-product-image";
        image.alt = product.name || "Product";
        image.loading = "lazy";
        image.src = product.image_url || createNoImagePlaceholder();
       
        image.onerror = () => {
           image.onerror = null;
           image.src = createNoImagePlaceholder();
        };

        const details = document.createElement("div");

        const name = document.createElement("strong");
        name.textContent = product.name || "Unnamed product";

        const description = document.createElement("small");
        description.textContent =
            product.description || "No description";

        details.append(name, description);
        container.append(image, details);
        productCell.appendChild(container);

        row.appendChild(productCell);
        row.appendChild(createCell(product.category));
        row.appendChild(createCell(formatMoney(product.price)));
        row.appendChild(createCell(String(product.stock ?? 0)));

        const statusCell = document.createElement("td");

        statusCell.appendChild(
            createStatusBadge(
                product.is_active ? "active" : "inactive"
            )
        );

        row.appendChild(statusCell);

        const actionCell = document.createElement("td");
        const group = document.createElement("div");

        group.className = "button-group";

        group.append(
            createActionButton("Edit", "edit-product", product.id),
            createActionButton(
                product.is_active ? "Hide" : "Show",
                "toggle-product",
                product.id
            ),
            createActionButton(
                "Delete",
                "delete-product",
                product.id,
                "danger-button"
            )
        );

        actionCell.appendChild(group);
        row.appendChild(actionCell);

        productsTableBody.appendChild(row);
    });
}

function updateCategoryFilter() {
    if (!productCategoryFilter) return;

    const selected = productCategoryFilter.value;

    const categories = [
        ...new Set(
            allProducts
                .map(product => product.category)
                .filter(Boolean)
        )
    ].sort();

    productCategoryFilter.replaceChildren();

    const allOption = document.createElement("option");

    allOption.value = "";
    allOption.textContent = "All categories";

    productCategoryFilter.appendChild(allOption);

    categories.forEach(category => {
        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        productCategoryFilter.appendChild(option);
    });

    if (categories.includes(selected)) {
        productCategoryFilter.value = selected;
    }
}

searchProducts?.addEventListener("input", renderProducts);
productCategoryFilter?.addEventListener("change", renderProducts);


/* OPEN NEW PRODUCT */

function openNewProductModal() {
    editingProductId = null;

    productForm?.reset();

    revokeProductPreviewURL();

    if (productId) productId.value = "";
    if (productPrice) productPrice.value = "0";
    if (productStock) productStock.value = "0";
    if (productActive) productActive.checked = true;

    if (productNewArrival) {
        productNewArrival.checked = false;
    }

    if (productImage) productImage.value = "";
    if (productImageFile) productImageFile.value = "";

    if (productImagePreview) {
        productImagePreview.removeAttribute("src");
        productImagePreview.hidden = true;
    }

    resetProductVariationSettings();

    if (productModalTitle) {
        productModalTitle.textContent = "Add New Product";
    }

    if (saveProductButton) {
        saveProductButton.textContent = "Save Product";
    }

    hideMessage(productFormMessage);

    updateProductCategoryOptions();

    openModal(productModal);
}

addProductButton?.addEventListener("click", openNewProductModal);


/* EDIT PRODUCT */

async function openEditProductModal(id) {
    const product = allProducts.find(item => item.id === id);

    if (!product) return;

    editingProductId = product.id;

    productForm?.reset();

    revokeProductPreviewURL();

    if (productId) productId.value = product.id;
    if (productName) productName.value = product.name || "";

    if (productDescription) {
        productDescription.value = product.description || "";
    }

    updateProductCategoryOptions();

    const existingCategory = product.category || "";

    if (
        productCategory &&
        existingCategory &&
        ![...productCategory.options].some(
            option => option.value === existingCategory
        )
    ) {
        const option = document.createElement("option");

        option.value = existingCategory;
        option.textContent = `${existingCategory} (Inactive)`;

        productCategory.appendChild(option);
    }

    if (productCategory) {
        productCategory.value = existingCategory;
    }

    if (productPrice) productPrice.value = product.price ?? 0;
    if (productStock) productStock.value = product.stock ?? 0;
    if (productImage) productImage.value = product.image_url || "";

    if (productImageFile) {
        productImageFile.value = "";
    }

    if (productImagePreview) {
        productImagePreview.hidden = true;

        if (product.image_url) {
            productImagePreview.src = product.image_url;
            productImagePreview.hidden = false;
        }
    }

    if (productActive) {
        productActive.checked = product.is_active === true;
    }

    if (productNewArrival) {
        productNewArrival.checked = product.is_new_arrival === true;
    }

    resetProductVariationSettings();

    if (productModalTitle) {
        productModalTitle.textContent = "Edit Product";
    }

    if (saveProductButton) {
        saveProductButton.textContent = "Update Product";
    }

    hideMessage(productFormMessage);

    openModal(productModal);

    try {
        const saved = await loadProductVariationData(product.id);

        if (saved.groups.length || saved.variations.length) {
            if (productHasVariations) {
                productHasVariations.checked = true;
            }

            if (productVariationSettings) {
                productVariationSettings.hidden = false;
            }

            displaySavedVariationGroups(saved.groups);

            productVariations = saved.variations.map(variation => ({
                id: variation.id,
                product_id: variation.product_id,
                options: variation.options || {},
                sku: variation.sku || null,
                price: Number(variation.price),
                stock: Number(variation.stock),
                is_active: variation.is_active !== false
            }));

            renderProductVariations();

            showVariationMessage(
                "Saved product variations loaded.",
                "success"
            );
        }

    } catch (error) {
        console.error("PRODUCT VARIATION LOADING ERROR:", error);

        showMessage(
            productFormMessage,
            "Product loaded, but its variations could not be loaded: " +
            error.message,
            "error"
        );
    }
}


/* =========================================================
   SAVE PRODUCT AND VARIATIONS
========================================================= */

productForm?.addEventListener("submit", async event => {

    event.preventDefault();

    hideMessage(productFormMessage);

    const name = productName?.value.trim() || "";
    const description = productDescription?.value.trim() || "";
    const category = productCategory?.value.trim() || "";

    let price = Number(productPrice?.value);
    let stock = Number(productStock?.value);

    let imageUrl = productImage?.value.trim() || "";

    /* =========================================
       VALIDATE PRODUCT INFORMATION
    ========================================= */

    if (!name || !category) {
        showMessage(
            productFormMessage,
            "Product name and category are required.",
            "error"
        );
        return;
    }

    if (!Number.isFinite(price) || price < 0) {
        showMessage(
            productFormMessage,
            "Enter a valid product price.",
            "error"
        );
        return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
        showMessage(
            productFormMessage,
            "Stock must be a whole number of zero or more.",
            "error"
        );
        return;
    }


    /* =========================================
       VALIDATE PRODUCT VARIATIONS
    ========================================= */

    const hasVariations =
        productHasVariations?.checked === true;

    let variationTotals = null;
    let validatedVariations = null;

    if (hasVariations) {

        const groupResult = readVariationOptionGroups();

        if (!groupResult.success) {
            showMessage(
                productFormMessage,
                groupResult.message,
                "error"
            );
            return;
        }

        productOptionGroups = groupResult.groups;

        const variationResult = collectProductVariations();

        if (!variationResult.success) {
            showMessage(
                productFormMessage,
                variationResult.message,
                "error"
            );
            return;
        }

        const combinationCheck = validateVariationCombinations(
            groupResult.groups,
            variationResult.variations
        );

        if (!combinationCheck.success) {
            showMessage(
                productFormMessage,
                combinationCheck.message,
                "error"
            );
            return;
        }

        validatedVariations = variationResult.variations;

        variationTotals = calculateVariationProductTotals(
            validatedVariations
        );

        price = variationTotals.price;
        stock = variationTotals.stock;
    }


    /* =========================================
       VALIDATE SELECTED IMAGES AND VIDEOS
    ========================================= */

    const selectedMediaFiles = Array.from(
        productImageFile?.files || []
    );

    try {

        selectedMediaFiles.forEach(file => {
            validateProductMediaFile(file);
        });

    } catch (validationError) {

        showMessage(
            productFormMessage,
            validationError.message,
            "error"
        );

        return;
    }


    /* =========================================
       START SAVING
    ========================================= */

    setButtonLoading(
        saveProductButton,
        true,
        selectedMediaFiles.length
            ? "Uploading product media..."
            : "Saving product..."
    );


    try {

        /* =========================================
           UPLOAD SELECTED MEDIA FILES
        ========================================= */

        const uploadedMedia = [];

        for (const file of selectedMediaFiles) {

            const uploaded = await uploadProductMedia(file);

            uploaded.sort_order = uploadedMedia.length;

            uploadedMedia.push(uploaded);
        }


        /* =========================================
           SET MAIN PRODUCT IMAGE
        ========================================= */

        const firstUploadedImage = uploadedMedia.find(media =>
            media.media_type === "image"
        );

        if (firstUploadedImage) {
            imageUrl = firstUploadedImage.media_url;
        }


        /* =========================================
           PREPARE PRODUCT DATA
        ========================================= */

        const productData = {
            name: name,
            description: description,
            category: category,
            price: price,
            stock: stock,
            image_url: imageUrl,
            is_active: productActive?.checked === true,
            is_new_arrival: productNewArrival?.checked === true
        };


        /* =========================================
           SAVE MAIN PRODUCT RECORD
        ========================================= */

       /* TEMPORARY ADMIN SESSION DIAGNOSTIC */
       
       const { data: authCheck, error: authCheckError } =
          await supabase.auth.getUser();
       
       console.log("CURRENT ADMIN ID:", currentAdmin?.id);
       console.log("SUPABASE AUTH ID:", authCheck?.user?.id);
       console.log("AUTH CHECK ERROR:", authCheckError?.message || null);

        let savedProduct;
        let productSaveError;

        if (editingProductId) {

            const result = await supabase
                .from("store_products")
                .update(productData)
                .eq("id", editingProductId)
                .select()
                .single();

            savedProduct = result.data;
            productSaveError = result.error;

        } else {

            const result = await supabase
                .from("store_products")
                .insert(productData)
                .select()
                .single();

            savedProduct = result.data;
            productSaveError = result.error;
        }

        if (productSaveError) {
            throw productSaveError;
        }

        if (!savedProduct?.id) {
            throw new Error(
                "The product was saved, but its record could not be retrieved."
            );
        }


        /* =========================================
           SAVE PRODUCT IMAGES AND VIDEOS
        ========================================= */

        if (uploadedMedia.length > 0) {

            const firstImageIndex = uploadedMedia.findIndex(media =>
                media.media_type === "image"
            );

            const mediaRows = uploadedMedia.map((media, index) => ({

                product_id: savedProduct.id,

                media_type: media.media_type,

                media_url: media.media_url,

                sort_order: index,

                is_primary:
                    firstImageIndex !== -1 &&
                    index === firstImageIndex

            }));


            /*
             * Only clear the previous main image when
             * a new image has actually been uploaded.
             *
             * Uploading a video alone must not remove
             * the existing main-image designation.
             */

            if (firstImageIndex !== -1) {

                const { error: clearPrimaryError } = await supabase
                    .from("product_media")
                    .update({
                        is_primary: false
                    })
                    .eq("product_id", savedProduct.id)
                    .eq("is_primary", true);

                if (clearPrimaryError) {
                    throw clearPrimaryError;
                }
            }


            /* INSERT ALL NEW MEDIA RECORDS */

            const { error: mediaSaveError } = await supabase
                .from("product_media")
                .insert(mediaRows);

            if (mediaSaveError) {

                throw new Error(
                    "The product was saved, but its images/videos could not be linked: " +
                    mediaSaveError.message
                );
            }
        }


        /* =========================================
           SAVE PRODUCT VARIATIONS
        ========================================= */

        try {

            if (hasVariations) {

                await saveProductVariationData(savedProduct.id);

            } else {

                /*
                 * If a variable product becomes a standard
                 * product, deactivate its old variations.
                 */

                const { error: deactivateError } = await supabase
                    .from("product_variations")
                    .update({
                        is_active: false,
                        stock: 0
                    })
                    .eq("product_id", savedProduct.id);

                if (deactivateError) {
                    throw deactivateError;
                }


                /* REMOVE OLD OPTION GROUPS */

                const { error: removeGroupsError } = await supabase
                    .from("product_option_groups")
                    .delete()
                    .eq("product_id", savedProduct.id);

                if (removeGroupsError) {
                    throw removeGroupsError;
                }
            }

        } catch (variationError) {

            console.error(
                "PRODUCT VARIATION SAVE ERROR:",
                variationError
            );

            throw new Error(
                "The main product record was saved, but its variation information could not be saved. " +
                variationError.message +
                " Please correct the variation issue and save again."
            );
        }


        /* =========================================
           COMPLETE SUCCESSFUL SAVE
        ========================================= */

        const wasEditing = Boolean(editingProductId);

        editingProductId = null;

        clearProductMediaPreviews();

        closeModal(productModal);

        resetProductVariationSettings();


        /* =========================================
           REFRESH DASHBOARD DATA
        ========================================= */

        await Promise.all([
            loadProducts(),
            loadFlashSales()
        ]);

        updateDashboardStatistics();


        /* =========================================
           SUCCESS MESSAGE
        ========================================= */

        showGlobalMessage(
            wasEditing
                ? "Product updated successfully."
                : "Product added successfully."
        );


    } catch (error) {

        console.error(
            "PRODUCT SAVE ERROR:",
            error
        );

        showMessage(
            productFormMessage,
            error.message || "Unable to save product.",
            "error"
        );


    } finally {

        setButtonLoading(
            saveProductButton,
            false
        );
    }

});


/* =========================================================
   PRODUCT TABLE ACTIONS
========================================================= */


/* PRODUCT TABLE ACTIONS */

productsTableBody?.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const { action, id } = button.dataset;

    if (action === "edit-product") {
        await openEditProductModal(id);
        return;
    }

    if (action === "toggle-product") {
        await toggleProduct(id);
        return;
    }

    if (action === "delete-product") {
        await deleteProduct(id);
    }
});

async function toggleProduct(id) {
    const product = allProducts.find(item => item.id === id);

    if (!product) return;

    const { error } = await supabase
        .from("store_products")
        .update({ is_active: !product.is_active })
        .eq("id", id);

    if (error) {
        showGlobalMessage(error.message);
        return;
    }

    await loadProducts();
    updateDashboardStatistics();

    showGlobalMessage(
        product.is_active
            ? "Product has been hidden from the store."
            : "Product is now visible in the store."
    );
}

async function deleteProduct(id) {
    const product = allProducts.find(item => item.id === id);

    if (!product) return;

    if (!window.confirm(
        `Delete "${product.name}" permanently?`
    )) return;

    const { error } = await supabase
        .from("store_products")
        .delete()
        .eq("id", id);

    if (error) {
        showGlobalMessage(error.message);
        return;
    }

    await Promise.all([
        loadProducts(),
        loadFlashSales()
    ]);

    updateDashboardStatistics();

    showGlobalMessage("Product deleted successfully.");
}


/* =========================================================
   15. ORDER MANAGEMENT
========================================================= */

async function loadOrders() {
    hideTableMessage(ordersMessage);

    const { data, error } = await supabase
    .from("orders")
    .select(`
        id,
        order_reference,
        user_id,
        total_amount,
        payment_status,
        order_status,
        customer_name,
        customer_email,
        customer_phone,
        delivery_address,
        delivery_region,
        delivery_town,
        items,
        created_at,
        payment_method,
        momo_network,
        momo_transaction_id,
        momo_sender_name,
        payment_verified_at,
        payment_verified_by,
        payment_rejection_reason
    `)
    .order("created_at", { ascending: false });

    if (error) throw error;

    allOrders = data || [];

    renderOrders();
    renderRecentOrders();
    renderReceipts();
}

function renderOrders() {
    if (!ordersTableBody) return;

    const search = (searchOrders?.value || "")
        .trim()
        .toLowerCase();

    const selectedStatus = orderStatusFilter?.value || "";

    const filtered = allOrders.filter(order => {
        const reference = String(
            order.order_reference || order.id || ""
        ).toLowerCase();

        const customer = String(
            order.customer_name || ""
        ).toLowerCase();

        const matchesSearch =
            reference.includes(search) ||
            customer.includes(search);

        const matchesStatus =
            !selectedStatus ||
            order.order_status === selectedStatus;

        return matchesSearch && matchesStatus;
    });

    ordersTableBody.replaceChildren();

    if (!filtered.length) {
        showEmptyRow(ordersTableBody, "No orders found.", 6);
        return;
    }

    filtered.forEach(order => {
        const row = document.createElement("tr");

        row.append(
            createCell(order.order_reference || order.id),
            createCell(formatDate(order.created_at)),
            createCell(formatMoney(order.total_amount))
        );

        const paymentCell = document.createElement("td");

        paymentCell.appendChild(
            createStatusBadge(order.payment_status)
        );

        row.appendChild(paymentCell);

        const statusCell = document.createElement("td");
        const select = document.createElement("select");

        select.className = "filter-select";
        select.dataset.action = "update-order-status";
        select.dataset.id = order.id;

        [
            "pending",
            "preparing",
            "ready",
            "delivered",
            "cancelled"
        ].forEach(status => {
            const option = document.createElement("option");

            option.value = status;
            option.textContent =
                status.charAt(0).toUpperCase() + status.slice(1);

            option.selected = status === order.order_status;

            select.appendChild(option);
        });

        statusCell.appendChild(select);
        row.appendChild(statusCell);

        const actionCell = document.createElement("td");
        const group = document.createElement("div");

        group.className = "button-group";

        group.append(
            createActionButton("View Details", "view-order", order.id),
            createActionButton(
                "Delete",
                "delete-order",
                order.id,
                "danger-button"
            )
        );

        actionCell.appendChild(group);
        row.appendChild(actionCell);

        ordersTableBody.appendChild(row);
    });
}

function renderRecentOrders() {
    if (!recentOrdersBody) return;

    recentOrdersBody.replaceChildren();

    const recent = allOrders.slice(0, 5);

    if (!recent.length) {
        showEmptyRow(
            recentOrdersBody,
            "No orders have been received yet.",
            4
        );
        return;
    }

    recent.forEach(order => {
        const row = document.createElement("tr");

        row.append(
            createCell(order.order_reference || order.id),
            createCell(formatDate(order.created_at)),
            createCell(formatMoney(order.total_amount))
        );

        const statusCell = document.createElement("td");

        statusCell.appendChild(
            createStatusBadge(order.order_status)
        );

        row.appendChild(statusCell);
        recentOrdersBody.appendChild(row);
    });
}


/* =========================================================
   16. ORDER RECEIPTS
========================================================= */

/* Safely format text before placing it inside printable HTML. */

function escapeReceiptHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


/* Render the receipts table and summary figures. */

function renderReceipts() {
    if (!receiptsTableBody) return;

    if (receiptsMessage) {
        receiptsMessage.hidden = true;
        receiptsMessage.textContent = "";
    }

    const search = (searchReceipts?.value || "")
        .trim()
        .toLowerCase();

    const paymentFilter =
        (receiptPaymentFilter?.value || "").toLowerCase();

    const paidOrders = allOrders.filter(order =>
        String(order.payment_status || "").toLowerCase() === "paid"
    );

    const unpaidOrders = allOrders.filter(order =>
        String(order.payment_status || "").toLowerCase() !== "paid"
    );

    if (receiptTotalOrders) {
        receiptTotalOrders.textContent = allOrders.length;
    }

    if (receiptPaidOrders) {
        receiptPaidOrders.textContent = paidOrders.length;
    }

    if (receiptUnpaidOrders) {
        receiptUnpaidOrders.textContent = unpaidOrders.length;
    }

    const filteredOrders = allOrders.filter(order => {
        const reference = String(
            order.order_reference || order.id || ""
        ).toLowerCase();

        const customer = String(
            order.customer_name || ""
        ).toLowerCase();

        const email = String(
            order.customer_email || ""
        ).toLowerCase();

        const phone = String(
            order.customer_phone || ""
        ).toLowerCase();

        const matchesSearch =
            reference.includes(search) ||
            customer.includes(search) ||
            email.includes(search) ||
            phone.includes(search);

        const status = String(
            order.payment_status || ""
        ).toLowerCase();

        const matchesPayment =
            !paymentFilter ||
            paymentFilter === "all" ||
            (
                paymentFilter === "paid" &&
                status === "paid"
            ) ||
            (
                paymentFilter === "unpaid" &&
                status !== "paid"
            );

        return matchesSearch && matchesPayment;
    });

    receiptsTableBody.replaceChildren();

    if (!filteredOrders.length) {
        showEmptyRow(
            receiptsTableBody,
            allOrders.length
                ? "No receipts match your search."
                : "No order receipts available yet.",
            6
        );

        return;
    }

    filteredOrders.forEach(order => {
        const row = document.createElement("tr");

        row.append(
            createCell(
                order.order_reference || order.id
            ),
            createCell(
                order.customer_name || "Guest Customer"
            ),
            createCell(
                formatDate(order.created_at)
            ),
            createCell(
                formatMoney(order.total_amount)
            )
        );

        const paymentCell = document.createElement("td");

        paymentCell.appendChild(
            createStatusBadge(order.payment_status)
        );

        row.appendChild(paymentCell);

        const actionCell = document.createElement("td");

        const printButton = document.createElement("button");

        printButton.type = "button";
        printButton.className = "action-button";
        printButton.textContent = "Print Receipt";

        printButton.addEventListener("click", () => {
            printOrderReceipt(order);
        });

        actionCell.appendChild(printButton);
        row.appendChild(actionCell);

        receiptsTableBody.appendChild(row);
    });
}


/* Generate and print an individual customer receipt. */

function printOrderReceipt(order) {
    if (!order) return;

    /* Create a hidden frame for printing without pop-ups. */

const printFrame = document.createElement("iframe");

printFrame.style.position = "fixed";
printFrame.style.right = "0";
printFrame.style.bottom = "0";
printFrame.style.width = "1px";
printFrame.style.height = "1px";
printFrame.style.border = "0";
printFrame.style.opacity = "0";

document.body.appendChild(printFrame);

const printWindow = printFrame.contentWindow;
   
   if (!printWindow) {
      printFrame.remove();
      
      showGlobalMessage(
         "Unable to prepare the receipt for printing."
      );
      
      return;
   }
   
   printFrame.onload = () => {
      printWindow.focus();
      printWindow.print();
      
      setTimeout(() => {
         printFrame.remove();
      }, 1500);
   };

    const items = Array.isArray(order.items)
        ? order.items
        : [];

    const itemRows = items.length
        ? items.map(item => {
            const quantity = Number(item.quantity) || 0;

            const unitPrice = Number(
                item.unitPrice ??
                item.originalUnitPrice ??
                0
            );

            const lineTotal = Number(
                item.lineTotal ??
                unitPrice * quantity
            );

            const options =
                item.options &&
                typeof item.options === "object"
                    ? Object.entries(item.options)
                        .map(([key, value]) =>
                            `${key}: ${value}`
                        )
                        .join(" / ")
                    : "";

            return `
                <tr>
                    <td>
                        ${escapeReceiptHTML(
                            item.name || "Unnamed product"
                        )}
                        ${
                            options
                                ? `<br><small>${escapeReceiptHTML(options)}</small>`
                                : ""
                        }
                    </td>

                    <td>${quantity}</td>

                    <td>
                        ${escapeReceiptHTML(
                            formatMoney(unitPrice)
                        )}
                    </td>

                    <td>
                        ${escapeReceiptHTML(
                            formatMoney(lineTotal)
                        )}
                    </td>
                </tr>
            `;
        }).join("")
        : `
            <tr>
                <td colspan="4">
                    Product details are not available.
                </td>
            </tr>
        `;

    const reference = escapeReceiptHTML(
        order.order_reference || order.id
    );

    const customerName = escapeReceiptHTML(
        order.customer_name || "Guest Customer"
    );

    const customerEmail = escapeReceiptHTML(
        order.customer_email || "Not provided"
    );

    const customerPhone = escapeReceiptHTML(
        order.customer_phone || "Not provided"
    );

    const deliveryAddress = escapeReceiptHTML(
        order.delivery_address || "Not provided"
    );

    const deliveryTown = escapeReceiptHTML(
        order.delivery_town || "Not provided"
    );

    const paymentStatus = escapeReceiptHTML(
        order.payment_status || "Unknown"
    );

    const paymentStatusValue = String(
        order.payment_status || "unknown"
    ).trim().toLowerCase();
   
   const paymentStampClass =
       paymentStatusValue === "paid" ? "paid" : "unpaid";
   
   const paymentStampLabel =
       paymentStatusValue.toUpperCase();

    const orderStatus = escapeReceiptHTML(
        order.order_status || "Unknown"
    );

    const orderDate = escapeReceiptHTML(
        formatDate(order.created_at)
    );

    const totalAmount = escapeReceiptHTML(
        formatMoney(order.total_amount)
    );

    printWindow.document.open();

    printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport"
                  content="width=device-width, initial-scale=1.0">

            <title>Receipt - ${reference}</title>

            <style>
                * {
                    box-sizing: border-box;
                }

                body {
                    font-family: Arial, sans-serif;
                    color: #222;
                    margin: 0;
                    padding: 30px;
                }

                .receipt {
                    max-width: 750px;
                    margin: auto;
                }

                .receipt-header {
                    text-align: center;
                    border-bottom: 2px solid #222;
                    padding-bottom: 20px;
                    margin-bottom: 20px;
                }

                .receipt-header h1 {
                    margin: 0 0 8px;
                    font-size: 25px;
                }

                .receipt-header p {
                    margin: 4px 0;
                    color: #555;
                }

                .receipt-title {
                    text-align: center;
                    margin: 25px 0;
                    font-size: 20px;
                    letter-spacing: 2px;
                }

                .details {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 18px;
                    margin-bottom: 25px;
                }

                .details h3 {
                    margin-bottom: 10px;
                    font-size: 14px;
                }

                .details p {
                    margin: 6px 0;
                    font-size: 13px;
                    line-height: 1.5;
                }

                table {
                    width: 100%;
                    border-collapse: collapse;
                    margin: 20px 0;
                }

                th, td {
                    border: 1px solid #ddd;
                    padding: 11px 9px;
                    text-align: left;
                    font-size: 12px;
                }

                th {
                    background: #f2f2f2;
                }

                .total {
                    text-align: right;
                    font-size: 20px;
                    font-weight: bold;
                    margin-top: 20px;
                }

                .status {
                    margin-top: 20px;
                    padding: 12px;
                    background: #f5f5f5;
                    line-height: 1.8;
                    font-size: 13px;
                }

                .footer {
                    text-align: center;
                    margin-top: 40px;
                    border-top: 1px solid #ddd;
                    padding-top: 18px;
                    font-size: 12px;
                    color: #555;
                }

                .payment-stamp {
                   display: block;
                   width: fit-content;
                   margin: 15px auto;
                   padding: 10px 28px;
                   border: 2px solid;
                   border-radius: 6px;
                   font-size: 20px;
                   font-weight: bold;
                   letter-spacing: 2px;
               }
               
               .payment-stamp.paid {
                  color: #087443;
                  border-color: #087443;
               }
               
               .payment-stamp.unpaid {
                  color: #b42318;
                  border-color: #b42318;
               }

                @media print {
                    body {
                        padding: 10px;
                    }

                    .receipt {
                        max-width: 100%;
                    }
                }
            </style>
        </head>

        <body>
            <div class="receipt">

                <div class="receipt-header">
                    <h1>SWEET's KITCHEN & COLLECTIONS</h1>
                    <p>Order Payment Receipt</p>
                    <p>Thank you for shopping with us.</p>
                </div>

                <h2 class="receipt-title">CUSTOMER RECEIPT</h2>

                <div class="payment-stamp ${paymentStampClass}">
                   ${paymentStampLabel}
                </div>

                <div class="details">

                    <div>
                        <h3>Customer Information</h3>

                        <p><strong>Name:</strong> ${customerName}</p>
                        <p><strong>Email:</strong> ${customerEmail}</p>
                        <p><strong>Phone:</strong> ${customerPhone}</p>
                    </div>

                    <div>
                        <h3>Order Information</h3>

                        <p><strong>Reference:</strong> ${reference}</p>
                        <p><strong>Date:</strong> ${orderDate}</p>
                        <p><strong>Town:</strong> ${deliveryTown}</p>
                        <p><strong>Address:</strong> ${deliveryAddress}</p>
                    </div>

                </div>

                <h3>Items Purchased</h3>

                <table>
                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>Qty</th>
                            <th>Unit Price</th>
                            <th>Amount</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${itemRows}
                    </tbody>
                </table>

                <div class="total">
                    Total: ${totalAmount}
                </div>

                <div class="status">
                    <strong>Payment Status:</strong> ${paymentStatus}<br>
                    <strong>Order Status:</strong> ${orderStatus}
                </div>

                <div class="footer">
                    <p>Thank you for choosing SWEET's KITCHEN & COLLECTIONS.</p>
                    <p>We appreciate your business!</p>
                </div>

            </div>
        </body>
        </html>
    `);

    printWindow.document.close();
}


searchOrders?.addEventListener("input", renderOrders);

/* Receipt search and payment filter */

searchReceipts?.addEventListener("input", renderReceipts);

receiptPaymentFilter?.addEventListener(
    "change",
    renderReceipts
);
   
orderStatusFilter?.addEventListener("change", renderOrders);

ordersTableBody?.addEventListener("change", async event => {
    const select = event.target.closest(
        'select[data-action="update-order-status"]'
    );

    if (!select) return;

    const orderId = select.dataset.id;
    const newStatus = select.value;

    if (!window.confirm(
        `Change this order's status to "${newStatus}"?`
    )) {
        renderOrders();
        return;
    }

    select.disabled = true;

    try {
        const { error } = await supabase
            .from("orders")
            .update({ order_status: newStatus })
            .eq("id", orderId);

        if (error) throw error;

        const order = allOrders.find(item => item.id === orderId);

        if (order) {
            order.order_status = newStatus;
        }

        renderOrders();
        updateDashboardStatistics();

        showGlobalMessage("Order status updated successfully.");

    } catch (error) {
        console.error("ORDER STATUS UPDATE ERROR:", error);

        showGlobalMessage(
            "Unable to update order: " + error.message
        );

        renderOrders();
    }
});

async function deleteOrder(orderId) {
    const order = allOrders.find(item => item.id === orderId);

    if (!order) {
        showGlobalMessage("The selected order could not be found.");
        return;
    }

    const reference = order.order_reference || order.id;

    if (!window.confirm(
        `Permanently delete order ${reference}?\n\nThis action cannot be undone.`
    )) return;

    try {
        const { data, error } = await supabase
            .from("orders")
            .delete()
            .eq("id", orderId)
            .select("id");

        if (error) throw error;

        if (!data?.length) {
            throw new Error(
                "The order was not deleted. Check administrator permissions."
            );
        }

        allOrders = allOrders.filter(item => item.id !== orderId);

        renderOrders();
        updateDashboardStatistics();

        showGlobalMessage(
            `Order ${reference} was deleted successfully.`
        );

    } catch (error) {
        console.error("ORDER DELETION ERROR:", error);

        showGlobalMessage(
            "Unable to delete order: " + error.message
        );
    }
}

ordersTableBody?.addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const { action, id } = button.dataset;

    if (action === "view-order") {
        const order = allOrders.find(item => item.id === id);

        if (order) {
            openAdminOrderDetails(order);
        } else {
            showGlobalMessage("Unable to find this order.");
        }
    }

    if (action === "delete-order") {
        deleteOrder(id);
    }
});


/* =========================================================
   16. ADMIN ORDER DETAILS
========================================================= */

function addAdminOrderStyles() {
    if ($("adminOrderModalStyles")) return;

    const style = document.createElement("style");

    style.id = "adminOrderModalStyles";

    style.textContent = `
        .admin-order-overlay {
            position: fixed;
            inset: 0;
            z-index: 20000;
            display: flex;
            justify-content: center;
            align-items: center;
            padding: 18px;
            background: rgba(0,0,0,.65);
            backdrop-filter: blur(5px);
        }

        .admin-order-overlay[hidden] {
            display: none !important;
        }

        .admin-order-modal {
            width: 100%;
            max-width: 850px;
            max-height: 90vh;
            overflow-y: auto;
            background: #fff;
            color: #222;
            border-radius: 16px;
            box-shadow: 0 20px 60px rgba(0,0,0,.3);
        }

        .admin-order-header {
            position: sticky;
            top: 0;
            z-index: 2;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            padding: 20px;
            background: #fff;
            border-bottom: 1px solid #eee;
        }

        .admin-order-header h2 {
            margin: 0 0 5px;
            font-size: 21px;
        }

        .admin-order-header p {
            margin: 0;
            color: #777;
            font-size: 13px;
            overflow-wrap: anywhere;
        }

        .admin-order-close {
            flex-shrink: 0;
            width: 38px;
            height: 38px;
            border: none;
            border-radius: 50%;
            background: #f1f1f1;
            color: #333;
            font-size: 27px;
            cursor: pointer;
        }

        .admin-order-content {
            padding: 20px;
        }

        .admin-order-section {
            margin-bottom: 24px;
        }

        .admin-order-section h3 {
            margin: 0 0 14px;
            padding-bottom: 10px;
            border-bottom: 1px solid #eee;
            font-size: 16px;
        }

        .admin-order-product {
            display: flex;
            align-items: center;
            gap: 14px;
            padding: 14px 0;
            border-bottom: 1px solid #eee;
        }

        .admin-order-product img {
            width: 76px;
            height: 76px;
            flex-shrink: 0;
            object-fit: cover;
            border-radius: 10px;
            background: #f5f5f5;
        }

        .admin-order-product-info {
            flex: 1;
            min-width: 0;
        }

        .admin-order-product-info strong {
            display: block;
            margin-bottom: 5px;
        }

        .admin-order-product-info small {
            display: block;
            margin-top: 4px;
            color: #777;
        }

        .admin-order-product-price {
            font-weight: 700;
            white-space: nowrap;
        }

        .admin-order-info-grid {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 12px;
        }

        .admin-order-info-item {
            min-width: 0;
            padding: 13px;
            background: #f7f7f7;
            border-radius: 9px;
            overflow-wrap: anywhere;
        }

        .admin-order-info-item small {
            display: block;
            margin-bottom: 6px;
            color: #777;
        }

        .admin-order-info-item strong {
            font-size: 13px;
        }

        .admin-order-total {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 12px;
            padding: 18px;
            background: #fff1e5;
            border-radius: 10px;
            font-size: 17px;
        }

        .admin-order-total strong {
            color: #e66b20;
        }

        .admin-order-no-products {
            padding: 20px;
            text-align: center;
            color: #777;
            background: #f7f7f7;
            border-radius: 10px;
        }

        @media (max-width: 600px) {
            .admin-order-overlay { padding: 8px; }
            .admin-order-modal { max-height: 95vh; }
            .admin-order-content { padding: 13px; }
            .admin-order-info-grid { grid-template-columns: 1fr; }

            .admin-order-product img {
                width: 58px;
                height: 58px;
            }

            .admin-order-product { gap: 9px; }
            .admin-order-product-price { font-size: 12px; }
        }
    `;

    document.head.appendChild(style);
}

function createAdminOrderModal() {
    let modal = $("adminOrderDetailsModal");

    if (modal) return modal;

    modal = document.createElement("div");

    modal.id = "adminOrderDetailsModal";
    modal.className = "admin-order-overlay";
    modal.hidden = true;

    const section = document.createElement("section");

    section.className = "admin-order-modal";
    section.setAttribute("role", "dialog");
    section.setAttribute("aria-modal", "true");
    section.setAttribute("aria-labelledby", "adminOrderTitle");

    section.innerHTML = `
        <header class="admin-order-header">
            <div>
                <h2 id="adminOrderTitle">Order Details</h2>
                <p id="adminOrderReference"></p>
            </div>

            <button
                type="button"
                id="closeAdminOrderModal"
                class="admin-order-close"
                aria-label="Close">
                &times;
            </button>
        </header>

        <div class="admin-order-content">
            <div class="admin-order-section">
                <h3>Products Ordered</h3>
                <div id="adminOrderProducts"></div>
            </div>

            <div class="admin-order-section">
                <h3>Customer Information</h3>
                <div id="adminOrderCustomer"></div>
            </div>

            <div class="admin-order-section">
                <h3>Order Information</h3>
                <div id="adminOrderInformation"></div>
            </div>

            <div class="admin-order-total">
                <span>Total Amount</span>
                <strong id="adminOrderTotal"></strong>
            </div>
        </div>
    `;

    modal.appendChild(section);
    document.body.appendChild(modal);

    $("closeAdminOrderModal").addEventListener(
        "click",
        closeAdminOrderModal
    );

    modal.addEventListener("click", event => {
        if (event.target === modal) {
            closeAdminOrderModal();
        }
    });

    return modal;
}

function closeAdminOrderModal() {
    const modal = $("adminOrderDetailsModal");

    if (modal) modal.hidden = true;

    document.body.style.overflow = "";
}

function createOrderInfoItem(label, value) {
    const item = document.createElement("div");

    item.className = "admin-order-info-item";

    const heading = document.createElement("small");
    heading.textContent = label;

    const content = document.createElement("strong");

    content.textContent =
        value === null || value === undefined || value === ""
            ? "Not provided"
            : String(value);

    item.append(heading, content);

    return item;
}

function renderAdminOrderProducts(order) {
    const container = $("adminOrderProducts");

    if (!container) return;

    container.replaceChildren();

    const items = Array.isArray(order.items)
        ? order.items
        : [];

    if (!items.length) {
        const empty = document.createElement("div");

        empty.className = "admin-order-no-products";
        empty.textContent =
            "Product details are not available in this order record.";

        container.appendChild(empty);
        return;
    }

    items.forEach(item => {
        const product = document.createElement("div");

        product.className = "admin-order-product";

        const image = document.createElement("img");

        image.alt = item.name || "Ordered product";

        if (item.image_url) {
            image.src = item.image_url;

            image.onerror = () => {
                image.hidden = true;
            };
        } else {
            image.hidden = true;
        }

        const info = document.createElement("div");

        info.className = "admin-order-product-info";

        const name = document.createElement("strong");
        name.textContent = item.name || "Unnamed product";

        const quantity = document.createElement("small");

        quantity.textContent =
            `Quantity: ${Number(item.quantity) || 0}`;

        const unitPrice = document.createElement("small");

        unitPrice.textContent =
            `Unit price: ${formatMoney(
                item.unitPrice ?? item.originalUnitPrice ?? 0
            )}`;

        info.append(name, quantity, unitPrice);

        if (item.options && typeof item.options === "object") {
            const options = document.createElement("small");

            options.textContent = Object.entries(item.options)
                .map(([key, value]) => `${key}: ${value}`)
                .join(" / ");

            info.appendChild(options);
        }

        if (Number(item.discountPercentage) > 0) {
            const discount = document.createElement("small");

            discount.textContent =
                `Discount: ${item.discountPercentage}%`;

            info.appendChild(discount);
        }

        const lineTotal = document.createElement("div");

        lineTotal.className = "admin-order-product-price";

        lineTotal.textContent = formatMoney(
            item.lineTotal ??
            (
                Number(item.unitPrice || 0) *
                Number(item.quantity || 0)
            )
        );

        product.append(image, info, lineTotal);
        container.appendChild(product);
    });
}



/* =========================================================
   MANUAL MOBILE MONEY PAYMENT VERIFICATION
========================================================= */

function renderAdminMomoVerification(order, container) {

    const hasMomoDetails =
        Boolean(order.momo_transaction_id) ||
        ["momo", "mobile_money", "mobile money"].includes(
            String(order.payment_method || "").toLowerCase()
        );

    if (!hasMomoDetails) return;

    /* =========================================
       VERIFICATION CONTAINER
    ========================================= */

    const section = document.createElement("div");

    section.className = "admin-momo-verification";

    /* =========================================
       HEADING
    ========================================= */

    const heading = document.createElement("h3");

    heading.className = "admin-momo-verification-title";
    heading.textContent = "Mobile Money Payment Verification";

    /* =========================================
       PAYMENT DETAILS
    ========================================= */

    const details = document.createElement("div");

    details.className = "admin-order-info-grid";

    details.append(
        createOrderInfoItem(
            "Payment Network",
            order.momo_network || "Not provided"
        ),

        createOrderInfoItem(
            "Sender Name",
            order.momo_sender_name || "Not provided"
        ),

        createOrderInfoItem(
            "Transaction ID",
            order.momo_transaction_id || "Not provided"
        ),

        createOrderInfoItem(
            "Verification Status",
            order.payment_status || "pending"
        ),

        createOrderInfoItem(
            "Verified At",
            order.payment_verified_at
                ? formatDate(order.payment_verified_at)
                : "Not verified"
        ),

        createOrderInfoItem(
            "Rejection Reason",
            order.payment_rejection_reason || "None"
        )
    );

    section.append(heading, details);

    /* =========================================
       APPROVAL AND REJECTION ACTIONS
    ========================================= */

    if (
        order.payment_status === "pending" &&
        order.momo_transaction_id
    ) {

        /* Verification warning */

        const instruction = document.createElement("p");

        instruction.className = "admin-momo-verification-warning";

        instruction.textContent =
            "Check the transaction in your Mobile Money account before approving.";

        /* Action buttons container */

        const actions = document.createElement("div");

        actions.className = "admin-momo-verification-actions";

        /* Approve button */

        const approveButton = document.createElement("button");

        approveButton.type = "button";
        approveButton.className = "admin-momo-approve-button";
        approveButton.textContent = "Approve Payment";

        /* Reject button */

        const rejectButton = document.createElement("button");

        rejectButton.type = "button";
        rejectButton.className = "admin-momo-reject-button";
        rejectButton.textContent = "Reject Payment";

        /* =========================================
           APPROVE MOBILE MONEY PAYMENT
        ========================================= */

        approveButton.addEventListener("click", async () => {

            const confirmed = window.confirm(
                "Have you personally confirmed that this transaction was received in your Mobile Money account?"
            );

            if (!confirmed) return;

            approveButton.disabled = true;
            rejectButton.disabled = true;

            approveButton.textContent = "Approving...";

            try {

                const {
                    data: { user },
                    error: authError
                } = await supabase.auth.getUser();

                if (authError) throw authError;

                if (!user) {
                    throw new Error("Admin session not found.");
                }

                const { data, error } = await supabase
                    .from("orders")
                    .update({
                        payment_status: "paid",
                        payment_verified_at: new Date().toISOString(),
                        payment_verified_by: user.id,
                        payment_rejection_reason: null
                    })
                    .eq("id", order.id)
                    .eq("payment_status", "pending")
                    .select("id");

                if (error) throw error;

                if (!data || data.length === 0) {
                    throw new Error(
                        "This payment has already been processed or is no longer pending."
                    );
                }

                await loadOrders();

                showGlobalMessage(
                    "Mobile Money payment approved successfully."
                );

                const updatedOrder = allOrders.find(
                    item => item.id === order.id
                );

                if (updatedOrder) {
                    openAdminOrderDetails(updatedOrder);
                }

            } catch (error) {

                console.error(
                    "Payment approval error:",
                    error
                );

                showGlobalMessage(
                    error.message || "Could not approve payment."
                );

                approveButton.disabled = false;
                rejectButton.disabled = false;

                approveButton.textContent = "Approve Payment";
            }
        });

        /* =========================================
           REJECT MOBILE MONEY PAYMENT
        ========================================= */

        rejectButton.addEventListener("click", async () => {

            const reason = window.prompt(
                "Enter the reason for rejecting this payment:"
            );

            if (!reason || !reason.trim()) return;

            const confirmed = window.confirm(
                "Are you sure you want to reject this Mobile Money payment?"
            );

            if (!confirmed) return;

            approveButton.disabled = true;
            rejectButton.disabled = true;

            rejectButton.textContent = "Rejecting...";

            try {

                const {
                    data: { user },
                    error: authError
                } = await supabase.auth.getUser();

                if (authError) throw authError;

                if (!user) {
                    throw new Error("Admin session not found.");
                }

                const { data, error } = await supabase
                    .from("orders")
                    .update({
                        payment_status: "failed",
                        payment_verified_at: new Date().toISOString(),
                        payment_verified_by: user.id,
                        payment_rejection_reason: reason.trim()
                    })
                    .eq("id", order.id)
                    .eq("payment_status", "pending")
                    .select("id");

                if (error) throw error;

                if (!data || data.length === 0) {
                    throw new Error(
                        "This payment has already been processed or is no longer pending."
                    );
                }

                await loadOrders();

                showGlobalMessage(
                    "Mobile Money payment rejected."
                );

                const updatedOrder = allOrders.find(
                    item => item.id === order.id
                );

                if (updatedOrder) {
                    openAdminOrderDetails(updatedOrder);
                }

            } catch (error) {

                console.error(
                    "Payment rejection error:",
                    error
                );

                showGlobalMessage(
                    error.message || "Could not reject payment."
                );

                approveButton.disabled = false;
                rejectButton.disabled = false;

                rejectButton.textContent = "Reject Payment";
            }
        });

        /* Add buttons */

        actions.append(
            approveButton,
            rejectButton
        );

        section.append(
            instruction,
            actions
        );
    }

    container.appendChild(section);
}


/* =========================================================
   OPEN ADMIN ORDER DETAILS
========================================================= */

function openAdminOrderDetails(order) {

    addAdminOrderStyles();

    const modal = createAdminOrderModal();

    /* =========================================
       ORDER REFERENCE
    ========================================= */

    $("adminOrderReference").textContent =
        order.order_reference || order.id;

    /* =========================================
       ORDER PRODUCTS
    ========================================= */

    renderAdminOrderProducts(order);

    /* =========================================
       CUSTOMER INFORMATION
    ========================================= */

    const customer = $("adminOrderCustomer");

    customer.replaceChildren();

    const customerGrid = document.createElement("div");

    customerGrid.className = "admin-order-info-grid";

    customerGrid.append(
        createOrderInfoItem(
            "Customer Name",
            order.customer_name
        ),

        createOrderInfoItem(
            "Email Address",
            order.customer_email
        ),

        createOrderInfoItem(
            "Phone Number",
            order.customer_phone
        ),

        createOrderInfoItem(
            "Delivery Region",
            order.delivery_region
        ),

        createOrderInfoItem(
            "Delivery Town",
            order.delivery_town
        ),

        createOrderInfoItem(
            "Delivery Address",
            order.delivery_address
        )
    );

    customer.appendChild(customerGrid);

    /* =========================================
       ORDER INFORMATION
    ========================================= */

    const information = $("adminOrderInformation");

    information.replaceChildren();

    const infoGrid = document.createElement("div");

    infoGrid.className = "admin-order-info-grid";

    infoGrid.append(
        createOrderInfoItem(
            "Order Reference",
            order.order_reference || order.id
        ),

        createOrderInfoItem(
            "Payment Status",
            order.payment_status
        ),

        createOrderInfoItem(
            "Order Status",
            order.order_status
        ),

        createOrderInfoItem(
            "Order Date",
            formatDate(order.created_at)
        )
    );

    information.appendChild(infoGrid);

    /* =========================================
       MOBILE MONEY VERIFICATION
    ========================================= */

    renderAdminMomoVerification(
        order,
        information
    );

    /* =========================================
       ORDER TOTAL
    ========================================= */

    $("adminOrderTotal").textContent =
        formatMoney(order.total_amount);

    /* =========================================
       DISPLAY MODAL
    ========================================= */

    modal.hidden = false;

    document.body.style.overflow = "hidden";
}



/* =========================================================
   17. FLASH SALES
========================================================= */

async function loadFlashSales() {
    hideTableMessage(salesMessage);

    const { data, error } = await supabase
        .from("store_flash_sales")
        .select(`
            id,
            product_id,
            discount_percentage,
            starts_at,
            ends_at,
            is_active,
            created_at,
            product:store_products(name)
        `)
        .order("created_at", { ascending: false });

    if (error) throw error;

    allFlashSales = data || [];

    renderFlashSales();
    updateFlashSaleProductOptions();
}

function updateFlashSaleProductOptions() {
    if (!saleProduct) return;

    const selected = saleProduct.value;

    saleProduct.replaceChildren();

    const placeholder = document.createElement("option");

    placeholder.value = "";
    placeholder.textContent = "Select a product";

    saleProduct.appendChild(placeholder);

    allProducts.forEach(product => {
        const option = document.createElement("option");

        option.value = product.id;
        option.textContent =
            `${product.name} — ${formatMoney(product.price)}`;

        saleProduct.appendChild(option);
    });

    if (allProducts.some(product => product.id === selected)) {
        saleProduct.value = selected;
    }
}

function getFlashSaleStatus(sale) {
    if (!sale.is_active) return "inactive";

    const now = Date.now();
    const start = new Date(sale.starts_at).getTime();
    const end = new Date(sale.ends_at).getTime();

    if (
        !Number.isFinite(start) ||
        !Number.isFinite(end)
    ) {
        return "invalid";
    }

    if (now < start) return "upcoming";
    if (now >= end) return "expired";

    return "active";
}

function renderFlashSales() {
    if (!flashSalesTableBody) return;

    flashSalesTableBody.replaceChildren();

    if (!allFlashSales.length) {
        showEmptyRow(
            flashSalesTableBody,
            "No flash sales have been created.",
            6
        );
        return;
    }

    allFlashSales.forEach(sale => {
        const row = document.createElement("tr");

        row.append(
            createCell(sale.product?.name || "Product unavailable"),
            createCell(`${sale.discount_percentage}%`),
            createCell(formatDate(sale.starts_at)),
            createCell(formatDate(sale.ends_at))
        );

        const statusCell = document.createElement("td");

        statusCell.appendChild(
            createStatusBadge(getFlashSaleStatus(sale))
        );

        row.appendChild(statusCell);

        const actionCell = document.createElement("td");
        const group = document.createElement("div");

        group.className = "button-group";

        group.append(
            createActionButton(
                sale.is_active ? "Deactivate" : "Activate",
                "toggle-sale",
                sale.id
            ),
            createActionButton(
                "Delete",
                "delete-sale",
                sale.id,
                "danger-button"
            )
        );

        actionCell.appendChild(group);
        row.appendChild(actionCell);

        flashSalesTableBody.appendChild(row);
    });
}

addFlashSaleButton?.addEventListener("click", () => {
    flashSaleForm?.reset();

    hideMessage($("saleFormMessage"));

    updateFlashSaleProductOptions();

    if (!allProducts.length) {
        showMessage(
            $("saleFormMessage"),
            "Add a product before creating a flash sale.",
            "error"
        );
    }

    openModal(flashSaleModal);
});

flashSaleForm?.addEventListener("submit", async event => {
    event.preventDefault();

    const formMessage = $("saleFormMessage");

    hideMessage(formMessage);

    const productIdValue = saleProduct?.value;
    const discount = Number(saleDiscount?.value);

    const start = new Date(saleStart?.value);
    const end = new Date(saleEnd?.value);

    if (!productIdValue) {
        showMessage(
            formMessage,
            "Please select a product.",
            "error"
        );
        return;
    }

    if (
        !Number.isFinite(discount) ||
        discount <= 0 ||
        discount >= 100
    ) {
        showMessage(
            formMessage,
            "Discount must be between 1 and 99 percent.",
            "error"
        );
        return;
    }

    if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        end <= start
    ) {
        showMessage(
            formMessage,
            "The end date must be later than the start date.",
            "error"
        );
        return;
    }

    const saleData = {
        product_id: productIdValue,
        discount_percentage: discount,
        starts_at: start.toISOString(),
        ends_at: end.toISOString(),
        is_active: true
    };

    setButtonLoading(saveFlashSaleButton, true, "Creating...");

    try {
        const { data: authData, error: authError } =
            await supabase.auth.getUser();

        if (authError) throw authError;

        if (!authData?.user) {
            throw new Error("Your administrator session has expired.");
        }

        const { error: adminError } =
            await supabase.rpc("is_store_admin");

        if (adminError) throw adminError;

        const { error } = await supabase
            .from("store_flash_sales")
            .insert(saleData);

        if (error) throw error;

        closeModal(flashSaleModal);

        await loadFlashSales();

        showGlobalMessage("Flash sale created successfully.");

    } catch (error) {
        console.error("FLASH SALE CREATION ERROR:", error);

        showMessage(
            formMessage,
            error.message || "Unable to create flash sale.",
            "error"
        );

    } finally {
        setButtonLoading(saveFlashSaleButton, false);
    }
});

flashSalesTableBody?.addEventListener("click", async event => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const { action, id } = button.dataset;

    if (action === "toggle-sale") {
        await toggleFlashSale(id);
    }

    if (action === "delete-sale") {
        await deleteFlashSale(id);
    }
});

async function toggleFlashSale(id) {
    const sale = allFlashSales.find(item => item.id === id);

    if (!sale) return;

    const { error } = await supabase
        .from("store_flash_sales")
        .update({ is_active: !sale.is_active })
        .eq("id", id);

    if (error) {
        showGlobalMessage(error.message);
        return;
    }

    await loadFlashSales();

    showGlobalMessage("Flash sale status updated.");
}

async function deleteFlashSale(id) {
    if (!window.confirm(
        "Are you sure you want to delete this flash sale?"
    )) return;

    const { error } = await supabase
        .from("store_flash_sales")
        .delete()
        .eq("id", id);

    if (error) {
        showGlobalMessage(error.message);
        return;
    }

    await loadFlashSales();

    showGlobalMessage("Flash sale deleted successfully.");
}


/* =========================================================
   18. CUSTOMER MANAGEMENT
========================================================= */

const customerElements = {
    refresh: $("refreshCustomersButton"),
    search: $("customerSearchInput"),
    filter: $("customerTypeFilter"),
    message: $("customersMessage"),
    table: $("customersTableBody"),

    total: $("customerTotal"),
    administrators: $("administratorCustomerTotal"),
    registered: $("registeredCustomerTotal"),
    guests: $("guestCustomerTotal"),
    orders: $("customerOrderTotal"),

    profile: $("customerProfilePanel"),
    profileName: $("customerProfileName"),
    profileType: $("customerProfileType"),
    profileOrders: $("profileCustomerOrders"),
    profileSpent: $("profileCustomerSpent"),
    profileEmail: $("profileCustomerEmail"),
    profilePhone: $("profileCustomerPhone"),
    profileJoined: $("profileCustomerJoined"),
    profileLastSignIn: $("profileCustomerLastSignIn"),
    profileAddress: $("profileCustomerAddress"),
    history: $("customerOrderHistoryBody"),
    closeProfile: $("closeCustomerProfile")
};

function customerText(value) {
    if (
        value === null ||
        value === undefined ||
        String(value).trim() === "" ||
        String(value).trim() === "—"
    ) {
        return "Not provided";
    }

    return String(value).trim();
}

function customerDate(value) {
    return value ? formatDate(value) : "Not provided";
}

function customerTypeLabel(type) {
    const labels = {
        registered: "Registered Customer",
        administrator: "Administrator",
        guest: "Guest Customer"
    };

    return labels[type] || "Unknown";
}

function renderCustomerStatistics() {
    if (customerElements.total) {
        customerElements.total.textContent = storeCustomers.length;
    }

    if (customerElements.registered) {
        customerElements.registered.textContent =
            storeCustomers.filter(c => c.type === "registered").length;
    }

    if (customerElements.administrators) {
        customerElements.administrators.textContent =
            storeCustomers.filter(c => c.type === "administrator").length;
    }

    if (customerElements.guests) {
        customerElements.guests.textContent =
            storeCustomers.filter(c => c.type === "guest").length;
    }

    if (customerElements.orders) {
        customerElements.orders.textContent =
            storeCustomers.reduce(
                (sum, customer) =>
                    sum + Number(customer.order_count || 0),
                0
            );
    }
}

function renderCustomers() {
    const body = customerElements.table;

    if (!body) return;

    const query = (customerElements.search?.value || "")
        .trim()
        .toLowerCase();

    const type = customerElements.filter?.value || "";

    const filtered = storeCustomers.filter(customer => {
        const searchable = [
            customer.name,
            customer.email,
            customer.phone
        ].join(" ").toLowerCase();

        return searchable.includes(query) &&
            (!type || customer.type === type);
    });

    body.replaceChildren();

    if (!filtered.length) {
        showEmptyRow(body, "No matching records found.", 8);
        return;
    }

    filtered.forEach(customer => {
        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        const name = document.createElement("strong");

        name.textContent = customer.name || "Unnamed account";

        nameCell.appendChild(name);

        row.append(
            nameCell,
            createCell(customerText(customer.email)),
            createCell(customerText(customer.phone))
        );

        const typeCell = document.createElement("td");

        typeCell.appendChild(
            createStatusBadge(customer.type)
        );

        row.appendChild(typeCell);

        row.append(
            createCell(String(customer.order_count || 0)),
            createCell(formatMoney(customer.total_spent || 0)),
            createCell(customerDate(customer.last_order_at))
        );

        const actionCell = document.createElement("td");

        actionCell.appendChild(
            createActionButton(
                "View Profile",
                "view-customer",
                customer.id
            )
        );

        row.appendChild(actionCell);
        body.appendChild(row);
    });
}

async function loadCustomers() {
    if (!currentAdmin) {
        showMessage(
            customerElements.message,
            "Administrator verification is required.",
            "error"
        );
        return;
    }

    if (customersLoading) return;

    customersLoading = true;

    setButtonLoading(
        customerElements.refresh,
        true,
        "Loading accounts..."
    );

    showMessage(
        customerElements.message,
        "Retrieving customer and administrator records...",
        "info"
    );

    if (customerElements.table) {
        showEmptyRow(
            customerElements.table,
            "Loading account records...",
            8
        );
    }

    try {
        const { data, error } = await supabase.functions.invoke(
            "admin-customer-records",
            { body: {} }
        );

        if (error) throw error;

        if (
            !data ||
            data.success !== true ||
            !Array.isArray(data.customers)
        ) {
            throw new Error(
                data?.error ||
                "The account service returned an invalid response."
            );
        }

        storeCustomers = data.customers;

        renderCustomerStatistics();
        renderCustomers();

        showMessage(
            customerElements.message,
            `${storeCustomers.length} account record(s) loaded successfully.`,
            "success"
        );

    } catch (error) {
        console.error("CUSTOMER RECORDS ERROR:", error);

        storeCustomers = [];

        renderCustomerStatistics();

        if (customerElements.table) {
            showEmptyRow(
                customerElements.table,
                "Account records could not be loaded.",
                8
            );
        }

        showMessage(
            customerElements.message,
            error.message || "Unable to load account records.",
            "error"
        );

    } finally {
        customersLoading = false;

        setButtonLoading(
            customerElements.refresh,
            false
        );
    }
}

function openCustomerProfile(customerId) {
    const customer = storeCustomers.find(
        item => String(item.id) === String(customerId)
    );

    if (!customer || !customerElements.profile) return;

    customerElements.profile.hidden = false;

    if (customerElements.profileName) {
        customerElements.profileName.textContent =
            customer.name || "Unnamed account";
    }

    if (customerElements.profileType) {
        customerElements.profileType.textContent =
            customerTypeLabel(customer.type);
    }

    if (customerElements.profileOrders) {
        customerElements.profileOrders.textContent =
            String(customer.order_count || 0);
    }

    if (customerElements.profileSpent) {
        customerElements.profileSpent.textContent =
            formatMoney(customer.total_spent || 0);
    }

    if (customerElements.profileEmail) {
        customerElements.profileEmail.textContent =
            customerText(customer.email);
    }

    if (customerElements.profilePhone) {
        customerElements.profilePhone.textContent =
            customerText(customer.phone);
    }

    if (customerElements.profileJoined) {
        customerElements.profileJoined.textContent =
            customerDate(customer.created_at);
    }

    if (customerElements.profileLastSignIn) {
        customerElements.profileLastSignIn.textContent =
            customerDate(customer.last_sign_in_at);
    }

    if (customerElements.profileAddress) {
        customerElements.profileAddress.textContent =
            customerText(customer.last_delivery_address);
    }

    const history = customerElements.history;

    if (history) {
        history.replaceChildren();

        const orders = Array.isArray(customer.order_history)
            ? customer.order_history
            : [];

        if (!orders.length) {
            showEmptyRow(
                history,
                "This account has no linked orders.",
                5
            );
        } else {
            orders.forEach(order => {
                const row = document.createElement("tr");

                row.append(
                    createCell(order.order_reference || order.id),
                    createCell(customerDate(order.created_at)),
                    createCell(formatMoney(order.total_amount)),
                    createCell(order.payment_status || "—"),
                    createCell(order.order_status || "—")
                );

                history.appendChild(row);
            });
        }
    }

    customerElements.profile.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

customerElements.table?.addEventListener("click", event => {
    const button = event.target.closest(
        'button[data-action="view-customer"]'
    );

    if (button) {
        openCustomerProfile(button.dataset.id);
    }
});

customerElements.search?.addEventListener("input", renderCustomers);
customerElements.filter?.addEventListener("change", renderCustomers);
customerElements.refresh?.addEventListener("click", loadCustomers);

customerElements.closeProfile?.addEventListener("click", () => {
    if (customerElements.profile) {
        customerElements.profile.hidden = true;
    }
});


/* =========================================================
   PAYSTACK PAYMENT SETTINGS
========================================================= */

async function loadPaystackSettings() {
    const form = $("paystackSettingsForm");
    if (!form) return;

    const message = $("paystackSettingsMessage");

    try {
        showMessage(message, "Loading Paystack settings...", "info");

        const { data, error } = await supabase
            .from("store_payment_settings")
            .select("paystack_enabled")
            .eq("id", true)
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            throw new Error("Payment settings record was not found.");
        }

        $("paystackEnabled").checked =
            data.paystack_enabled !== false;

        showMessage(message, "Paystack settings loaded.", "success");

    } catch (error) {
        console.error("PAYSTACK SETTINGS LOAD ERROR:", error);

        showMessage(
            message,
            error.message || "Unable to load Paystack settings.",
            "error"
        );
    }
}


$("paystackSettingsForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const enabled = $("paystackEnabled").checked;
    const message = $("paystackSettingsMessage");
    const saveButton = $("savePaystackSettingsButton");

    setButtonLoading(saveButton, true, "Saving settings...");

    try {
        const { data, error } = await supabase
            .from("store_payment_settings")
            .update({
                paystack_enabled: enabled,
                updated_at: new Date().toISOString()
            })
            .eq("id", true)
            .select()
            .single();

        if (error) throw error;

        if (!data) {
            throw new Error("Paystack settings were not saved.");
        }

        showMessage(
            message,
            enabled
                ? "Paystack payments have been enabled."
                : "Paystack payments have been disabled.",
            "success"
        );

    } catch (error) {
        console.error("PAYSTACK SETTINGS SAVE ERROR:", error);

        showMessage(
            message,
            error.message || "Unable to save Paystack settings.",
            "error"
        );

    } finally {
        setButtonLoading(saveButton, false);
    }
});


/* =========================================================
   MOBILE MONEY SETTINGS
========================================================= */

async function loadMomoSettings() {
    const form = $("momoSettingsForm");
    if (!form) return;

    const message = $("momoSettingsMessage");

    try {
        showMessage(message, "Loading Mobile Money settings...", "info");

        const { data, error } = await supabase
            .from("store_payment_settings")
            .select(`
                id,
                momo_enabled,
                momo_network,
                momo_account_name,
                momo_number,
                is_enabled
            `)
            .eq("id", true)
            .maybeSingle();

        if (error) throw error;

        if (!data) {
            throw new Error("Mobile Money settings record was not found.");
        }

        $("momoEnabled").checked =
            data.momo_enabled === true &&
            data.is_enabled === true;

        $("momoNetwork").value = data.momo_network || "";
        $("momoAccountName").value = data.momo_account_name || "";
        $("momoNumber").value = data.momo_number || "";

        showMessage(message, "Mobile Money settings loaded.", "success");

    } catch (error) {
        console.error("MOBILE MONEY SETTINGS LOAD ERROR:", error);

        showMessage(
            message,
            error.message || "Unable to load Mobile Money settings.",
            "error"
        );
    }
}


$("momoSettingsForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const enabled = $("momoEnabled").checked;
    const network = $("momoNetwork").value;
    const accountName = $("momoAccountName").value.trim();
    const momoNumber = $("momoNumber").value.trim();

    const message = $("momoSettingsMessage");
    const saveButton = $("saveMomoSettingsButton");

    if (enabled && (!network || !accountName || !momoNumber)) {
        showMessage(
            message,
            "Enter the network, account name and receiving number before enabling Mobile Money.",
            "error"
        );
        return;
    }

    setButtonLoading(saveButton, true, "Saving settings...");

    try {
        const { data: { user }, error: authError } =
            await supabase.auth.getUser();

        if (authError) throw authError;
        if (!user) throw new Error("Please sign in again.");

        const { data, error } = await supabase
            .from("store_payment_settings")
            .update({
               momo_enabled: enabled,
               is_enabled: enabled,
               momo_network: network || null,
               momo_account_name: accountName || null,
               momo_number: momoNumber || null,
               updated_at: new Date().toISOString(),
               updated_by: user.id
            })
            .eq("id", true)
            .select()
            .single();

        if (error) throw error;
        if (!data) {
            throw new Error("Settings were not saved.");
        }

        showMessage(
            message,
            enabled
                ? "Manual Mobile Money payments have been enabled successfully."
                : "Manual Mobile Money payments have been disabled.",
            "success"
        );

    } catch (error) {
        console.error("MOBILE MONEY SETTINGS SAVE ERROR:", error);

        showMessage(
            message,
            error.message || "Unable to save Mobile Money settings.",
            "error"
        );

    } finally {
        setButtonLoading(saveButton, false);
    }
});


/* =========================================================
   19. REFRESH BUTTONS
========================================================= */

refreshDashboardButton?.addEventListener("click", async () => {
    setButtonLoading(
        refreshDashboardButton,
        true,
        "Refreshing..."
    );

    try {
        await loadDashboardData();

    } finally {
        setButtonLoading(refreshDashboardButton, false);
    }
});

refreshOrdersButton?.addEventListener("click", async () => {
    setButtonLoading(
        refreshOrdersButton,
        true,
        "Loading..."
    );

    try {
        await loadOrders();
        updateDashboardStatistics();

    } catch (error) {
        showGlobalMessage(error.message);

    } finally {
        setButtonLoading(refreshOrdersButton, false);
    }
});

/* =================================================
   REFRESH ORDER RECEIPTS
================================================= */

refreshReceiptsButton?.addEventListener("click", async () => {
    setButtonLoading(
        refreshReceiptsButton,
        true,
        "Loading..."
    );

    try {
        await loadOrders();
        renderReceipts();

    } catch (error) {
        showGlobalMessage(error.message);

    } finally {
        setButtonLoading(refreshReceiptsButton, false);
    }
});

/* =========================================================
   20. START APPLICATION
========================================================= */

restoreAdminSession();

})();
