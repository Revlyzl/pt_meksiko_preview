// order management for staff (transactionController@transactionIndex, updateStatus)

// which status an order is allowed to move to from its current status
const ALLOWED_NEXT = {
    pending: ['processing', 'cancelled'],
    processing: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
};

function statusButton(transaction, status, css, icon, label, title) {
    return '<button type="button" class="btn btn-sm ' + css + ' js-status" data-id="' + transaction.id + '" data-status="' + status + '" title="' + title + '">' +
        '<i class="fas ' + icon + '"></i>' + (label ? ' ' + label : '') + '</button> ';
}

App.page({
    page: 'transaction',
    roles: ['admin', 'operator'],
    title: 'Transaction',
    render: (container) => {
        const selected = DB.STATUSES.indexOf(App.query('status')) !== -1 ? App.query('status') : null;
        const all = DB.all('transactions');
        const transactions = all
            .filter((t) => !selected || t.status === selected)
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        const count = (status) => all.filter((t) => t.status === status).length;

        const filters = '<a href="transaction.html" class="btn btn-sm mb-1 ' + (selected ? 'btn-outline-primary' : 'btn-primary') + '">All <span class="badge badge-light">' + all.length + '</span></a> ' +
            DB.STATUSES.map((status) =>
                '<a href="transaction.html?status=' + status + '" class="btn btn-sm mb-1 text-capitalize ' + (selected === status ? 'btn-primary' : 'btn-outline-primary') + '">' +
                status + ' <span class="badge badge-light">' + count(status) + '</span></a>'
            ).join(' ');

        const rows = transactions.map((t) => {
            const customer = DB.find('users', t.user_id);
            let actions = '';
            if (t.status === 'pending') actions += statusButton(t, 'processing', 'btn-info', 'fa-box-open', 'Process', 'Process');
            if (t.status === 'processing') actions += statusButton(t, 'completed', 'btn-success', 'fa-check', 'Complete', 'Complete');
            if (t.status === 'pending' || t.status === 'processing') actions += statusButton(t, 'cancelled', 'btn-outline-danger', 'fa-times', '', 'Cancel');
            actions += '<a href="invoice.html?id=' + t.id + '" class="btn btn-sm btn-light" title="Invoice"><i class="fas fa-file-invoice"></i></a>';

            return '<tr><td><a href="invoice.html?id=' + t.id + '">' + App.escape(t.invoice_number) + '</a></td>' +
                '<td data-order="' + new Date(t.created_at).getTime() + '">' + App.formatDateTime(t.created_at) + '</td>' +
                '<td>' + App.escape(customer ? customer.name : '-') + '</td><td>' + t.details.length + '</td>' +
                '<td data-order="' + t.total + '">' + App.rupiah(t.total) + '</td><td>' + App.badge(t.status) + '</td>' +
                '<td class="text-nowrap">' + actions + '</td></tr>';
        }).join('');

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4"><h1 class="h3 mb-0 text-gray-800">Transaction</h1></div>' +
            '<div class="mb-3">' + filters + '</div>' +
            '<div class="card shadow mb-4"><div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Transaction List</h6></div>' +
            '<div class="card-body"><div class="table-responsive">' +
            (transactions.length === 0 ? '<strong>There are no data...</strong>'
                : '<table class="table table-bordered" id="dataTable" width="100%" cellspacing="0"><thead><tr>' +
                '<th>Invoice</th><th>Date</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>' +
                '<tbody>' + rows + '</tbody></table>') +
            '</div></div></div>';

        App.dataTable('#dataTable', { order: [[1, 'desc']] });

        container.addEventListener('click', (event) => {
            const button = event.target.closest('.js-status');
            if (!button) return;
            const transaction = DB.find('transactions', button.dataset.id);
            const status = button.dataset.status;

            if (ALLOWED_NEXT[transaction.status].indexOf(status) === -1) {
                return App.back('error', 'Cannot change a ' + transaction.status + ' order to ' + status);
            }
            if (status === 'cancelled') {
                if (!window.confirm('Cancel this order? The stock will be returned.')) return;
                App.cancelOrder(transaction);
            } else {
                const now = new Date().toISOString();
                DB.update('transactions', transaction.id, {
                    status: status,
                    updated_at: now,
                    completed_at: status === 'completed' ? now : null,
                });
            }
            App.back('success', 'Order ' + transaction.invoice_number + ' is now ' + status);
        });
    },
});
