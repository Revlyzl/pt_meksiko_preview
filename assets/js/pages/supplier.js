// supplier management (supplierController)

function supplierForm(prefix, title, button) {
    const field = (label, input) => '<div class="custom-form-group"><label class="custom-label">' + label + '</label>' + input + '</div>';
    return '<div class="custom-modal" id="' + prefix + '-modal"><div class="custom-modal-content">' +
        '<div class="custom-modal-header"><h6 class="custom-modal-title">' + title + '</h6>' +
        '<button type="button" class="custom-close-button js-close-modal">&times;</button></div>' +
        '<div class="custom-modal-body"><form class="custom-form" id="' + prefix + '-form">' +
        field('Name:', '<input type="text" id="' + prefix + '-name" name="name" class="custom-input-field" placeholder="PT Sumber Makmur" required>') +
        field('Email:', '<input type="email" id="' + prefix + '-email" name="email" class="custom-input-field" placeholder="sales@supplier.com">') +
        field('Phone:', '<input type="text" id="' + prefix + '-phone" name="phone" class="custom-input-field" placeholder="0812xxxxxxx">') +
        field('Address:', '<input type="text" id="' + prefix + '-address" name="address" class="custom-input-field">') +
        '<button type="submit" class="submit-button">' + button + '</button></form></div></div></div>';
}

function supplierData(form, ignoreId) {
    const value = (name) => form.elements[name].value.trim();
    const data = {
        name: value('name'),
        email: value('email').toLowerCase() || null,
        phone: value('phone') || null,
        address: value('address') || null,
    };
    const errors = [];
    if (data.name.length < 3 || data.name.length > 100) errors.push('The name field must be between 3 and 100 characters.');
    else if (DB.all('suppliers').some((s) => s.name === data.name && s.id !== ignoreId)) errors.push('The name has already been taken.');
    if (data.email && !App.isValidEmail(data.email)) errors.push('The email field must be a valid email address.');
    if (data.phone && data.phone.length > 20) errors.push('The phone field must not be greater than 20 characters.');
    return { data: data, errors: errors };
}

App.page({
    page: 'supplier',
    roles: ['admin', 'operator'],
    title: 'Supplier',
    render: (container) => {
        const suppliers = DB.all('suppliers');
        const products = DB.all('products');
        const dash = (value) => value ? App.escape(value) : '-';

        const rows = suppliers.map((s, index) =>
            '<tr><td>' + (index + 1) + '</td><td>' + App.escape(s.name) + '</td><td>' + dash(s.email) + '</td>' +
            '<td>' + dash(s.phone) + '</td><td>' + dash(s.address) + '</td>' +
            '<td>' + products.filter((p) => p.supplier_id === s.id).length + '</td>' +
            '<td class="text-nowrap">' +
            '<button type="button" class="btn btn-warning btn-icon-split js-open-modal" data-modal="#edit-supplier-modal" data-id="' + s.id + '"' +
            ' data-fill-edit-supplier-name="' + App.escape(s.name) + '"' +
            ' data-fill-edit-supplier-email="' + App.escape(s.email) + '"' +
            ' data-fill-edit-supplier-phone="' + App.escape(s.phone) + '"' +
            ' data-fill-edit-supplier-address="' + App.escape(s.address) + '">' +
            '<span class="icon text-white-50"><i class="fas fa-pen"></i></span><span class="text">Edit</span></button> ' +
            '<button type="button" class="btn btn-danger btn-icon-split js-delete" data-id="' + s.id + '">' +
            '<span class="icon text-white-50"><i class="fas fa-trash"></i></span><span class="text">Delete</span></button>' +
            '</td></tr>'
        ).join('');

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4">' +
            '<h1 class="h3 mb-0 text-gray-800">Supplier</h1>' +
            '<a href="#" class="btn btn-sm btn-success shadow-sm js-open-modal" data-modal="#add-supplier-modal"><i class="fas fa-plus fa-sm text-white-50"></i> Add Supplier</a></div>' +
            supplierForm('add-supplier', 'Add Supplier', 'Submit') +
            supplierForm('edit-supplier', 'Edit Supplier', 'Update') +
            '<div class="card shadow mb-4"><div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Supplier List</h6></div>' +
            '<div class="card-body"><div class="table-responsive">' +
            (suppliers.length === 0 ? '<strong>There are no data...</strong>'
                : '<table class="table table-bordered" id="dataTable" width="100%" cellspacing="0"><thead>' +
                '<tr><th>No.</th><th>Name</th><th>Email</th><th>Phone</th><th>Address</th><th>Products</th><th>Action</th></tr>' +
                '</thead><tbody>' + rows + '</tbody></table>') +
            '</div></div></div>';

        App.dataTable('#dataTable');

        document.getElementById('add-supplier-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const result = supplierData(event.target);
            if (result.errors.length) {
                App.closeModal('#add-supplier-modal');
                return App.showErrors(result.errors);
            }
            result.data.created_at = new Date().toISOString();
            DB.insert('suppliers', result.data);
            App.back('success', 'Supplier added successfully');
        });

        document.getElementById('edit-supplier-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const id = Number(event.target.dataset.id);
            const result = supplierData(event.target, id);
            if (result.errors.length) {
                App.closeModal('#edit-supplier-modal');
                return App.showErrors(result.errors);
            }
            DB.update('suppliers', id, result.data);
            App.back('success', 'Supplier updated successfully');
        });

        container.addEventListener('click', (event) => {
            const button = event.target.closest('.js-delete');
            if (!button || !window.confirm('This action cannot be undone')) return;
            const id = Number(button.dataset.id);
            // the products just lose their supplier (nullOnDelete)
            DB.all('products').filter((p) => p.supplier_id === id).forEach((p) => { p.supplier_id = null; });
            DB.remove('suppliers', id);
            App.back('success', 'Supplier deleted successfully');
        });
    },
});
