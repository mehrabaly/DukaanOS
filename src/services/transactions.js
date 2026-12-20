import { supabase } from "./supabase.js";

// ==========================================
// DUKAANOS — SALES AND PURCHASE MANAGEMENT
// ==========================================

let savingTransaction = false;
let formVersion = 0;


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

function formatDate(value) {
    return new Date(value).toLocaleString("en-GB", {
        timeZone: "Asia/Karachi",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function dateKey(value) {
    return new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Asia/Karachi"
    }).format(new Date(value));
}


// ==========================================
// SUCCESS NOTIFICATIONS
// ==========================================

function notify(message) {

    let toast = document.querySelector("#transactionToast");

    if (!toast) {

        toast = document.createElement("div");

        toast.id = "transactionToast";

        toast.setAttribute("role", "status");

        toast.style.cssText = `
            position: fixed;
            bottom: 25px;
            right: 25px;
            padding: 16px 22px;
            background: var(--accent);
            color: var(--accent-text);
            border-radius: 12px;
            font-weight: 600;
            z-index: 1000;
            max-width: 90%;
        `;

        document.body.appendChild(toast);
    }

    toast.textContent = message;

    toast.hidden = false;

    clearTimeout(toast.timer);

    toast.timer = setTimeout(() => {
        toast.hidden = true;
    }, 4000);
}


// ==========================================
// RETRIEVE DATABASE RECORDS
// ==========================================

async function getRecords(table, columns = "*") {

    const records = [];

    const pageSize = 500;

    let offset = 0;

    while (true) {

        const { data, error } = await supabase
            .from(table)
            .select(columns)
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
// SUMMARY CARDS
// ==========================================

function summaryCards(items) {

    return `
        <div class="grid">

            ${items.map(item => `

                <article>

                    <p>${escapeHTML(item[0])}</p>

                    <strong>${escapeHTML(item[1])}</strong>

                    <small>${escapeHTML(item[2])}</small>

                </article>

            `).join("")}

        </div>
    `;
}


// ==========================================
// SALES AND PURCHASE HISTORY
// ==========================================

export async function transactionHistory(isSale) {

    const tableName = isSale ? "sales" : "purchases";

    const columns = isSale
        ? "id,invoice_number,total_amount,total_cost,gross_profit,created_at,sale_items(product_name,quantity,unit_price)"
        : "id,purchase_number,total_amount,created_at,suppliers(name),purchase_items(product_name,quantity,unit_cost)";

    const records = await getRecords(tableName, columns);

    const today = dateKey(new Date());

    const todayRecords = records.filter(record =>
        dateKey(record.created_at) === today
    );

    const totalToday = todayRecords.reduce(
        (sum, record) => sum + Number(record.total_amount),
        0
    );

    const totalAmount = records.reduce(
        (sum, record) => sum + Number(record.total_amount),
        0
    );

    const unitsToday = todayRecords.reduce(
        (sum, record) => {

            const items = isSale
                ? record.sale_items
                : record.purchase_items;

            return sum + (items || []).reduce(
                (total, item) => total + Number(item.quantity),
                0
            );

        },
        0
    );

    const rows = records.map(record => {

        const items = isSale
            ? record.sale_items
            : record.purchase_items;

        const reference = isSale
            ? "INV-" + String(record.invoice_number)
                .padStart(5, "0")
            : "PUR-" + String(record.purchase_number)
                .padStart(5, "0");

        const productNames = (items || [])
            .map(item => escapeHTML(item.product_name))
            .join("<br>");

        const quantities = (items || [])
            .map(item => Number(item.quantity))
            .join("<br>");

        const prices = (items || [])
            .map(item => money(
                isSale ? item.unit_price : item.unit_cost
            ))
            .join("<br>");

        return `

            <tr>

                <td>${reference}</td>

                <td>${formatDate(record.created_at)}</td>

                <td>${productNames || "-"}</td>

                ${!isSale ? `
                    <td>
                        ${escapeHTML(
                            record.suppliers?.name ||
                            "No supplier"
                        )}
                    </td>
                ` : ""}

                <td>${quantities}</td>

                <td>${prices}</td>

                <td>
                    <b>${money(record.total_amount)}</b>
                </td>

                ${isSale ? `
                    <td>
                        <i class="${
                            Number(record.gross_profit) < 0
                                ? "warn"
                                : ""
                        }">
                            ${money(record.gross_profit)}
                        </i>
                    </td>
                ` : ""}

            </tr>

        `;

    }).join("");

    return `

        ${summaryCards([

            [
                isSale ? "Today's sales" : "Today's purchases",
                money(totalToday),
                todayRecords.length + " transactions today"
            ],

            [
                isSale ? "Units sold today" : "Units received today",
                unitsToday,
                isSale
                    ? "Deducted from inventory"
                    : "Added to inventory"
            ],

            [
                isSale ? "Total sales" : "Total purchases",
                money(totalAmount),
                records.length + " transactions"
            ]

        ])}

        <div class="tabs">

            <button
                class="${isSale ? "active" : ""}"
                onclick="go(2)">
                Sales
            </button>

            <button
                class="${!isSale ? "active" : ""}"
                onclick="go(3)">
                Purchases
            </button>

        </div>

        <div class="panel">

            <div class="row">

                <input
                    type="search"
                    placeholder="Search transactions..."
                    aria-label="Search transactions"
                    oninput="filter(this.value)"
                >

                <button onclick="showPage()">
                    Refresh
                </button>

            </div>

            <div class="scroll">

                <table>

                    <thead>

                        <tr>

                            <th>Reference</th>

                            <th>Date and time</th>

                            <th>Product</th>

                            ${!isSale
                                ? "<th>Supplier</th>"
                                : ""}

                            <th>Quantity</th>

                            <th>Unit price</th>

                            <th>Total amount</th>

                            ${isSale
                                ? "<th>Gross profit</th>"
                                : ""}

                        </tr>

                    </thead>

                    <tbody>

                        ${rows}

                    </tbody>

                </table>

            </div>

            <p
                id="empty"
                ${records.length ? "hidden" : ""}
                style="padding:25px;text-align:center;">

                ${isSale
                    ? "No sales recorded yet."
                    : "No purchases recorded yet."}

            </p>

        </div>

    `;
}


// ==========================================
// OPEN TRANSACTION FORM
// ==========================================

export async function openTransactionForm(type, profile) {

    if (savingTransaction) return;

    if (
        !profile?.is_active ||
        !["owner", "employee", "admin"].includes(profile.role)
    ) {

        alert("You are not authorised to record transactions.");

        return;
    }

    const isSale = type === 2;

    const modal = document.querySelector("#box");

    const version = ++formVersion;

    modal.innerHTML = `

        <h2>
            ${isSale ? "Record sale" : "Record purchase"}
        </h2>

        <p>Loading inventory...</p>

        <button onclick="boxClose()">
            Cancel
        </button>

    `;

    const loadingView = modal.firstElementChild;

    modal.showModal();

    try {

        const [allProducts, allSuppliers] =
            await Promise.all([

                getRecords("products"),

                isSale
                    ? Promise.resolve([])
                    : getRecords("suppliers")

            ]);

        if (
            !modal.open ||
            !loadingView.isConnected ||
            version !== formVersion
        ) return;

        const products = allProducts
            .filter(product => product.is_active)
            .sort((a, b) => a.name.localeCompare(b.name));

        const suppliers = allSuppliers.filter(
            supplier => supplier.is_active
        );

        if (!products.length) {

            modal.innerHTML = `

                <h2>No products available</h2>

                <p>
                    Add products to inventory before
                    recording transactions.
                </p>

                <div class="row">

                    <button onclick="boxClose()">
                        Close
                    </button>

                    <button
                        class="primary"
                        onclick="go(1)">
                        View inventory
                    </button>

                </div>

            `;

            return;
        }

        if (
            isSale &&
            !products.some(p => p.stock_quantity > 0)
        ) {

            modal.innerHTML = `

                <h2>No available stock</h2>

                <p>
                    Record a purchase to replenish inventory.
                </p>

                <div class="row">

                    <button onclick="boxClose()">
                        Close
                    </button>

                    <button
                        class="primary"
                        onclick="go(3)">
                        Purchases
                    </button>

                </div>

            `;

            return;
        }


        // ==========================================
        // TRANSACTION FORM INTERFACE
        // ==========================================

        modal.innerHTML = `

            <form id="transactionForm">

                <h2>
                    ${isSale
                        ? "Record sale"
                        : "Record purchase"}
                </h2>

                <p>
                    ${isSale
                        ? "Sell products from available inventory."
                        : "Record incoming inventory."}
                </p>

                <label>

                    Product *

                    <select id="transactionProduct" required>

                        <option value="">
                            Select a product
                        </option>

                        ${products.map(product => `

                            <option
                                value="${product.id}"
                                ${
                                    isSale &&
                                    product.stock_quantity === 0
                                        ? "disabled"
                                        : ""
                                }>

                                ${escapeHTML(product.name)}
                                — ${product.stock_quantity}
                                ${escapeHTML(product.unit)} available

                            </option>

                        `).join("")}

                    </select>

                </label>

                ${!isSale ? `

                    <label>

                        Supplier

                        <select id="transactionSupplier">

                            <option value="">
                                No supplier selected
                            </option>

                            ${suppliers.map(supplier => `

                                <option value="${supplier.id}">

                                    ${escapeHTML(supplier.name)}

                                </option>

                            `).join("")}

                        </select>

                    </label>

                ` : ""}

                <div
                    id="productInformation"
                    style="
                        background:var(--secondary);
                        padding:16px;
                        border-radius:12px;
                        margin:15px 0;
                    ">

                    <p>Select a product to view its details.</p>

                </div>

                <label>

                    ${isSale
                        ? "Quantity sold"
                        : "Quantity purchased"} *

                    <input
                        id="transactionQuantity"
                        type="number"
                        min="1"
                        max="2147483647"
                        step="1"
                        value="1"
                        required
                    >

                </label>

                ${!isSale ? `

                    <label>

                        Purchase price per unit (Rs) *

                        <input
                            id="transactionCost"
                            type="number"
                            min="0.01"
                            max="9999999999.99"
                            step="0.01"
                            placeholder="Enter unit cost"
                            required
                        >

                    </label>

                ` : ""}

                <div
                    id="transactionSummary"
                    style="
                        background:var(--secondary);
                        border-radius:12px;
                        padding:18px;
                        margin:18px 0;
                    ">

                    <p>Total amount</p>

                    <strong>Rs 0</strong>

                </div>

                <p
                    id="transactionError"
                    role="alert"
                    style="
                        color:var(--danger);
                        margin-bottom:12px;
                    ">
                </p>

                <div class="row">

                    <button
                        type="button"
                        id="cancelTransaction">

                        Cancel

                    </button>

                    <button
                        type="submit"
                        id="saveTransaction"
                        class="primary">

                        ${isSale
                            ? "Confirm sale"
                            : "Confirm purchase"}

                    </button>

                </div>

            </form>

        `;


        // ==========================================
        // FORM ELEMENTS
        // ==========================================

        const form = modal.querySelector("#transactionForm");

        const productSelect =
            modal.querySelector("#transactionProduct");

        const quantityInput =
            modal.querySelector("#transactionQuantity");

        const costInput =
            modal.querySelector("#transactionCost");

        const supplierInput =
            modal.querySelector("#transactionSupplier");

        const information =
            modal.querySelector("#productInformation");

        const summary =
            modal.querySelector("#transactionSummary");

        const errorBox =
            modal.querySelector("#transactionError");

        const submit =
            modal.querySelector("#saveTransaction");

        const cancel =
            modal.querySelector("#cancelTransaction");


        // ==========================================
        // AUTOMATIC CALCULATIONS
        // ==========================================

        function calculate() {

            const product = products.find(
                p => p.id === productSelect.value
            );

            errorBox.textContent = "";

            if (!product) {

                information.innerHTML =
                    "<p>Select a product to view its details.</p>";

                summary.innerHTML =
                    "<p>Total amount</p><strong>Rs 0</strong>";

                return;
            }

            const quantity = Number(quantityInput.value);

            const price = isSale
                ? Number(product.selling_price)
                : Number(costInput.value);

            const cost = Number(product.cost_price);

            const currentStock = Number(
                product.stock_quantity
            );

            const total = quantity * price;

            const profit = quantity * (price - cost);

            const remainingStock = isSale
                ? currentStock - quantity
                : currentStock + quantity;

            information.innerHTML = `

                <div class="row">

                    <p>Available stock</p>

                    <b>
                        ${currentStock}
                        ${escapeHTML(product.unit)}
                    </b>

                </div>

                <div class="row item">

                    <p>Current cost price</p>

                    <b>${money(cost)}</b>

                </div>

                <div class="row">

                    <p>Selling price</p>

                    <b>${money(product.selling_price)}</b>

                </div>

            `;

            quantityInput.max = String(
                isSale
                    ? currentStock
                    : 2147483647 - currentStock
            );

            if (!Number.isInteger(quantity) || quantity < 1) {

                errorBox.textContent =
                    "Enter a positive whole number.";

            } else if (isSale && quantity > currentStock) {

                errorBox.textContent =
                    "Insufficient stock. Only " +
                    currentStock + " units available.";

            } else if (
                !isSale &&
                remainingStock > 2147483647
            ) {

                errorBox.textContent =
                    "Stock quantity exceeds database limits.";

            }

            const averageCost =
                !isSale && currentStock + quantity > 0

                    ? (
                        currentStock * cost +
                        quantity * price
                    ) / (currentStock + quantity)

                    : 0;

            summary.innerHTML = `

                <p>
                    ${isSale
                        ? "Total sale amount"
                        : "Total purchase amount"}
                </p>

                <strong>${money(total)}</strong>

                <div class="row item">

                    <p>Stock after transaction</p>

                    <b style="
                        color:${
                            remainingStock < 0
                                ? "var(--danger)"
                                : "var(--accent)"
                        };
                    ">

                        ${remainingStock}

                    </b>

                </div>

                ${isSale ? `

                    <div class="row item">

                        <p>Estimated gross profit</p>

                        <b style="
                            color:${
                                profit < 0
                                    ? "var(--danger)"
                                    : "var(--accent)"
                            };
                        ">

                            ${money(profit)}

                        </b>

                    </div>

                    <div class="row">

                        <p>Gross margin</p>

                        <b>
                            ${total > 0
                                ? ((profit / total) * 100).toFixed(2)
                                : "0.00"}%
                        </b>

                    </div>

                ` : `

                    <div class="row">

                        <p>Estimated new average cost</p>

                        <b>${money(averageCost)}</b>

                    </div>

                `}

            `;
        }


        // ==========================================
        // EVENT LISTENERS
        // ==========================================

        productSelect.addEventListener("change", () => {

            const product = products.find(
                p => p.id === productSelect.value
            );

            if (product && costInput) {

                costInput.value = Number(
                    product.cost_price
                ).toFixed(2);

            }

            quantityInput.value = 1;

            calculate();

        });

        quantityInput.addEventListener("input", calculate);

        if (costInput) {

            costInput.addEventListener("input", calculate);

        }

        cancel.onclick = () => {

            modal.close();

        };


        // ==========================================
        // RECORD DATABASE TRANSACTION
        // ==========================================

        form.onsubmit = async event => {

            event.preventDefault();

            if (savingTransaction) return;

            const product = products.find(
                p => p.id === productSelect.value
            );

            const quantity = Number(quantityInput.value);

            if (!product) {

                errorBox.textContent =
                    "Please select a product.";

                return;
            }

            if (
                !Number.isInteger(quantity) ||
                quantity <= 0
            ) {

                errorBox.textContent =
                    "Please enter a valid quantity.";

                return;
            }

            if (
                isSale &&
                quantity > product.stock_quantity
            ) {

                errorBox.textContent =
                    "Insufficient stock available.";

                return;
            }

            if (
                !isSale &&
                (
                    !Number.isFinite(Number(costInput.value)) ||
                    Number(costInput.value) <= 0
                )
            ) {

                errorBox.textContent =
                    "Enter a valid purchase price.";

                return;
            }

            savingTransaction = true;

            submit.disabled = true;
            cancel.disabled = true;

            submit.textContent = "Saving...";

            errorBox.textContent = "";

            try {

                let result;

                // Record sale through PostgreSQL function

                if (isSale) {

                    result = await supabase.rpc(
                        "record_sale",
                        {
                            p_product_id: product.id,
                            p_quantity: quantity
                        }
                    );

                } else {

                    // Record purchase through PostgreSQL function

                    result = await supabase.rpc(
                        "record_purchase",
                        {
                            p_product_id: product.id,

                            p_quantity: quantity,

                            p_unit_cost: Number(
                                costInput.value
                            ),

                            p_supplier_id:
                                supplierInput.value || null
                        }
                    );

                }

                if (result.error) throw result.error;

                if (!result.data) {

                    throw new Error(
                        "Transaction could not be confirmed."
                    );

                }

                if (form.isConnected) {

                    modal.close();

                    notify(
                        isSale
                            ? "Sale recorded. Inventory updated."
                            : "Purchase recorded. Inventory updated."
                    );

                    window.showPage();

                }

            } catch (error) {

                console.error(
                    "Transaction error:",
                    error.message
                );

                if (error.code === "42501") {

                    errorBox.textContent =
                        "You do not have permission for this transaction.";

                } else if (
                    !error.code ||
                    error.message?.includes("fetch")
                ) {

                    errorBox.textContent =
                        "Transaction status uncertain. Check history before retrying.";

                } else {

                    errorBox.textContent =
                        error.message ||
                        "Unable to save transaction.";

                }

            } finally {

                savingTransaction = false;

                submit.disabled = false;

                cancel.disabled = false;

                submit.textContent = isSale
                    ? "Confirm sale"
                    : "Confirm purchase";

            }

        };

        productSelect.focus();

    } catch (error) {

        if (
            !modal.open ||
            !loadingView.isConnected ||
            version !== formVersion
        ) return;

        modal.innerHTML = `

            <h2>Unable to load transaction form</h2>

            <p>${escapeHTML(error.message)}</p>

            <button onclick="boxClose()">
                Close
            </button>

        `;

    }
}