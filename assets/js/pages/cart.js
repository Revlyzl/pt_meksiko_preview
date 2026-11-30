// shopping cart and checkout, customers only (cartController, transactionController@checkout)

function checkout(user, shippingAddress, notes) {
    if (shippingAddress.length < 5 || shippingAddress.length > 255) {
        return App.showErrors('The shipping address field must be between 5 and 255 characters.');
    }
    if (notes.length > 255) {
        return App.showErrors('The notes field must not be greater than 255 characters.');
    }

    const carts = DB.all('carts').filter((c) => c.user_id === user.id);
    if (carts.length === 0) return App.back('error', 'Your cart is empty');

    // check every product first, nothing is saved if one of them doesn't have enough stock
    for (let i = 0; i < carts.length; i++) {
        const product = DB.find('products', carts[i].product_id);
        if (!product || product.quantity < carts[i].quantity) {
            return App.back('error', 'Not enough stock for "' + (product ? product.name : 'a product') + '", please update your cart');
        }
    }

    // the product name and price are copied, so the invoice stays correct when the product changes later
    const details = carts.map((cart) => {
        const product = DB.find('products', cart.product_id);
        // the stock is taken when the order is made, it's given back if the order is cancelled
        product.quantity -= cart.quantity;
        return {
            product_id: product.id,
            product_name: product.name,
            price: product.price,
            quantity: cart.quantity,
            subtotal: product.price * cart.quantity,
        };
    });

    const now = new Date().toISOString();
    const transaction = DB.insert('transactions', {
        user_id: user.id,
        status: 'pending',
        total: details.reduce((sum, d) => sum + d.subtotal, 0),
        shipping_address: shippingAddress,
        notes: notes || null,
        created_at: now,
        updated_at: now,
        completed_at: null,
        details: details,
    });
    DB.update('transactions', transaction.id, { invoice_number: DB.invoiceNumber(transaction) });
    carts.forEach((cart) => DB.remove('carts', cart.id));

    App.redirect('invoice.html?id=' + transaction.id, 'success', 'Order placed successfully');
}

App.page({
    page: 'cart',
    roles: ['customer'],
    title: 'Cart',
    render: (container, user) => {
        const carts = DB.all('carts')
            .filter((c) => c.user_id === user.id)
            .map((c) => Object.assign({}, c, { product: DB.find('products', c.product_id) }))
            .filter((c) => c.product);
        const totalItems = carts.reduce((sum, c) => sum + c.quantity, 0);
        const total = carts.reduce((sum, c) => sum + c.quantity * c.product.price, 0);

        const rows = carts.map((c) => {
            const category = DB.find('categories', c.product.category_id);
            return '<tr><td><div class="d-flex align-items-center">' +
                (c.product.image ? App.productImage(c.product, 'width="60" class="mr-3 rounded"') : '') +
                '<div><div class="font-weight-bold">' + App.escape(c.product.name) + '</div>' +
                '<small class="text-gray-600">' + (category ? App.escape(category.name) : '-') + ' &middot; stock ' + c.product.quantity + '</small></div></div></td>' +
                '<td>' + App.rupiah(c.product.price) + '</td>' +
                '<td><form class="d-flex js-update-cart" data-id="' + c.id + '">' +
                '<input type="number" name="quantity" value="' + c.quantity + '" min="1" max="' + c.product.quantity + '" class="form-control form-control-sm mr-1" style="width: 80px">' +
                '<button type="submit" class="btn btn-sm btn-outline-primary" title="Update quantity"><i class="fas fa-sync-alt"></i></button></form></td>' +
                '<td>' + App.rupiah(c.quantity * c.product.price) + '</td>' +
                '<td><button type="button" class="btn btn-sm btn-danger js-remove-cart" data-id="' + c.id + '" title="Remove"><i class="fas fa-trash"></i></button></td></tr>';
        }).join('');

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4"><h1 class="h3 mb-0 text-gray-800">Cart</h1>' +
            '<a href="catalog.html" class="d-none d-sm-inline-block btn btn-sm btn-primary shadow-sm"><i class="fas fa-arrow-left fa-sm text-white-50"></i> Continue Shopping</a></div>' +
            '<div class="row"><div class="col-lg-8"><div class="card shadow mb-4">' +
            '<div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Items</h6></div><div class="card-body">' +
            (carts.length === 0
                ? '<div class="text-center py-4"><i class="fas fa-shopping-cart fa-3x text-gray-300 mb-3"></i><p class="mb-0">Your cart is empty.</p></div>'
                : '<div class="table-responsive"><table class="table table-bordered" width="100%" cellspacing="0"><thead><tr>' +
                '<th>Product</th><th>Price</th><th style="width: 170px">Quantity</th><th>Subtotal</th><th></th></tr></thead>' +
                '<tbody>' + rows + '</tbody></table></div>') +
            '</div></div></div>' +
            '<div class="col-lg-4"><div class="card shadow mb-4"><div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Summary</h6></div>' +
            '<div class="card-body">' +
            '<div class="d-flex justify-content-between mb-2"><span>Total items</span><span>' + totalItems + '</span></div>' +
            '<div class="d-flex justify-content-between mb-3 h5 font-weight-bold text-gray-800"><span>Total</span><span>' + App.rupiah(total) + '</span></div>' +
            (carts.length > 0
                ? '<form id="checkout-form"><div class="form-group"><label for="shipping-address" class="small font-weight-bold">Shipping Address</label>' +
                '<textarea id="shipping-address" name="shipping_address" class="form-control" rows="3" required>' + App.escape(user.address || '') + '</textarea></div>' +
                '<div class="form-group"><label for="notes" class="small font-weight-bold">Notes <span class="text-gray-500">(optional)</span></label>' +
                '<input type="text" id="notes" name="notes" class="form-control"></div>' +
                '<button type="submit" class="btn btn-success btn-block"><i class="fas fa-check"></i> Checkout</button></form>'
                : '') +
            '</div></div></div></div>';

        container.addEventListener('submit', (event) => {
            const form = event.target;
            event.preventDefault();

            if (form.id === 'checkout-form') {
                if (!window.confirm('Place this order?')) return;
                return checkout(user, form.elements['shipping_address'].value.trim(), form.elements['notes'].value.trim());
            }

            if (form.classList.contains('js-update-cart')) {
                const cart = DB.find('carts', form.dataset.id);
                const product = DB.find('products', cart.product_id);
                const quantity = parseInt(form.elements['quantity'].value, 10);
                if (!quantity || quantity < 1) return App.showErrors('The quantity field must be at least 1.');
                if (quantity > product.quantity) {
                    return App.back('error', 'Only ' + product.quantity + ' "' + product.name + '" left in stock');
                }
                DB.update('carts', cart.id, { quantity: quantity });
                App.back('success', 'Cart updated');
            }
        });

        container.addEventListener('click', (event) => {
            const button = event.target.closest('.js-remove-cart');
            if (!button) return;
            DB.remove('carts', button.dataset.id);
            App.back('success', 'Product removed from cart');
        });
    },
});
