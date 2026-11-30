// products that already left the warehouse = items of completed orders (transactionController@outgoingProduct)

App.page({
    page: 'outgoing',
    roles: ['admin', 'operator'],
    title: 'Outgoing Product',
    render: (container) => {
        const from = App.query('from') || '';
        const to = App.query('to') || '';

        if (from && to && to < from) {
            App.showErrors('The to field must be a date after or equal to from.');
        }

        const details = [];
        DB.all('transactions')
            .filter((t) => t.status === 'completed' && t.completed_at)
            .filter((t) => {
                const day = App.isoDate(t.completed_at);
                return (!from || day >= from) && (!to || day <= to);
            })
            .forEach((t) => t.details.forEach((d) => details.push({ detail: d, transaction: t })));

        const items = details.reduce((sum, row) => sum + row.detail.quantity, 0);
        const value = details.reduce((sum, row) => sum + row.detail.subtotal, 0);

        const rows = details.map((row) => {
            const customer = DB.find('users', row.transaction.user_id);
            return '<tr><td data-order="' + new Date(row.transaction.completed_at).getTime() + '">' + App.formatDateTime(row.transaction.completed_at) + '</td>' +
                '<td><a href="invoice.html?id=' + row.transaction.id + '">' + App.escape(row.transaction.invoice_number) + '</a></td>' +
                '<td>' + App.escape(row.detail.product_name) + '</td><td>' + row.detail.quantity + '</td>' +
                '<td data-order="' + row.detail.subtotal + '">' + App.rupiah(row.detail.subtotal) + '</td>' +
                '<td>' + App.escape(customer ? customer.name : '-') + '</td></tr>';
        }).join('');

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4"><h1 class="h3 mb-0 text-gray-800">Outgoing Product</h1></div>' +
            '<form method="get" action="outgoing.html" class="form-inline mb-4">' +
            '<label for="from" class="mr-2">From</label><input type="date" id="from" name="from" value="' + App.escape(from) + '" class="form-control mr-3 mb-2 mb-sm-0">' +
            '<label for="to" class="mr-2">To</label><input type="date" id="to" name="to" value="' + App.escape(to) + '" class="form-control mr-3 mb-2 mb-sm-0">' +
            '<button type="submit" class="btn btn-primary mr-2"><i class="fas fa-filter fa-sm"></i> Filter</button>' +
            '<a href="outgoing.html" class="btn btn-light">Reset</a></form>' +
            '<div class="row">' +
            '<div class="col-md-6 col-xl-3 mb-4"><div class="card border-left-primary shadow h-100 py-2"><div class="card-body">' +
            '<div class="text-xs font-weight-bold text-primary text-uppercase mb-1">Items Out</div>' +
            '<div class="h5 mb-0 font-weight-bold text-gray-800">' + App.numberFormat(items) + '</div></div></div></div>' +
            '<div class="col-md-6 col-xl-3 mb-4"><div class="card border-left-success shadow h-100 py-2"><div class="card-body">' +
            '<div class="text-xs font-weight-bold text-success text-uppercase mb-1">Value</div>' +
            '<div class="h5 mb-0 font-weight-bold text-gray-800">' + App.rupiah(value) + '</div></div></div></div></div>' +
            '<div class="card shadow mb-4"><div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Products shipped from completed orders</h6></div>' +
            '<div class="card-body"><div class="table-responsive">' +
            (details.length === 0 ? '<strong>There are no data...</strong>'
                : '<table class="table table-bordered" id="dataTable" width="100%" cellspacing="0"><thead><tr>' +
                '<th>Date</th><th>Invoice</th><th>Product</th><th>Quantity</th><th>Subtotal</th><th>Customer</th></tr></thead>' +
                '<tbody>' + rows + '</tbody></table>') +
            '</div></div></div>';

        App.dataTable('#dataTable', { order: [[0, 'desc']] });
    },
});
