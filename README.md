# DukaanOS

[Live application](https://mehrabaly.github.io/DukaanOS/) · [Interactive prototype](https://mehrabaly.github.io/DukaanOS-Prototype/) · [Prototype source](https://github.com/mehrabaly/DukaanOS-Prototype) · [Commit history](https://github.com/mehrabaly/DukaanOS/commits/main/) · [Deployments](https://github.com/mehrabaly/DukaanOS/actions)

DukaanOS helps small retail shops track stock, record sales and purchases, and see how much they earn after product costs and operating expenses. A sale updates inventory and financial reports from the same transaction, so staff enter it once.

**Exploring the project?** The prototype uses sample records. The live application requires an active account and saves changes to the shop database. Use a separate test shop for the exercises below.

[Features](#features) · [Architecture](#architecture) · [Local setup](#local-setup) · [Testing](#testing) · [Project history](#project-history)

## Features

| Screen | What users can do |
|---|---|
| Login | Sign in with email and password and resume an authorised session |
| Dashboard | Check today's sales, stock alerts and recent transactions. Owners and admins also see a seven-day financial chart |
| Products & Inventory | Search by name or SKU, set stock thresholds, adjust quantities, edit, archive, restore or delete eligible products |
| Sales | Record a customer sale, preview revenue and gross profit, and search transaction history |
| Purchases | Record incoming stock, select a supplier and review the new weighted average cost |
| Expenses | Create, search, edit and delete operating expenses by date and category |
| Suppliers | Maintain contacts and deactivate suppliers while retaining historical purchases |
| Reports | Compare monthly and yearly revenue, expenses, gross profit and net profit using tables and interactive charts |
| User Management | Create team accounts, edit permitted roles, change profile status and search team members |

The interface supports light and dark themes. Amounts are in Pakistani rupees (PKR). Reporting dates follow the Asia/Karachi time zone.

## Architecture

```mermaid
flowchart TD
    A[Shop staff] --> B[HTML, CSS and JavaScript on GitHub Pages]
    B --> C[Supabase Auth]
    B --> D[Supabase Data API]
    B --> E[manage-users Edge Function]
    E --> C
    E --> F[(PostgreSQL)]
    D --> F
    F --> G[Financial views]
    G --> D
    B --> H[Chart.js]
```

Vite builds the frontend. Supabase Auth provides sessions. PostgreSQL stores business records and applies row-level security (RLS). The TypeScript Edge Function runs on Deno and verifies the caller before managing team accounts.

### Source map

| Location | Responsibility |
|---|---|
| [index.html](index.html) | Screen templates and shared dialogue |
| [assets](assets/) | Navigation, session handling, themes and responsive styles |
| [src/services/supabase.js](src/services/supabase.js) | Supabase client |
| [src/services/data.js](src/services/data.js) | Screen loading, dashboard summaries and report tables |
| [src/services/products.js](src/services/products.js) | Inventory forms, validation and stock changes |
| [src/services/transactions.js](src/services/transactions.js) | Sale and purchase previews, submission and history |
| [src/services/management.js](src/services/management.js) | Suppliers and expenses |
| [src/services/charts.js](src/services/charts.js) | Chart rendering, theme updates and cleanup |
| [src/services/users.js](src/services/users.js) | Team management interface |
| [supabase/functions/manage-users](supabase/functions/manage-users/) | Privileged account operations |
| [supabase/migrations](supabase/migrations/) | Versioned schema, policies, views and transaction functions |
| [Deployment workflow](.github/workflows/deploy.yml) | GitHub Actions build and Pages deployment |

### Database

| Area | Tables |
|---|---|
| Access and history | `profiles`, `audit_logs` |
| Inventory | `products`, `stock_movements` |
| Sales | `sales`, `sale_items` |
| Purchasing | `suppliers`, `purchases`, `purchase_items` |
| Operating costs | `expenses` |

The database functions `record_sale` and `record_purchase` update stock alongside transaction records. A product enters the `low_stock_products` view when its available quantity reaches or falls below its minimum. Archiving keeps the product's history available. Permanent deletion is restricted.

The dashboard reads `daily_financial_reports`. The Reports screen uses `monthly_financial_reports` and `yearly_financial_reports`. Report charts show up to 12 recorded periods. Summary cards total the displayed table records, which may cover up to 100 periods.

### Financial rules

| Measure | Calculation |
|---|---|
| Revenue | Units sold × selling price |
| Cost of goods sold (COGS) | Units sold × unit cost captured at the sale |
| Gross profit | Revenue − COGS |
| Gross margin | Gross profit ÷ revenue × 100 when revenue is positive |
| Net profit or loss | Gross profit − operating expenses |
| Inventory value | Sum of available units × unit cost for active products |
| Weighted average unit cost | (Existing stock value + incoming stock cost) ÷ combined quantity |

A purchase adds value to inventory. The cost of sold units enters COGS when a sale occurs. Deducting the full purchase again as an expense would understate profit.

### Intended permissions

| Action | Owner | Admin | Employee |
|---|:---:|:---:|:---:|
| View operational dashboard, stock and suppliers | Yes | Yes | Yes |
| Record sales and purchases | Yes | Yes | Yes |
| Manage products, suppliers and expenses | Yes | Yes | No |
| View financial reports | Yes | Yes | No |
| Manage employees | Yes | Yes | No |
| Create or change administrator roles | Yes | No | No |
| Modify an owner through team management | No | No | No |

The management function rejects attempts to modify the caller's own profile. Account creation currently marks the email as confirmed, so the administrator must independently verify the address first. Deactivation changes the application profile. Test an existing session separately from a fresh login.

## Local setup

Use Node.js 24, npm, Git and a Supabase project. The repository includes Vite and the Supabase CLI as development dependencies.

```powershell
git clone https://github.com/mehrabaly/DukaanOS.git
Set-Location DukaanOS
npm ci
```

Create `.env.local` in the repository root and replace both placeholders with values from the same Supabase project.

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Keep database passwords, service-role keys and secret keys out of Git and all `VITE_` variables. The browser receives the values of frontend variables.

### Setting up a new database

Skip this section when using an already configured environment. For a new test shop, substitute its project reference below. Check the displayed project before applying changes.

```powershell
$projectRef = "YOUR_TEST_PROJECT_REF"
npx supabase login
npx supabase link $projectRef
npx supabase db push --remote=$projectRef --dry-run
npx supabase db push --remote=$projectRef
npx supabase functions deploy manage-users --use-api
```

Create the first authorised user in Supabase Authentication. In the SQL editor for the new project, replace the UUID placeholder with that user's ID and set their display name.

```sql
INSERT INTO public.profiles (id, full_name, role, is_active)
VALUES ('YOUR_AUTH_USER_UUID'::uuid, 'Shop Owner', 'owner', true);
```

Sign in as the owner to create additional accounts through User Management. Review the allowed origins in the Edge Function if the frontend runs on a different hostname or port.

### Run and build

```powershell
npm run dev
```

Open the URL printed by Vite, normally [localhost:5173/DukaanOS/](http://localhost:5173/DukaanOS/). If a server for this project is already running, use its existing address.

```powershell
npm run build
```

The build writes production assets to `dist/`. GitHub Actions builds and publishes the frontend to GitHub Pages on pushes to `main`. Configure the two frontend variables above as GitHub Actions repository variables. For another repository name, update the base path in [vite.config.js](vite.config.js). Deploy database migrations and Edge Function changes separately.

## Testing

The following 40 cases specify expected behaviour. They are a repeatable test plan. Record the commit, browser, role, observed output and pass or fail result for each run. Mark unexecuted cases as pending.

### Reproducible transaction example

Use an isolated test project with no previous transactions. Set the minimum stock to 7 and enter all transactions on the same reporting date.

| Step | Action | Expected result |
|---|---|---|
| 1 | Add Tea, SKU TEST-TEA, with 10 units at Rs 40 and a selling price of Rs 80 | 10 units worth Rs 400 |
| 2 | Purchase 10 more units at Rs 60 | 20 units worth Rs 1,000, average cost Rs 50 |
| 3 | Sell 13 units at Rs 80 | 7 left, low-stock alert, revenue Rs 1,040, COGS Rs 650 |
| 4 | Record a delivery expense of Rs 100 | Gross profit Rs 390, net profit Rs 290 |
| 5 | Edit the expense to Rs 450 | Net loss Rs 60, inventory still worth Rs 350 |
| 6 | Delete the test expense | Net profit returns to Rs 390 |

<details>
<summary><strong>Full acceptance checklist · 40 cases</strong></summary>

| ID | Test | Expected result |
|---|---|---|
| 01 | Sign in as an active owner | Dashboard opens |
| 02 | Submit incorrect test credentials | Sign-in rejected with a clear message |
| 03 | Leave login fields empty | Submission blocked |
| 04 | Sign out and use browser Back | Business records stay protected |
| 05 | Open the users route while signed out | Login screen appears |
| 06 | Create the example product | Product appears with its opening quantity |
| 07 | Reuse the SKU with different letter case | Duplicate rejected |
| 08 | Enter negative or fractional stock | Invalid quantity rejected |
| 09 | Edit a selling price and reload | Updated price persists |
| 10 | Search by SKU, then clear the search | Matching row appears, then the full list returns |
| 11 | Archive an unused test product | Excluded from active stock |
| 12 | Restore that product | Returns to active inventory |
| 13 | Delete an eligible unused product | Record disappears after confirmation and reload |
| 14 | Reach the exact minimum stock | Low-stock status appears |
| 15 | Record the example sale | Stock falls by 13 and history contains one new sale |
| 16 | Attempt to sell 8 when 7 remain | Sale rejected and stock unchanged |
| 17 | Record a purchase | Stock and purchase history update together |
| 18 | Check the example weighted cost | Unit cost equals Rs 50 |
| 19 | Enter zero transaction quantity | No transaction saved |
| 20 | Add the test expense | Expense and net profit agree with step 4 |
| 21 | Change the amount | Loss appears as in step 5 |
| 22 | Delete the expense | Totals agree with step 6 |
| 23 | Add a supplier | Supplier available in the purchase form |
| 24 | Edit supplier contact information | Updated contact persists after reload |
| 25 | Deactivate the supplier | Excluded from new purchases, prior history retained |
| 26 | Compare monthly totals with the example | Revenue, COGS and profit match the selected month |
| 27 | Compare annual totals with monthly rows | Same-year totals reconcile |
| 28 | Inspect the chart after step 5 | Net profit is below zero |
| 29 | Toggle chart type and legend items | Chart changes without changing report values |
| 30 | Create an employee using a controlled test address | Active profile appears and the employee can sign in |
| 31 | Open User Management as an employee | Access denied |
| 32 | Deactivate the employee in a second session | Existing session cannot retrieve new business records and fresh access is blocked |
| 33 | Check the owner row as an administrator | Owner changes unavailable |
| 34 | Switch themes on the dashboard | Chart and interface colours update |
| 35 | Reload after switching themes | Selected theme persists |
| 36 | Check all screens at 390 px width | Controls reachable and wide tables scroll within their panels |
| 37 | Reload saved transactions | Quantities and references persist without duplication |
| 38 | Cancel a partially completed form | No record created |
| 39 | Time five inventory loads under normal conditions | Record each duration against the 3-second target |
| 40 | Run the production build | Command exits successfully and generates dist assets |

</details>

<details>
<summary><strong>Read-only database checks · 19 consistency rules</strong></summary>

Run this query in the Supabase SQL editor for the test project using an authorised database administrator account. Each row reports a violation count. Zero means the query found no violations in the available data. Empty tables can also produce zero, so run the transaction example first.

```sql
WITH checks (rule, violations) AS (
  SELECT 'Negative stock', count(*) FROM public.products WHERE stock_quantity < 0
  UNION ALL SELECT 'Negative threshold', count(*) FROM public.products WHERE minimum_stock < 0
  UNION ALL SELECT 'Invalid selling price', count(*) FROM public.products WHERE selling_price <= 0
  UNION ALL SELECT 'Negative cost', count(*) FROM public.products WHERE cost_price < 0
  UNION ALL SELECT 'Low-stock flag mismatch', count(*) FROM public.products
    WHERE is_low_stock IS DISTINCT FROM (stock_quantity <= minimum_stock)
  UNION ALL SELECT 'Duplicate SKU groups', count(*) FROM (
    SELECT upper(trim(sku)) FROM public.products WHERE nullif(trim(sku), '') IS NOT NULL
    GROUP BY 1 HAVING count(*) > 1
  ) s
  UNION ALL SELECT 'Duplicate name groups', count(*) FROM (
    SELECT lower(trim(name)) FROM public.products GROUP BY 1 HAVING count(*) > 1
  ) n
  UNION ALL SELECT 'Invalid sale total', count(*) FROM public.sales WHERE total_amount <= 0
  UNION ALL SELECT 'Gross profit mismatch', count(*) FROM public.sales
    WHERE abs(gross_profit - (total_amount - total_cost)) > 0.01
  UNION ALL SELECT 'Invalid sale quantity', count(*) FROM public.sale_items WHERE quantity <= 0
  UNION ALL SELECT 'Invalid purchase quantity', count(*) FROM public.purchase_items WHERE quantity <= 0
  UNION ALL SELECT 'Invalid purchase cost', count(*) FROM public.purchase_items WHERE unit_cost <= 0
  UNION ALL SELECT 'Invalid expense', count(*) FROM public.expenses WHERE amount <= 0
  UNION ALL SELECT 'Invalid role', count(*) FROM public.profiles
    WHERE role IS NULL OR role NOT IN ('owner', 'admin', 'employee')
  UNION ALL SELECT 'Missing active owner', CASE WHEN count(*) > 0 THEN 0 ELSE 1 END
    FROM public.profiles WHERE role = 'owner' AND is_active
  UNION ALL SELECT 'Daily profit mismatch', count(*) FROM public.daily_financial_reports
    WHERE abs(net_profit - (revenue - cost_of_goods_sold - expenses)) > 0.01
  UNION ALL SELECT 'Monthly profit mismatch', count(*) FROM public.monthly_financial_reports
    WHERE abs(net_profit - (revenue - cost_of_goods_sold - expenses)) > 0.01
  UNION ALL SELECT 'Yearly profit mismatch', count(*) FROM public.yearly_financial_reports
    WHERE abs(net_profit - (revenue - cost_of_goods_sold - expenses)) > 0.01
  UNION ALL SELECT 'Public tables without RLS', count(*) FROM pg_tables
    WHERE schemaname = 'public' AND NOT rowsecurity
)
SELECT rule, violations FROM checks ORDER BY violations DESC, rule;
```

</details>

## Project history

The prototype and implementation have separate repositories so the original mock screens remain available for comparison. Jira groups requirements into inventory, transactions, expenses and suppliers, user access, and technical work. Slack is the team's designated discussion channel.

| Commit | Milestone |
|---|---|
| [705897f](https://github.com/mehrabaly/DukaanOS/commit/705897f) | Vite project and initial screens |
| [1699828](https://github.com/mehrabaly/DukaanOS/commit/1699828) | Automated GitHub Pages deployment |
| [d8d5da2](https://github.com/mehrabaly/DukaanOS/commit/d8d5da2) | Supabase schema, policies and reporting views |
| [e57fec1](https://github.com/mehrabaly/DukaanOS/commit/e57fec1) | Authentication, dashboard and product CRUD |
| [4e179a7](https://github.com/mehrabaly/DukaanOS/commit/4e179a7) | Stock adjustment and controlled deletion |
| [202f7ce](https://github.com/mehrabaly/DukaanOS/commit/202f7ce) | Sales and purchasing |
| [fab9f9e](https://github.com/mehrabaly/DukaanOS/commit/fab9f9e) | Expenses and suppliers |
| [e41250e](https://github.com/mehrabaly/DukaanOS/commit/e41250e) | Interactive financial charts |
| [674c5a5](https://github.com/mehrabaly/DukaanOS/commit/674c5a5) | Team management and Edge Function |

## Team

**University of Management and Technology** · School of Systems and Technology  
SE282 Software Requirement Engineering · W2 · Assignment 03, UI/UX Design and Project Management  
Instructor Ateeqa Naseer

| Team member | Registration number |
|---|---|
| Mehrab Ali | S2025065040 |
| Ali Hassan | S2025065095 |
| Mohammad Tayyab | S2025065098 |
