// ==========================================
// DUKAANOS — THEME MANAGEMENT
// ==========================================

const themeKey = "dukaanos.theme";

let theme = "dark";

// Retrieve the user's saved theme

try {
    if (localStorage.getItem(themeKey) === "light") {
        theme = "light";
    }
} catch {
    console.log("Using default theme.");
}

document.documentElement.dataset.theme = theme;


// Create the dark mode toggle

function mountThemeSwitch() {

    const host =
        app.querySelector("header .row:last-child") ||
        app.querySelector(".login");

    if (!host) return;

    const toggle = document.createElement("button");

    toggle.type = "button";
    toggle.className = "theme-switch";

    toggle.setAttribute("role", "switch");

    toggle.setAttribute(
        "aria-checked",
        String(theme === "dark")
    );

    toggle.innerHTML = `
        Dark mode
        <span class="track" aria-hidden="true"></span>
    `;

    toggle.addEventListener("click", function () {

        if (theme === "dark") {
            theme = "light";
        } else {
            theme = "dark";
        }

        document.documentElement.dataset.theme = theme;

        toggle.setAttribute(
            "aria-checked",
            String(theme === "dark")
        );

        // Save theme preference

        try {
            localStorage.setItem(themeKey, theme);
        } catch {
            console.log("Theme preference could not be saved.");
        }
    });

    host.prepend(toggle);
}


// ==========================================
// SCREEN TITLES
// ==========================================

const titles = [
    "Dashboard",
    "Products & Inventory",
    "Sales",
    "Purchases",
    "Expenses",
    "Suppliers",
    "Reports",
    "User Management",
    "Login",
    "Annual reports",
    "Low stock"
];


// ==========================================
// SCREEN ROUTES
// ==========================================

const routes = [
    "dashboard",
    "inventory",
    "sales",
    "purchases",
    "expenses",
    "suppliers",
    "reports",
    "users",
    "login",
    "annual",
    "low-stock"
];


// ==========================================
// HTML ELEMENTS
// ==========================================

const app = document.querySelector("#app");

const modal = document.querySelector("#box");


// ==========================================
// PAGE NAVIGATION
// ==========================================

function go(index) {

    modal.close();

    location.hash = routes[index];

    showPage();
}


// Display the selected screen

function showPage() {

    modal.close();

    const index = routes.indexOf(
        location.hash.slice(1)
    );

    const id = index < 0 ? 8 : index;

    document.title = titles[id] + " · DukaanOS";

    const template = document.querySelector(
        "#view-" + id
    );

    app.replaceChildren(
        template.content.cloneNode(true)
    );

    // Add theme switch to every screen

    mountThemeSwitch();

    window.scrollTo(0, 0);

    app.querySelector(".selected")?.scrollIntoView({
        block: "nearest",
        inline: "nearest"
    });
}


// ==========================================
// ALL SCREENS OVERVIEW
// ==========================================

function overview() {

    modal.innerHTML = `
        <div class="row">

            <h2>DukaanOS · All screens</h2>

            <button onclick="boxClose()">
                Close
            </button>

        </div>

        <div class="gallery">

            ${[8, 0, 1, 2, 3, 4, 5, 6, 7]
                .map((i, n) => `

                    <button onclick="go(${i})">

                        <small>0${n + 1}</small>

                        ${titles[i]}

                    </button>

                `).join("")}

        </div>
    `;

    modal.showModal();
}


// ==========================================
// ADD AND EDIT FORMS
// ==========================================

function edit(type, key) {

    const id = type + (
        key === undefined ? "" : "-" + key
    );

    const template = document.querySelector(
        "#form-" + id
    );

    modal.replaceChildren(
        template.content.cloneNode(true)
    );

    modal.querySelector("form").onsubmit = event => {

        event.preventDefault();

        previewOnly();
    };

    modal.showModal();
}


// ==========================================
// MOCK-UP PREVIEW MESSAGE
// ==========================================

function previewOnly() {

    modal.innerHTML = `

        <h2>Design preview</h2>

        <p>
            Changes are disabled in this mock-up.
            The sample records will stay the same.
        </p>

        <button
            class="primary"
            onclick="boxClose()"
        >
            Close
        </button>
    `;

    if (!modal.open) {
        modal.showModal();
    }
}


// ==========================================
// CLOSE MODAL
// ==========================================

function boxClose() {
    modal.close();
}


// ==========================================
// LOW STOCK FILTER
// ==========================================

function toggleLow() {

    go(
        location.hash === "#low-stock" ? 1 : 10
    );
}


// ==========================================
// SEARCH FUNCTIONALITY
// ==========================================

function filter(value) {

    let count = 0;

    app.querySelectorAll("tbody tr").forEach(row => {

        row.hidden = !row.textContent
            .toLowerCase()
            .includes(value.toLowerCase());

        if (!row.hidden) {
            count++;
        }
    });

    app.querySelector("#empty").hidden = count > 0;
}


// ==========================================
// INITIALISE APPLICATION
// ==========================================

window.addEventListener("hashchange", showPage);

showPage();

// ==========================================
// GLOBAL FUNCTIONS FOR HTML EVENT HANDLERS
// ==========================================

window.go = go;
window.showPage = showPage;
window.overview = overview;
window.edit = edit;
window.previewOnly = previewOnly;
window.boxClose = boxClose;
window.toggleLow = toggleLow;
window.filter = filter;
