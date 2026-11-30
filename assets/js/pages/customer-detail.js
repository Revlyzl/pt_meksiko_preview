// one customer with their contact data and order history (customerController@customerDetail)

App.page({
    page: 'customer',
    roles: ['admin', 'operator'],
    title: 'Customer',
    render: (container) => {
        const customer = DB.find('users', App.query('id'));
        if (!customer || customer.role !== 'customer') {
            container.innerHTML = '<div class="text-center py-5"><div class="error mx-auto" data-text="404">404</div>' +
                '<p class="lead text-gray-800 mb-4">Customer not found</p><a href="customer.html">&larr; Back to Customer</a></div>';
            return;
        }

        document.title = customer.name;
        const transactions = DB.all('transactions')
            .filter((t) => t.user_id === customer.id)
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        const spent = transactions.filter((t) => t.status === 'completed').reduce((sum, t) => sum + t.total, 0);

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4">' +
            '<h1 class="h3 mb-0 text-gray-800">' + App.escape(customer.name) + '</h1>' +
            '<a href="customer.html" class="d-none d-sm-inline-block btn btn-sm btn-primary shadow-sm"><i class="fas fa-arrow-left fa-sm text-white-50"></i> Back</a></div>' +
            '<div class="row"><div class="col-lg-4"><div class="card shadow mb-4">' +
            '<div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Contact</h6></div><div class="card-body">' +
            '<p class="mb-1"><i class="fas fa-envelope fa-fw text-gray-400"></i> ' + App.escape(customer.email) + '</p>' +
            '<p class="mb-3 small text-gray-600">Registered ' + App.formatDate(customer.created_at) + '</p>' +
            '<form id="customer-form">' +
            '<div class="form-group"><label for="phone" class="small font-weight-bold">Phone</label>' +
            '<input type="text" id="phone" name="phone" value="' + App.escape(customer.phone || '') + '" class="form-control"></div>' +
            '<div class="form-group"><label for="address" class="small font-weight-bold">Address</label>' +
            '<textarea id="address" name="address" rows="3" class="form-control">' + App.escape(customer.address || '') + '</textarea></div>' +
            '<button type="submit" class="btn btn-primary btn-sm">Save</button></form>' +
            '</div></div></div>' +
            '<div class="col-lg-8"><div class="row">' +
            '<div class="col-sm-6 mb-4"><div class="card border-left-primary shadow h-100 py-2"><div class="card-body">' +
            '<div class="text-xs font-weight-bold text-primary text-uppercase mb-1">Orders</div>' +
            '<div class="h5 mb-0 font-weight-bold text-gray-800">' + transactions.length + '</div></div></div></div>' +
            '<div class="col-sm-6 mb-4"><div class="card border-left-success shadow h-100 py-2"><div class="card-body">' +
            '<div class="text-xs font-weight-bold text-success text-uppercase mb-1">Total Spent</div>' +
            '<div class="h5 mb-0 font-weight-bold text-gray-800">' + App.rupiah(spent) + '</div></div></div></div></div>' +
            '<div class="card shadow mb-4"><div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Order History</h6></div><div class="card-body">' +
            (transactions.length === 0 ? '<strong>No orders yet...</strong>'
                : '<div class="table-responsive"><table class="table table-bordered" width="100%" cellspacing="0"><thead><tr>' +
                '<th>Invoice</th><th>Date</th><th>Items</th><th>Total</th><th>Status</th></tr></thead><tbody>' +
                transactions.map((t) =>
                    '<tr><td><a href="invoice.html?id=' + t.id + '">' + App.escape(t.invoice_number) + '</a></td>' +
                    '<td>' + App.formatDateTime(t.created_at) + '</td><td>' + t.details.length + '</td>' +
                    '<td>' + App.rupiah(t.total) + '</td><td>' + App.badge(t.status) + '</td></tr>'
                ).join('') +
                '</tbody></table></div>') +
            '</div></div></div></div>';

        document.getElementById('customer-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const phone = event.target.elements['phone'].value.trim();
            const address = event.target.elements['address'].value.trim();
            if (phone.length > 20) return App.showErrors('The phone field must not be greater than 20 characters.');
            if (address.length > 255) return App.showErrors('The address field must not be greater than 255 characters.');
            DB.update('users', customer.id, { phone: phone || null, address: address || null });
            App.back('success', 'Customer data updated');
        });
    },
});
