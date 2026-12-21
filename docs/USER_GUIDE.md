# DukaanOS — User Guide

Welcome to DukaanOS, a web-based inventory and shop management system designed to help small businesses manage their daily operations efficiently.

This guide explains how to access the application, manage inventory, record transactions, monitor financial performance and manage user accounts.

---

## Quick Links

- [Launch DukaanOS](https://mehrabaly.github.io/DukaanOS/)
- [View Interactive Prototype](https://mehrabaly.github.io/DukaanOS-Prototype/)
- [Project Repository](https://github.com/mehrabaly/DukaanOS)
- [Technical Documentation](../README.md)

---

## Table of Contents

1. [Getting Started](#1-getting-started)
2. [System Requirements](#2-system-requirements)
3. [Login and Authentication](#3-login-and-authentication)
4. [Dashboard](#4-dashboard)
5. [Products and Inventory](#5-products-and-inventory)
6. [Sales Management](#6-sales-management)
7. [Purchase Management](#7-purchase-management)
8. [Expense Management](#8-expense-management)
9. [Supplier Management](#9-supplier-management)
10. [Financial Reports](#10-financial-reports)
11. [User Management](#11-user-management)
12. [User Roles and Permissions](#12-user-roles-and-permissions)
13. [Theme Settings](#13-theme-settings)
14. [Complete Business Example](#14-complete-business-example)
15. [Data Validation](#15-data-validation)
16. [Troubleshooting](#16-troubleshooting)
17. [Security Guidelines](#17-security-guidelines)
18. [Frequently Asked Questions](#18-frequently-asked-questions)
19. [Glossary](#19-glossary)

---

## 1. Getting Started

DukaanOS provides a centralised platform for managing business activities.

The application supports:

- Product management
- Inventory tracking
- Sales recording
- Purchase recording
- Expense management
- Supplier management
- Financial reporting
- Employee account management
- Low-stock notifications

All business records are stored in a Supabase PostgreSQL database.

### Accessing the Application

1. Open a supported web browser.
2. Visit the following website.

   [https://mehrabaly.github.io/DukaanOS/](https://mehrabaly.github.io/DukaanOS/)

3. Enter your registered email address.
4. Enter your password.
5. Click **Sign in**.

An active account is required to access the application.

Contact the shop owner or an authorised administrator if you require an account.

---

## 2. System Requirements

| Requirement | Description |
|---|---|
| Device | Desktop, laptop, tablet or smartphone |
| Operating system | Windows, macOS, Linux, Android or iOS |
| Browser | Modern Chrome, Edge, Firefox or Safari |
| Internet connection | Required |
| Installation | No installation required for end users |
| Account | Active DukaanOS account |
| Currency | Pakistani Rupees (PKR) |
| Reporting time zone | Asia/Karachi |

For the best experience, use an updated web browser with JavaScript enabled.

---

## 3. Login and Authentication

The login screen authenticates users before allowing access to business information.

### 3.1 Signing In

1. Open DukaanOS.
2. Enter your registered email address.
3. Enter your password.
4. Click **Sign in**.
5. Wait for the dashboard to load.

The available features depend on your assigned account role.

### 3.2 Incorrect Login Details

If the application rejects your login:

- Verify your email address.
- Check your password.
- Check whether Caps Lock is enabled.
- Confirm that your account is active.
- Contact your administrator if the problem continues.

### 3.3 Signing Out

1. Locate **Sign out** in the navigation menu.
2. Click the button.
3. Wait for the login screen to appear.

Always sign out when using a shared computer.

---

## 4. Dashboard

The dashboard provides an overview of the shop's current business performance.

![Dashboard prototype](screenshots/dashboard.png)

*Dashboard prototype with illustrative business records.*

### 4.1 Dashboard Components

| Component | Description |
|---|---|
| Today's sales | Revenue generated from today's sales |
| Today's profit/loss | Profit remaining after product costs and expenses |
| Active products | Number of active products |
| Available units | Total available inventory quantities |
| Low-stock products | Products requiring replenishment |
| Out-of-stock products | Products with zero available quantity |
| Recent transactions | Latest sales and purchase records |

Some financial information is restricted according to the user's role.

### 4.2 Business Performance Graph

![Live financial performance graph](screenshots/live-chart.webp)

The financial graph displays business performance over the last seven days.

It includes:

- Revenue
- Expenses
- Gross profit
- Net profit or loss

### 4.3 Interacting with Graphs

- Hover over a graph to display financial amounts.
- Select **Line chart** to switch to a line graph.
- Select **Bar chart** to return to a bar graph.
- Click a legend item to hide or display a dataset.

Negative net profit indicates that operating expenses and product costs exceeded revenue.

### 4.4 Low-Stock Alerts

The dashboard displays products that have reached their minimum stock threshold.

Click **View all** to open the low-stock inventory list.

---

## 5. Products and Inventory

The Products & Inventory module allows authorised users to manage products and monitor stock availability.

![Inventory prototype](screenshots/inventory.png)

*Inventory prototype showing sample products and stock information.*

### 5.1 Adding a Product

1. Open **Products & Inventory**.
2. Click **+ Add product**.
3. Complete the required fields.
4. Review the estimated profit and gross margin.
5. Click **Add product**.

### Product Information

| Field | Description | Example |
|---|---|---|
| Product name | Name of the product | Shezan Juice |
| SKU | Unique product identification code | SHZ-01 |
| Category | Product classification | Beverages |
| Measurement unit | Unit used to measure stock | Bottle |
| Opening stock | Initial available quantity | 50 |
| Minimum stock level | Replenishment threshold | 10 |
| Cost price | Purchase cost per unit | Rs 40 |
| Selling price | Customer price per unit | Rs 60 |

### 5.2 Viewing Products

The inventory table displays:

- Product name
- SKU
- Category
- Measurement unit
- Available stock
- Minimum stock level
- Cost price
- Selling price
- Stock status
- Available actions

### 5.3 Searching for a Product

1. Open **Products & Inventory**.
2. Locate the search field.
3. Enter the product name or SKU.
4. Review the matching products.
5. Clear the search field to restore the complete list.

### 5.4 Editing a Product

1. Locate the required product.
2. Click **Edit**.
3. Update the available product information.
4. Review the changes.
5. Save the updated information.

Use purchase transactions or authorised stock adjustments to change inventory quantities.

### 5.5 Understanding Stock Levels

| Status | Condition |
|---|---|
| In stock | Available quantity exceeds minimum stock |
| Low stock | Available quantity reaches or falls below minimum stock |
| Out of stock | Available quantity equals zero |
| Archived | Product is excluded from active inventory |

An out-of-stock product also satisfies the low-stock condition.

### 5.6 Adjusting Stock

Stock adjustments allow authorised users to correct inventory discrepancies.

Examples include:

- Damaged goods
- Expired products
- Incorrect physical stock counts
- Missing inventory

To adjust stock:

1. Locate the required product.
2. Open the stock adjustment option.
3. Enter the adjustment details.
4. Provide the reason for the adjustment.
5. Review and confirm the operation.

### 5.7 Archiving a Product

1. Locate the product.
2. Click **Archive**.
3. Confirm the operation.

Archived products are removed from the active product list while retaining their existing records.

### 5.8 Restoring a Product

1. Open the **Archived** tab.
2. Locate the required product.
3. Select the restoration option.
4. Confirm the operation.

### 5.9 Deleting a Product

1. Locate an eligible product.
2. Select the deletion option.
3. Provide the required confirmation and reason.
4. Confirm the deletion.

> **Important**
>
> Permanent deletion is restricted to eligible products.
> Products associated with transaction history may require archiving instead.
> Review the product carefully before confirming deletion.

---

## 6. Sales Management

A sale occurs when a customer purchases a product from the shop.

### 6.1 Recording a Sale

1. Open **Sales**.
2. Click **Record sale**.
3. Select an available product.
4. Enter the quantity being sold.
5. Review the total sale amount.
6. Review the remaining stock.
7. Click **Confirm sale**.

The application automatically:

- Records the sale.
- Decreases available inventory.
- Calculates revenue.
- Calculates gross profit.
- Updates transaction history.
- Makes the transaction available to financial reports.

### 6.2 Example Sale

| Description | Value |
|---|---:|
| Product | Shezan Juice |
| Available stock | 50 bottles |
| Quantity sold | 5 bottles |
| Selling price | Rs 60 |
| Cost price | Rs 40 |
| Total revenue | Rs 300 |
| Cost of goods sold | Rs 200 |
| Gross profit | Rs 100 |
| Remaining stock | 45 bottles |

### 6.3 Viewing Sales History

Open the Sales screen to review recorded transactions.

Use the available search field to locate previous sales.

### 6.4 Insufficient Stock

If a product has 10 available units, the system prevents the sale of 11 units.

Enter a valid quantity or record a purchase to replenish inventory.

---

## 7. Purchase Management

A purchase occurs when the shop obtains additional inventory from a supplier.

### 7.1 Recording a Purchase

1. Open **Purchases**.
2. Click **Record purchase**.
3. Select the product.
4. Select a supplier if applicable.
5. Enter the purchased quantity.
6. Enter the purchase price per unit.
7. Review the total purchase amount.
8. Review the estimated new average cost.
9. Click **Confirm purchase**.

The application automatically increases inventory and updates the product's weighted average cost.

### 7.2 Example Purchase

| Description | Value |
|---|---:|
| Existing stock | 20 units |
| Existing unit cost | Rs 40 |
| Purchased stock | 10 units |
| New purchase cost | Rs 55 |
| Total purchase amount | Rs 550 |
| Updated stock | 30 units |
| Updated average cost | Rs 45 |

### 7.3 Weighted Average Cost

The system calculates the combined average cost of existing and newly purchased inventory.

```text
Weighted Average Cost =
(Existing Stock Value + New Purchase Value)
÷ Total Available Quantity
```

Using the above example:

```text
Existing Stock Value = 20 × 40 = Rs 800

New Purchase Value = 10 × 55 = Rs 550

Total Inventory Value = Rs 1,350

Weighted Average Cost = 1,350 ÷ 30

New Average Cost = Rs 45
```

### 7.4 Sales and Purchases Comparison

| Feature | Sale | Purchase |
|---|---|---|
| Business activity | Selling to customers | Buying from suppliers |
| Inventory effect | Decreases | Increases |
| Revenue generated | Yes | No |
| Average unit cost updated | No | Yes |
| Transaction history | Sales history | Purchase history |

---

## 8. Expense Management

The Expenses module records operating costs incurred by the business.

Examples include:

- Electricity bills
- Shop rent
- Delivery charges
- Employee salaries
- Internet bills
- Packaging expenses
- Maintenance costs

### 8.1 Adding an Expense

1. Open **Expenses**.
2. Click **+ Add expense**.
3. Enter the expense title.
4. Select a category.
5. Enter the amount.
6. Select the expense date.
7. Enter a description if required.
8. Save the expense.

### 8.2 Editing an Expense

1. Locate the expense.
2. Click **Edit**.
3. Update the required information.
4. Save the changes.

### 8.3 Deleting an Expense

1. Locate the expense.
2. Click **Delete**.
3. Review the confirmation message.
4. Confirm deletion.

Deleting an expense affects the financial totals for its reporting period.

### 8.4 Searching and Filtering

Users can search expense records and use the available date and category filters to locate specific expenses.

---

## 9. Supplier Management

The Suppliers module maintains information about businesses and individuals supplying inventory.

### 9.1 Adding a Supplier

1. Open **Suppliers**.
2. Click **+ Add supplier**.
3. Enter the supplier's name.
4. Enter available contact information.
5. Enter an address if applicable.
6. Save the supplier.

### Supplier Information

| Field | Description |
|---|---|
| Supplier name | Name of the supplying business |
| Phone | Supplier contact number |
| Email | Supplier email address |
| Address | Supplier business address |
| Status | Active or inactive |

### 9.2 Editing a Supplier

1. Locate the supplier.
2. Click **Edit**.
3. Modify the required information.
4. Save the changes.

### 9.3 Deactivating a Supplier

1. Locate the supplier.
2. Select **Deactivate**.
3. Confirm the operation.

Inactive suppliers are excluded from new purchase selections while existing purchase history is retained.

### 9.4 Reactivating a Supplier

Locate the inactive supplier and select **Activate**.

---

## 10. Financial Reports

The Reports module helps shop owners and administrators evaluate business performance.

![Reports prototype](screenshots/reports.png)

*Financial reporting prototype with illustrative figures.*

### 10.1 Monthly Reports

1. Open **Reports**.
2. Select **Monthly**.
3. Review the financial summary.
4. Examine the graph and financial table.

### 10.2 Yearly Reports

1. Open **Reports**.
2. Select **Yearly**.
3. Review annual financial information.
4. Compare available reporting periods.

### 10.3 Financial Indicators

| Indicator | Meaning |
|---|---|
| Revenue | Total amount generated from sales |
| Cost of goods sold | Cost of the products sold |
| Gross profit | Revenue remaining after product costs |
| Expenses | Operating costs of the business |
| Net profit | Profit remaining after operating expenses |
| Net loss | Amount by which costs exceed revenue |

### 10.4 Financial Calculations

```text
Revenue = Selling Price × Quantity Sold

Cost of Goods Sold = Unit Cost × Quantity Sold

Gross Profit = Revenue − Cost of Goods Sold

Net Profit = Gross Profit − Expenses

Gross Margin = (Gross Profit ÷ Revenue) × 100
```

Gross margin is calculated when revenue is greater than zero.

### 10.5 Understanding Profit and Loss

| Description | Amount |
|---|---:|
| Revenue | Rs 100,000 |
| Cost of goods sold | Rs 65,000 |
| Gross profit | Rs 35,000 |
| Operating expenses | Rs 20,000 |
| Net profit | Rs 15,000 |

If operating expenses increase to Rs 40,000, the resulting net loss is Rs 5,000.

### 10.6 Understanding Report Graphs

- Revenue represents sales income.
- Expenses represent operating costs.
- Gross profit represents earnings after product costs.
- Net profit represents earnings after all recorded operating expenses.
- Negative net profit values indicate a business loss.

The report charts display up to twelve recorded reporting periods.

---

## 11. User Management

The User Management module allows authorised users to manage team accounts.

### 11.1 Creating an Employee Account

1. Open **User Management**.
2. Click **+ Add user**.
3. Enter the employee's full name.
4. Enter their verified email address.
5. Enter a new password.
6. Confirm the password.
7. Select the Employee role.
8. Click **Create account**.

### 11.2 Creating an Administrator

Only the shop owner can assign administrator privileges through the management interface.

1. Open **User Management**.
2. Click **+ Add user**.
3. Enter the required account information.
4. Select **System Administrator**.
5. Click **Create account**.

### 11.3 Editing an Account

1. Locate the team member.
2. Click **Edit**.
3. Update the available account information.
4. Click **Save changes**.

### 11.4 Deactivating an Account

1. Locate the employee.
2. Click **Deactivate**.
3. Confirm the operation.

The profile is marked inactive. Administrators should verify that application access has been restricted.

### 11.5 Reactivating an Account

1. Locate the inactive account.
2. Click **Activate**.
3. Confirm the operation.

### 11.6 Searching Team Members

Use the search field and available filters to locate accounts by:

- Name
- Role
- Account status

---

## 12. User Roles and Permissions

DukaanOS supports three account roles.

| Permission | Shop Owner | Administrator | Employee |
|---|:---:|:---:|:---:|
| Access dashboard | Yes | Yes | Yes |
| View inventory | Yes | Yes | Yes |
| Manage products | Yes | Yes | No |
| Record sales | Yes | Yes | Yes |
| Record purchases | Yes | Yes | Yes |
| View suppliers | Yes | Yes | Yes |
| Manage suppliers | Yes | Yes | No |
| Manage expenses | Yes | Yes | No |
| View financial reports | Yes | Yes | No |
| Manage employees | Yes | Yes | No |
| Assign administrators | Yes | No | No |
| Modify owner through user management | No | No | No |

These permissions describe the intended application access policy.

---

## 13. Theme Settings

DukaanOS supports two interface themes.

### Dark Mode

The dark theme uses a coffee-inspired colour palette.

### Light Mode

The light theme provides a brighter interface with lighter backgrounds.

### Switching Themes

1. Locate the **Dark mode** switch.
2. Click the switch.
3. The application changes its appearance.

The selected theme is stored in the browser's local storage and remains available after refreshing the page.

---

## 14. Complete Business Example

The following example demonstrates a complete inventory and financial workflow using illustrative data.

### Step 1 — Add a Product

| Field | Value |
|---|---|
| Product | Juice Bottle |
| SKU | JCE-001 |
| Category | Beverages |
| Opening stock | 100 |
| Minimum stock | 10 |
| Cost price | Rs 40 |
| Selling price | Rs 60 |

### Step 2 — Record a Purchase

Purchase 20 additional bottles at Rs 40 each.

```text
Opening Stock = 100
Purchased Quantity = 20
Updated Stock = 120
```

### Step 3 — Record a Sale

Sell 15 bottles at Rs 60 each.

```text
Revenue = 15 × 60 = Rs 900

Cost of Goods Sold = 15 × 40 = Rs 600

Gross Profit = Rs 300

Remaining Stock = 120 − 15 = 105
```

### Step 4 — Record an Expense

Record a delivery expense of Rs 100.

### Step 5 — Review Financial Results

| Financial Indicator | Result |
|---|---:|
| Revenue | Rs 900 |
| Cost of goods sold | Rs 600 |
| Gross profit | Rs 300 |
| Expenses | Rs 100 |
| Net profit | Rs 200 |
| Remaining inventory | 105 units |
| Remaining inventory value | Rs 4,200 |

These figures represent the example transactions in isolation.

---

## 15. Data Validation

DukaanOS includes validation rules to reduce incorrect business records.

| Input | Validation |
|---|---|
| Product name | Required |
| SKU | Duplicate codes checked when provided |
| Opening stock | Non-negative whole number |
| Minimum stock | Non-negative whole number |
| Cost price | Non-negative value |
| Selling price | Greater than zero |
| Sale quantity | Positive whole number within available stock |
| Purchase quantity | Positive whole number |
| Purchase unit cost | Positive amount |
| Expense amount | Positive amount |
| Employee full name | Between 2 and 100 characters |
| New account password | Between 10 and 72 characters |
| Account role | Authorised role required |

---

## 16. Troubleshooting

| Problem | Recommended Solution |
|---|---|
| Unable to log in | Verify credentials and account status |
| Products are missing | Check search filters and archived products |
| Unable to record sale | Check available stock |
| Incorrect inventory quantity | Review purchase history and stock adjustments |
| Financial graph is empty | Check whether financial records exist |
| Supplier is unavailable | Confirm that the supplier is active |
| Management menu is missing | Verify assigned account permissions |
| Changes are not visible | Refresh the relevant screen |
| Website fails to load | Check internet connectivity and browser settings |
| Account is inactive | Contact the shop owner or administrator |

If a connection interruption occurs while saving a transaction, check transaction history before attempting to submit it again.

---

## 17. Security Guidelines

- Use a unique password for each account.
- Never share personal account passwords.
- Sign out after using shared devices.
- Grant administrative access only to authorised individuals.
- Deactivate accounts belonging to former employees.
- Verify employee email addresses before creating accounts.
- Avoid storing passwords in project documentation.
- Report suspicious activity to the shop owner.
- Keep your browser updated.

---

## 18. Frequently Asked Questions

### Can I use DukaanOS on my mobile phone?

Yes. DukaanOS includes responsive layouts designed for different screen sizes.

### Does DukaanOS require installation?

No. End users can access the hosted application through a web browser.

### Does DukaanOS work offline?

An internet connection is required for authentication and database operations.

### Does inventory update automatically?

Yes. Recording sales decreases stock, while recording purchases increases stock.

### Can employees access financial reports?

Financial reports are restricted to authorised owners and administrators.

### Can I sell more products than I have available?

No. The application validates the available quantity before recording a sale.

### Can I recover an archived product?

Yes. Archived products can be restored through the inventory management interface.

### Why does the graph show only one month?

Graphs display available financial reporting periods. Additional months appear as business records accumulate.

### Does purchasing inventory immediately reduce net profit?

Purchasing inventory increases inventory value. Product costs affect profit when those products are sold.

### What should I do if a transaction appears to have failed?

Review transaction history and current inventory before attempting the transaction again.

---

## 19. Glossary

| Term | Definition |
|---|---|
| SKU | Stock Keeping Unit, a unique product identification code |
| Inventory | Products available for sale |
| Stock | Available quantity of a product |
| Supplier | Individual or organisation providing products |
| Revenue | Income generated from sales |
| COGS | Cost of Goods Sold |
| Gross profit | Revenue after deducting product costs |
| Net profit | Gross profit after deducting operating expenses |
| Gross margin | Gross profit expressed as a percentage of revenue |
| Low stock | Inventory at or below its minimum threshold |
| Authentication | Verification of a user's identity |
| Authorisation | Determination of permitted user actions |
| Dashboard | Overview of business information |
| Transaction | A recorded business operation |

---

## Project Information

**Project:** DukaanOS

**University:** University of Management and Technology

**School:** School of Systems and Technology

**Course:** SE282 – Software Requirement Engineering

**Section:** W2

**Instructor:** Ateeqa Naseer

### Development Team

| Name | Registration Number |
|---|---|
| Mehrab Ali | S2025065040 |
| Ali Hassan | S2025065095 |
| Mohammad Tayyab | S2025065098 |

---

[Return to Main Documentation](../README.md) | [Open DukaanOS](https://mehrabaly.github.io/DukaanOS/)
