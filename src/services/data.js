import { loadUsers } from "./users.js";
import { mountCharts } from "./charts.js";
import { loadManagement } from "./management.js";
import { transactionHistory } from "./transactions.js";
import { loadInventory } from "./products.js";
import { supabase } from "./supabase.js";

// ==========================================
// CURRENCY AND DATE FORMATTING
// ==========================================

function money(value) {
    return "Rs " + Number(value || 0).toLocaleString(
        "en-PK",
        { maximumFractionDigits: 2 }
    );
}

function formatDate(value) {
    return new Date(value).toLocaleDateString("en-GB", {
        timeZone: "Asia/Karachi",
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}

function today() {
    return new Intl.DateTimeFormat("sv-SE", {
        timeZone: "Asia/Karachi"
    }).format(new Date());
}

function escapeHTML(value) {
    const element = document.createElement("span");
    element.textContent = String(value ?? "");
    return element.innerHTML;
}

// ==========================================
// DATABASE RETRIEVAL
// ==========================================

async function fetchRecords(table, order = "created_at") {

    const records = [];
    const pageSize = 500;

    let offset = 0;

    while (true) {

        const { data, error } = await supabase
            .from(table)
            .select("*")
            .order(order, { ascending: false })
            .order("id")
            .range(offset, offset + pageSize - 1);

        if (error) throw error;

        records.push(...data);

        if (data.length < pageSize) break;

        offset += pageSize;
    }

    return records;
}

async function fetchReport(table, column) {

    const { data, error } = await supabase
        .from(table)
        .select("*")
        .order(column, { ascending: false })
        .limit(100);

    if (error) throw error;

    return data;
}

// ==========================================
// REUSABLE SUMMARY CARDS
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
// REUSABLE TABLE
// ==========================================

function table(headers, rows, emptyMessage) {

    return `
        <div class="scroll">
            <table>
                <thead>
                    <tr>
                        ${headers.map(header =>
                            `<th>${escapeHTML(header)}</th>`
                        ).join("")}
                    </tr>
                </thead>

                <tbody>
                    ${rows.map(row => `
                        <tr>
                            ${row.map(cell =>
                                `<td>${cell}</td>`
                            ).join("")}
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>

        <p id="empty" ${rows.length ? "hidden" : ""}>
            ${escapeHTML(emptyMessage)}
        </p>
    `;
}

function searchBox(label) {

    return `
        <input
            type="search"
            placeholder="Search ${label}..."
            aria-label="Search ${label}"
            oninput="filter(this.value)"
        >
    `;
}

// ==========================================
// DASHBOARD
// ==========================================

async function dashboard(profile) {

    const [products, sales, purchases] = await Promise.all([
        fetchRecords("products"),
        fetchRecords("sales"),
        fetchRecords("purchases")
    ]);

    const active = products.filter(p => p.is_active);

    const lowStock = active.filter(p => p.is_low_stock);

    const currentDate = today();

    const todaySales = sales.filter(s =>
        new Intl.DateTimeFormat("sv-SE", {
            timeZone: "Asia/Karachi"
        }).format(new Date(s.created_at)) === currentDate
    );

    const revenue = todaySales.reduce(
        (sum, sale) => sum + Number(sale.total_amount),
        0
    );

    let profit = null;

    if (["owner", "admin"].includes(profile.role)) {

        const { data, error } = await supabase
            .from("daily_financial_reports")
            .select("net_profit")
            .eq("report_date", currentDate)
            .maybeSingle();

        if (error) throw error;

        profit = Number(data?.net_profit || 0);
    }

    const transactions = [
        ...sales.map(s => ({
            date: s.created_at,
            reference: "S-" + s.invoice_number,
            type: "Sale",
            amount: s.total_amount
        })),

        ...purchases.map(p => ({
            date: p.created_at,
            reference: "P-" + p.purchase_number,
            type: "Purchase",
            amount: p.total_amount
        }))
    ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 10);

    return `

        ${cards([
            [
                "Today's sales",
                money(revenue),
                todaySales.length + " transactions"
            ],
            profit !== null
                ? [
                    "Today's profit / loss",
                    money(profit),
                    "After product costs and expenses"
                ]
                : [
                    "Units available",
                    active.reduce(
                        (sum, p) => sum + p.stock_quantity,
                        0
                    ),
                    "Current inventory"
                ],
            [
                "Active products",
                active.length,
                lowStock.length + " low-stock products"
            ]
        ])}

        <div class="grid pair">

            <article>

                <div class="row">
                    <h2>Inventory overview</h2>
                </div>

                <div class="row item">
                    <p>Total products</p>
                    <b>${active.length}</b>
                </div>

                <div class="row item">
                    <p>Available units</p>
                    <b>
                        ${active.reduce(
                            (sum, p) => sum + p.stock_quantity,
                            0
                        )}
                    </b>
                </div>

                <div class="row item">
                    <p>Low-stock products</p>
                    <b>${lowStock.length}</b>
                </div>

                <div class="row item">
                    <p>Out-of-stock products</p>
                    <b>
                        ${active.filter(
                            p => p.stock_quantity === 0
                        ).length}
                    </b>
                </div>

            </article>

            <article>

                <div class="row">
                    <h2>Low stock alerts</h2>

                    <button class="link" onclick="go(10)">
                        View all
                    </button>
                </div>

                ${lowStock.length
                    ? lowStock.slice(0, 5).map(p => `
                        <div class="row item">
                            <div>
                                <b>${escapeHTML(p.name)}</b>
                                <p>Minimum: ${p.minimum_stock}</p>
                            </div>

                            <i class="warn">
                                ${p.stock_quantity} left
                            </i>
                        </div>
                    `).join("")
                    : `
                        <p style="padding:25px 0;">
                            No low-stock alerts.
                        </p>
                    `
                }

            </article>

        </div>

        <div class="panel">

            <h2>Recent transactions</h2>

            ${table(
                ["Reference", "Date", "Type", "Total"],
                transactions.map(t => [
                    t.reference,
                    formatDate(t.date),
                    `<i>${t.type}</i>`,
                    money(t.amount)
                ]),
                "No transactions recorded yet."
            )}

        </div>
    `;
}

// ==========================================
// PRODUCTS AND INVENTORY
// ==========================================

async function inventory(lowOnly = false) {

    const products = await fetchRecords("products");

    const active = products.filter(p => p.is_active);

    const low = active.filter(p => p.is_low_stock);

    const displayed = lowOnly ? low : active;

    const units = active.reduce(
        (sum, product) => sum + product.stock_quantity,
        0
    );

    return `

        ${cards([
            ["Products", active.length, "Active products"],
            ["Units on hand", units, "Available inventory"],
            ["Low stock", low.length, "At or below minimum"]
        ])}

        <div class="panel">

            <div class="row">

                ${searchBox("products")}

                <button onclick="toggleLow()">
                    ${lowOnly ? "Show all" : "Low stock"}
                </button>

            </div>

            ${table(
                [
                    "Product",
                    "Category",
                    "Stock",
                    "Minimum",
                    "Cost price",
                    "Selling price",
                    "Status"
                ],
                displayed.map(p => [
                    escapeHTML(p.name),
                    escapeHTML(p.category),
                    p.stock_quantity,
                    p.minimum_stock,
                    money(p.cost_price),
                    money(p.selling_price),

                    p.stock_quantity === 0
                        ? '<i class="warn">Out of stock</i>'
                        : p.is_low_stock
                            ? '<i class="warn">Low stock</i>'
                            : '<i>In stock</i>'
                ]),
                lowOnly
                    ? "No low-stock products."
                    : "No products added yet."
            )}

        </div>
    `;
}

// ==========================================
// SALES AND PURCHASES
// ==========================================

async function transactions(isSale) {

    const tableName = isSale ? "sales" : "purchases";

    const records = await fetchRecords(tableName);

    const total = records.reduce(
        (sum, record) => sum + Number(record.total_amount),
        0
    );

    return `

        ${cards([
            [
                isSale ? "Total sales" : "Total purchases",
                money(total),
                "All recorded transactions"
            ],
            [
                "Transactions",
                records.length,
                "Total records"
            ],
            [
                "Average transaction",
                money(records.length ? total / records.length : 0),
                "Average amount"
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

            ${searchBox(tableName)}

            ${table(
                ["Reference", "Date", "Total"],
                records.map(r => [
                    isSale
                        ? "S-" + r.invoice_number
                        : "P-" + r.purchase_number,

                    formatDate(r.created_at),
                    money(r.total_amount)
                ]),

                isSale
                    ? "No sales recorded yet."
                    : "No purchases recorded yet."
            )}

        </div>
    `;
}

// ==========================================
// EXPENSES
// ==========================================

async function expenses() {

    const records = await fetchRecords("expenses");

    const total = records.reduce(
        (sum, record) => sum + Number(record.amount),
        0
    );

    return `

        ${cards([
            ["Total expenses", money(total), "All expenses"],
            ["Entries", records.length, "Recorded expenses"],
            [
                "Average expense",
                money(records.length ? total / records.length : 0),
                "Average amount"
            ]
        ])}

        <div class="panel">

            ${searchBox("expenses")}

            ${table(
                ["Expense", "Category", "Date", "Amount"],
                records.map(r => [
                    escapeHTML(r.title),
                    escapeHTML(r.category),
                    formatDate(r.expense_date),
                    money(r.amount)
                ]),
                "No expenses recorded yet."
            )}

        </div>
    `;
}

// ==========================================
// SUPPLIERS
// ==========================================

async function suppliers() {

    const records = await fetchRecords("suppliers");

    const active = records.filter(s => s.is_active);

    return `

        ${cards([
            ["Suppliers", records.length, "Total suppliers"],
            ["Active", active.length, "Active suppliers"],
            [
                "Inactive",
                records.length - active.length,
                "Inactive suppliers"
            ]
        ])}

        <div class="panel">

            ${searchBox("suppliers")}

            ${table(
                ["Supplier", "Phone", "Email", "Address", "Status"],
                records.map(s => [
                    escapeHTML(s.name),
                    escapeHTML(s.phone),
                    escapeHTML(s.email || "-"),
                    escapeHTML(s.address || "-"),

                    s.is_active
                        ? "<i>Active</i>"
                        : '<i class="warn">Inactive</i>'
                ]),
                "No suppliers added yet."
            )}

        </div>
    `;
}

// ==========================================
// USER MANAGEMENT
// ==========================================

async function users() {

    const records = await fetchRecords("profiles");

    const roles = {
        owner: "Shop Owner",
        employee: "Employee",
        admin: "System Administrator"
    };

    return `

        ${cards([
            [
                "Team members",
                records.length,
                "Registered profiles"
            ],
            [
                "Active accounts",
                records.filter(u => u.is_active).length,
                "Authorised accounts"
            ],
            [
                "Employees",
                records.filter(u => u.role === "employee").length,
                "Employee accounts"
            ]
        ])}

        <div class="panel">

            ${searchBox("users")}

            ${table(
                ["Name", "Role", "Status", "Created"],
                records.map(u => [
                    escapeHTML(u.full_name),
                    escapeHTML(roles[u.role] || u.role),

                    u.is_active
                        ? "<i>Active</i>"
                        : '<i class="warn">Inactive</i>',

                    formatDate(u.created_at)
                ]),
                "No registered profiles."
            )}

        </div>
    `;
}

// ==========================================
// FINANCIAL REPORTS
// ==========================================

async function reports(yearly, chartRows) {

    const records = await fetchReport(
        yearly
            ? "yearly_financial_reports"
            : "monthly_financial_reports",

        yearly
            ? "report_year"
            : "report_month"
    );

    chartRows.push(...records);

    const sum = field => records.reduce(
        (total, r) => total + Number(r[field]),
        0
    );

    return `

        ${cards([
            ["Revenue", money(sum("revenue")), "Displayed periods"],
            ["Expenses", money(sum("expenses")), "Displayed periods"],
            ["Net profit", money(sum("net_profit")), "Displayed periods"]
        ])}

        <div class="tabs">

            <button
                class="${!yearly ? "active" : ""}"
                onclick="go(6)">
                Monthly
            </button>

            <button
                class="${yearly ? "active" : ""}"
                onclick="go(9)">
                Yearly
            </button>

        </div>

        <div class="panel">

            <h2>Financial performance</h2>

            ${table(
                [
                    yearly ? "Year" : "Month",
                    "Revenue",
                    "Cost of goods sold",
                    "Expenses",
                    "Gross profit",
                    "Net profit"
                ],

                records.map(r => [
                    yearly
                        ? r.report_year
                        : escapeHTML(r.report_month.slice(0, 7)),

                    money(r.revenue),
                    money(r.cost_of_goods_sold),
                    money(r.expenses),
                    money(r.gross_profit),
                    money(r.net_profit)
                ]),

                "No financial records available."
            )}

        </div>
    `;
}

// ==========================================
// MAIN DATABASE SCREEN LOADER
// ==========================================

export async function loadScreenData(index, profile) {

    const section = document.querySelector("#app main section");

    if (!section) return;

    const heading = section.querySelector(".row");

    if (!heading) return;

    const content = document.createElement("div");

    content.innerHTML = `
        <div class="panel">
            <p>Loading records from database...</p>
        </div>
    `;

    section.replaceChildren(heading, content);

    const badge = document.querySelector(
        "#app header .row:first-child i"
    );

    if (badge) badge.remove();

    if (index === 0) {

        const date = heading.querySelector("p");

        if (date) {

            date.textContent = new Date().toLocaleDateString(
                "en-GB",
                {
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    timeZone: "Asia/Karachi"
                }
            );

        }
    }

    try {

        
        if (index === 1 || index === 10) {

            await loadInventory(
                content,
                profile,
                index === 10
            );

            return;
        }

        if (index === 4 || index === 5) {
    await loadManagement(content, profile, index);
    return;
}

if (index === 7) {

            await loadUsers(content, profile);

            return;
        }

        const chartRows = [];
        let output = "";

        switch (index) {

            case 0:
                output = await dashboard(profile);
                break;

            case 1:
                output = await inventory(false);
                break;

            case 2:
                output = await transactionHistory(true);
                break;

            case 3:
                output = await transactionHistory(false);
                break;

            case 4:
                output = await expenses();
                break;

            case 5:
                output = await suppliers();
                break;

            case 6:
                output = await reports(false, chartRows);
                break;

            case 7:
                output = await users();
                break;

            case 9:
                output = await reports(true, chartRows);
                break;

            case 10:
                output = await inventory(true);
                break;

        }

        if (content.isConnected) {
            content.innerHTML = output;

            await mountCharts(content, index, profile, chartRows);
        }

    } catch (error) {

        console.error("Database retrieval failed:", error.message);

        if (content.isConnected) {

            content.innerHTML = `
                <div class="panel">

                    <h2>Unable to load records</h2>

                    <p>Please check your connection and try again.</p>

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
}
