// category management (categoryController)

function categoryModal(id, title, button) {
    return '<div class="custom-modal" id="' + id + '-modal"><div class="custom-modal-content">' +
        '<div class="custom-modal-header"><h6 class="custom-modal-title">' + title + '</h6>' +
        '<button type="button" class="custom-close-button js-close-modal">&times;</button></div>' +
        '<div class="custom-modal-body"><form class="custom-form" id="' + id + '-form">' +
        '<div class="custom-form-group"><label for="' + id + '-name" class="custom-label">Category Name:</label>' +
        '<input type="text" id="' + id + '-name" name="name" class="custom-input-field" placeholder="Category Name" required></div>' +
        '<button type="submit" class="submit-button">' + button + '</button></form></div></div></div>';
}

// the name is formatted before validating so "books" and "Books" count as the same category
function validateCategory(name, ignoreId) {
    if (!name) return 'The name field is required.';
    if (name.length < 3 || name.length > 20) return 'The name field must be between 3 and 20 characters.';
    const taken = DB.all('categories').some((c) => c.name === name && c.id !== ignoreId);
    if (taken) return 'The name has already been taken.';
    return null;
}

App.page({
    page: 'category',
    roles: ['admin', 'operator'],
    title: 'Category',
    render: (container) => {
        const categories = DB.all('categories');
        const products = DB.all('products');

        const rows = categories.map((category, index) => {
            const count = products.filter((p) => p.category_id === category.id).length;
            return '<tr><td>' + (index + 1) + '</td><td>' + App.escape(category.name) + '</td><td>' + count + '</td>' +
                '<td>' + App.formatTimestamp(category.created_at) + '</td><td>' + App.formatTimestamp(category.updated_at) + '</td>' +
                '<td class="text-nowrap">' +
                '<button type="button" class="btn btn-warning btn-icon-split js-open-modal" data-modal="#edit-category-modal" data-id="' + category.id + '"' +
                ' data-fill-edit-category-name="' + App.escape(category.name) + '">' +
                '<span class="icon text-white-50"><i class="fas fa-pen"></i></span><span class="text">Edit</span></button> ' +
                '<button type="button" class="btn btn-danger btn-icon-split js-delete" data-id="' + category.id + '">' +
                '<span class="icon text-white-50"><i class="fas fa-trash"></i></span><span class="text">Delete</span></button>' +
                '</td></tr>';
        }).join('');

        const head = '<tr><th>No.</th><th>Name</th><th>Products</th><th>Creation Date</th><th>Update Date</th><th>Action</th></tr>';

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4">' +
            '<h1 class="h3 mb-0 text-gray-800">Category</h1>' +
            '<a href="#" class="btn btn-sm btn-success shadow-sm js-open-modal" data-modal="#add-category-modal">' +
            '<i class="fas fa-plus fa-sm text-white-50"></i> Add Category</a></div>' +
            categoryModal('add-category', 'Add Category', 'Submit') +
            categoryModal('edit-category', 'Edit Category', 'Update') +
            '<div class="card shadow mb-4"><div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Category List</h6></div>' +
            '<div class="card-body"><div class="table-responsive">' +
            (categories.length === 0 ? '<strong>There are no data...</strong>'
                : '<table class="table table-bordered" id="dataTable" width="100%" cellspacing="0"><thead>' + head + '</thead><tfoot>' + head + '</tfoot><tbody>' + rows + '</tbody></table>') +
            '</div></div></div>';

        App.dataTable('#dataTable');

        document.getElementById('add-category-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const name = App.titleCase(event.target.elements['name'].value);
            const error = validateCategory(name);
            if (error) {
                App.closeModal('#add-category-modal');
                return App.showErrors(error);
            }
            const now = new Date().toISOString();
            DB.insert('categories', { name: name, created_at: now, updated_at: now });
            App.back('success', 'Category added successfully');
        });

        document.getElementById('edit-category-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const id = Number(event.target.dataset.id);
            const name = App.titleCase(event.target.elements['name'].value);
            const error = validateCategory(name, id);
            if (error) {
                App.closeModal('#edit-category-modal');
                return App.showErrors(error);
            }
            DB.update('categories', id, { name: name, updated_at: new Date().toISOString() });
            App.back('success', 'Category updated successfully');
        });

        container.addEventListener('click', (event) => {
            const button = event.target.closest('.js-delete');
            if (!button) return;
            const category = DB.find('categories', button.dataset.id);
            // products point to their category, a used category can't be deleted
            if (DB.all('products').some((p) => p.category_id === category.id)) {
                return App.showErrors('Category "' + category.name + '" still has products, move or delete them first');
            }
            if (!window.confirm('This action cannot be undone')) return;
            DB.remove('categories', category.id);
            App.back('success', 'Category deleted successfully');
        });
    },
});
