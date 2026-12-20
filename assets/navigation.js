import { openTransactionForm } from "../src/services/transactions.js";
import { openProductForm } from "../src/services/products.js";
import { loadScreenData } from "../src/services/data.js";

// ==========================================
// DUKAANOS â€” APPLICATION CONTROLLER
// ==========================================

import { supabase } from "../src/services/supabase.js";

const app = document.querySelector("#app");

const modal = document.querySelector("#box");

let currentUser = null;
let currentProfile = null;
let authVersion = 0;


// ==========================================
// THEME MANAGEMENT
// ==========================================

const themeKey = "dukaanos.theme";

let theme = "dark";

try {
    if (localStorage.getItem(themeKey) === "light") {
        theme = "light";
    }
} catch {
    console.log("Using default theme.");
}

document.documentElement.dataset.theme = theme;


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

    toggle.addEventListener("click", () => {

        theme = theme === "dark" ? "light" : "dark";

        document.documentElement.dataset.theme = theme;

        toggle.setAttribute(
            "aria-checked",
            String(theme === "dark")
        );

        try {
            localStorage.setItem(themeKey, theme);
        } catch {
            console.log("Unable to save theme preference.");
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
    "Annual Reports",
    "Low Stock"
];


// ==========================================
// APPLICATION ROUTES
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
// ROLE-BASED SCREEN PERMISSIONS
// ==========================================

const permissions = {

    owner: [0, 1, 2, 3, 4, 5, 6, 7, 9, 10],

    admin: [0, 1, 2, 3, 4, 5, 6, 7, 9, 10],

    employee: [0, 1, 2, 3, 5, 10]

};


function hasPermission(index) {

    if (!currentProfile || !currentProfile.is_active) {
        return false;
    }

    return permissions[currentProfile.role]
        ?.includes(index) ?? false;
}


// ==========================================
// LOADING SCREEN
// ==========================================

function showLoading() {

    app.innerHTML = `
        <div class="login">
            <article style="text-align:center;">
                <h1>DukaanOS</h1>
                <p>Loading your workspace...</p>
            </article>
        </div>
    `;

}


// ==========================================
// LOGIN SCREEN
// ==========================================

function showLogin(message = "") {

    modal.close();

    currentUser = null;
    currentProfile = null;

    history.replaceState(null, "", "#login");

    document.title = "Login Â· DukaanOS";

    const template = document.querySelector("#view-8");

    app.replaceChildren(
        template.content.cloneNode(true)
    );

    mountThemeSwitch();

    const form = document.querySelector("#loginForm");

    form.addEventListener("submit", handleLogin);

    document.querySelector("#loginError").textContent =
        message;

}


// ==========================================
// LOAD USER PROFILE
// ==========================================

async function loadProfile(user) {

    const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, role, is_active")
        .eq("id", user.id)
        .maybeSingle();

    if (error) {

        throw new Error(
            "Unable to retrieve your account information."
        );

    }

    if (!data) {

        throw new Error(
            "Your account has no authorised shop profile."
        );

    }

    if (!data.is_active) {

        throw new Error(
            "Your account has been deactivated."
        );

    }

    if (!Object.hasOwn(permissions, data.role)) {

        throw new Error(
            "Your account does not have a valid role."
        );

    }

    return data;

}


// ==========================================
// REAL SUPABASE LOGIN
// ==========================================

async function handleLogin(event) {

    event.preventDefault();

    const email = document.querySelector(
        "#loginEmail"
    ).value.trim();

    const password = document.querySelector(
        "#loginPassword"
    ).value;

    const button = document.querySelector("#loginButton");

    const errorBox = document.querySelector("#loginError");

    errorBox.textContent = "";

    if (!email || !password) {

        errorBox.textContent =
            "Please enter your email and password.";

        return;
    }

    button.disabled = true;
    button.textContent = "Signing in...";

    const version = ++authVersion;

    try {

        const { data, error } = await supabase.auth
            .signInWithPassword({
                email,
                password
            });

        if (version !== authVersion) return;

        if (error) {

            if (error.code === "invalid_credentials") {

                errorBox.textContent =
                    "Incorrect email or password.";

            } else if (error.code === "email_not_confirmed") {

                errorBox.textContent =
                    "Please confirm your email address.";

            } else {

                errorBox.textContent = error.message;

            }

            return;
        }

        const profile = await loadProfile(data.user);

        if (version !== authVersion) return;

        currentUser = data.user;
        currentProfile = profile;

        history.replaceState(null, "", "#dashboard");

        showPage();

    } catch (error) {

        if (version !== authVersion) return;

        const message = error.message ||
            "Unable to sign in. Please try again.";

        await supabase.auth.signOut({
            scope: "local"
        }).catch(() => {});

        showLogin(message);

    } finally {

        button.disabled = false;
        button.textContent = "Sign in";

    }

}


// ==========================================
// RESTORE EXISTING LOGIN SESSION
// ==========================================

async function restoreSession() {

    const version = ++authVersion;

    showLoading();

    try {

        const { data: sessionData, error: sessionError } =
            await supabase.auth.getSession();

        if (version !== authVersion) return;

        if (sessionError || !sessionData.session) {

            showLogin();
            return;

        }

        const { data, error } =
            await supabase.auth.getUser();

        if (version !== authVersion) return;

        if (error || !data.user) {

            showLogin(
                "Unable to verify your session. Please sign in."
            );

            return;
        }

        const profile = await loadProfile(data.user);

        if (version !== authVersion) return;

        currentUser = data.user;
        currentProfile = profile;

        if (!location.hash || location.hash === "#login") {

            history.replaceState(null, "", "#dashboard");

        }

        showPage();

    } catch (error) {

        if (version !== authVersion) return;

        showLogin(error.message);

    }

}


// ==========================================
// LOGOUT
// ==========================================

async function logout() {

    ++authVersion;

    modal.close();

    currentUser = null;
    currentProfile = null;

    showLoading();

    try {

        const { error } = await supabase.auth.signOut({
            scope: "local"
        });

        if (error) {

            showLogin(
                "Logout could not be confirmed. Please try again."
            );

            return;
        }

        showLogin();

    } catch {

        showLogin(
            "Unable to confirm logout. Check your connection."
        );

    }

}


// ==========================================
// NAVIGATION
// ==========================================

function go(index) {

    modal.close();

    if (index === 8) {

        logout();
        return;

    }

    if (!currentUser || !currentProfile) {

        showLogin();
        return;

    }

    if (!hasPermission(index)) {

        alert("You do not have permission to access this page.");

        return;
    }

    if (location.hash === "#" + routes[index]) {

        showPage();

    } else {

        location.hash = routes[index];

    }

}


// ==========================================
// DISPLAY APPLICATION SCREEN
// ==========================================

function showPage() {

    modal.close();

    if (!currentUser || !currentProfile) {

        showLogin();
        return;

    }

    let index = routes.indexOf(
        location.hash.slice(1)
    );

    if (index < 0 || !hasPermission(index)) {

        index = 0;

        history.replaceState(null, "", "#dashboard");

    }

    const template = document.querySelector(
        "#view-" + index
    );

    if (!template) return;

    document.title = titles[index] + " Â· DukaanOS";

    app.replaceChildren(
        template.content.cloneNode(true)
    );

    mountThemeSwitch();

    updateUserInterface();

    applyRolePermissions(index);
    loadScreenData(index, currentProfile);

    window.scrollTo(0, 0);

    app.querySelector(".selected")?.scrollIntoView({
        block: "nearest",
        inline: "nearest"
    });

}


// ==========================================
// DISPLAY REAL USER INFORMATION
// ==========================================

function updateUserInterface() {

    if (!currentProfile) return;

    const nameElement = app.querySelector(
        "header .row:last-child b"
    );

    const avatar = app.querySelector(".avatar");

    if (nameElement) {

        nameElement.textContent = currentProfile.full_name;

    }

    if (avatar) {

        const initials = currentProfile.full_name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(word => word.charAt(0))
            .join("")
            .toUpperCase();

        avatar.textContent = initials;

    }

}


// ==========================================
// APPLY ROLE PERMISSIONS
// ==========================================

function applyRolePermissions(index) {

    const buttons = app.querySelectorAll(
        "aside button[onclick]"
    );

    buttons.forEach(button => {

        const action = button.getAttribute("onclick");

        const match = action.match(/go\((\d+)\)/);

        if (!match) return;

        const pageIndex = Number(match[1]);

        if (!hasPermission(pageIndex)) {

            button.remove();

        }

    });

    if (
        currentProfile.role === "employee" &&
        [1, 5, 10].includes(index)
    ) {

        app.querySelectorAll(
            "button[onclick^='edit('], button[onclick^='previewOnly(']"
        ).forEach(button => button.remove());

    }

}


// ==========================================
// ADD AND EDIT FORMS
// ==========================================

function edit(type, key) { if (type === 2 || type === 3) { if (currentUser && hasPermission(type)) openTransactionForm(type, currentProfile); return; }

    if (type === 1) {

        openProductForm(key ?? null);

        return;
    }

    if (!currentUser || !currentProfile) return;

    if (!hasPermission(type)) return;

    if (
        currentProfile.role === "employee" &&
        ![2, 3].includes(type)
    ) {
        return;
    }

    const id = type + (
        key === undefined ? "" : "-" + key
    );

    const template = document.querySelector(
        "#form-" + id
    );

    if (!template) return;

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
// PENDING BUSINESS FUNCTIONALITY
// ==========================================

function previewOnly() {

    if (!currentUser) return;

    modal.innerHTML = `
        <h2>Feature under development</h2>

        <p>
            Database operations for this feature
            have not been implemented yet.
        </p>

        <button
            class="primary"
            onclick="boxClose()">
            Close
        </button>
    `;

    if (!modal.open) modal.showModal();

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

    go(location.hash === "#low-stock" ? 1 : 10);

}


// ==========================================
// SEARCH
// ==========================================

function filter(value) {

    let count = 0;

    app.querySelectorAll("tbody tr").forEach(row => {

        row.hidden = !row.textContent
            .toLowerCase()
            .includes(value.toLowerCase());

        if (!row.hidden) count++;

    });

    const empty = app.querySelector("#empty");

    if (empty) {

        empty.hidden = count > 0;

    }

}


// ==========================================
// AUTHENTICATION STATE LISTENER
// ==========================================

supabase.auth.onAuthStateChange((event, session) => {

    if (event === "SIGNED_OUT") {

        ++authVersion;

        showLogin();

    }

    if (
        event === "SIGNED_IN" &&
        currentUser &&
        session?.user.id !== currentUser.id
    ) {

        setTimeout(restoreSession, 0);

    }

});


// ==========================================
// GLOBAL HTML EVENT HANDLERS
// ==========================================

window.go = go;
window.showPage = showPage;
window.logout = logout;
window.edit = edit;
window.previewOnly = previewOnly;
window.boxClose = boxClose;
window.toggleLow = toggleLow;
window.filter = filter;


// ==========================================
// INITIALISE APPLICATION
// ==========================================

window.addEventListener("hashchange", showPage);

restoreSession();
