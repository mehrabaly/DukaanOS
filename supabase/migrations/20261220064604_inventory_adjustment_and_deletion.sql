
-- ==================================================
-- DUKAANOS INVENTORY IMPROVEMENTS
-- ==================================================


-- ==================================================
-- STOCK ADJUSTMENT FUNCTION
-- ==================================================

CREATE OR REPLACE FUNCTION public.adjust_product_stock(
    p_product_id UUID,
    p_new_stock INTEGER,
    p_reason TEXT,
    p_expected_updated_at TIMESTAMPTZ
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE

    v_product public.products%ROWTYPE;

    v_user UUID := auth.uid();

    v_change INTEGER;

BEGIN

    IF COALESCE(
        dukaan_private.current_role_name(),
        ''
    ) NOT IN ('owner', 'admin') THEN

        RAISE EXCEPTION 'Access denied';

    END IF;

    IF p_new_stock IS NULL OR p_new_stock < 0 THEN

        RAISE EXCEPTION
            'Stock must be a non-negative whole number';

    END IF;

    IF p_reason IS NULL
        OR length(trim(p_reason)) < 3
        OR length(trim(p_reason)) > 250 THEN

        RAISE EXCEPTION
            'Please provide a valid adjustment reason';

    END IF;

    SELECT *
    INTO v_product
    FROM public.products
    WHERE id = p_product_id
    AND is_active = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION 'Product not found or inactive';

    END IF;

    IF v_product.updated_at
        IS DISTINCT FROM p_expected_updated_at THEN

        RAISE EXCEPTION
            'Product changed. Refresh inventory and try again.';

    END IF;

    IF v_product.stock_quantity = p_new_stock THEN

        RAISE EXCEPTION 'Stock quantity has not changed';

    END IF;

    v_change := p_new_stock - v_product.stock_quantity;

    UPDATE public.products
    SET stock_quantity = p_new_stock
    WHERE id = p_product_id;

    INSERT INTO public.audit_logs (
        user_id,
        action,
        table_name,
        record_id,
        details
    )
    VALUES (
        v_user,
        'STOCK_ADJUSTED',
        'products',
        p_product_id,

        jsonb_build_object(
            'product_name', v_product.name,
            'sku', v_product.sku,
            'previous_stock', v_product.stock_quantity,
            'new_stock', p_new_stock,
            'quantity_change', v_change,
            'unit_cost', v_product.cost_price,
            'reason', trim(p_reason)
        )
    );

    RETURN p_new_stock;

END;
$$;


-- ==================================================
-- CONTROLLED PRODUCT DELETION
-- ==================================================

CREATE OR REPLACE FUNCTION public.delete_product(
    p_product_id UUID,
    p_expected_updated_at TIMESTAMPTZ,
    p_confirm_name TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE

    v_product public.products%ROWTYPE;

    v_user UUID := auth.uid();

BEGIN

    IF COALESCE(
        dukaan_private.current_role_name(),
        ''
    ) NOT IN ('owner', 'admin') THEN

        RAISE EXCEPTION 'Access denied';

    END IF;

    SELECT *
    INTO v_product
    FROM public.products
    WHERE id = p_product_id
    AND is_active = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION 'Product not found or inactive';

    END IF;

    IF v_product.updated_at
        IS DISTINCT FROM p_expected_updated_at THEN

        RAISE EXCEPTION
            'Product changed. Refresh inventory and try again.';

    END IF;

    IF trim(p_confirm_name)
        IS DISTINCT FROM trim(v_product.name) THEN

        RAISE EXCEPTION
            'Product name confirmation does not match';

    END IF;

    IF EXISTS (
        SELECT 1
        FROM public.sale_items
        WHERE product_id = p_product_id
    )
    OR EXISTS (
        SELECT 1
        FROM public.purchase_items
        WHERE product_id = p_product_id
    )
    OR EXISTS (
        SELECT 1
        FROM public.stock_movements
        WHERE product_id = p_product_id
    ) THEN

        RAISE EXCEPTION
            'Product has transaction history. Archive it instead.';

    END IF;

    INSERT INTO public.audit_logs (
        user_id,
        action,
        table_name,
        record_id,
        details
    )
    VALUES (
        v_user,
        'PRODUCT_DELETED',
        'products',
        p_product_id,

        jsonb_build_object(
            'product_name', v_product.name,
            'sku', v_product.sku,
            'category', v_product.category,
            'stock_removed', v_product.stock_quantity,
            'cost_price', v_product.cost_price,
            'selling_price', v_product.selling_price,
            'inventory_value_removed',
                v_product.stock_quantity * v_product.cost_price
        )
    );

    DELETE FROM public.products
    WHERE id = p_product_id;

    RETURN p_product_id;

END;
$$;


-- ==================================================
-- SECURITY PERMISSIONS
-- ==================================================

REVOKE DELETE ON public.products
FROM authenticated, anon;

REVOKE ALL ON FUNCTION
public.adjust_product_stock(
    UUID, INTEGER, TEXT, TIMESTAMPTZ
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.adjust_product_stock(
    UUID, INTEGER, TEXT, TIMESTAMPTZ
)
TO authenticated;

REVOKE ALL ON FUNCTION
public.delete_product(
    UUID, TIMESTAMPTZ, TEXT
)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.delete_product(
    UUID, TIMESTAMPTZ, TEXT
)
TO authenticated;
