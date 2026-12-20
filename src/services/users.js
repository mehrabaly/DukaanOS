import { supabase } from "./supabase.js";

// ==========================================
// DUKAANOS — USER MANAGEMENT
// ==========================================

const roleNames = {
    owner: "Shop Owner",
    admin: "System Administrator",
    employee: "Employee"
};

function escapeHTML(value) {

    const element = document.createElement("span");

    element.textContent = String(value ?? "");

    return element.innerHTML;
}

function formatDate(value) {

    return new Date(value).toLocaleDateString(
        "en-GB",
        {
            day: "numeric",
            month: "short",
            year: "numeric",
            timeZone: "Asia/Karachi"
        }
    );
}

// ==========================================
// BACKEND COMMUNICATION
// ==========================================

async function manageUser(payload) {

    const { data, error } = await supabase
        .functions
        .invoke("manage-users", {
            body: payload
        });

    if (error) {

        let message = error.message;

        try {

            const response = await error.context.json();

            message = response.error || message;

        } catch {
            // Use the original error message
        }

        throw new Error(message);
    }

    if (!data?.success) {

        throw new Error(
            data?.error || "Unable to complete operation."
        );
    }

    return data;
}

// ==========================================
// MAIN USER MANAGEMENT SCREEN
// ==========================================

export async function loadUsers(container, profile) {

    if (
        !profile?.is_active ||
        !["owner", "admin"].includes(profile.role)
    ) {

        container.innerHTML = `
            <div class="panel">
                <h2>Access denied</h2>
                <p>You do not have permission to manage users.</p>
            </div>
        `;

        return;
    }

    const modal = document.querySelector("#box");

    let members = [];

    let search = "";

    let roleFilter = "all";

    let statusFilter = "all";

    let notification = "";

    const section = container.closest("section");

    const heading = section?.querySelector(".row");

    const previousButton = heading?.querySelector("button.primary");

    previousButton?.remove();

    const addButton = document.createElement("button");

    addButton.className = "primary";

    addButton.textContent = "+ Add user";

    addButton.type = "button";

    addButton.addEventListener("click", () => {
        openForm();
    });

    heading?.append(addButton);

    // ======================================
    // RETRIEVE TEAM MEMBERS
    // ======================================

    async function refresh() {

        const { data, error } = await supabase
            .from("profiles")
            .select("id,full_name,role,is_active,created_at")
            .order("created_at", { ascending: false });

        if (error) throw error;

        if (!container.isConnected) return;

        members = data;

        render();
    }

    // ======================================
    // PERMISSION CHECKS
    // ======================================

    function canModify(member) {

        if (member.id === profile.id) {
            return false;
        }

        if (member.role === "owner") {
            return false;
        }

        if (profile.role === "owner") {
            return true;
        }

        return (
            profile.role === "admin" &&
            member.role === "employee"
        );
    }

    // ======================================
    // RENDER SCREEN
    // ======================================

    function render() {

        const active = members.filter(
            member => member.is_active
        );

        const employees = members.filter(
            member => member.role === "employee"
        );

        const admins = members.filter(
            member => member.role === "admin"
        );

        container.innerHTML = `

            <div class="grid">

                <article>
                    <p>Total team members</p>
                    <strong>${members.length}</strong>
                    <small>Registered accounts</small>
                </article>

                <article>
                    <p>Active accounts</p>
                    <strong>${active.length}</strong>
                    <small>
                        ${members.length - active.length}
                        inactive accounts
                    </small>
                </article>

                <article>
                    <p>Employees</p>
                    <strong>${employees.length}</strong>
                    <small>
                        ${admins.length} administrators
                    </small>
                </article>

            </div>

            <div id="user-notification"
                 role="status"
                 style="margin-top:15px;"
                 ${notification ? "" : "hidden"}>

                <span class="tag">
                    ${escapeHTML(notification)}
                </span>

            </div>

            <div class="panel">

                <div class="row">

                    <h2>Team members</h2>

                    <button id="refresh-users">
                        Refresh
                    </button>

                </div>

                <div class="row"
                     style="margin-top:18px;gap:10px;">

                    <input
                        type="search"
                        id="user-search"
                        placeholder="Search team members..."
                        aria-label="Search team members"
                        style="flex:1;min-width:150px;"
                    >

                    <select id="role-filter"
                            aria-label="Filter by role">

                        <option value="all">All roles</option>
                        <option value="owner">Owner</option>
                        <option value="admin">Administrator</option>
                        <option value="employee">Employee</option>

                    </select>

                    <select id="status-filter"
                            aria-label="Filter by status">

                        <option value="all">All statuses</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>

                    </select>

                </div>

                <div class="scroll">

                    <table>

                        <thead>

                            <tr>
                                <th>Name</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Created</th>
                                <th>Actions</th>
                            </tr>

                        </thead>

                        <tbody id="users-body"></tbody>

                    </table>

                </div>

                <p id="users-empty"
                   style="padding:25px 0;"
                   hidden>

                    No matching team members found.

                </p>

            </div>

            <div class="panel">

                <h2>Account permissions</h2>

                <div class="item">
                    <b>Shop Owner</b>
                    <p>
                        Manages employees, administrators
                        and business operations.
                    </p>
                </div>

                <div class="item">
                    <b>System Administrator</b>
                    <p>
                        Manages employees and authorised
                        business operations.
                    </p>
                </div>

                <div class="item">
                    <b>Employee</b>
                    <p>
                        Performs authorised daily shop
                        activities without account management access.
                    </p>
                </div>

            </div>
        `;

        const searchInput =
            container.querySelector("#user-search");

        const roleSelect =
            container.querySelector("#role-filter");

        const statusSelect =
            container.querySelector("#status-filter");

        searchInput.value = search;

        roleSelect.value = roleFilter;

        statusSelect.value = statusFilter;

        searchInput.addEventListener("input", event => {

            search = event.target.value;

            renderRows();
        });

        roleSelect.addEventListener("change", event => {

            roleFilter = event.target.value;

            renderRows();
        });

        statusSelect.addEventListener("change", event => {

            statusFilter = event.target.value;

            renderRows();
        });

        container.querySelector("#refresh-users")
            .addEventListener("click", async () => {

                notification = "";

                try {
                    await refresh();
                } catch (error) {
                    alert(error.message);
                }
            });

        renderRows();
    }

    // ======================================
    // SEARCH AND FILTER USERS
    // ======================================

    function renderRows() {

        const tbody =
            container.querySelector("#users-body");

        const filtered = members.filter(member => {

            const text = (
                member.full_name + " " +
                roleNames[member.role]
            ).toLowerCase();

            const matchesSearch = text.includes(
                search.trim().toLowerCase()
            );

            const matchesRole =
                roleFilter === "all" ||
                member.role === roleFilter;

            const matchesStatus =
                statusFilter === "all" ||
                (
                    statusFilter === "active" &&
                    member.is_active
                ) ||
                (
                    statusFilter === "inactive" &&
                    !member.is_active
                );

            return (
                matchesSearch &&
                matchesRole &&
                matchesStatus
            );
        });

        tbody.replaceChildren();

        filtered.forEach(member => {

            const row = document.createElement("tr");

            row.innerHTML = `

                <td>

                    <b>${escapeHTML(member.full_name)}</b>

                    ${member.id === profile.id
                        ? '<br><small>Current account</small>'
                        : ""
                    }

                </td>

                <td>
                    ${escapeHTML(roleNames[member.role])}
                </td>

                <td>

                    ${member.is_active
                        ? "<i>Active</i>"
                        : '<i class="warn">Inactive</i>'
                    }

                </td>

                <td>
                    ${formatDate(member.created_at)}
                </td>

                <td class="member-actions"></td>
            `;

            const actions =
                row.querySelector(".member-actions");

            if (canModify(member)) {

                const editButton =
                    document.createElement("button");

                editButton.textContent = "Edit";

                editButton.addEventListener(
                    "click",
                    () => openForm(member)
                );

                const statusButton =
                    document.createElement("button");

                statusButton.textContent = member.is_active
                    ? "Deactivate"
                    : "Activate";

                statusButton.style.marginLeft = "6px";

                if (member.is_active) {
                    statusButton.style.color =
                        "var(--danger)";
                }

                statusButton.addEventListener(
                    "click",
                    () => confirmStatus(member)
                );

                actions.append(editButton, statusButton);

            } else {

                actions.innerHTML =
                    "<small>Protected</small>";
            }

            tbody.append(row);
        });

        container.querySelector("#users-empty").hidden =
            filtered.length > 0;
    }

    // ======================================
    // ADD AND EDIT USER FORM
    // ======================================

    function openForm(member = null) {

        if (member && !canModify(member)) return;

        const editing = Boolean(member);

        modal.innerHTML = `

            <form id="user-form">

                <h2>
                    ${editing ? "Edit user" : "Add user"}
                </h2>

                <p style="margin-top:5px;">
                    ${editing
                        ? "Update team member details."
                        : "Create a new DukaanOS account."
                    }
                </p>

                <label>

                    Full name *

                    <input
                        type="text"
                        id="member-name"
                        placeholder="Enter full name"
                        required
                        minlength="2"
                        maxlength="100"
                        autocomplete="off"
                    >

                </label>

                ${!editing ? `

                    <label>

                        Email address *

                        <input
                            type="email"
                            id="member-email"
                            placeholder="employee@example.com"
                            required
                            maxlength="254"
                            autocomplete="off"
                        >

                    </label>

                    <label>

                        Password *

                        <input
                            type="password"
                            id="member-password"
                            placeholder="Minimum 10 characters"
                            minlength="10"
                            maxlength="72"
                            required
                            autocomplete="new-password"
                        >

                    </label>

                    <label>

                        Confirm password *

                        <input
                            type="password"
                            id="member-confirm"
                            placeholder="Re-enter password"
                            required
                            autocomplete="new-password"
                        >

                    </label>

                ` : ""}

                <label>

                    Account role *

                    <select id="member-role" required>

                        <option value="employee">
                            Employee
                        </option>

                        ${profile.role === "owner"
                            ? `
                                <option value="admin">
                                    System Administrator
                                </option>
                            `
                            : ""
                        }

                    </select>

                </label>

                <p id="role-description"
                   style="margin-bottom:12px;">
                </p>

                <p id="user-error"
                   role="alert"
                   style="
                       color:var(--danger);
                       margin-bottom:12px;
                   ">
                </p>

                <div class="row">

                    <button type="button" id="cancel-user">
                        Cancel
                    </button>

                    <button type="submit" class="primary">
                        ${editing
                            ? "Save changes"
                            : "Create account"
                        }
                    </button>

                </div>

            </form>
        `;

        const form = modal.querySelector("#user-form");

        const nameInput =
            form.querySelector("#member-name");

        const roleInput =
            form.querySelector("#member-role");

        const errorBox =
            form.querySelector("#user-error");

        const submit =
            form.querySelector('[type="submit"]');

        const cancel =
            form.querySelector("#cancel-user");

        if (editing) {

            nameInput.value = member.full_name;

            roleInput.value = member.role;
        }

        function updateDescription() {

            form.querySelector("#role-description")
                .textContent = roleInput.value === "admin"
                    ? "Can manage employees and business records."
                    : "Can perform authorised daily shop activities.";
        }

        updateDescription();

        roleInput.addEventListener(
            "change",
            updateDescription
        );

        cancel.addEventListener("click", () => {
            modal.close();
        });

        form.addEventListener("submit", async event => {

            event.preventDefault();

            errorBox.textContent = "";

            const fullName = nameInput.value.trim();

            if (fullName.length < 2) {

                errorBox.textContent =
                    "Please enter a valid full name.";

                return;
            }

            const payload = {

                action: editing ? "update" : "create",

                full_name: fullName,

                role: roleInput.value
            };

            if (editing) {

                payload.target_id = member.id;

            } else {

                const password =
                    form.querySelector("#member-password").value;

                const confirmation =
                    form.querySelector("#member-confirm").value;

                if (password !== confirmation) {

                    errorBox.textContent =
                        "Passwords do not match.";

                    return;
                }

                payload.email =
                    form.querySelector("#member-email")
                        .value.trim();

                payload.password = password;
            }

            submit.disabled = true;

            cancel.disabled = true;

            submit.textContent = "Saving...";

            try {

                const result = await manageUser(payload);

                notification = result.message;

                if (form.isConnected) {
                    modal.close();
                    form.reset();
                }

                if (container.isConnected) {

                    try {
                        await refresh();
                    } catch {
                        alert(
                            "Account saved. Refresh the page to see changes."
                        );
                    }
                }

            } catch (error) {

                errorBox.textContent = error.message;

                submit.disabled = false;

                cancel.disabled = false;

                submit.textContent = editing
                    ? "Save changes"
                    : "Create account";
            }
        });

        modal.showModal();

        nameInput.focus();
    }

    // ======================================
    // ACTIVATE OR DEACTIVATE ACCOUNT
    // ======================================

    function confirmStatus(member) {

        if (!canModify(member)) return;

        const action = member.is_active
            ? "deactivate"
            : "activate";

        const label = member.is_active
            ? "Deactivate"
            : "Activate";

        modal.innerHTML = `

            <h2>${label} account</h2>

            <p style="margin:16px 0;">

                Are you sure you want to ${action}
                <b>${escapeHTML(member.full_name)}</b>?

            </p>

            <p style="margin-bottom:18px;">

                ${member.is_active
                    ? "The account will be marked inactive."
                    : "The account will regain application access."
                }

            </p>

            <p id="status-error"
               role="alert"
               style="color:var(--danger);">
            </p>

            <div class="row">

                <button id="cancel-status">
                    Cancel
                </button>

                <button id="confirm-status" class="primary">
                    ${label} account
                </button>

            </div>
        `;

        const confirmButton =
            modal.querySelector("#confirm-status");

        const cancelButton =
            modal.querySelector("#cancel-status");

        const errorBox =
            modal.querySelector("#status-error");

        cancelButton.addEventListener("click", () => {
            modal.close();
        });

        confirmButton.addEventListener("click", async () => {

            confirmButton.disabled = true;

            cancelButton.disabled = true;

            confirmButton.textContent = "Processing...";

            try {

                const result = await manageUser({

                    action,

                    target_id: member.id
                });

                notification = result.message;

                if (confirmButton.isConnected) {
                    modal.close();
                }

                if (container.isConnected) {

                    try {
                        await refresh();
                    } catch {
                        alert(
                            "Account updated. Please refresh the page."
                        );
                    }
                }

            } catch (error) {

                errorBox.textContent = error.message;

                confirmButton.disabled = false;

                cancelButton.disabled = false;

                confirmButton.textContent =
                    label + " account";
            }
        });

        modal.showModal();
    }

    await refresh();
}