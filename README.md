# PT Meksiko Inventory Management System (MeksTech) - Static Preview

A plain HTML, CSS and JavaScript version of the PT Meksiko Inventory Management System, the
Laravel project for my LnT Class. It has no backend, so it can be hosted on any static host
(GitHub Pages, Netlify, Vercel) as a live demo.

It keeps the same pages, roles and rules as the Laravel app. The database is replaced by
`localStorage`, so every change made in the demo stays in the visitor's browser only.

## Demo accounts

The password for every account is `password`. The login page also has one-click buttons for them.

| Role | Email |
| --- | --- |
| Admin | admin@mekstech.com |
| Operator | operator@mekstech.com |
| Customer | customer@mekstech.com |

Use **Reset demo data** in the user menu (top right) to go back to the original sample data.

## Features

| Page | Admin | Operator | Customer |
| --- | :---: | :---: | :---: |
| Dashboard, Profile, Catalog, Product detail | ✓ | ✓ | ✓ |
| User management | ✓ | | |
| Category, Stock, Supplier, Customer | ✓ | ✓ | |
| Transaction, Outgoing Product, Report | ✓ | ✓ | |
| Cart, Checkout, My Orders | | | ✓ |
| Invoice | ✓ (all) | ✓ (all) | ✓ (own) |

- **Category**: names are formatted (`books` becomes `Books`) before the unique check. A category that still has products can't be deleted.
- **Stock**: add or edit products with an image. The image is resized in the browser and saved as a data URL.
- **Supplier**: when a supplier is deleted, its products just lose their supplier.
- **Cart and checkout**: you can't put more in the cart than what is in stock. Checkout checks every product first and saves nothing if one is short. It copies the product name and price into the order and takes the stock.
- **Orders**: `pending -> processing -> completed`. An order can be cancelled until it is completed, and cancelling gives the stock back. Customers can only cancel `pending` orders.
- **Invoice**: numbered like `INV-20241214-00001`, printable.
- **Outgoing product**: items of completed orders, filterable by completion date.
- **Report**: revenue, items sold, daily revenue chart and top products for a date range. Can be exported to CSV or printed.

## Running it locally

Any static file server works, for example:

```
python -m http.server 8000
```

Then open `http://localhost:8000`. Opening `index.html` straight from disk works too, but some
browsers keep `localStorage` separate for `file://` pages.

## Project structure

```
index.html            redirects to the dashboard or the login page
login.html, register.html
dashboard.html, category.html, stock.html, catalog.html, product-detail.html,
supplier.html, customer.html, customer-detail.html, user.html,
cart.html, my-orders.html, invoice.html, transaction.html, outgoing.html,
report.html, profile.html
assets/
  css/sb-admin-2.min.css   SB Admin 2 template + the custom modal styles
  css/app.css              small additions for this preview
  js/store.js              localStorage "database", seed data and session
  js/app.js                layout (sidebar/topbar), role guard, flash messages, modal helper
  js/pages/*.js            one script per page
  img/                     template images and product photos
```

## Credits

- Template: [SB Admin 2](https://startbootstrap.com/theme/sb-admin-2) by Start Bootstrap (MIT)
- Libraries from cdnjs: Bootstrap 4, jQuery, DataTables, Chart.js 2, Font Awesome 5
