// product catalog, every role can see it, only customers can buy (productController@catalogList)

function noImage(height, size) {
    return '<div class="bg-gray-200 d-flex align-items-center justify-content-center" style="height: ' + height + 'px">' +
        '<i class="fas fa-box ' + size + ' text-gray-400"></i></div>';
}

// handles the "add to cart" / "buy now" buttons of every product form on the page
function bindCartForms(container, user) {
    container.addEventListener('submit', (event) => {
        const form = event.target.closest('.js-cart-form');
        if (!form) return;
        event.preventDefault();
        const buyNow = event.submitter && event.submitter.name === 'buy_now';
        App.addToCart(user, form.dataset.product, form.elements['quantity'].value, buyNow);
    });
}

App.page({
    page: 'catalog',
    title: 'Catalog',
    render: (container, user) => {
        const search = (App.query('search') || '').trim();
        const categoryId = Number(App.query('category')) || null;
        const categories = DB.all('categories');
        const isCustomer = user.role === 'customer';

        const products = DB.all('products')
            .filter((p) => !search || p.name.toLowerCase().indexOf(search.toLowerCase()) !== -1)
            .filter((p) => !categoryId || p.category_id === categoryId)
            .sort((a, b) => a.name.localeCompare(b.name));

        const cards = products.map((p) => {
            const category = DB.find('categories', p.category_id);
            const disabled = p.quantity < 1 ? ' disabled' : '';
            return '<div class="col-xl-3 col-lg-4 col-md-6 mb-4"><div class="card shadow h-100">' +
                '<a href="product-detail.html?id=' + p.id + '">' +
                (p.image ? App.productImage(p, 'class="card-img-top img-cover" style="height: 180px"') : noImage(180, 'fa-3x')) + '</a>' +
                '<div class="card-body d-flex flex-column">' +
                '<small class="text-uppercase text-gray-500 font-weight-bold">' + (category ? App.escape(category.name) : '-') + '</small>' +
                '<a href="product-detail.html?id=' + p.id + '" class="h6 font-weight-bold text-gray-800 mb-1">' + App.escape(p.name) + '</a>' +
                '<div class="text-primary font-weight-bold mb-1">' + App.rupiah(p.price) + '</div>' +
                '<small class="mb-3 ' + (p.quantity > 0 ? 'text-gray-600' : 'text-danger') + '">' + (p.quantity > 0 ? 'Stock: ' + p.quantity : 'Out of stock') + '</small>' +
                (isCustomer
                    ? '<form class="mt-auto js-cart-form" data-product="' + p.id + '">' +
                    '<div class="input-group input-group-sm mb-2">' +
                    '<input type="number" name="quantity" value="1" min="1" max="' + Math.max(p.quantity, 1) + '" class="form-control"' + disabled + '>' +
                    '<div class="input-group-append"><button type="submit" class="btn btn-primary"' + disabled + '><i class="fas fa-cart-plus"></i> Add to Cart</button></div></div>' +
                    '<button type="submit" name="buy_now" value="1" class="btn btn-success btn-sm btn-block"' + disabled + '><i class="fas fa-dollar-sign"></i> Buy Now</button>' +
                    '</form>'
                    : '') +
                '</div></div></div>';
        }).join('');

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4"><h1 class="h3 mb-0 text-gray-800">Catalog</h1></div>' +
            '<form method="get" action="catalog.html" class="form-row mb-4">' +
            '<div class="col-md-5 mb-2"><input type="text" name="search" value="' + App.escape(search) + '" class="form-control" placeholder="Search product..."></div>' +
            '<div class="col-md-4 mb-2"><select name="category" class="form-control"><option value="">All categories</option>' +
            categories.map((c) => '<option value="' + c.id + '"' + (c.id === categoryId ? ' selected' : '') + '>' + App.escape(c.name) + '</option>').join('') +
            '</select></div>' +
            '<div class="col-md-3 mb-2"><button type="submit" class="btn btn-primary"><i class="fas fa-search fa-sm"></i> Filter</button> ' +
            '<a href="catalog.html" class="btn btn-light">Reset</a></div></form>' +
            (products.length === 0
                ? '<div class="card shadow mb-4"><div class="card-body text-center py-5"><strong>There are no products...</strong></div></div>'
                : '<div class="row">' + cards + '</div>');

        bindCartForms(container, user);
    },
});
