// order history of the logged in customer (transactionController@myOrders)

App.page({
    page: 'my-orders',
    roles: ['customer'],
    title: 'My Orders',
    render: (container, user) => {
        const transactions = DB.all('transactions')
            .filter((t) => t.user_id === user.id)
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        const rows = transactions.map((t) =>
            '<tr><td>' + App.escape(t.invoice_number) + '</td>' +
            '<td data-order="' + new Date(t.created_at).getTime() + '">' + App.formatDateTime(t.created_at) + '</td>' +
            '<td>' + t.details.length + '</td><td data-order="' + t.total + '">' + App.rupiah(t.total) + '</td>' +
            '<td>' + App.badge(t.status) + '</td>' +
            '<td class="text-nowrap"><a href="invoice.html?id=' + t.id + '" class="btn btn-sm btn-primary"><i class="fas fa-file-invoice"></i> Invoice</a> ' +
            (t.status === 'pending'
                ? '<button type="button" class="btn btn-sm btn-outline-danger js-cancel" data-id="' + t.id + '"><i class="fas fa-times"></i> Cancel</button>'
                : '') +
            '</td></tr>'
        ).join('');

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4"><h1 class="h3 mb-0 text-gray-800">My Orders</h1></div>' +
            '<div class="card shadow mb-4"><div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Order History</h6></div>' +
            '<div class="card-body"><div class="table-responsive">' +
            (transactions.length === 0 ? '<strong>You haven\'t ordered anything yet...</strong>'
                : '<table class="table table-bordered" id="dataTable" width="100%" cellspacing="0"><thead><tr>' +
                '<th>Invoice</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>' +
                '<tbody>' + rows + '</tbody></table>') +
            '</div></div></div>';

        App.dataTable('#dataTable', { order: [[1, 'desc']] });

        container.addEventListener('click', (event) => {
            const button = event.target.closest('.js-cancel');
            if (!button || !window.confirm('Cancel this order?')) return;
            const transaction = DB.find('transactions', button.dataset.id);
            // customers can only cancel orders that haven't been processed yet
            if (transaction.status !== 'pending') {
                return App.back('error', 'Only pending orders can be cancelled');
            }
            App.cancelOrder(transaction);
            App.back('success', 'Order ' + transaction.invoice_number + ' cancelled');
        });
    },
});
