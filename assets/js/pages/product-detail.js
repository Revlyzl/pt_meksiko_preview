// product detail page (productController@productDetail)

App.page({
    page: 'catalog',
    title: 'Product Detail',
    render: (container, user) => {
        const product = DB.find('products', App.query('id'));
        if (!product) {
            container.innerHTML = '<div class="text-center py-5"><div class="error mx-auto" data-text="404">404</div>' +
                '<p class="lead text-gray-800 mb-4">Product not found</p><a href="catalog.html">&larr; Back to Catalog</a></div>';
            return;
        }

        document.title = product.name;
        const category = DB.find('categories', product.category_id);
        const supplier = product.supplier_id ? DB.find('suppliers', product.supplier_id) : null;
        const disabled = product.quantity < 1 ? ' disabled' : '';

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4">' +
            '<h1 class="h3 mb-0 text-gray-800">Product Detail</h1>' +
            '<a href="catalog.html" class="d-none d-sm-inline-block btn btn-sm btn-primary shadow-sm"><i class="fas fa-arrow-left fa-sm text-white-50"></i> Back to Catalog</a></div>' +
            '<div class="card shadow mb-4"><div class="card-body"><div class="row">' +
            '<div class="col-md-5 mb-3">' +
            (product.image
                ? App.productImage(product, 'class="img-fluid rounded"')
                : '<div class="bg-gray-200 d-flex align-items-center justify-content-center rounded" style="height: 300px"><i class="fas fa-box fa-4x text-gray-400"></i></div>') +
            '</div><div class="col-md-7">' +
            '<small class="text-uppercase text-gray-500 font-weight-bold">' + (category ? App.escape(category.name) : '-') + '</small>' +
            '<h2 class="h4 font-weight-bold text-gray-800">' + App.escape(product.name) + '</h2>' +
            '<div class="h4 text-primary font-weight-bold mb-3">' + App.rupiah(product.price) + '</div>' +
            '<table class="table table-sm table-borderless w-auto"><tr><td class="text-gray-600">Stock</td><td>' +
            (product.quantity > 0 ? product.quantity : '<span class="text-danger">Out of stock</span>') + '</td></tr>' +
            (user.role !== 'customer' ? '<tr><td class="text-gray-600">Supplier</td><td>' + (supplier ? App.escape(supplier.name) : '-') + '</td></tr>' : '') +
            '</table>' +
            (user.role === 'customer'
                ? '<form class="form-inline" id="cart-form">' +
                '<input type="number" name="quantity" value="1" min="1" max="' + Math.max(product.quantity, 1) + '" class="form-control mr-2 mb-2" style="width: 90px"' + disabled + '>' +
                '<button type="submit" class="btn btn-primary mr-2 mb-2"' + disabled + '><i class="fas fa-cart-plus"></i> Add to Cart</button>' +
                '<button type="submit" name="buy_now" value="1" class="btn btn-success mb-2"' + disabled + '><i class="fas fa-dollar-sign"></i> Buy Now</button>' +
                '</form>'
                : '') +
            '</div></div></div></div>';

        const form = document.getElementById('cart-form');
        if (form) {
            form.addEventListener('submit', (event) => {
                event.preventDefault();
                const buyNow = event.submitter && event.submitter.name === 'buy_now';
                App.addToCart(user, product.id, form.elements['quantity'].value, buyNow);
            });
        }
    },
});
