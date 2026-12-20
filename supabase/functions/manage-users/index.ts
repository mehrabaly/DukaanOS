import { createClient } from "npm:@supabase/supabase-js@2";

// ==========================================
// DUKAANOS USER MANAGEMENT BACKEND
// ==========================================

const allowedOrigins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://mehrabaly.github.io"
];

Deno.serve(async (req) => {

    const origin = req.headers.get("origin") || "";

    const headers = {
        "Access-Control-Allow-Origin":
            allowedOrigins.includes(origin)
                ? origin
                : allowedOrigins[0],

        "Access-Control-Allow-Headers":
            "authorization, x-client-info, apikey, content-type",

        "Access-Control-Allow-Methods":
            "POST, OPTIONS",

        "Content-Type": "application/json",

        "Vary": "Origin"
    };

    function respond(
        body: Record<string, unknown>,
        status = 200
    ) {
        return new Response(
            JSON.stringify(body),
            { status, headers }
        );
    }

    if (origin && !allowedOrigins.includes(origin)) {
        return respond({
            error: "Origin not allowed."
        }, 403);
    }

    if (req.method === "OPTIONS") {
        return new Response("ok", { headers });
    }

    if (req.method !== "POST") {
        return respond({
            error: "Method not allowed."
        }, 405);
    }

    try {

        // ==================================
        // SERVER CONFIGURATION
        // ==================================

        const url = Deno.env.get("SUPABASE_URL");

        const secretKeys = JSON.parse(
            Deno.env.get("SUPABASE_SECRET_KEYS") || "{}"
        );

        const serviceKey =
            secretKeys.default ||
            Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

        if (!url || !serviceKey) {
            return respond({
                error: "Server configuration unavailable."
            }, 500);
        }

        const admin = createClient(url, serviceKey, {
            auth: {
                autoRefreshToken: false,
                persistSession: false
            }
        });

        // ==================================
        // VERIFY LOGGED-IN USER
        // ==================================

        const authorization =
            req.headers.get("Authorization");

        if (!authorization?.startsWith("Bearer ")) {
            return respond({
                error: "Authentication required."
            }, 401);
        }

        const token = authorization.slice(7);

        const {
            data: { user },
            error: authError
        } = await admin.auth.getUser(token);

        if (authError || !user) {
            return respond({
                error: "Invalid or expired session."
            }, 401);
        }

        // ==================================
        // VERIFY ROLE AND ACCOUNT STATUS
        // ==================================

        const {
            data: actor,
            error: profileError
        } = await admin
            .from("profiles")
            .select("id, full_name, role, is_active")
            .eq("id", user.id)
            .single();

        if (
            profileError ||
            !actor ||
            !actor.is_active ||
            !["owner", "admin"].includes(actor.role)
        ) {
            return respond({
                error: "Access denied."
            }, 403);
        }

        // ==================================
        // VALIDATE REQUEST
        // ==================================

        const body = await req.json().catch(() => null);

        if (!body || typeof body !== "object") {
            return respond({
                error: "Invalid request."
            }, 400);
        }

        const action = body.action;

        const fullName =
            typeof body.full_name === "string"
                ? body.full_name.trim()
                : "";

        const email =
            typeof body.email === "string"
                ? body.email.trim().toLowerCase()
                : "";

        const password =
            typeof body.password === "string"
                ? body.password
                : "";

        const role = body.role;

        let targetId = body.target_id;

        if (![
            "create",
            "update",
            "activate",
            "deactivate"
        ].includes(action)) {

            return respond({
                error: "Invalid action."
            }, 400);
        }

        if (action === "create" || action === "update") {

            if (
                fullName.length < 2 ||
                fullName.length > 100
            ) {
                return respond({
                    error: "Name must contain 2 to 100 characters."
                }, 400);
            }

            if (!["employee", "admin"].includes(role)) {
                return respond({
                    error: "Invalid role."
                }, 400);
            }

            if (
                actor.role === "admin" &&
                role !== "employee"
            ) {
                return respond({
                    error: "Only the owner can assign administrators."
                }, 403);
            }
        }

        // ==================================
        // CREATE AUTHENTICATION ACCOUNT
        // ==================================

        let createdUserId: string | null = null;

        if (action === "create") {

            const emailPattern =
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (
                !emailPattern.test(email) ||
                email.length > 254
            ) {
                return respond({
                    error: "Enter a valid email address."
                }, 400);
            }

            if (
                password.length < 10 ||
                password.length > 72
            ) {
                return respond({
                    error: "Password must contain 10 to 72 characters."
                }, 400);
            }

            const {
                data: newAccount,
                error: createError
            } = await admin.auth.admin.createUser({

                email,

                password,

                email_confirm: true,

                user_metadata: {
                    full_name: fullName
                }
            });

            if (createError || !newAccount.user) {

                return respond({
                    error:
                        createError?.message ||
                        "Unable to create account."
                }, 400);
            }

            createdUserId = newAccount.user.id;

            targetId = createdUserId;

        } else {

            const uuidPattern =
                /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

            if (
                typeof targetId !== "string" ||
                !uuidPattern.test(targetId)
            ) {
                return respond({
                    error: "Invalid team member."
                }, 400);
            }

            if (targetId === user.id) {
                return respond({
                    error: "You cannot modify your own account."
                }, 403);
            }
        }

        // ==================================
        // EXECUTE DATABASE FUNCTION
        // ==================================

        const {
            data: result,
            error: databaseError
        } = await admin.rpc("manage_team_member", {

            p_actor_id: user.id,

            p_target_id: targetId,

            p_action: action,

            p_full_name:
                action === "create" || action === "update"
                    ? fullName
                    : null,

            p_role:
                action === "create" || action === "update"
                    ? role
                    : null,

            p_is_active: null
        });

        // ==================================
        // HANDLE DATABASE ERRORS
        // ==================================

        if (databaseError) {

            if (createdUserId) {

                const {
                    data: existingProfile,
                    error: lookupError
                } = await admin
                    .from("profiles")
                    .select("id")
                    .eq("id", createdUserId)
                    .maybeSingle();

                if (!lookupError && !existingProfile) {

                    const { error: cleanupError } =
                        await admin.auth.admin.deleteUser(
                            createdUserId
                        );

                    if (cleanupError) {
                        console.error(
                            "Account cleanup failed.",
                            createdUserId
                        );
                    }
                }
            }

            return respond({
                error: databaseError.code === "P0001"
                    ? databaseError.message
                    : "Unable to save account changes."
            }, 400);
        }

        // ==================================
        // SUCCESSFUL RESPONSE
        // ==================================

        const messages: Record<string, string> = {

            create: "Account created successfully.",

            update: "Account updated successfully.",

            activate: "Account activated successfully.",

            deactivate: "Account deactivated successfully."
        };

        return respond({

            success: true,

            message: messages[action],

            profile: result
        });

    } catch {

        return respond({
            error: "An unexpected server error occurred."
        }, 500);
    }
});