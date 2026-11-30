// product stock management (productController@stockList)

// shrink the uploaded image so it fits in localStorage (there is no storage disk here)
function readImage(file) {
    return new Promise((resolve, reject) => {
        if (!file) return resolve(null);
        if (!/^image\/(jpe?g|png)$/.test(file.type)) return reject('The image field must be a file of type: jpg, png, jpeg.');
        if (file.size > 2048 * 1024) return reject('The image field must not be greater than 2048 kilobytes.');

        const reader = new FileReader();
        reader.onerror = () => reject('Could not read the image.');
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject('Could not read the image.');
            img.onload = () => {
                const scale = Math.min(1, 480 / Math.max(img.width, img.height));
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                const ctx = canvas.getContext('2d');
                ctx.fillStyle = '#fff';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.8));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

function productForm(prefix, title, button, categories, suppliers, imageRequired) {
    const field = (label, input) => '<div class="custom-form-group"><label class="custom-label">' + label + '</label>' + input + '</div>';
    const options = (rows) => rows.map((row) => '<option value="' + row.id + '">' + App.escape(row.name) + '</option>').join('');

    return '<div class="custom-modal" id="' + prefix + '-modal"><div class="custom-modal-content">' +
        '<div class="custom-modal-header"><h6 class="custom-modal-title">' + title + '</h6>' +
        '<button type="button" class="custom-close-button js-close-modal">&times;</button></div>' +
        '<div class="custom-modal-body"><form class="custom-form" id="' + prefix + '-form">' +
        field(imageRequired ? 'Product Image:' : 'Product Image <small>(leave empty to keep the current image)</small>:',
            '<input type="file" id="' + prefix + '-image" name="image" accept="image/*" class="custom-input-field"' + (imageRequired ? ' required' : '') + '>') +
        field('Product Name:', '<input type="text" id="' + prefix + '-name" name="name" class="custom-input-field" placeholder="Enter product name" required>') +
        field('Category:', '<select id="' + prefix + '-category" name="category_id" class="select-field" required>' +
            (imageRequired ? '<option value="" disabled selected>Select a category</option>' : '') + options(categories) + '</select>') +
        field('Supplier:', '<select id="' + prefix + '-supplier" name="supplier_id" class="select-field"><option value="">- No supplier -</option>' + options(suppliers) + '</select>') +
        field('Quantity:', '<input type="number" id="' + prefix + '-quantity" name="quantity" class="custom-input-field" placeholder="Enter quantity" min="0" required>') +
        field('Price (Rp):', '<input type="number" id="' + prefix + '-price" name="price" class="custom-input-field" placeholder="Enter price" min="0" required>') +
        '<button type="submit" class="submit-button">' + button + '</button></form></div></div></div>';
}

function productData(form) {
    const name = form.elements['name'].value.trim();
    const data = {
        name: name,
        category_id: Number(form.elements['category_id'].value) || null,
        supplier_id: Number(form.elements['supplier_id'].value) || null,
        quantity: Number(form.elements['quantity'].value),
        price: Number(form.elements['price'].value),
    };
    const errors = [];
    if (name.length < 3 || name.length > 50) errors.push('The name field must be between 3 and 50 characters.');
    if (!data.category_id) errors.push('The category field is required.');
    if (!Number.isInteger(data.quantity) || data.quantity < 0) errors.push('The quantity field must be at least 0.');
    if (!Number.isFinite(data.price) || data.price < 0) errors.push('The price field must be at least 0.');
    return { data: data, errors: errors };
}

App.page({
    page: 'stock',
    roles: ['admin', 'operator'],
    title: 'Stock',
    render: (container) => {
        const categories = DB.all('categories');
        const suppliers = DB.all('suppliers');
        const products = DB.all('products');
        const nameOf = (table, id) => {
            const row = id ? DB.find(table, id) : null;
            return row ? App.escape(row.name) : '-';
        };

        const rows = products.map((p, index) =>
            '<tr><td>' + (index + 1) + '</td>' +
            '<td>' + (p.image ? App.productImage(p, 'width="100"') : '<span class="text-gray-500 small">No image</span>') + '</td>' +
            '<td>' + App.escape(p.name) + '</td>' +
            '<td>' + nameOf('categories', p.category_id) + '</td>' +
            '<td>' + nameOf('suppliers', p.supplier_id) + '</td>' +
            '<td data-order="' + p.quantity + '">' + p.quantity + (p.quantity <= DB.LOW_STOCK_LIMIT ? ' <span class="badge badge-danger">Low</span>' : '') + '</td>' +
            '<td data-order="' + p.price + '">' + App.rupiah(p.price) + '</td>' +
            '<td class="text-nowrap">' +
            '<button type="button" class="btn btn-warning btn-icon-split js-open-modal" data-modal="#edit-product-modal" data-id="' + p.id + '"' +
            ' data-fill-edit-product-name="' + App.escape(p.name) + '"' +
            ' data-fill-edit-product-category="' + (p.category_id || '') + '"' +
            ' data-fill-edit-product-supplier="' + (p.supplier_id || '') + '"' +
            ' data-fill-edit-product-quantity="' + p.quantity + '"' +
            ' data-fill-edit-product-price="' + p.price + '">' +
            '<span class="icon text-white-50"><i class="fas fa-pen"></i></span><span class="text">Edit</span></button> ' +
            '<button type="button" class="btn btn-danger btn-icon-split js-delete" data-id="' + p.id + '">' +
            '<span class="icon text-white-50"><i class="fas fa-trash"></i></span><span class="text">Delete</span></button>' +
            '</td></tr>'
        ).join('');

        const head = '<tr><th>No.</th><th>Image</th><th>Name</th><th>Category</th><th>Supplier</th><th>Quantity</th><th>Price</th><th>Action</th></tr>';

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4">' +
            '<h1 class="h3 mb-0 text-gray-800">Stock</h1>' +
            '<a href="#" class="btn btn-sm btn-success shadow-sm js-open-modal" data-modal="#add-product-modal"><i class="fas fa-plus"></i> Add Product</a></div>' +
            productForm('add-product', 'Add Product', 'Submit', categories, suppliers, true) +
            productForm('edit-product', 'Edit Product', 'Update', categories, suppliers, false) +
            '<div class="card shadow mb-4"><div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Product Stock</h6></div>' +
            '<div class="card-body"><div class="table-responsive">' +
            (products.length === 0 ? '<strong>There are no data...</strong>'
                : '<table class="table table-bordered" id="dataTable" width="100%" cellspacing="0"><thead>' + head + '</thead><tfoot>' + head + '</tfoot><tbody>' + rows + '</tbody></table>') +
            '</div></div></div>';

        App.dataTable('#dataTable');

        document.getElementById('add-product-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const form = event.target;
            const result = productData(form);
            if (!form.elements['image'].files[0]) result.errors.unshift('The image field is required.');
            if (result.errors.length) {
                App.closeModal('#add-product-modal');
                return App.showErrors(result.errors);
            }
            readImage(form.elements['image'].files[0]).then((image) => {
                result.data.image = image;
                result.data.created_at = new Date().toISOString();
                DB.insert('products', result.data);
                App.back('success', 'Product added successfully');
            }).catch((error) => {
                App.closeModal('#add-product-modal');
                App.showErrors(error);
            });
        });

        document.getElementById('edit-product-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const form = event.target;
            const id = Number(form.dataset.id);
            const result = productData(form);
            if (result.errors.length) {
                App.closeModal('#edit-product-modal');
                return App.showErrors(result.errors);
            }
            // the image is optional on edit, keep the old one when nothing is uploaded
            readImage(form.elements['image'].files[0]).then((image) => {
                if (image) result.data.image = image;
                DB.update('products', id, result.data);
                App.back('success', 'Product updated successfully');
            }).catch((error) => {
                App.closeModal('#edit-product-modal');
                App.showErrors(error);
            });
        });

        container.addEventListener('click', (event) => {
            const button = event.target.closest('.js-delete');
            if (!button || !window.confirm('This action cannot be undone')) return;
            const id = Number(button.dataset.id);
            DB.remove('products', id);
            // carts point to the product, old invoices keep their own copy of the name and price
            DB.all('carts').filter((c) => c.product_id === id).forEach((c) => DB.remove('carts', c.id));
            App.back('success', 'Product deleted successfully');
        });
    },
});
