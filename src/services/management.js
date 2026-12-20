import { supabase } from "./supabase.js";

// ==========================================
// DUKAANOS MANAGEMENT MODULE
// EXPENSES AND SUPPLIERS
// ==========================================

let records = [];
let currentContainer = null;
let currentProfile = null;
let currentType = null;
let saving = false;
let loadVersion = 0;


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

function today() {

    return new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Asia/Karachi"
    }).format(new Date());

}

function formatDate(value) {

    return new Date(value).toLocaleDateString("en-GB", {
        timeZone: "Asia/Karachi",
        day: "numeric",
        month: "short",
        year: "numeric"
    });

}

function canManage() {

    return currentContainer?.isConnected &&
        currentProfile?.is_active &&
        ["owner", "admin"].includes(currentProfile.role);

}


// ==========================================
// NOTIFICATIONS
// ==========================================

function notify(message) {

    let toast = document.querySelector("#managementToast");

    if (!toast) {

        toast = document.createElement("div");

        toast.id = "managementToast";

        toast.setAttribute("role", "status");

        toast.style.cssText = `
            position:fixed;
            bottom:25px;
            right:25px;
            padding:16px 24px;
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

    clearTimeout(toast.timer);

    toast.timer = setTimeout(() => {

        toast.hidden = true;

    }, 3500);

}


// ==========================================
// ERROR HANDLING
// ==========================================

function errorMessage(error) {

    if (error.code === "42501") {
        return "You do not have permission for this operation.";
    }

    if (error.code === "23505") {
        return "This record already exists.";
    }

    if (error.code === "23514") {
        return "Please check the entered values.";
    }

    if (error.code === "23503") {
        return "This record is linked to existing transactions.";
    }

    if (error.code === "PGRST116") {
        return "Record unavailable. Please refresh and try again.";
    }

    return error.message || "Database operation failed.";

}


// ==========================================
// DATABASE RETRIEVAL
// ==========================================

async function retrieveRecords(table) {

    const result = [];

    const pageSize = 500;

    let offset = 0;

    while (true) {

        const { data, error } = await supabase
            .from(table)
            .select("*")
            .order("created_at", { ascending: false })
            .order("id")
            .range(offset, offset + pageSize - 1);

        if (error) throw error;

        result.push(...data);

        if (data.length < pageSize) break;

        offset += pageSize;

    }

    return result;

}


// ==========================================
// SUMMARY CARDS
// ==========================================

function cards(items) {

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
// MAIN MODULE LOADER
// ==========================================

export async function loadManagement(
    container,
    profile,
    type
) {

    const version = ++loadVersion;

    currentContainer = container;

    currentProfile = profile;

    currentType = type;

    records = [];

    const isExpense = type === 4;

    const addButton = container
        .closest("section")
        ?.querySelector(".primary");

    if (addButton && canManage()) {

        addButton.removeAttribute("onclick");

        addButton.disabled = true;

        addButton.onclick = () => {

            if (type === 4) {
                openExpenseForm();
            } else {
                openSupplierForm();
            }

        };

    } else if (addButton) {

        addButton.remove();

    }

    container.innerHTML = `

        <div class="panel">

            <p>
                Loading ${isExpense
                    ? "expenses"
                    : "suppliers"}...
            </p>

        </div>

    `;

    try {

        const data = await retrieveRecords(
            isExpense ? "expenses" : "suppliers"
        );

        if (
            version !== loadVersion ||
            !container.isConnected
        ) return;

        records = data;

        if (isExpense) {

            renderExpenses();

        } else {

            renderSuppliers();

        }

        if (addButton && canManage()) {
            addButton.disabled = false;
        }

    } catch (error) {

        if (
            version !== loadVersion ||
            !container.isConnected
        ) return;

        container.innerHTML = `

            <div class="panel">

                <h2>Unable to load records</h2>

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
// EXPENSES DASHBOARD
// ==========================================

function renderExpenses() {

    const currentDate = today();

    const currentMonth = currentDate.slice(0, 7);

    const totalExpenses = records.reduce(
        (sum, item) => sum + Number(item.amount),
        0
    );

    const dailyExpenses = records
        .filter(item => item.expense_date === currentDate)
        .reduce(
            (sum, item) => sum + Number(item.amount),
            0
        );

    const monthlyExpenses = records
        .filter(item =>
            item.expense_date.startsWith(currentMonth)
        )
        .reduce(
            (sum, item) => sum + Number(item.amount),
            0
        );

    const categories = [
        ...new Set(records.map(item => item.category))
    ].sort();

    currentContainer.innerHTML = `

        ${cards([

            [
                "Today's expenses",
                money(dailyExpenses),
                "Current business day"
            ],

            [
                "Monthly expenses",
                money(monthlyExpenses),
                "Current month"
            ],

            [
                "Total expenses",
                money(totalExpenses),
                records.length + " expense records"
            ]

        ])}

        <div class="panel">

            <div class="row">

                <input
                    type="search"
                    id="expenseSearch"
                    placeholder="Search expenses..."
                    aria-label="Search expenses"
                >

                <select
                    id="expenseCategoryFilter"
                    aria-label="Filter expense category">

                    <option value="">
                        All categories
                    </option>

                    ${categories.map(category => `

                        <option value="${escapeHTML(category)}">

                            ${escapeHTML(category)}

                        </option>

                    `).join("")}

                </select>

                <input
                    type="month"
                    id="expenseMonthFilter"
                    aria-label="Filter expense month"
                >

                <button id="clearExpenseFilters">

                    Clear filters

                </button>

            </div>

            <div class="scroll">

                <table>

                    <thead>

                        <tr>

                            <th>Expense</th>
                            <th>Category</th>
                            <th>Date</th>
                            <th>Description</th>
                            <th>Amount</th>
                            <th>Actions</th>

                        </tr>

                    </thead>

                    <tbody id="expenseRows"></tbody>

                </table>

            </div>

            <p
                id="emptyExpenses"
                hidden
                style="padding:30px;text-align:center;">

                No expenses found.

            </p>

            <div
                class="row"
                style="
                    margin-top:20px;
                    padding-top:15px;
                    border-top:1px solid var(--border);
                ">

                <p>Filtered expenses total</p>

                <b id="filteredExpenseTotal">
                    Rs 0
                </b>

            </div>

        </div>

    `;

    const search = currentContainer.querySelector(
        "#expenseSearch"
    );

    const category = currentContainer.querySelector(
        "#expenseCategoryFilter"
    );

    const month = currentContainer.querySelector(
        "#expenseMonthFilter"
    );

    search.addEventListener("input", renderExpenseRows);

    category.addEventListener("change", renderExpenseRows);

    month.addEventListener("change", renderExpenseRows);

    currentContainer.querySelector(
        "#clearExpenseFilters"
    ).onclick = () => {

        search.value = "";

        category.value = "";

        month.value = "";

        renderExpenseRows();

    };

    renderExpenseRows();

}


// ==========================================
// EXPENSE SEARCH AND FILTERING
// ==========================================

function renderExpenseRows() {

    const search = currentContainer.querySelector(
        "#expenseSearch"
    ).value.trim().toLowerCase();

    const category = currentContainer.querySelector(
        "#expenseCategoryFilter"
    ).value;

    const month = currentContainer.querySelector(
        "#expenseMonthFilter"
    ).value;

    const filtered = records.filter(expense => {

        const searchable = [

            expense.title,

            expense.category,

            expense.description,

            expense.amount,

            expense.expense_date

        ].join(" ").toLowerCase();

        return searchable.includes(search) &&
            (!category || expense.category === category) &&
            (!month || expense.expense_date.startsWith(month));

    });

    const rows = currentContainer.querySelector(
        "#expenseRows"
    );

    rows.innerHTML = filtered.map(expense => `

        <tr>

            <td>${escapeHTML(expense.title)}</td>

            <td>
                <i>${escapeHTML(expense.category)}</i>
            </td>

            <td>${formatDate(expense.expense_date)}</td>

            <td style="white-space:normal;min-width:130px;">
                ${escapeHTML(expense.description || "-")}
            </td>

            <td>
                <b>${money(expense.amount)}</b>
            </td>

            <td>

                <button
                    data-action="edit"
                    data-id="${expense.id}">

                    Edit

                </button>

                <button
                    data-action="delete"
                    data-id="${expense.id}"
                    style="color:var(--danger);">

                    Delete

                </button>

            </td>

        </tr>

    `).join("");

    currentContainer.querySelector(
        "#emptyExpenses"
    ).hidden = filtered.length > 0;

    const total = filtered.reduce(
        (sum, item) => sum + Number(item.amount),
        0
    );

    currentContainer.querySelector(
        "#filteredExpenseTotal"
    ).textContent = money(total);

    rows.querySelectorAll("button[data-action]")
        .forEach(button => {

            button.onclick = () => {

                const id = button.dataset.id;

                if (button.dataset.action === "edit") {

                    openExpenseForm(id);

                } else {

                    deleteExpense(id);

                }

            };

        });

}


// ==========================================
// ADD AND EDIT EXPENSE FORM
// ==========================================

function openExpenseForm(id = null) {

    if (!canManage() || saving || currentType !== 4) {
        return;
    }

    const expense = id
        ? records.find(item => item.id === id)
        : null;

    if (id && !expense) return;

    const modal = document.querySelector("#box");

    const categories = [

        "Electricity",
        "Gas",
        "Water",
        "Rent",
        "Salaries",
        "Transportation",
        "Internet",
        "Maintenance",
        "Packaging",
        "Marketing",
        "Cleaning",
        "Stationery",
        "Other"

    ];

    modal.innerHTML = `

        <form id="expenseForm">

            <h2>
                ${expense ? "Edit expense" : "Add expense"}
            </h2>

            <p>Record your business operating expenses.</p>

            <label>

                Expense title *

                <input
                    name="title"
                    type="text"
                    maxlength="150"
                    placeholder="e.g. Electricity bill"
                    value="${escapeHTML(expense?.title || "")}"
                    required
                >

            </label>

            <label>

                Category *

                <input
                    name="category"
                    type="text"
                    list="expenseCategories"
                    maxlength="80"
                    placeholder="Select or enter category"
                    value="${escapeHTML(expense?.category || "")}"
                    required
                >

                <datalist id="expenseCategories">

                    ${categories.map(category => `
                        <option value="${category}">
                    `).join("")}

                </datalist>

            </label>

            <label>

                Amount (Rs) *

                <input
                    name="amount"
                    type="number"
                    min="0.01"
                    max="999999999999.99"
                    step="0.01"
                    placeholder="Enter amount"
                    value="${expense?.amount ?? ""}"
                    required
                >

            </label>

            <label>

                Expense date *

                <input
                    name="date"
                    type="date"
                    max="${today()}"
                    value="${escapeHTML(
                        expense?.expense_date || today()
                    )}"
                    required
                >

            </label>

            <label>

                Description

                <textarea
                    name="description"
                    maxlength="500"
                    rows="3"
                    placeholder="Additional information"
                    style="
                        width:100%;
                        margin-top:6px;
                        padding:12px;
                        background:var(--input);
                        color:var(--text);
                        border:1px solid var(--input-border);
                        border-radius:10px;
                        font:inherit;
                        resize:vertical;
                    ">${escapeHTML(
                        expense?.description || ""
                    )}</textarea>

            </label>

            <div style="
                background:var(--secondary);
                padding:15px;
                border-radius:12px;
                margin-bottom:15px;
            ">

                <p>Expense amount</p>

                <strong id="expensePreview">
                    ${money(expense?.amount || 0)}
                </strong>

                <small>
                    Expenses reduce your net profit.
                </small>

            </div>

            <p
                id="managementError"
                role="alert"
                style="color:var(--danger);">
            </p>

            <div class="row">

                <button type="button" id="cancelManagement">
                    Cancel
                </button>

                <button
                    type="submit"
                    class="primary"
                    id="saveManagement">

                    ${expense ? "Save changes" : "Add expense"}

                </button>

            </div>

        </form>

    `;

    const form = modal.querySelector("#expenseForm");

    form.elements.amount.addEventListener("input", () => {

        form.querySelector("#expensePreview").textContent =
            money(form.elements.amount.value);

    });

    form.querySelector("#cancelManagement").onclick = () => {

        modal.close();

    };

    form.onsubmit = async event => {

        event.preventDefault();

        const values = new FormData(form);

        const title = String(values.get("title")).trim();

        const category = String(values.get("category")).trim();

        const amount = Number(values.get("amount"));

        const date = String(values.get("date"));

        const description = String(
            values.get("description")
        ).trim();

        const errorBox = form.querySelector(
            "#managementError"
        );

        if (!title || !category) {

            errorBox.textContent =
                "Expense title and category are required.";

            return;

        }

        if (!Number.isFinite(amount) || amount <= 0) {

            errorBox.textContent =
                "Please enter a valid positive amount.";

            return;

        }

        if (!date || date > today()) {

            errorBox.textContent =
                "Expense date cannot be in the future.";

            return;

        }

        const fields = {

            title,

            category,

            amount,

            expense_date: date,

            description: description || null

        };

        await saveRecord(
            "expenses",
            fields,
            expense,
            form
        );

    };

    modal.showModal();

    form.elements.title.focus();

}


// ==========================================
// DELETE EXPENSE
// ==========================================

async function deleteExpense(id) {

    if (!canManage() || saving || currentType !== 4) {
        return;
    }

    const expense = records.find(item => item.id === id);

    if (!expense) return;

    const confirmed = confirm(

        "Permanently delete this expense?\n\n" +

        "Expense: " + expense.title + "\n" +

        "Amount: " + money(expense.amount) + "\n\n" +

        "This will also change your financial reports."

    );

    if (!confirmed) return;

    saving = true;

    const container = currentContainer;

    try {

        const { error } = await supabase
            .from("expenses")
            .delete()
            .eq("id", id)
            .select("id")
            .single();

        if (error) throw error;

        if (container.isConnected) {

            notify("Expense deleted successfully.");

            window.showPage();

        }

    } catch (error) {

        alert(errorMessage(error));

    } finally {

        saving = false;

    }

}


// ==========================================
// SUPPLIER MANAGEMENT
// ==========================================

function renderSuppliers() {

    const active = records.filter(item => item.is_active);

    const inactive = records.filter(item => !item.is_active);

    currentContainer.innerHTML = `

        ${cards([

            [
                "Total suppliers",
                records.length,
                "Registered suppliers"
            ],

            [
                "Active suppliers",
                active.length,
                "Available for purchases"
            ],

            [
                "Inactive suppliers",
                inactive.length,
                "Currently disabled"
            ]

        ])}

        <div class="panel">

            <div class="row">

                <input
                    type="search"
                    id="supplierSearch"
                    placeholder="Search suppliers..."
                    aria-label="Search suppliers"
                >

                <select
                    id="supplierStatus"
                    aria-label="Supplier status">

                    <option value="all">
                        All suppliers
                    </option>

                    <option value="active">
                        Active
                    </option>

                    <option value="inactive">
                        Inactive
                    </option>

                </select>

                <button onclick="showPage()">
                    Refresh
                </button>

            </div>

            <div class="scroll">

                <table>

                    <thead>

                        <tr>

                            <th>Supplier</th>
                            <th>Phone</th>
                            <th>Email</th>
                            <th>Address</th>
                            <th>Status</th>

                            ${canManage()
                                ? "<th>Actions</th>"
                                : ""}

                        </tr>

                    </thead>

                    <tbody id="supplierRows"></tbody>

                </table>

            </div>

            <p
                id="emptySuppliers"
                hidden
                style="padding:30px;text-align:center;">

                No suppliers found.

            </p>

        </div>

    `;

    currentContainer.querySelector(
        "#supplierSearch"
    ).addEventListener("input", renderSupplierRows);

    currentContainer.querySelector(
        "#supplierStatus"
    ).addEventListener("change", renderSupplierRows);

    renderSupplierRows();

}


// ==========================================
// SUPPLIER SEARCH AND FILTERING
// ==========================================

function renderSupplierRows() {

    const search = currentContainer.querySelector(
        "#supplierSearch"
    ).value.trim().toLowerCase();

    const status = currentContainer.querySelector(
        "#supplierStatus"
    ).value;

    const filtered = records.filter(supplier => {

        const text = [

            supplier.name,

            supplier.phone,

            supplier.email,

            supplier.address

        ].join(" ").toLowerCase();

        const matchesStatus =

            status === "all" ||

            (status === "active" && supplier.is_active) ||

            (status === "inactive" && !supplier.is_active);

        return text.includes(search) && matchesStatus;

    });

    const rows = currentContainer.querySelector(
        "#supplierRows"
    );

    rows.innerHTML = filtered.map(supplier => `

        <tr>

            <td>${escapeHTML(supplier.name)}</td>

            <td>${escapeHTML(supplier.phone)}</td>

            <td>${escapeHTML(supplier.email || "-")}</td>

            <td style="white-space:normal;min-width:140px;">
                ${escapeHTML(supplier.address || "-")}
            </td>

            <td>

                ${supplier.is_active
                    ? "<i>Active</i>"
                    : '<i class="warn">Inactive</i>'}

            </td>

            ${canManage() ? `

                <td>

                    <button
                        data-action="edit"
                        data-id="${supplier.id}">

                        Edit

                    </button>

                    <button
                        data-action="status"
                        data-id="${supplier.id}">

                        ${supplier.is_active
                            ? "Deactivate"
                            : "Activate"}

                    </button>

                </td>

            ` : ""}

        </tr>

    `).join("");

    currentContainer.querySelector(
        "#emptySuppliers"
    ).hidden = filtered.length > 0;

    rows.querySelectorAll("button[data-action]")
        .forEach(button => {

            button.onclick = () => {

                const id = button.dataset.id;

                if (button.dataset.action === "edit") {

                    openSupplierForm(id);

                } else {

                    toggleSupplierStatus(id);

                }

            };

        });

}


// ==========================================
// ADD AND EDIT SUPPLIER FORM
// ==========================================

function openSupplierForm(id = null) {

    if (!canManage() || saving || currentType !== 5) {
        return;
    }

    const supplier = id
        ? records.find(item => item.id === id)
        : null;

    if (id && !supplier) return;

    const modal = document.querySelector("#box");

    modal.innerHTML = `

        <form id="supplierForm">

            <h2>
                ${supplier ? "Edit supplier" : "Add supplier"}
            </h2>

            <p>Manage supplier contact information.</p>

            <label>

                Supplier name *

                <input
                    name="name"
                    type="text"
                    minlength="2"
                    maxlength="150"
                    placeholder="e.g. Lahore Distributors"
                    value="${escapeHTML(supplier?.name || "")}"
                    required
                >

            </label>

            <label>

                Phone number *

                <input
                    name="phone"
                    type="tel"
                    minlength="7"
                    maxlength="25"
                    placeholder="e.g. 0300 1234567"
                    value="${escapeHTML(supplier?.phone || "")}"
                    required
                >

            </label>

            <label>

                Email address

                <input
                    name="email"
                    type="email"
                    maxlength="150"
                    placeholder="supplier@example.com"
                    value="${escapeHTML(supplier?.email || "")}"
                >

            </label>

            <label>

                Business address

                <textarea
                    name="address"
                    maxlength="500"
                    rows="3"
                    placeholder="Enter business address"
                    style="
                        width:100%;
                        margin-top:6px;
                        padding:12px;
                        background:var(--input);
                        color:var(--text);
                        border:1px solid var(--input-border);
                        border-radius:10px;
                        font:inherit;
                        resize:vertical;
                    ">${escapeHTML(
                        supplier?.address || ""
                    )}</textarea>

            </label>

            <p
                id="managementError"
                role="alert"
                style="color:var(--danger);">
            </p>

            <div class="row">

                <button
                    type="button"
                    id="cancelManagement">

                    Cancel

                </button>

                <button
                    type="submit"
                    id="saveManagement"
                    class="primary">

                    ${supplier ? "Save changes" : "Add supplier"}

                </button>

            </div>

        </form>

    `;

    const form = modal.querySelector("#supplierForm");

    form.querySelector("#cancelManagement").onclick = () => {

        modal.close();

    };

    form.onsubmit = async event => {

        event.preventDefault();

        const values = new FormData(form);

        const name = String(values.get("name")).trim();

        const phone = String(values.get("phone")).trim();

        const email = String(values.get("email")).trim();

        const address = String(values.get("address")).trim();

        const errorBox = form.querySelector(
            "#managementError"
        );

        if (name.length < 2) {

            errorBox.textContent =
                "Enter a valid supplier name.";

            return;

        }

        const digits = phone.replace(/\D/g, "");

        if (
            !/^\+?[\d\s()-]+$/.test(phone) ||
            digits.length < 7 ||
            digits.length > 15
        ) {

            errorBox.textContent =
                "Enter a valid phone number.";

            return;

        }

        const duplicate = records.some(item =>

            item.id !== supplier?.id &&

            item.name.trim().toLowerCase() ===
                name.toLowerCase() &&

            item.phone.replace(/\D/g, "") === digits

        );

        if (duplicate) {

            errorBox.textContent =
                "This supplier already exists.";

            return;

        }

        const fields = {

            name,

            phone,

            email: email || null,

            address: address || null

        };

        await saveRecord(
            "suppliers",
            fields,
            supplier,
            form
        );

    };

    modal.showModal();

    form.elements.namedItem("name").focus();

}


// ==========================================
// ACTIVATE AND DEACTIVATE SUPPLIERS
// ==========================================

async function toggleSupplierStatus(id) {

    if (!canManage() || saving || currentType !== 5) {
        return;
    }

    const supplier = records.find(item => item.id === id);

    if (!supplier) return;

    const newStatus = !supplier.is_active;

    const action = newStatus ? "activate" : "deactivate";

    const confirmed = confirm(

        "Are you sure you want to " +

        action + " " + supplier.name + "?"

    );

    if (!confirmed) return;

    saving = true;

    const container = currentContainer;

    try {

        const { error } = await supabase
            .from("suppliers")
            .update({
                is_active: newStatus
            })
            .eq("id", supplier.id)
            .eq("is_active", supplier.is_active)
            .select("id")
            .single();

        if (error) throw error;

        if (container.isConnected) {

            notify(
                newStatus
                    ? "Supplier activated successfully."
                    : "Supplier deactivated successfully."
            );

            window.showPage();

        }

    } catch (error) {

        alert(errorMessage(error));

    } finally {

        saving = false;

    }

}


// ==========================================
// INSERT AND UPDATE DATABASE RECORDS
// ==========================================

async function saveRecord(table, fields, existing, form) {

    if (saving || !canManage()) return;

    if (
        (table === "expenses" && currentType !== 4) ||
        (table === "suppliers" && currentType !== 5)
    ) return;

    const button = form.querySelector("#saveManagement");

    const cancel = form.querySelector("#cancelManagement");

    const errorBox = form.querySelector("#managementError");

    const originalText = button.textContent;

    const container = currentContainer;

    saving = true;

    button.disabled = true;

    cancel.disabled = true;

    button.textContent = "Saving...";

    errorBox.textContent = "";

    try {

        let result;

        if (existing) {

            result = await supabase
                .from(table)
                .update(fields)
                .eq("id", existing.id)
                .select()
                .single();

        } else {

            result = await supabase
                .from(table)
                .insert(fields)
                .select()
                .single();

        }

        if (result.error) throw result.error;

        if (!container.isConnected) return;

        if (form.isConnected) {

            document.querySelector("#box").close();

        }

        const recordName = table === "expenses"
            ? "Expense"
            : "Supplier";

        notify(
            recordName +
            (existing
                ? " updated successfully."
                : " added successfully.")
        );

        window.showPage();

    } catch (error) {

        errorBox.textContent = errorMessage(error);

    } finally {

        saving = false;

        button.disabled = false;

        cancel.disabled = false;

        button.textContent = originalText;

    }

}