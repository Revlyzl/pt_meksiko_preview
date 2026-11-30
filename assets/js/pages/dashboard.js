// dashboard, staff and customers get a different one (dashboardController)

function statCard(color, label, value, icon, href) {
    const card = '<div class="card border-left-' + color + ' shadow h-100 py-2"><div class="card-body">' +
        '<div class="row no-gutters align-items-center"><div class="col mr-2">' +
        '<div class="text-xs font-weight-bold text-' + color + ' text-uppercase mb-1">' + label + '</div>' +
        '<div class="h5 mb-0 font-weight-bold text-gray-800">' + value + '</div></div>' +
        (icon ? '<div class="col-auto"><i class="fas ' + icon + ' fa-2x text-gray-300"></i></div>' : '') +
        '</div></div></div>';
    return '<div class="col-xl-3 col-md-6 mb-4">' +
        (href ? '<a href="' + href + '" class="text-decoration-none">' + card + '</a>' : card) + '</div>';
}

function transactionRow(transaction, subtitle) {
    return '<div class="d-flex justify-content-between border-bottom py-2"><div>' +
        '<a href="invoice.html?id=' + transaction.id + '" class="font-weight-bold">' + App.escape(transaction.invoice_number) + '</a>' +
        '<div class="small text-gray-600">' + subtitle + '</div></div>' +
        '<div class="text-right"><div>' + App.rupiah(transaction.total) + '</div>' + App.badge(transaction.status) + '</div></div>';
}

function latestFirst(a, b) {
    return new Date(b.created_at) - new Date(a.created_at);
}

function staffDashboard(container) {
    const now = new Date();
    const transactions = DB.all('transactions');
    const products = DB.all('products');
    const completed = transactions.filter((t) => t.status === 'completed');
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const sumSince = (from) => completed
        .filter((t) => new Date(t.completed_at) >= from)
        .reduce((sum, t) => sum + t.total, 0);

    // revenue of the last 6 months for the area chart
    const months = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        months.push({ key: d.getFullYear() + '-' + d.getMonth(), label: monthNames[d.getMonth()] + ' ' + d.getFullYear(), total: 0 });
    }
    completed.forEach((t) => {
        const d = new Date(t.completed_at);
        const month = months.find((m) => m.key === d.getFullYear() + '-' + d.getMonth());
        if (month) month.total += t.total;
    });

    const stockPerCategory = DB.all('categories')
        .map((category) => ({
            name: category.name,
            quantity: products.filter((p) => p.category_id === category.id).reduce((sum, p) => sum + p.quantity, 0),
        }))
        .filter((row) => row.quantity > 0)
        .sort((a, b) => b.quantity - a.quantity);

    const lowStock = products
        .filter((p) => p.quantity <= DB.LOW_STOCK_LIMIT)
        .sort((a, b) => a.quantity - b.quantity)
        .slice(0, 8);

    const recent = transactions.slice().sort(latestFirst).slice(0, 5);
    const pendingCount = transactions.filter((t) => t.status === 'pending' || t.status === 'processing').length;
    const customerCount = DB.all('users').filter((u) => u.role === 'customer').length;

    container.innerHTML =
        '<div class="d-sm-flex align-items-center justify-content-between mb-4">' +
        '<h1 class="h3 mb-0 text-gray-800">Dashboard</h1>' +
        '<a href="report.html" class="d-none d-sm-inline-block btn btn-sm btn-primary shadow-sm"><i class="fas fa-download fa-sm text-white-50"></i> Generate Report</a></div>' +

        '<div class="row">' +
        statCard('primary', 'Earnings (Monthly)', App.rupiah(sumSince(startOfMonth)), 'fa-calendar') +
        statCard('success', 'Earnings (Annual)', App.rupiah(sumSince(startOfYear)), 'fa-dollar-sign') +
        statCard('info', 'Products / Customers', products.length + ' / ' + customerCount, 'fa-cubes') +
        statCard('warning', 'Orders To Handle', pendingCount, 'fa-clipboard-list', 'transaction.html?status=pending') +
        '</div>' +

        '<div class="row">' +
        '<div class="col-xl-8 col-lg-7"><div class="card shadow mb-4"><div class="card-header py-3">' +
        '<h6 class="m-0 font-weight-bold text-primary">Earnings Overview (last 6 months)</h6></div>' +
        '<div class="card-body"><div class="chart-area"><canvas id="myAreaChart"></canvas></div></div></div></div>' +
        '<div class="col-xl-4 col-lg-5"><div class="card shadow mb-4"><div class="card-header py-3">' +
        '<h6 class="m-0 font-weight-bold text-primary">Stock per Category</h6></div><div class="card-body">' +
        (stockPerCategory.length === 0
            ? '<p class="mb-0 text-gray-600">No stock yet.</p>'
            : '<div class="chart-pie pt-4 pb-2"><canvas id="myPieChart"></canvas></div>') +
        '</div></div></div></div>' +

        '<div class="row">' +
        '<div class="col-lg-6 mb-4"><div class="card shadow mb-4">' +
        '<div class="card-header py-3 d-flex justify-content-between align-items-center">' +
        '<h6 class="m-0 font-weight-bold text-danger">Low Stock (&le; ' + DB.LOW_STOCK_LIMIT + ')</h6>' +
        '<a href="stock.html" class="small">Manage stock &rarr;</a></div><div class="card-body">' +
        (lowStock.length === 0 ? '<p class="mb-0 text-gray-600">All products have enough stock.</p>' : lowStock.map((p) => {
            const percent = p.quantity / DB.LOW_STOCK_LIMIT * 100;
            return '<h4 class="small font-weight-bold">' + App.escape(p.name) +
                '<span class="float-right">' + (p.quantity === 0 ? 'Out of stock' : p.quantity + ' left') + '</span></h4>' +
                '<div class="progress mb-3"><div class="progress-bar ' + (p.quantity === 0 ? 'bg-danger' : 'bg-warning') +
                '" role="progressbar" style="width: ' + Math.max(percent, 3) + '%"></div></div>';
        }).join('')) +
        '</div></div></div>' +
        '<div class="col-lg-6 mb-4"><div class="card shadow mb-4">' +
        '<div class="card-header py-3 d-flex justify-content-between align-items-center">' +
        '<h6 class="m-0 font-weight-bold text-primary">Recent Transactions</h6>' +
        '<a href="transaction.html" class="small">See all &rarr;</a></div><div class="card-body">' +
        (recent.length === 0 ? '<p class="mb-0 text-gray-600">No transactions yet.</p>' : recent.map((t) => {
            const user = DB.find('users', t.user_id);
            return transactionRow(t, App.escape(user ? user.name : '-') + ' &middot; ' + App.diffForHumans(t.created_at));
        }).join('')) +
        '</div></div></div></div>';

    App.lineChart(document.getElementById('myAreaChart'), months.map((m) => m.label), months.map((m) => m.total), 'Earnings');

    if (stockPerCategory.length > 0) {
        new Chart(document.getElementById('myPieChart'), {
            type: 'doughnut',
            data: {
                labels: stockPerCategory.map((row) => row.name),
                datasets: [{
                    data: stockPerCategory.map((row) => row.quantity),
                    backgroundColor: ['#4e73df', '#1cc88a', '#36b9cc', '#f6c23e', '#e74a3b', '#858796', '#5a5c69', '#fd7e14', '#6f42c1', '#20c9a6'],
                }],
            },
            options: {
                maintainAspectRatio: false,
                legend: { display: true, position: 'bottom' },
                cutoutPercentage: 70,
            },
        });
    }
}

function customerDashboard(container, user) {
    const transactions = DB.all('transactions').filter((t) => t.user_id === user.id).sort(latestFirst);
    const active = transactions.filter((t) => t.status === 'pending' || t.status === 'processing').length;
    const spent = transactions.filter((t) => t.status === 'completed').reduce((sum, t) => sum + t.total, 0);
    const newProducts = DB.all('products')
        .filter((p) => p.quantity > 0)
        .sort(latestFirst)
        .slice(0, 4);

    container.innerHTML =
        '<div class="d-sm-flex align-items-center justify-content-between mb-4">' +
        '<h1 class="h3 mb-0 text-gray-800">Welcome, ' + App.escape(user.name) + '</h1>' +
        '<a href="catalog.html" class="d-none d-sm-inline-block btn btn-sm btn-primary shadow-sm"><i class="fas fa-store fa-sm text-white-50"></i> Start Shopping</a></div>' +

        '<div class="row">' +
        statCard('primary', 'My Orders', transactions.length) +
        statCard('warning', 'Active Orders', active) +
        statCard('success', 'Total Spent', App.rupiah(spent)) +
        statCard('info', 'Items in Cart', App.cartCount(user), null, 'cart.html') +
        '</div>' +

        '<div class="row">' +
        '<div class="col-lg-6 mb-4"><div class="card shadow h-100">' +
        '<div class="card-header py-3 d-flex justify-content-between align-items-center">' +
        '<h6 class="m-0 font-weight-bold text-primary">Recent Orders</h6><a href="my-orders.html" class="small">See all &rarr;</a></div>' +
        '<div class="card-body">' +
        (transactions.length === 0 ? '<p class="mb-0 text-gray-600">You haven\'t ordered anything yet.</p>'
            : transactions.slice(0, 5).map((t) => transactionRow(t, App.formatDateTime(t.created_at))).join('')) +
        '</div></div></div>' +
        '<div class="col-lg-6 mb-4"><div class="card shadow h-100"><div class="card-header py-3">' +
        '<h6 class="m-0 font-weight-bold text-primary">New Products</h6></div><div class="card-body">' +
        (newProducts.length === 0 ? '<p class="mb-0 text-gray-600">No products yet.</p>' : newProducts.map((p) =>
            '<a href="product-detail.html?id=' + p.id + '" class="d-flex align-items-center border-bottom py-2 text-decoration-none">' +
            (p.image
                ? App.productImage(p, 'width="48" height="48" class="rounded mr-3 img-cover"')
                : '<div class="bg-gray-200 rounded mr-3 d-flex align-items-center justify-content-center" style="width: 48px; height: 48px"><i class="fas fa-box text-gray-400"></i></div>') +
            '<div><div class="font-weight-bold text-gray-800">' + App.escape(p.name) + '</div>' +
            '<small class="text-primary">' + App.rupiah(p.price) + '</small></div></a>'
        ).join('')) +
        '</div></div></div></div>';
}

App.page({
    page: 'dashboard',
    title: 'MeksTech - Dashboard',
    render: (container, user) => {
        if (user.role === 'customer') {
            customerDashboard(container, user);
        } else {
            staffDashboard(container);
        }
    },
});
