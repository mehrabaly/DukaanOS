
import { supabase } from "./supabase.js";

// ==========================================
// DUKAANOS PRODUCT MANAGEMENT
// ==========================================

let products = [];
let currentProfile = null;
let currentContainer = null;
let currentMode = "all";
let loadVersion = 0;
let saving = false;


// ==========================================
// HELPER FUNCTIONS
// ==========================================

function money(value) {

    return "Rs " + Number(value || 0).toLocaleString(
        "en-PK",
        {
            maximumFractionDigits: 2
        }
    );

}

function escapeHTML(value) {

    return String(value ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");

}

function canManage() {

    return currentProfile?.is_active === true &&
        ["owner", "admin"].includes(currentProfile.role) &&
        currentContainer?.isConnected === true;

}

function notify(message) {

    let toast = document.querySelector("#productToast");

    if (!toast) {

        toast = document.createElement("div");

        toast.id = "productToast";

        toast.setAttribute("role", "status");

        toast.style.cssText = `
            position:fixed;
            bottom:25px;
            right:25px;
            padding:16px 22px;
            background:var(--accent);
            color:var(--accent-text);
            border-radius:12px;
            font-weight:600;
            z-index:1000;
            max-width:90%;
        `;

        document.body.appendChild(toast);

    }

    toast.textContent = message;

    toast.hidden = false;

    clearTimeout(toast.hideTimer);

    toast.hideTimer = setTimeout(() => {

        toast.hidden = true;

    }, 3500);

}

function errorMessage(error) {

    if (error.code === "23505") {

        return "A product with this name or SKU already exists.";

    }

    if (error.code === "23503") {

        return "This product has transaction history. Archive it instead.";

    }

    if (error.code === "42501") {

        return "You do not have permission for this operation.";

    }

    if (error.code === "23514") {

        return "One or more product values are invalid.";

    }

    if (error.code === "PGRST116") {

        return "The product changed or the operation was not permitted. Refresh and try again.";

    }

    return error.message || "Database operation failed.";

}


// ==========================================
// READ PRODUCTS FROM SUPABASE
// ==========================================

async function retrieveProducts() {

    const records = [];

    const pageSize = 500;

    let offset = 0;

    while (true) {

        const { data, error } = await supabase
            .from("products")
            .select("*")
            .order("created_at", { ascending: false })
            .order("id")
            .range(offset, offset + pageSize - 1);

        if (error) throw error;

        records.push(...data);

        if (data.length < pageSize) break;

        offset += pageSize;

    }

    return records;

}


// ==========================================
// LOAD INVENTORY SCREEN
// ==========================================

export async function loadInventory(
    container,
    profile,
    lowOnly = false
) {

    const version = ++loadVersion;

    currentContainer = container;
    currentProfile = profile;
    currentMode = lowOnly ? "low" : "all";

    products = [];

    container.innerHTML = `
        <div class="panel">
            <p>Loading inventory...</p>
        </div>
    `;

    try {

        const records = await retrieveProducts();

        if (
            !container.isConnected ||
            version !== loadVersion
        ) return;

        products = records;

        renderInventory();

    } catch (error) {

        if (!container.isConnected) return;

        container.innerHTML = `
            <div class="panel">
                <h2>Unable to load inventory</h2>
                <p>${escapeHTML(errorMessage(error))}</p>

                <button
                    class="primary"
                    onclick="showPage()"
                    style="margin-top:15px;">
                    Retry
                </button>
            </div>
        `;

    }

}


// ==========================================
// INVENTORY SUMMARY
// ==========================================

function renderInventory() {

    if (!currentContainer?.isConnected) return;

    const active = products.filter(p => p.is_active);

    const archived = products.filter(p => !p.is_active);

    const low = active.filter(p => p.is_low_stock);

    const units = active.reduce(
        (sum, p) => sum + Number(p.stock_quantity),
        0
    );

    const valuation = active.reduce(
        (sum, p) =>
            sum + Number(p.stock_quantity) * Number(p.cost_price),
        0
    );

    currentContainer.innerHTML = `

        <div class="grid">

            <article>
                <p>Active products</p>
                <strong>${active.length}</strong>
                <small>${units} units available</small>
            </article>

            <article>
                <p>Low-stock products</p>
                <strong>${low.length}</strong>
                <small>
                    ${active.filter(p =>
                        p.stock_quantity === 0
                    ).length} out of stock
                </small>
            </article>

            <article>
                <p>Inventory value</p>
                <strong>${money(valuation)}</strong>
                <small>Based on product cost</small>
            </article>

        </div>

        <div class="tabs" style="flex-wrap:wrap;">

            <button id="allProducts">
                All products (${active.length})
            </button>

            <button id="lowProducts">
                Low stock (${low.length})
            </button>

            ${canManage() ? `
                <button id="archivedProducts">
                    Archived (${archived.length})
                </button>
            ` : ""}

        </div>

        <div class="panel">

            <div class="row">

                <input
                    type="search"
                    id="productSearch"
                    placeholder="Search name, SKU or category..."
                    aria-label="Search products"
                >

                <button id="refreshInventory">
                    Refresh
                </button>

            </div>

            <div class="scroll">

                <table>

                    <thead>
                        <tr>
                            <th>Product</th>
                            <th>SKU</th>
                            <th>Category</th>
                            <th>Stock</th>
                            <th>Minimum</th>
                            <th>Cost price</th>
                            <th>Selling price</th>
                            <th>Status</th>

                            ${canManage()
                                ? "<th>Actions</th>"
                                : ""}
                        </tr>
                    </thead>

                    <tbody id="productRows"></tbody>

                </table>

            </div>

            <p id="inventoryEmpty" hidden
               style="padding:30px;text-align:center;">
            </p>

        </div>
    `;

    currentContainer.querySelector("#productSearch")
        .addEventListener("input", renderRows);

    currentContainer.querySelector("#allProducts")
        .onclick = () => {

            currentMode = "all";
            renderRows();

        };

    currentContainer.querySelector("#lowProducts")
        .onclick = () => {

            currentMode = "low";
            renderRows();

        };

    const archiveButton =
        currentContainer.querySelector("#archivedProducts");

    if (archiveButton) {

        archiveButton.onclick = () => {

            currentMode = "archived";
            renderRows();

        };

    }

    currentContainer.querySelector("#refreshInventory")
        .onclick = refreshInventory;

    renderRows();

}


// ==========================================
// PRODUCT SEARCH AND FILTERING
// ==========================================

function renderRows() {

    if (!currentContainer?.isConnected) return;

    const search = currentContainer
        .querySelector("#productSearch")
        .value
        .trim()
        .toLowerCase();

    let filtered = products.filter(product => {

        if (currentMode === "archived") {
            return !product.is_active && canManage();
        }

        if (currentMode === "low") {
            return product.is_active && product.is_low_stock;
        }

        return product.is_active;

    });

    filtered = filtered.filter(product => {

        const text = [
            product.name,
            product.sku,
            product.category,
            product.unit
        ].join(" ").toLowerCase();

        return text.includes(search);

    });

    const rows = currentContainer.querySelector("#productRows");

    const empty = currentContainer.querySelector("#inventoryEmpty");

    currentContainer.querySelector("#allProducts")
        .classList.toggle("active", currentMode === "all");

    currentContainer.querySelector("#lowProducts")
        .classList.toggle("active", currentMode === "low");

    currentContainer.querySelector("#archivedProducts")
        ?.classList.toggle("active", currentMode === "archived");

    rows.innerHTML = filtered.map(product => {

        let status = "<i>In stock</i>";

        if (!product.is_active) {

            status = '<i class="warn">Archived</i>';

        } else if (product.stock_quantity === 0) {

            status = '<i class="warn">Out of stock</i>';

        } else if (product.is_low_stock) {

            status = '<i class="warn">Low stock</i>';

        }

        return `

            <tr>

                <td>
                    ${escapeHTML(product.name)}
                    <br>
                    <small>${escapeHTML(product.unit)}</small>
                </td>

                <td>${escapeHTML(product.sku || "-")}</td>

                <td>${escapeHTML(product.category)}</td>

                <td>${product.stock_quantity}</td>

                <td>${product.minimum_stock}</td>

                <td>${money(product.cost_price)}</td>

                <td>${money(product.selling_price)}</td>

                <td>${status}</td>

                ${canManage() ? `

                    <td>

                        ${product.is_active ? `

                            <button
                                data-action="edit"
                                data-id="${product.id}">
                                Edit
                            </button>

                            <button
                                data-action="archive"
                                data-id="${product.id}">
                                Archive
                            </button>

                            <button
    data-action="adjust"
    data-id="${product.id}">
    Adjust Stock
</button>

<button
    data-action="delete"
    data-id="${product.id}"
    style="color:var(--danger);">
    Delete
</button>

                        ` : `

                            <button
                                data-action="restore"
                                data-id="${product.id}">
                                Restore
                            </button>

                        `}

                    </td>

                ` : ""}

            </tr>

        `;

    }).join("");

    empty.hidden = filtered.length > 0;

    if (search) {

        empty.textContent = "No matching products found.";

    } else if (currentMode === "archived") {

        empty.textContent = "No archived products.";

    } else if (currentMode === "low") {

        empty.textContent = "No low-stock products.";

    } else {

        empty.textContent =
            "No products added yet. Add your first product.";

    }

    rows.querySelectorAll("button[data-action]")
        .forEach(button => {

            button.onclick = () => {

                const id = button.dataset.id;

                const action = button.dataset.action;

                if (action === "edit") {
                    openProductForm(id);
                }

                if (action === "archive") {
                    changeProductStatus(id, false);
                }

                if (action === "restore") {
                    changeProductStatus(id, true);
                }

                if (action === "adjust") {
                    openStockAdjustment(id);
                }

                if (action === "delete") {
                    deleteProduct(id);
                }

            };

        });

}


// ==========================================
// ADD AND EDIT PRODUCT FORM
// ==========================================

export function openProductForm(id = null) {

    if (!canManage()) {

        alert("You do not have permission to manage products.");

        return;
    }

    if (saving) return;

    const product = id
        ? products.find(p => p.id === id)
        : null;

    if (id && !product) return;

    const modal = document.querySelector("#box");

    modal.innerHTML = `

        <form id="productForm">

            <h2>
                ${product ? "Edit product" : "Add product"}
            </h2>

            <p>
                ${product
                    ? "Update product information."
                    : "Enter your product details."}
            </p>

            <label>
                Product name *

                <input
                    name="name"
                    type="text"
                    required
                    maxlength="150"
                    placeholder="e.g. Basmati Rice 1 kg"
                    value="${escapeHTML(product?.name || "")}"
                >
            </label>

            <label>
                SKU / Product code

                <input
                    name="sku"
                    type="text"
                    maxlength="50"
                    placeholder="e.g. RICE-001"
                    value="${escapeHTML(product?.sku || "")}"
                >
            </label>

            <label>
                Category *

                <input
                    name="category"
                    type="text"
                    required
                    maxlength="80"
                    list="categoryList"
                    value="${escapeHTML(
                        product?.category || "General"
                    )}"
                >

                <datalist id="categoryList">
                    <option value="General">
                    <option value="Groceries">
                    <option value="Beverages">
                    <option value="Dairy">
                    <option value="Snacks">
                    <option value="Electronics">
                    <option value="Household">
                    <option value="Personal Care">
                    <option value="Stationery">
                </datalist>

            </label>

            <label>
                Measurement unit *

                <input
                    name="unit"
                    type="text"
                    required
                    maxlength="30"
                    list="unitList"
                    value="${escapeHTML(
                        product?.unit || "Piece"
                    )}"
                >

                <datalist id="unitList">
                    <option value="Piece">
                    <option value="Packet">
                    <option value="Box">
                    <option value="Bottle">
                    <option value="Bag">
                    <option value="Kilogram">
                    <option value="Litre">
                    <option value="Dozen">
                </datalist>

            </label>

            <label>
                ${product
                    ? "Current stock"
                    : "Opening stock *"}

                <input
                    name="stock"
                    type="number"
                    min="0"
                    max="2147483647"
                    step="1"
                    required
                    value="${product?.stock_quantity ?? 0}"
                    ${product ? "readonly" : ""}
                >
            </label>

            <label>
                Minimum stock level *

                <input
                    name="minimum"
                    type="number"
                    min="0"
                    step="1"
                    max="2147483647"
                    required
                    value="${product?.minimum_stock ?? 5}"
                >
            </label>

            <label>
                Cost price (Rs) *

                <input
                    name="cost"
                    type="number"
                    min="0"
                    max="9999999999.9999"
                    step="${product ? "0.0001" : "0.01"}"
                    required
                    placeholder="0.00"
                    value="${product?.cost_price ?? ""}"
                    ${product ? "readonly" : ""}
                >
            </label>

            <label>
                Selling price (Rs) *

                <input
                    name="selling"
                    type="number"
                    min="0.01"
                    max="9999999999.99"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value="${product?.selling_price ?? ""}"
                >
            </label>

            <div style="
                background:var(--secondary);
                padding:15px;
                border-radius:10px;
                margin-bottom:15px;
            ">

                <p>Estimated gross profit per unit</p>

                <strong id="unitProfit">
                    Rs 0
                </strong>

                <small id="profitMargin">
                    Gross margin: 0%
                </small>

            </div>

            ${product ? `
                <p style="margin-bottom:15px;">
                    Stock and cost are updated through
                    inventory transactions.
                </p>
            ` : ""}

            <p
                id="productError"
                role="alert"
                style="color:var(--danger);margin-bottom:12px;">
            </p>

            <div class="row">

                <button
                    type="button"
                    id="cancelProduct">
                    Cancel
                </button>

                <button
                    type="submit"
                    id="saveProduct"
                    class="primary">

                    ${product ? "Save changes" : "Add product"}

                </button>

            </div>

        </form>
    `;

    const form = modal.querySelector("#productForm");

    function calculateProfit() {

        const cost = Number(form.elements.cost.value);

        const selling = Number(form.elements.selling.value);

        const profit = selling - cost;

        const margin = selling > 0
            ? (profit / selling) * 100
            : 0;

        const profitElement =
            form.querySelector("#unitProfit");

        profitElement.textContent = money(profit);

        profitElement.style.color =
            profit < 0
                ? "var(--danger)"
                : "var(--accent)";

        form.querySelector("#profitMargin").textContent =
            "Gross margin: " + margin.toFixed(2) + "%";

    }

    form.addEventListener("input", calculateProfit);

    calculateProfit();

    form.querySelector("#cancelProduct").onclick = () => {

        modal.close();

    };

    form.onsubmit = event => {

        event.preventDefault();

        saveProduct(form, product);

    };

    modal.showModal();

    form.elements.name.focus();

}


// ==========================================
// CREATE AND UPDATE PRODUCTS
// ==========================================

async function saveProduct(form, product) {

    if (saving || !canManage()) return;

    const formData = new FormData(form);

    const errorBox = form.querySelector("#productError");

    const saveButton = form.querySelector("#saveProduct");

    errorBox.textContent = "";

    const name = String(formData.get("name")).trim();

    const category = String(formData.get("category")).trim();

    const unit = String(formData.get("unit")).trim();

    const sku = String(formData.get("sku"))
        .trim()
        .toUpperCase();

    const stock = Number(formData.get("stock"));

    const minimum = Number(formData.get("minimum"));

    const cost = Number(formData.get("cost"));

    const selling = Number(formData.get("selling"));

    if (!name || !category || !unit) {

        errorBox.textContent =
            "Product name, category and unit are required.";

        return;
    }

    if (
        !Number.isInteger(stock) ||
        !Number.isInteger(minimum) ||
        stock < 0 ||
        minimum < 0
    ) {

        errorBox.textContent =
            "Stock quantities must be non-negative whole numbers.";

        return;
    }

    if (
        !Number.isFinite(cost) ||
        !Number.isFinite(selling) ||
        cost < 0 ||
        selling <= 0
    ) {

        errorBox.textContent =
            "Please enter valid product prices.";

        return;
    }

    const duplicate = products.some(p =>

        p.id !== product?.id &&

        (
            p.name.trim().toLowerCase() === name.toLowerCase()
            ||
            (sku && p.sku?.toUpperCase() === sku)
        )

    );

    if (duplicate) {

        errorBox.textContent =
            "A product with this name or SKU already exists.";

        return;
    }

    const fields = {

        name: name,

        sku: sku || null,

        category: category,

        unit: unit,

        minimum_stock: minimum,

        selling_price: selling

    };

    saving = true;

    saveButton.disabled = true;

    saveButton.textContent = "Saving...";

    const container = currentContainer;

    try {

        let result;

        if (product) {

            result = await supabase
                .from("products")
                .update(fields)
                .eq("id", product.id)
                .eq("updated_at", product.updated_at)
                .select()
                .single();

        } else {

            result = await supabase
                .from("products")
                .insert({
                    ...fields,
                    stock_quantity: stock,
                    cost_price: cost
                })
                .select()
                .single();

        }

        if (result.error) throw result.error;

        if (!container.isConnected || !form.isConnected) {
            return;
        }

        document.querySelector("#box").close();

        notify(
            product
                ? "Product updated successfully."
                : "Product added successfully."
        );

        await refreshInventory();

    } catch (error) {

        errorBox.textContent = errorMessage(error);

    } finally {

        saving = false;

        saveButton.disabled = false;

        saveButton.textContent = product
            ? "Save changes"
            : "Add product";

    }

}


// ==========================================
// ARCHIVE AND RESTORE PRODUCTS
// ==========================================

async function changeProductStatus(id, active) {

    if (!canManage() || saving) return;

    const product = products.find(p => p.id === id);

    if (!product) return;

    const action = active ? "restore" : "archive";

    if (!active && product.stock_quantity > 0) {

        alert(
            "This product still has available stock. " +
            "Reduce its stock to zero through recorded " +
            "transactions before archiving."
        );

        return;
    }

    const confirmed = confirm(
        "Are you sure you want to " +
        action + " " + product.name + "?"
    );

    if (!confirmed) return;

    saving = true;

    try {

        let query = supabase
            .from("products")
            .update({ is_active: active })
            .eq("id", id)
            .eq("updated_at", product.updated_at);

        if (!active) {

            query = query.eq("stock_quantity", 0);

        }

        const { error } = await query
            .select()
            .single();

        if (error) throw error;

        notify(
            active
                ? "Product restored successfully."
                : "Product archived successfully."
        );

        await refreshInventory();

    } catch (error) {

        alert(errorMessage(error));

    } finally {

        saving = false;

    }

}


// ==========================================
// PERMANENT PRODUCT DELETION
// ==========================================


// ==========================================
// STOCK ADJUSTMENT MODAL
// ==========================================

function openStockAdjustment(id) {

    if (!canManage() || saving) return;

    const product = products.find(p => p.id === id);

    if (!product || !product.is_active) return;

    const modal = document.querySelector("#box");

    modal.innerHTML = `

        <form id="adjustStockForm">

            <h2>Adjust stock</h2>

            <p>${escapeHTML(product.name)}</p>

            <div style="
                background:var(--secondary);
                border-radius:12px;
                padding:18px;
                margin-top:18px;
            ">

                <p>Current stock</p>

                <strong>
                    ${product.stock_quantity}
                    ${escapeHTML(product.unit)}
                </strong>

                <small>
                    Current inventory value:
                    ${money(
                        product.stock_quantity *
                        product.cost_price
                    )}
                </small>

            </div>

            <label>

                New stock quantity *

                <input
                    type="number"
                    id="newStock"
                    min="0"
                    max="2147483647"
                    step="1"
                    required
                    value="${product.stock_quantity}"
                >

            </label>

            <label>

                Adjustment reason *

                <select id="adjustReason" required>

                    <option value="">
                        Select a reason
                    </option>

                    <option>Stock counting correction</option>

                    <option>Damaged products</option>

                    <option>Expired products</option>

                    <option>Lost or missing stock</option>

                    <option>Opening stock correction</option>

                    <option>Additional stock discovered</option>

                    <option>Other</option>

                </select>

            </label>

            <label>

                Additional notes

                <input
                    type="text"
                    id="adjustNotes"
                    maxlength="180"
                    placeholder="Optional explanation"
                >

            </label>

            <div style="
                background:var(--secondary);
                padding:16px;
                border-radius:12px;
                margin-bottom:15px;
            ">

                <p>Stock adjustment</p>

                <strong id="stockDifference">
                    0
                </strong>

                <small id="newInventoryValue"></small>

            </div>

            <p
                id="adjustError"
                role="alert"
                style="color:var(--danger);">
            </p>

            <div class="row">

                <button
                    type="button"
                    id="cancelAdjustment">
                    Cancel
                </button>

                <button
                    type="submit"
                    id="confirmAdjustment"
                    class="primary">
                    Save adjustment
                </button>

            </div>

        </form>

    `;

    const form = modal.querySelector("#adjustStockForm");

    const stockInput = modal.querySelector("#newStock");

    const difference = modal.querySelector("#stockDifference");

    const value = modal.querySelector("#newInventoryValue");

    function updatePreview() {

        const newStock = Number(stockInput.value);

        const change = newStock - product.stock_quantity;

        difference.textContent =
            (change > 0 ? "+" : "") + change + " units";

        difference.style.color =
            change < 0
                ? "var(--danger)"
                : "var(--accent)";

        value.textContent =
            "New inventory value: " +
            money(newStock * product.cost_price);

    }

    stockInput.addEventListener("input", updatePreview);

    updatePreview();

    modal.querySelector("#cancelAdjustment").onclick = () => {

        modal.close();

    };

    form.onsubmit = async event => {

        event.preventDefault();

        if (saving || !canManage()) return;

        const newStock = Number(stockInput.value);

        const reason = modal.querySelector(
            "#adjustReason"
        ).value;

        const notes = modal.querySelector(
            "#adjustNotes"
        ).value.trim();

        const errorBox = modal.querySelector(
            "#adjustError"
        );

        const submit = modal.querySelector(
            "#confirmAdjustment"
        );

        errorBox.textContent = "";

        if (
            !Number.isInteger(newStock) ||
            newStock < 0 ||
            newStock > 2147483647
        ) {

            errorBox.textContent =
                "Enter a valid whole number.";

            return;

        }

        if (newStock === product.stock_quantity) {

            errorBox.textContent =
                "Please change the stock quantity.";

            return;

        }

        if (!reason) {

            errorBox.textContent =
                "Please select an adjustment reason.";

            return;

        }

        if (reason === "Other" && notes.length < 3) {

            errorBox.textContent =
                "Please explain the adjustment.";

            return;

        }

        const fullReason = notes
            ? reason + " - " + notes
            : reason;

        saving = true;

        submit.disabled = true;
        submit.textContent = "Saving...";

        try {

            const { error } = await supabase.rpc(
                "adjust_product_stock",
                {
                    p_product_id: product.id,
                    p_new_stock: newStock,
                    p_reason: fullReason,
                    p_expected_updated_at: product.updated_at
                }
            );

            if (error) throw error;

            if (form.isConnected) modal.close();

            notify("Stock adjusted successfully.");

            await refreshInventory();

        } catch (error) {

            errorBox.textContent = errorMessage(error);

        } finally {

            saving = false;

            submit.disabled = false;

            submit.textContent = "Save adjustment";

        }

    };

    modal.showModal();

    stockInput.focus();

    stockInput.select();

}


// ==========================================
// PERMANENT PRODUCT DELETION
// ==========================================

function deleteProduct(id) {

    if (!canManage() || saving) return;

    const product = products.find(p => p.id === id);

    if (!product || !product.is_active) return;

    const modal = document.querySelector("#box");

    modal.innerHTML = `

        <form id="deleteProductForm">

            <h2 style="color:var(--danger);">
                Delete product?
            </h2>

            <p>
                This action permanently removes the product.
            </p>

            <div style="
                background:var(--secondary);
                padding:18px;
                margin-top:18px;
                border-radius:12px;
            ">

                <h2>${escapeHTML(product.name)}</h2>

                <div class="row item">

                    <p>SKU</p>

                    <b>${escapeHTML(product.sku || "-")}</b>

                </div>

                <div class="row item">

                    <p>Stock to remove</p>

                    <b>${product.stock_quantity}</b>

                </div>

                <div class="row item">

                    <p>Inventory value to remove</p>

                    <b>
                        ${money(
                            product.stock_quantity *
                            product.cost_price
                        )}
                    </b>

                </div>

            </div>

            <p style="
                color:var(--danger);
                margin-top:16px;
            ">

                This action cannot be undone.
                Products with transaction history cannot
                be permanently deleted.

            </p>

            <label>

                Type ${escapeHTML(product.name)} to confirm

                <input
                    id="deleteConfirmation"
                    type="text"
                    autocomplete="off"
                    required
                    placeholder="Enter product name"
                >

            </label>

            <p
                id="deleteError"
                role="alert"
                style="color:var(--danger);">
            </p>

            <div class="row">

                <button
                    type="button"
                    id="cancelDelete">
                    Cancel
                </button>

                <button
                    type="submit"
                    id="confirmDelete"
                    style="
                        background:#9A3F32;
                        color:#FFFFFF;
                        border:none;
                    ">

                    Delete permanently

                </button>

            </div>

        </form>

    `;

    const form = modal.querySelector("#deleteProductForm");

    const confirmation = modal.querySelector(
        "#deleteConfirmation"
    );

    const errorBox = modal.querySelector("#deleteError");

    const submit = modal.querySelector("#confirmDelete");

    modal.querySelector("#cancelDelete").onclick = () => {

        modal.close();

    };

    form.onsubmit = async event => {

        event.preventDefault();

        if (saving || !canManage()) return;

        if (confirmation.value.trim() !== product.name.trim()) {

            errorBox.textContent =
                "The product name does not match.";

            return;

        }

        saving = true;

        submit.disabled = true;

        submit.textContent = "Deleting...";

        try {

            const { error } = await supabase.rpc(
                "delete_product",
                {
                    p_product_id: product.id,
                    p_expected_updated_at: product.updated_at,
                    p_confirm_name: confirmation.value.trim()
                }
            );

            if (error) throw error;

            if (form.isConnected) modal.close();

            notify("Product deleted successfully.");

            await refreshInventory();

        } catch (error) {

            errorBox.textContent = errorMessage(error);

        } finally {

            saving = false;

            submit.disabled = false;

            submit.textContent = "Delete permanently";

        }

    };

    modal.showModal();

    confirmation.focus();

}


// ==========================================
// REFRESH INVENTORY
// ==========================================

async function refreshInventory() {

    if (!currentContainer?.isConnected) return;

    const container = currentContainer;

    const version = ++loadVersion;

    try {

        const records = await retrieveProducts();

        if (
            !container.isConnected ||
            version !== loadVersion
        ) return;

        products = records;

        renderInventory();

    } catch (error) {

        notify("Unable to refresh inventory. Please retry.");

    }

}
