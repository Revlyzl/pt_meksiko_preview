// printable invoice, customers see their own, staff see every invoice (transactionController@invoice)

App.page({
    page: null,
    title: 'Invoice',
    render: (container, user) => {
        const transaction = DB.find('transactions', App.query('id'));
        if (!transaction || (user.role === 'customer' && transaction.user_id !== user.id)) {
            container.innerHTML = '<div class="text-center py-5"><div class="error mx-auto" data-text="404">404</div>' +
                '<p class="lead text-gray-800 mb-4">Invoice not found</p><a href="dashboard.html">&larr; Back to Dashboard</a></div>';
            return;
        }

        document.title = 'Invoice ' + transaction.invoice_number;
        const customer = DB.find('users', transaction.user_id) || { name: '(deleted user)', email: '-' };
        const backUrl = document.referrer && document.referrer.indexOf(window.location.pathname) === -1 ? document.referrer : 'dashboard.html';

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4 no-print">' +
            '<h1 class="h3 mb-0 text-gray-800">Invoice</h1><div>' +
            '<a href="' + App.escape(backUrl) + '" class="btn btn-sm btn-light shadow-sm"><i class="fas fa-arrow-left fa-sm"></i> Back</a> ' +
            '<button type="button" class="btn btn-sm btn-primary shadow-sm" onclick="window.print()"><i class="fas fa-print fa-sm text-white-50"></i> Print</button>' +
            '</div></div>' +
            '<div class="card shadow mb-4"><div class="card-body p-4 p-md-5">' +
            '<div class="d-flex justify-content-between align-items-start mb-4"><div>' +
            '<div class="h4 font-weight-bold text-primary mb-0"><i class="fas fa-box"></i> MeksTech</div><small class="text-gray-600">PT Meksiko</small></div>' +
            '<div class="text-right"><div class="h5 font-weight-bold text-gray-800 mb-1">INVOICE</div>' +
            '<div>' + App.escape(transaction.invoice_number) + '</div>' +
            '<small class="text-gray-600">' + App.formatDateTime(transaction.created_at) + '</small>' +
            '<div class="mt-1">' + App.badge(transaction.status) + '</div></div></div>' +
            '<div class="row mb-4"><div class="col-sm-6 mb-3 mb-sm-0">' +
            '<div class="small font-weight-bold text-uppercase text-gray-500">Bill To</div>' +
            '<div class="font-weight-bold">' + App.escape(customer.name) + '</div>' +
            '<div>' + App.escape(customer.email) + '</div>' +
            (customer.phone ? '<div>' + App.escape(customer.phone) + '</div>' : '') +
            '</div><div class="col-sm-6">' +
            '<div class="small font-weight-bold text-uppercase text-gray-500">Ship To</div>' +
            '<div class="text-pre-line">' + App.escape(transaction.shipping_address) + '</div>' +
            (transaction.notes ? '<div class="small text-gray-600 mt-1">Notes: ' + App.escape(transaction.notes) + '</div>' : '') +
            '</div></div>' +
            '<div class="table-responsive"><table class="table"><thead class="thead-light"><tr>' +
            '<th>No.</th><th>Product</th><th class="text-right">Price</th><th class="text-right">Qty</th><th class="text-right">Subtotal</th></tr></thead><tbody>' +
            transaction.details.map((d, i) =>
                '<tr><td>' + (i + 1) + '</td><td>' + App.escape(d.product_name) + '</td>' +
                '<td class="text-right">' + App.rupiah(d.price) + '</td><td class="text-right">' + d.quantity + '</td>' +
                '<td class="text-right">' + App.rupiah(d.subtotal) + '</td></tr>'
            ).join('') +
            '</tbody><tfoot><tr><th colspan="4" class="text-right">Total</th><th class="text-right">' + App.rupiah(transaction.total) + '</th></tr></tfoot></table></div>' +
            '<p class="text-center text-gray-500 small mt-5 mb-0">Thank you for shopping at MeksTech.</p>' +
            '</div></div>';
    },
});
