/*
 * Shared code for every page: formatting helpers, flash messages,
 * the sidebar/topbar layout, the role guard and the modal helper.
 */
(function (window, document) {
    'use strict';

    const FLASH_KEY = 'mekstech_flash';
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    // ------------------------------------------------------------------
    // formatting

    function escape(value) {
        return String(value === null || value === undefined ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function numberFormat(value) {
        return Math.round(Number(value) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    }

    function rupiah(value) {
        return 'Rp. ' + numberFormat(value);
    }

    function pad(n) {
        return String(n).padStart(2, '0');
    }

    function toDate(value) {
        return value instanceof Date ? value : new Date(value);
    }

    // d M Y
    function formatDate(value) {
        if (!value) return '';
        const d = toDate(value);
        return pad(d.getDate()) + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
    }

    // d M Y H:i
    function formatDateTime(value) {
        if (!value) return '';
        const d = toDate(value);
        return formatDate(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    }

    // Y-m-d H:i:s, like the raw timestamps laravel prints
    function formatTimestamp(value) {
        if (!value) return '';
        const d = toDate(value);
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
            pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
    }

    // Y-m-d for <input type="date">
    function isoDate(value) {
        const d = toDate(value);
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }

    function diffForHumans(value) {
        const seconds = Math.round((Date.now() - toDate(value).getTime()) / 1000);
        const units = [
            ['year', 31536000], ['month', 2592000], ['week', 604800],
            ['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1],
        ];
        for (let i = 0; i < units.length; i++) {
            const amount = Math.floor(Math.abs(seconds) / units[i][1]);
            if (amount >= 1) {
                const label = amount + ' ' + units[i][0] + (amount > 1 ? 's' : '');
                return seconds >= 0 ? label + ' ago' : label + ' from now';
            }
        }
        return 'just now';
    }

    // "books" -> "Books", same as ucwords(strtolower()) in php
    function titleCase(value) {
        return String(value || '').trim().toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
    }

    function query(name) {
        return new URLSearchParams(window.location.search).get(name);
    }

    function badge(status) {
        return '<span class="badge badge-' + (DB.STATUS_BADGES[status] || 'secondary') + ' text-capitalize">' + escape(status) + '</span>';
    }

    function productImage(product, attrs) {
        if (product && product.image) {
            return '<img src="' + escape(product.image) + '" alt="' + escape(product.name) + '" ' + (attrs || '') + '>';
        }
        return '';
    }

    function isValidEmail(value) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || ''));
    }

    // ------------------------------------------------------------------
    // flash messages, kept for one page load like session()->flash()

    function flash(type, message) {
        try {
            window.sessionStorage.setItem(FLASH_KEY, JSON.stringify({ type: type, message: message }));
        } catch (e) { /* ignore */ }
    }

    function takeFlash() {
        try {
            const raw = window.sessionStorage.getItem(FLASH_KEY);
            window.sessionStorage.removeItem(FLASH_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function alertHtml(type, content) {
        return '<div class="alert alert-' + type + ' alert-dismissible fade show" role="alert">' + content +
            '<button type="button" class="close" data-dismiss="alert" aria-label="Close"><span aria-hidden="true">&times;</span></button></div>';
    }

    // show an alert at the top of the page without reloading (validation errors)
    function showErrors(errors) {
        const box = document.getElementById('alerts');
        if (!box) return;
        const list = Array.isArray(errors) ? errors : [errors];
        box.innerHTML = alertHtml('danger', '<ul class="mb-0 pl-3">' + list.map((e) => '<li>' + escape(e) + '</li>').join('') + '</ul>');
        window.scrollTo(0, 0);
    }

    // like return redirect(...)->with('success', ...)
    function redirect(url, type, message) {
        if (message) flash(type, message);
        window.location.href = url || window.location.href;
    }

    function back(type, message) {
        if (message) flash(type, message);
        window.location.reload();
    }

    // ------------------------------------------------------------------
    // layout

    function navItem(page, current, href, icon, label) {
        return '<li class="nav-item ' + (page === current ? 'active' : '') + '">' +
            '<a class="nav-link" href="' + href + '"><i class="fas fa-fw ' + icon + '"></i><span>' + label + '</span></a></li>';
    }

    function sidebar(user, page) {
        let html = '<ul class="navbar-nav bg-gradient-primary sidebar sidebar-dark accordion" id="accordionSidebar">' +
            '<a class="sidebar-brand d-flex align-items-center justify-content-center" href="dashboard.html">' +
            '<div class="sidebar-brand-icon rotate-n-15"><i class="fas fa-solid fa-box"></i></div>' +
            '<div class="sidebar-brand-text mx-3">Mekstech<sup>2</sup></div></a>' +
            '<hr class="sidebar-divider my-0">' +
            navItem('dashboard', page, 'dashboard.html', 'fa-tachometer-alt', 'Dashboard');

        if (user.role !== 'customer') {
            const productActive = page === 'stock' || page === 'catalog';
            html += '<hr class="sidebar-divider"><div class="sidebar-heading">Management</div>';
            if (user.role === 'admin') {
                html += navItem('user', page, 'user.html', 'fa-user', 'User');
            }
            html += navItem('category', page, 'category.html', 'fa-tags', 'Category') +
                '<li class="nav-item ' + (productActive ? 'active' : '') + '">' +
                '<a class="nav-link ' + (productActive ? '' : 'collapsed') + '" href="#" data-toggle="collapse" data-target="#collapseProduct" aria-expanded="' + productActive + '" aria-controls="collapseProduct">' +
                '<i class="fas fa-fw fa-cubes"></i><span>Product</span></a>' +
                '<div id="collapseProduct" class="collapse ' + (productActive ? 'show' : '') + '" data-parent="#accordionSidebar">' +
                '<div class="bg-white py-2 collapse-inner rounded"><h6 class="collapse-header">Product Utilities:</h6>' +
                '<a class="collapse-item ' + (page === 'catalog' ? 'active' : '') + '" href="catalog.html">Catalog</a>' +
                '<a class="collapse-item ' + (page === 'stock' ? 'active' : '') + '" href="stock.html">Stock</a>' +
                '</div></div></li>' +
                navItem('customer', page, 'customer.html', 'fa-users', 'Customer') +
                navItem('supplier', page, 'supplier.html', 'fa-truck', 'Supplier') +
                navItem('outgoing', page, 'outgoing.html', 'fa-dolly', 'Outgoing Product') +
                '<hr class="sidebar-divider"><div class="sidebar-heading">Transaction</div>' +
                navItem('transaction', page, 'transaction.html', 'fa-receipt', 'Transaction') +
                navItem('report', page, 'report.html', 'fa-chart-line', 'Transaction Report');
        } else {
            html += '<hr class="sidebar-divider"><div class="sidebar-heading">Shop</div>' +
                navItem('catalog', page, 'catalog.html', 'fa-store', 'Catalog') +
                navItem('cart', page, 'cart.html', 'fa-shopping-cart', 'Cart') +
                navItem('my-orders', page, 'my-orders.html', 'fa-file-invoice', 'My Orders');
        }

        html += '<hr class="sidebar-divider d-none d-md-block">' +
            '<div class="text-center d-none d-md-inline"><button class="rounded-circle border-0" id="sidebarToggle"></button></div></ul>';
        return html;
    }

    function cartCount(user) {
        return DB.all('carts').filter((cart) => cart.user_id === user.id).reduce((sum, cart) => sum + cart.quantity, 0);
    }

    function topbar(user) {
        let cart = '';
        if (user.role === 'customer') {
            const count = cartCount(user);
            cart = '<li class="nav-item no-arrow mx-1"><a class="nav-link" href="cart.html" title="Cart">' +
                '<i class="fas fa-shopping-cart fa-fw"></i>' +
                (count > 0 ? '<span class="badge badge-danger badge-counter">' + (count > 99 ? '99+' : count) + '</span>' : '') +
                '</a></li>';
        }

        return '<nav class="navbar navbar-expand navbar-light bg-white topbar mb-4 static-top shadow">' +
            '<button id="sidebarToggleTop" class="btn btn-link d-md-none rounded-circle mr-3"><i class="fa fa-bars"></i></button>' +
            '<span class="badge badge-warning demo-badge d-none d-sm-inline-block" title="Static preview, data is stored in this browser only">' +
            '<i class="fas fa-flask"></i> Demo preview</span>' +
            '<ul class="navbar-nav ml-auto">' + cart +
            '<div class="topbar-divider d-none d-sm-block"></div>' +
            '<li class="nav-item dropdown no-arrow">' +
            '<a class="nav-link dropdown-toggle" href="#" id="userDropdown" role="button" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">' +
            '<span class="mr-2 d-none d-lg-inline text-gray-600 small">' + escape(user.name) +
            ' <span class="badge badge-secondary text-capitalize">' + escape(user.role) + '</span></span>' +
            '<img class="img-profile rounded-circle" src="assets/img/undraw_profile.svg" alt="">' +
            '</a>' +
            '<div class="dropdown-menu dropdown-menu-right shadow animated--grow-in" aria-labelledby="userDropdown">' +
            '<a class="dropdown-item" href="profile.html"><i class="fas fa-user fa-sm fa-fw mr-2 text-gray-400"></i> Profile</a>' +
            '<a class="dropdown-item" href="#" id="reset-demo"><i class="fas fa-undo fa-sm fa-fw mr-2 text-gray-400"></i> Reset demo data</a>' +
            '<div class="dropdown-divider"></div>' +
            '<a class="dropdown-item" href="#" id="logout"><i class="fas fa-sign-out-alt fa-sm fa-fw mr-2 text-gray-400"></i> Logout</a>' +
            '</div></li></ul></nav>';
    }

    function footer() {
        return '<footer class="sticky-footer bg-white"><div class="container my-auto"><div class="copyright text-center my-auto">' +
            '<span>Copyright &copy; MeksTech - PT Meksiko ' + new Date().getFullYear() + '</span></div></div></footer>';
    }

    /*
     * Boot a page that needs a logged in user.
     * options.page  : key used to highlight the sidebar menu
     * options.roles : roles that can open the page (empty = every role)
     * options.title : document title
     * options.render(container, user) : builds the page content
     */
    function page(options) {
        const user = DB.currentUser();
        if (!user) {
            window.location.replace('login.html');
            return;
        }
        if (options.roles && options.roles.indexOf(user.role) === -1) {
            // same as the 403 from RoleMiddleware, but friendlier for a demo
            flash('error', 'Your role (' + user.role + ') cannot open that page.');
            window.location.replace('dashboard.html');
            return;
        }

        document.title = options.title || 'MeksTech';

        const wrapper = document.getElementById('wrapper');
        wrapper.innerHTML = sidebar(user, options.page) +
            '<div id="content-wrapper" class="d-flex flex-column"><div id="content">' + topbar(user) +
            '<div class="container-fluid"><div id="alerts"></div><div id="page"></div></div>' +
            '</div>' + footer() + '</div>';

        const message = takeFlash();
        if (message) {
            document.getElementById('alerts').innerHTML =
                alertHtml(message.type === 'error' ? 'danger' : message.type, escape(message.message));
        }

        document.getElementById('logout').addEventListener('click', (event) => {
            event.preventDefault();
            DB.logout();
            window.location.href = 'login.html';
        });
        document.getElementById('reset-demo').addEventListener('click', (event) => {
            event.preventDefault();
            if (!window.confirm('Reset every change made in this demo?')) return;
            DB.reset();
            if (!DB.find('users', user.id)) DB.logout();
            redirect('dashboard.html', 'success', 'Demo data has been reset');
        });

        options.render(document.getElementById('page'), user);
    }

    // guest only pages (login, register) skip straight to the dashboard
    function guest() {
        if (DB.currentUser()) {
            window.location.replace('dashboard.html');
            return false;
        }
        return true;
    }

    // ------------------------------------------------------------------
    // modal helper for the .custom-modal popups (same behaviour as the laravel app)
    // - any element with class "js-open-modal" and data-modal="#modal-id" opens that modal
    // - data-id on the trigger is copied to the form as data-id
    // - data-fill-<input-id>="value" on the trigger fills the input with that id
    // - elements with class "js-close-modal" close the modal they are in

    function toKebab(str) {
        return str.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
    }

    function openModal(selector) {
        const modal = document.querySelector(selector);
        if (modal) modal.style.display = 'flex';
        return modal;
    }

    function closeModal(modal) {
        if (typeof modal === 'string') modal = document.querySelector(modal);
        if (modal) modal.style.display = 'none';
    }

    document.addEventListener('click', (event) => {
        const trigger = event.target.closest('.js-open-modal');
        if (trigger) {
            event.preventDefault();
            const modal = document.querySelector(trigger.dataset.modal);
            if (!modal) return;
            const form = modal.querySelector('form');
            if (form) {
                if (trigger.dataset.id) {
                    form.dataset.id = trigger.dataset.id;
                } else {
                    form.reset();
                    delete form.dataset.id;
                }
            }
            Object.keys(trigger.dataset).forEach((key) => {
                if (key.indexOf('fill') !== 0) return;
                const input = document.getElementById(toKebab(key.slice(4)).replace(/^-/, ''));
                if (input) input.value = trigger.dataset[key];
            });
            modal.style.display = 'flex';
            return;
        }

        if (event.target.closest('.js-close-modal')) {
            closeModal(event.target.closest('.custom-modal'));
            return;
        }

        // close the modal when clicking on the dark backdrop
        if (event.target.classList && event.target.classList.contains('custom-modal')) {
            closeModal(event.target);
        }
    });

    // ------------------------------------------------------------------
    // cart (cartController@addToCart), used by the catalog and the product detail page
    // one cart row per user per product, adding again just adds the quantity

    function addToCart(user, productId, quantity, buyNow) {
        const product = DB.find('products', productId);
        if (!product) return back('error', 'Product not found');
        quantity = Math.max(1, parseInt(quantity, 10) || 1);

        const cart = DB.all('carts').find((c) => c.user_id === user.id && c.product_id === product.id);
        const newQuantity = (cart ? cart.quantity : 0) + quantity;
        // don't let the customer put more in the cart than what is in stock
        if (newQuantity > product.quantity) {
            return back('error', 'Only ' + product.quantity + ' "' + product.name + '" left in stock');
        }

        if (cart) {
            DB.update('carts', cart.id, { quantity: newQuantity });
        } else {
            DB.insert('carts', { user_id: user.id, product_id: product.id, quantity: newQuantity });
        }

        // "buy now" adds the product and goes straight to the cart
        if (buyNow) return redirect('cart.html');
        back('success', '"' + product.name + '" added to cart');
    }

    // give the stock back and mark the order as cancelled (transactionController@cancelAndRestock)
    function cancelOrder(transaction) {
        transaction.details.forEach((detail) => {
            const product = detail.product_id ? DB.find('products', detail.product_id) : null;
            if (product) product.quantity += detail.quantity;
        });
        DB.update('transactions', transaction.id, { status: 'cancelled', updated_at: new Date().toISOString() });
    }

    // ------------------------------------------------------------------
    // plugins

    function dataTable(selector, options) {
        if (window.jQuery && jQuery.fn.DataTable && document.querySelector(selector)) {
            jQuery(selector).DataTable(options || {});
        }
    }

    function chartDefaults() {
        if (!window.Chart) return;
        Chart.defaults.global.defaultFontFamily = 'Nunito, -apple-system, system-ui, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
        Chart.defaults.global.defaultFontColor = '#858796';
    }

    // area/line chart in the sb admin style, used on the dashboard and the report
    function lineChart(canvas, labels, data, label, extraX) {
        chartDefaults();
        return new Chart(canvas, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: label,
                    data: data,
                    lineTension: 0.3,
                    backgroundColor: 'rgba(78, 115, 223, 0.05)',
                    borderColor: 'rgba(78, 115, 223, 1)',
                    pointRadius: 3,
                    pointBackgroundColor: 'rgba(78, 115, 223, 1)',
                    pointBorderColor: 'rgba(78, 115, 223, 1)',
                }],
            },
            options: {
                maintainAspectRatio: false,
                legend: { display: false },
                scales: {
                    xAxes: [Object.assign({ gridLines: { display: false, drawBorder: false } }, extraX || {})],
                    yAxes: [{ ticks: { beginAtZero: true, callback: (value) => rupiah(value) } }],
                },
                tooltips: {
                    callbacks: { label: (item) => rupiah(item.yLabel) },
                },
            },
        });
    }

    window.App = {
        escape: escape,
        numberFormat: numberFormat,
        rupiah: rupiah,
        formatDate: formatDate,
        formatDateTime: formatDateTime,
        formatTimestamp: formatTimestamp,
        isoDate: isoDate,
        diffForHumans: diffForHumans,
        titleCase: titleCase,
        query: query,
        badge: badge,
        productImage: productImage,
        isValidEmail: isValidEmail,
        flash: flash,
        takeFlash: takeFlash,
        showErrors: showErrors,
        redirect: redirect,
        back: back,
        page: page,
        guest: guest,
        cartCount: cartCount,
        addToCart: addToCart,
        cancelOrder: cancelOrder,
        openModal: openModal,
        closeModal: closeModal,
        dataTable: dataTable,
        chartDefaults: chartDefaults,
        lineChart: lineChart,
    };
})(window, document);
