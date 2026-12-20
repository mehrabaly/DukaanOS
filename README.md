# DukaanOS

DukaanOS is a web-based inventory management system designed
to simplify daily operations for small shops and retail businesses.

The system provides a centralised platform for managing products,
inventory, sales, purchases, expenses, suppliers and financial reports.

## Project Information

- University: University of Management and Technology, Lahore
- Department: School of Systems and Technology
- Course: SE282 – Software Requirement Engineering
- Section: W2
- Instructor: Ms. Ateeqa Naseer
- Session: 2025–2026

## Development Team

| Name | Student ID |
|------|------------|
| Mehrab Ali | S2025065040 |
| Ali Hassan | S2025065095 |
| Mohammad Tayyab | S2025065098 |

## Planned Features

### Products and Inventory

- Add, update and delete eligible products
- Search and filter products
- Monitor available stock
- Configure minimum stock levels
- Display low-stock alerts

### Sales and Purchases

- Record sales transactions
- Record purchase transactions
- Automatically update inventory
- Prevent insufficient-stock transactions
- Maintain transaction history

### Expenses and Suppliers

- Record business expenses
- Manage supplier information
- Search expense and supplier records

### Reports and Analytics

- Monthly and yearly sales reports
- Profit and loss calculations
- Interactive financial graphs
- Inventory summaries

### User Management

- User authentication
- Role-based access control
- Account activation and deactivation
- Secure session management

## User Roles

- Shop Owner
- Shop Employee
- System Administrator

## Technology Stack

| Technology | Purpose |
|------------|---------|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layouts |
| Vanilla JavaScript | Application logic |
| Vite | Development and production builds |
| Supabase | Backend services |
| PostgreSQL | Relational database |
| Supabase Auth | Authentication |
| Chart.js | Data visualisation |
| Git | Version control |
| GitHub | Source code management |
| GitHub Pages | Website hosting |
| Jira | Project management |
| Slack | Team communication |

## Application Screens

1. Login
2. Dashboard
3. Products and Inventory
4. Sales
5. Purchases
6. Expenses
7. Suppliers
8. Reports
9. User Management

## Business Rules

- Sales decrease available inventory.
- Purchases increase available inventory.
- Stock quantities cannot become negative.
- Low-stock alerts appear when stock reaches or falls
  below the minimum threshold.
- Products with transaction history must retain their
  historical records.
- Net profit is calculated by deducting the cost of
  goods sold and operating expenses from sales revenue.

## Installation

### Clone the repository

```bash
git clone https://github.com/mehrabaly/DukaanOS.git
```

### Navigate to the project

```bash
cd DukaanOS
```

### Install dependencies

```bash
npm install
```

### Start the development server

```bash
npm run dev
```

### Generate a production build

```bash
npm run build
```

### Preview the production build

```bash
npm run preview
```

## Project Links

- [UI/UX Prototype](https://mehrabaly.github.io/DukaanOS-Prototype/)
- [Prototype Repository](https://github.com/mehrabaly/DukaanOS-Prototype)
- [Application Repository](https://github.com/mehrabaly/DukaanOS)
- [Jira Project](https://mehrabaly777.atlassian.net/issues/?jql=project%20%3D%20DKOS)

## Development Status

The UI prototype and initial development environment are
complete. The application currently uses sample data.

Database integration, authentication and functional
business operations are under development.