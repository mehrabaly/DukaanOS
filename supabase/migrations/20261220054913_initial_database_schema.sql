
-- ==================================================
-- DUKAANOS INVENTORY MANAGEMENT SYSTEM
-- INITIAL DATABASE SCHEMA
-- PostgreSQL / Supabase
-- ==================================================


-- ==================================================
-- 1. USER PROFILES
-- ==================================================

CREATE TABLE public.profiles (
    id UUID PRIMARY KEY
        REFERENCES auth.users(id) ON DELETE RESTRICT,

    full_name TEXT NOT NULL
        CHECK (length(trim(full_name)) BETWEEN 2 AND 100),

    role TEXT NOT NULL DEFAULT 'employee'
        CHECK (role IN ('owner', 'employee', 'admin')),

    is_active BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ==================================================
-- 2. PRODUCTS AND INVENTORY
-- ==================================================

CREATE TABLE public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name TEXT NOT NULL
        CHECK (length(trim(name)) BETWEEN 1 AND 150),

    sku TEXT UNIQUE,

    category TEXT NOT NULL DEFAULT 'General',

    unit TEXT NOT NULL DEFAULT 'Piece',

    cost_price NUMERIC(14,4) NOT NULL DEFAULT 0
        CHECK (cost_price BETWEEN 0 AND 9999999999.9999),

    selling_price NUMERIC(12,2) NOT NULL
        CHECK (selling_price BETWEEN 0.01 AND 9999999999.99),

    stock_quantity INTEGER NOT NULL DEFAULT 0
        CHECK (stock_quantity >= 0),

    minimum_stock INTEGER NOT NULL DEFAULT 5
        CHECK (minimum_stock >= 0),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    is_low_stock BOOLEAN GENERATED ALWAYS AS (
        stock_quantity <= minimum_stock
    ) STORED,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX products_unique_name
ON public.products (lower(trim(name)));


-- ==================================================
-- 3. SUPPLIERS
-- ==================================================

CREATE TABLE public.suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name TEXT NOT NULL
        CHECK (length(trim(name)) BETWEEN 2 AND 150),

    phone TEXT NOT NULL
        CHECK (length(trim(phone)) BETWEEN 7 AND 25),

    email TEXT,

    address TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ==================================================
-- 4. SALES
-- ==================================================

CREATE TABLE public.sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    invoice_number BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,

    total_amount NUMERIC(22,2) NOT NULL
        CHECK (total_amount > 0),

    total_cost NUMERIC(24,4) NOT NULL
        CHECK (total_cost >= 0),

    gross_profit NUMERIC(24,4)
        GENERATED ALWAYS AS (
            total_amount - total_cost
        ) STORED,

    created_by UUID NOT NULL
        REFERENCES public.profiles(id),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ==================================================
-- 5. SALE ITEMS
-- ==================================================

CREATE TABLE public.sale_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    sale_id UUID NOT NULL
        REFERENCES public.sales(id) ON DELETE RESTRICT,

    product_id UUID NOT NULL
        REFERENCES public.products(id) ON DELETE RESTRICT,

    product_name TEXT NOT NULL,

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    unit_price NUMERIC(12,2) NOT NULL
        CHECK (unit_price > 0),

    unit_cost NUMERIC(14,4) NOT NULL
        CHECK (unit_cost >= 0),

    subtotal NUMERIC(22,2)
        GENERATED ALWAYS AS (
            quantity * unit_price
        ) STORED,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    UNIQUE (sale_id, product_id)
);


-- ==================================================
-- 6. PURCHASES
-- ==================================================

CREATE TABLE public.purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    purchase_number BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE,

    supplier_id UUID
        REFERENCES public.suppliers(id) ON DELETE RESTRICT,

    total_amount NUMERIC(22,2) NOT NULL
        CHECK (total_amount > 0),

    created_by UUID NOT NULL
        REFERENCES public.profiles(id),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ==================================================
-- 7. PURCHASE ITEMS
-- ==================================================

CREATE TABLE public.purchase_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    purchase_id UUID NOT NULL
        REFERENCES public.purchases(id) ON DELETE RESTRICT,

    product_id UUID NOT NULL
        REFERENCES public.products(id) ON DELETE RESTRICT,

    product_name TEXT NOT NULL,

    quantity INTEGER NOT NULL
        CHECK (quantity > 0),

    unit_cost NUMERIC(12,2) NOT NULL
        CHECK (unit_cost > 0),

    subtotal NUMERIC(22,2)
        GENERATED ALWAYS AS (
            quantity * unit_cost
        ) STORED,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    UNIQUE (purchase_id, product_id)
);


-- ==================================================
-- 8. EXPENSES
-- ==================================================

CREATE TABLE public.expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    title TEXT NOT NULL
        CHECK (length(trim(title)) BETWEEN 1 AND 150),

    category TEXT NOT NULL DEFAULT 'General',

    amount NUMERIC(14,2) NOT NULL
        CHECK (amount BETWEEN 0.01 AND 999999999999.99),

    description TEXT,

    expense_date DATE NOT NULL
        DEFAULT (now() AT TIME ZONE 'Asia/Karachi')::date,

    created_by UUID NOT NULL DEFAULT auth.uid()
        REFERENCES public.profiles(id),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ==================================================
-- 9. STOCK MOVEMENTS
-- ==================================================

CREATE TABLE public.stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    product_id UUID NOT NULL
        REFERENCES public.products(id) ON DELETE RESTRICT,

    movement_type TEXT NOT NULL
        CHECK (movement_type IN ('sale', 'purchase')),

    quantity_change INTEGER NOT NULL
        CHECK (quantity_change <> 0),

    previous_stock INTEGER NOT NULL
        CHECK (previous_stock >= 0),

    new_stock INTEGER NOT NULL
        CHECK (new_stock >= 0),

    sale_id UUID REFERENCES public.sales(id),

    purchase_id UUID REFERENCES public.purchases(id),

    created_by UUID NOT NULL
        REFERENCES public.profiles(id),

    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    CHECK (new_stock = previous_stock + quantity_change),

    CHECK (
        (movement_type = 'sale'
            AND quantity_change < 0
            AND sale_id IS NOT NULL
            AND purchase_id IS NULL)
        OR
        (movement_type = 'purchase'
            AND quantity_change > 0
            AND purchase_id IS NOT NULL
            AND sale_id IS NULL)
    )
);


-- ==================================================
-- 10. AUDIT LOGS
-- ==================================================

CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID REFERENCES public.profiles(id),

    action TEXT NOT NULL,

    table_name TEXT NOT NULL,

    record_id UUID,

    details JSONB DEFAULT '{}'::jsonb,

    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- ==================================================
-- DATABASE INDEXES
-- ==================================================

CREATE INDEX idx_products_category
ON public.products(category);

CREATE INDEX idx_products_low_stock
ON public.products(is_low_stock)
WHERE is_active = TRUE;

CREATE INDEX idx_sales_date
ON public.sales(created_at);

CREATE INDEX idx_sales_user
ON public.sales(created_by);

CREATE INDEX idx_sale_items_product
ON public.sale_items(product_id);

CREATE INDEX idx_purchases_date
ON public.purchases(created_at);

CREATE INDEX idx_purchases_supplier
ON public.purchases(supplier_id);

CREATE INDEX idx_purchase_items_product
ON public.purchase_items(product_id);

CREATE INDEX idx_expenses_date
ON public.expenses(expense_date);

CREATE INDEX idx_stock_movements_product
ON public.stock_movements(product_id);

CREATE INDEX idx_audit_logs_date
ON public.audit_logs(created_at);


-- ==================================================
-- AUTOMATIC PRODUCT TIMESTAMPS
-- ==================================================

CREATE FUNCTION public.update_product_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER product_updated_at
BEFORE UPDATE ON public.products
FOR EACH ROW
EXECUTE FUNCTION public.update_product_timestamp();


-- ==================================================
-- PRIVATE SECURITY FUNCTIONS
-- ==================================================

CREATE SCHEMA IF NOT EXISTS dukaan_private;

REVOKE ALL ON SCHEMA dukaan_private FROM PUBLIC;

GRANT USAGE ON SCHEMA dukaan_private
TO authenticated;


CREATE FUNCTION dukaan_private.current_role_name()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT role
    FROM public.profiles
    WHERE id = auth.uid()
    AND is_active = TRUE;
$$;

REVOKE ALL ON FUNCTION dukaan_private.current_role_name()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION dukaan_private.current_role_name()
TO authenticated;


-- ==================================================
-- ENABLE ROW LEVEL SECURITY
-- ==================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;


-- ==================================================
-- REMOVE DEFAULT CLIENT PERMISSIONS
-- ==================================================

REVOKE ALL ON TABLE
    public.profiles,
    public.products,
    public.suppliers,
    public.sales,
    public.sale_items,
    public.purchases,
    public.purchase_items,
    public.expenses,
    public.stock_movements,
    public.audit_logs
FROM PUBLIC, anon, authenticated;


-- ==================================================
-- READ PERMISSIONS
-- ==================================================

GRANT SELECT ON TABLE
    public.profiles,
    public.products,
    public.suppliers,
    public.sales,
    public.sale_items,
    public.purchases,
    public.purchase_items,
    public.expenses,
    public.stock_movements,
    public.audit_logs
TO authenticated;


-- ==================================================
-- USER PROFILE POLICIES
-- ==================================================

CREATE POLICY profiles_read
ON public.profiles
FOR SELECT
TO authenticated
USING (
    id = auth.uid()
    OR dukaan_private.current_role_name()
        IN ('owner', 'admin')
);


-- ==================================================
-- PRODUCT POLICIES
-- ==================================================

CREATE POLICY products_read
ON public.products
FOR SELECT
TO authenticated
USING (
    dukaan_private.current_role_name()
    IN ('owner', 'employee', 'admin')
);

CREATE POLICY products_create
ON public.products
FOR INSERT
TO authenticated
WITH CHECK (
    dukaan_private.current_role_name()
    IN ('owner', 'admin')
);

CREATE POLICY products_update
ON public.products
FOR UPDATE
TO authenticated
USING (
    dukaan_private.current_role_name()
    IN ('owner', 'admin')
)
WITH CHECK (
    dukaan_private.current_role_name()
    IN ('owner', 'admin')
);

CREATE POLICY products_delete
ON public.products
FOR DELETE
TO authenticated
USING (
    dukaan_private.current_role_name()
    IN ('owner', 'admin')
    AND stock_quantity = 0
);

GRANT INSERT (
    name, sku, category, unit, cost_price,
    selling_price, stock_quantity, minimum_stock
)
ON public.products TO authenticated;

GRANT UPDATE (
    name, sku, category, unit,
    selling_price, minimum_stock, is_active
)
ON public.products TO authenticated;

GRANT DELETE ON public.products TO authenticated;


-- ==================================================
-- SUPPLIER POLICIES
-- ==================================================

CREATE POLICY suppliers_read
ON public.suppliers
FOR SELECT
TO authenticated
USING (
    dukaan_private.current_role_name()
    IN ('owner', 'employee', 'admin')
);

CREATE POLICY suppliers_manage
ON public.suppliers
FOR ALL
TO authenticated
USING (
    dukaan_private.current_role_name()
    IN ('owner', 'admin')
)
WITH CHECK (
    dukaan_private.current_role_name()
    IN ('owner', 'admin')
);

GRANT INSERT (name, phone, email, address)
ON public.suppliers TO authenticated;

GRANT UPDATE (name, phone, email, address, is_active)
ON public.suppliers TO authenticated;


-- ==================================================
-- TRANSACTION READ POLICIES
-- ==================================================

CREATE POLICY sales_read
ON public.sales
FOR SELECT
TO authenticated
USING (
    dukaan_private.current_role_name()
    IN ('owner', 'employee', 'admin')
);

CREATE POLICY sale_items_read
ON public.sale_items
FOR SELECT
TO authenticated
USING (
    dukaan_private.current_role_name()
    IN ('owner', 'employee', 'admin')
);

CREATE POLICY purchases_read
ON public.purchases
FOR SELECT
TO authenticated
USING (
    dukaan_private.current_role_name()
    IN ('owner', 'employee', 'admin')
);

CREATE POLICY purchase_items_read
ON public.purchase_items
FOR SELECT
TO authenticated
USING (
    dukaan_private.current_role_name()
    IN ('owner', 'employee', 'admin')
);

CREATE POLICY stock_movements_read
ON public.stock_movements
FOR SELECT
TO authenticated
USING (
    dukaan_private.current_role_name()
    IN ('owner', 'employee', 'admin')
);


-- ==================================================
-- EXPENSE POLICIES
-- ==================================================

CREATE POLICY expenses_manage
ON public.expenses
FOR ALL
TO authenticated
USING (
    dukaan_private.current_role_name()
    IN ('owner', 'admin')
)
WITH CHECK (
    dukaan_private.current_role_name()
    IN ('owner', 'admin')
);

GRANT INSERT (
    title, category, amount, description, expense_date
)
ON public.expenses TO authenticated;

GRANT UPDATE (
    title, category, amount, description, expense_date
)
ON public.expenses TO authenticated;

GRANT DELETE ON public.expenses TO authenticated;


-- ==================================================
-- AUDIT LOG POLICY
-- ==================================================

CREATE POLICY audit_logs_read
ON public.audit_logs
FOR SELECT
TO authenticated
USING (
    dukaan_private.current_role_name()
    IN ('owner', 'admin')
);


-- ==================================================
-- RECORD SALE AND DEDUCT INVENTORY
-- ==================================================

CREATE FUNCTION public.record_sale(
    p_product_id UUID,
    p_quantity INTEGER
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_product public.products%ROWTYPE;
    v_sale_id UUID;
    v_user UUID := auth.uid();
BEGIN

    IF COALESCE(dukaan_private.current_role_name(), '')
        NOT IN ('owner', 'employee', 'admin') THEN
        RAISE EXCEPTION 'Access denied';
    END IF;

    IF p_quantity IS NULL OR p_quantity <= 0 THEN
        RAISE EXCEPTION 'Quantity must be greater than zero';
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

    IF v_product.stock_quantity < p_quantity THEN
        RAISE EXCEPTION 'Insufficient stock. Available: %',
            v_product.stock_quantity;
    END IF;

    INSERT INTO public.sales (
        total_amount,
        total_cost,
        created_by
    )
    VALUES (
        p_quantity * v_product.selling_price,
        p_quantity * v_product.cost_price,
        v_user
    )
    RETURNING id INTO v_sale_id;

    INSERT INTO public.sale_items (
        sale_id,
        product_id,
        product_name,
        quantity,
        unit_price,
        unit_cost
    )
    VALUES (
        v_sale_id,
        p_product_id,
        v_product.name,
        p_quantity,
        v_product.selling_price,
        v_product.cost_price
    );

    UPDATE public.products
    SET stock_quantity = stock_quantity - p_quantity
    WHERE id = p_product_id;

    INSERT INTO public.stock_movements (
        product_id,
        movement_type,
        quantity_change,
        previous_stock,
        new_stock,
        sale_id,
        created_by
    )
    VALUES (
        p_product_id,
        'sale',
        -p_quantity,
        v_product.stock_quantity,
        v_product.stock_quantity - p_quantity,
        v_sale_id,
        v_user
    );

    INSERT INTO public.audit_logs (
        user_id, action, table_name, record_id
    )
    VALUES (
        v_user, 'SALE_CREATED', 'sales', v_sale_id
    );

    RETURN v_sale_id;

END;
$$;


-- ==================================================
-- RECORD PURCHASE AND INCREASE INVENTORY
-- ==================================================

CREATE FUNCTION public.record_purchase(
    p_product_id UUID,
    p_quantity INTEGER,
    p_unit_cost NUMERIC,
    p_supplier_id UUID DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_product public.products%ROWTYPE;
    v_purchase_id UUID;
    v_user UUID := auth.uid();
    v_new_cost NUMERIC(14,4);
BEGIN

    IF COALESCE(dukaan_private.current_role_name(), '')
        NOT IN ('owner', 'employee', 'admin') THEN
        RAISE EXCEPTION 'Access denied';
    END IF;

    IF p_quantity IS NULL OR p_quantity <= 0 THEN
        RAISE EXCEPTION 'Invalid purchase quantity';
    END IF;

    IF p_unit_cost IS NULL
        OR p_unit_cost NOT BETWEEN 0.01 AND 9999999999.99
        OR p_unit_cost <> round(p_unit_cost, 2) THEN
        RAISE EXCEPTION 'Invalid purchase price';
    END IF;

    IF p_supplier_id IS NOT NULL THEN
        PERFORM 1 FROM public.suppliers
        WHERE id = p_supplier_id
        AND is_active = TRUE
        FOR SHARE;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Invalid supplier';
        END IF;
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

    v_new_cost := (
        (v_product.stock_quantity * v_product.cost_price)
        +
        (p_quantity * p_unit_cost)
    ) / (v_product.stock_quantity + p_quantity);

    INSERT INTO public.purchases (
        supplier_id,
        total_amount,
        created_by
    )
    VALUES (
        p_supplier_id,
        p_quantity * p_unit_cost,
        v_user
    )
    RETURNING id INTO v_purchase_id;

    INSERT INTO public.purchase_items (
        purchase_id,
        product_id,
        product_name,
        quantity,
        unit_cost
    )
    VALUES (
        v_purchase_id,
        p_product_id,
        v_product.name,
        p_quantity,
        p_unit_cost
    );

    UPDATE public.products
    SET stock_quantity = stock_quantity + p_quantity,
        cost_price = v_new_cost
    WHERE id = p_product_id;

    INSERT INTO public.stock_movements (
        product_id,
        movement_type,
        quantity_change,
        previous_stock,
        new_stock,
        purchase_id,
        created_by
    )
    VALUES (
        p_product_id,
        'purchase',
        p_quantity,
        v_product.stock_quantity,
        v_product.stock_quantity + p_quantity,
        v_purchase_id,
        v_user
    );

    INSERT INTO public.audit_logs (
        user_id, action, table_name, record_id
    )
    VALUES (
        v_user, 'PURCHASE_CREATED',
        'purchases', v_purchase_id
    );

    RETURN v_purchase_id;

END;
$$;


-- ==================================================
-- RESTRICT TRANSACTION FUNCTIONS
-- ==================================================

REVOKE ALL ON FUNCTION
public.record_sale(UUID, INTEGER)
FROM PUBLIC, anon;

REVOKE ALL ON FUNCTION
public.record_purchase(UUID, INTEGER, NUMERIC, UUID)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
public.record_sale(UUID, INTEGER)
TO authenticated;

GRANT EXECUTE ON FUNCTION
public.record_purchase(UUID, INTEGER, NUMERIC, UUID)
TO authenticated;

REVOKE ALL ON FUNCTION
public.update_product_timestamp()
FROM PUBLIC, anon, authenticated;


-- ==================================================
-- LOW STOCK VIEW
-- ==================================================

CREATE VIEW public.low_stock_products
WITH (security_invoker = TRUE)
AS
SELECT
    id,
    name,
    category,
    stock_quantity,
    minimum_stock,
    selling_price
FROM public.products
WHERE is_active = TRUE
AND is_low_stock = TRUE;


-- ==================================================
-- DAILY FINANCIAL REPORTS
-- ==================================================

CREATE VIEW public.daily_financial_reports
WITH (security_invoker = TRUE)
AS
WITH daily_sales AS (
    SELECT
        (created_at AT TIME ZONE 'Asia/Karachi')::date
            AS report_date,
        SUM(total_amount) AS revenue,
        SUM(total_cost) AS cost_of_goods_sold
    FROM public.sales
    GROUP BY 1
),
daily_expenses AS (
    SELECT
        expense_date AS report_date,
        SUM(amount) AS expenses
    FROM public.expenses
    GROUP BY 1
)
SELECT
    COALESCE(s.report_date, e.report_date) AS report_date,

    COALESCE(s.revenue, 0) AS revenue,

    COALESCE(s.cost_of_goods_sold, 0)
        AS cost_of_goods_sold,

    COALESCE(e.expenses, 0) AS expenses,

    COALESCE(s.revenue, 0)
        - COALESCE(s.cost_of_goods_sold, 0)
        AS gross_profit,

    COALESCE(s.revenue, 0)
        - COALESCE(s.cost_of_goods_sold, 0)
        - COALESCE(e.expenses, 0)
        AS net_profit

FROM daily_sales s
FULL OUTER JOIN daily_expenses e
ON s.report_date = e.report_date

WHERE dukaan_private.current_role_name()
IN ('owner', 'admin');


-- ==================================================
-- MONTHLY FINANCIAL REPORTS
-- ==================================================

CREATE VIEW public.monthly_financial_reports
WITH (security_invoker = TRUE)
AS
SELECT
    date_trunc('month', report_date::timestamp)::date
        AS report_month,

    SUM(revenue) AS revenue,

    SUM(cost_of_goods_sold) AS cost_of_goods_sold,

    SUM(expenses) AS expenses,

    SUM(gross_profit) AS gross_profit,

    SUM(net_profit) AS net_profit

FROM public.daily_financial_reports
GROUP BY 1;


-- ==================================================
-- YEARLY FINANCIAL REPORTS
-- ==================================================

CREATE VIEW public.yearly_financial_reports
WITH (security_invoker = TRUE)
AS
SELECT
    EXTRACT(YEAR FROM report_date)::integer
        AS report_year,

    SUM(revenue) AS revenue,

    SUM(cost_of_goods_sold) AS cost_of_goods_sold,

    SUM(expenses) AS expenses,

    SUM(gross_profit) AS gross_profit,

    SUM(net_profit) AS net_profit

FROM public.daily_financial_reports
GROUP BY 1;


-- ==================================================
-- VIEW PERMISSIONS
-- ==================================================

REVOKE ALL ON
    public.low_stock_products,
    public.daily_financial_reports,
    public.monthly_financial_reports,
    public.yearly_financial_reports
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON
    public.low_stock_products,
    public.daily_financial_reports,
    public.monthly_financial_reports,
    public.yearly_financial_reports
TO authenticated;


-- ==================================================
-- END OF INITIAL DATABASE SCHEMA
-- ==================================================
