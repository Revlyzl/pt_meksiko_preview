// customer list for staff (customerController@customerIndex)

App.page({
    page: 'customer',
    roles: ['admin', 'operator'],
    title: 'Customer',
    render: (container) => {
        const transactions = DB.all('transactions');
        const customers = DB.all('users').filter((u) => u.role === 'customer');

        const rows = customers.map((c, index) => {
            const own = transactions.filter((t) => t.user_id === c.id);
            const spent = own.filter((t) => t.status === 'completed').reduce((sum, t) => sum + t.total, 0);
            return '<tr><td>' + (index + 1) + '</td><td>' + App.escape(c.name) + '</td><td>' + App.escape(c.email) + '</td>' +
                '<td>' + (c.phone ? App.escape(c.phone) : '-') + '</td><td>' + own.length + '</td>' +
                '<td data-order="' + spent + '">' + App.rupiah(spent) + '</td>' +
                '<td><a href="customer-detail.html?id=' + c.id + '" class="btn btn-sm btn-primary"><i class="fas fa-eye"></i> Detail</a></td></tr>';
        }).join('');

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4"><h1 class="h3 mb-0 text-gray-800">Customer</h1></div>' +
            '<div class="card shadow mb-4"><div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Customer List</h6></div>' +
            '<div class="card-body"><div class="table-responsive">' +
            (customers.length === 0 ? '<strong>There are no data...</strong>'
                : '<table class="table table-bordered" id="dataTable" width="100%" cellspacing="0"><thead><tr>' +
                '<th>No.</th><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Total Spent</th><th>Action</th></tr></thead>' +
                '<tbody>' + rows + '</tbody></table>') +
            '</div></div></div>';

        App.dataTable('#dataTable');
    },
});
