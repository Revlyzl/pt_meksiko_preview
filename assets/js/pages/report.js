// transaction report for a date range (reportController)

function parseDay(value, endOfDay) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return null;
    const parts = value.split('-').map(Number);
    return endOfDay
        ? new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59, 999)
        : new Date(parts[0], parts[1] - 1, parts[2]);
}

// default range is the current month
function dateRange() {
    const now = new Date();
    const from = parseDay(App.query('from')) || new Date(now.getFullYear(), now.getMonth(), 1);
    const to = parseDay(App.query('to'), true) || new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { from: from, to: to };
}

function csvCell(value) {
    const text = String(value === null || value === undefined ? '' : value);
    return /[",\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

function exportCsv(transactions, from, to) {
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = (d) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
    const lines = [['Invoice', 'Completed At', 'Customer', 'Items', 'Total']];
    let sum = 0;
    transactions.forEach((t) => {
        const customer = DB.find('users', t.user_id);
        const d = new Date(t.completed_at);
        lines.push([
            t.invoice_number,
            App.isoDate(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()),
            customer ? customer.name : '-',
            t.details.reduce((s, detail) => s + detail.quantity, 0),
            t.total,
        ]);
        sum += t.total;
    });
    lines.push(['', '', '', 'TOTAL', sum]);

    const csv = lines.map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    link.download = 'transaction-report-' + stamp(from) + '-' + stamp(to) + '.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

App.page({
    page: 'report',
    roles: ['admin', 'operator'],
    title: 'Transaction Report',
    render: (container) => {
        const range = dateRange();
        const from = range.from;
        const to = range.to;
        const invalid = to < from;

        const all = DB.all('transactions');
        const transactions = invalid ? [] : all
            .filter((t) => t.status === 'completed' && t.completed_at)
            .filter((t) => {
                const d = new Date(t.completed_at);
                return d >= from && d <= to;
            })
            .sort((a, b) => new Date(a.completed_at) - new Date(b.completed_at));

        const itemsOf = (t) => t.details.reduce((sum, d) => sum + d.quantity, 0);
        const revenue = transactions.reduce((sum, t) => sum + t.total, 0);
        const itemsSold = transactions.reduce((sum, t) => sum + itemsOf(t), 0);
        const cancelled = all.filter((t) => {
            const d = new Date(t.updated_at);
            return t.status === 'cancelled' && d >= from && d <= to;
        }).length;

        // top 5 products by quantity
        const totals = {};
        transactions.forEach((t) => t.details.forEach((d) => {
            totals[d.product_name] = totals[d.product_name] || { name: d.product_name, quantity: 0, sales: 0 };
            totals[d.product_name].quantity += d.quantity;
            totals[d.product_name].sales += d.subtotal;
        }));
        const topProducts = Object.keys(totals).map((k) => totals[k]).sort((a, b) => b.quantity - a.quantity).slice(0, 5);

        // revenue per day for the chart
        const daily = [];
        if (!invalid) {
            for (let day = new Date(from); day <= to; day.setDate(day.getDate() + 1)) {
                daily.push({ key: App.isoDate(day), label: App.formatDate(day), total: 0 });
            }
            transactions.forEach((t) => {
                const row = daily.find((d) => d.key === App.isoDate(t.completed_at));
                if (row) row.total += t.total;
            });
        }

        const card = (color, label, value) => '<div class="col-xl-3 col-md-6 mb-4"><div class="card border-left-' + color + ' shadow h-100 py-2"><div class="card-body">' +
            '<div class="text-xs font-weight-bold text-' + color + ' text-uppercase mb-1">' + label + '</div>' +
            '<div class="h5 mb-0 font-weight-bold text-gray-800">' + value + '</div></div></div></div>';

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4"><h1 class="h3 mb-0 text-gray-800">Transaction Report</h1>' +
            '<div class="no-print">' +
            '<button type="button" id="export-csv" class="btn btn-sm btn-success shadow-sm"><i class="fas fa-file-csv fa-sm text-white-50"></i> Export CSV</button> ' +
            '<button type="button" class="btn btn-sm btn-primary shadow-sm" onclick="window.print()"><i class="fas fa-print fa-sm text-white-50"></i> Print</button></div></div>' +
            '<form method="get" action="report.html" class="form-inline mb-4 no-print">' +
            '<label for="from" class="mr-2">From</label><input type="date" id="from" name="from" value="' + App.isoDate(from) + '" class="form-control mr-3 mb-2 mb-sm-0">' +
            '<label for="to" class="mr-2">To</label><input type="date" id="to" name="to" value="' + App.isoDate(to) + '" class="form-control mr-3 mb-2 mb-sm-0">' +
            '<button type="submit" class="btn btn-primary"><i class="fas fa-filter fa-sm"></i> Apply</button></form>' +
            '<p class="text-gray-600">Period: <strong>' + App.formatDate(from) + '</strong> - <strong>' + App.formatDate(to) + '</strong> (completed orders only)</p>' +
            '<div class="row">' +
            card('success', 'Revenue', App.rupiah(revenue)) +
            card('primary', 'Completed Orders', transactions.length) +
            card('info', 'Items Sold', App.numberFormat(itemsSold)) +
            card('secondary', 'Cancelled Orders', cancelled) +
            '</div>' +
            '<div class="row"><div class="col-xl-8 col-lg-7"><div class="card shadow mb-4">' +
            '<div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Daily Revenue</h6></div>' +
            '<div class="card-body"><div class="chart-area"><canvas id="revenueChart"></canvas></div></div></div></div>' +
            '<div class="col-xl-4 col-lg-5"><div class="card shadow mb-4">' +
            '<div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Top Products</h6></div><div class="card-body">' +
            (topProducts.length === 0 ? '<p class="mb-0 text-gray-600">No sales in this period.</p>' : topProducts.map((p) =>
                '<div class="d-flex justify-content-between border-bottom py-2"><div><div class="font-weight-bold">' + App.escape(p.name) + '</div>' +
                '<small class="text-gray-600">' + App.rupiah(p.sales) + '</small></div>' +
                '<span class="badge badge-primary align-self-center">' + p.quantity + ' sold</span></div>'
            ).join('')) +
            '</div></div></div></div>' +
            '<div class="card shadow mb-4"><div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Completed Transactions</h6></div>' +
            '<div class="card-body"><div class="table-responsive">' +
            (transactions.length === 0 ? '<strong>There are no data...</strong>'
                : '<table class="table table-bordered" width="100%" cellspacing="0"><thead><tr>' +
                '<th>Invoice</th><th>Completed At</th><th>Customer</th><th>Items</th><th class="text-right">Total</th></tr></thead><tbody>' +
                transactions.map((t) => {
                    const customer = DB.find('users', t.user_id);
                    return '<tr><td><a href="invoice.html?id=' + t.id + '">' + App.escape(t.invoice_number) + '</a></td>' +
                        '<td>' + App.formatDateTime(t.completed_at) + '</td><td>' + App.escape(customer ? customer.name : '-') + '</td>' +
                        '<td>' + itemsOf(t) + '</td><td class="text-right">' + App.rupiah(t.total) + '</td></tr>';
                }).join('') +
                '</tbody><tfoot><tr><th colspan="4" class="text-right">Total</th><th class="text-right">' + App.rupiah(revenue) + '</th></tr></tfoot></table>') +
            '</div></div></div>';

        if (invalid) App.showErrors('The to field must be a date after or equal to from.');

        App.lineChart(document.getElementById('revenueChart'), daily.map((d) => d.label), daily.map((d) => d.total), 'Revenue', { ticks: { maxTicksLimit: 10 } });

        document.getElementById('export-csv').addEventListener('click', () => exportCsv(transactions, from, to));
    },
});
