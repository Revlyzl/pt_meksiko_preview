/*
 * Local "database" for the static preview.
 * Everything lives in localStorage, so the data survives a page reload
 * but stays inside the visitor's browser. The first visit builds the seed data,
 * "Reset demo data" in the user menu brings it back to that state.
 */
(function (window) {
    'use strict';

    const DB_KEY = 'mekstech_db_v1';
    const SESSION_KEY = 'mekstech_session';

    const ROLES = ['admin', 'operator', 'customer'];
    const STATUSES = ['pending', 'processing', 'completed', 'cancelled'];
    const STATUS_BADGES = {
        pending: 'warning',
        processing: 'info',
        completed: 'success',
        cancelled: 'secondary',
    };
    const LOW_STOCK_LIMIT = 5;

    // small seeded random so the sample data looks the same for everyone
    function seededRandom(seed) {
        return function () {
            seed |= 0;
            seed = (seed + 0x6d2b79f5) | 0;
            let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
            t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function pad(number, length) {
        return String(number).padStart(length, '0');
    }

    function invoiceNumber(transaction) {
        const d = new Date(transaction.created_at);
        const date = d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
        return 'INV-' + date + '-' + pad(transaction.id, 5);
    }

    // ------------------------------------------------------------------
    // seed data, same idea as DatabaseSeeder + TransactionSeeder in the laravel app

    function buildSeed() {
        const rand = seededRandom(20241214);
        const randInt = (min, max) => Math.floor(rand() * (max - min + 1)) + min;
        const pick = (list) => list[Math.floor(rand() * list.length)];
        const now = new Date();
        const daysAgo = (days) => {
            const d = new Date(now);
            d.setDate(d.getDate() - days);
            return d;
        };

        const users = [
            { id: 1, name: 'Admin Meksiko', email: 'admin@mekstech.com', role: 'admin', phone: '081200000001', address: 'Jl. Gatot Subroto No. 1, Jakarta' },
            { id: 2, name: 'Operator Meksiko', email: 'operator@mekstech.com', role: 'operator', phone: '081200000002', address: 'Jl. Gatot Subroto No. 1, Jakarta' },
            { id: 3, name: 'Customer Meksiko', email: 'customer@mekstech.com', role: 'customer', phone: '081200000003', address: 'Jl. Merdeka No. 10, Bandung' },
            { id: 4, name: 'Budi Santoso', email: 'budi.santoso@example.com', role: 'customer', phone: '081311112222', address: 'Jl. Diponegoro No. 21, Surabaya' },
            { id: 5, name: 'Siti Rahmawati', email: 'siti.rahma@example.com', role: 'customer', phone: '081322223333', address: 'Jl. Malioboro No. 5, Yogyakarta' },
            { id: 6, name: 'Andi Wijaya', email: 'andi.wijaya@example.com', role: 'customer', phone: null, address: 'Jl. Sudirman No. 88, Medan' },
            { id: 7, name: 'Dewi Lestari', email: 'dewi.lestari@example.com', role: 'customer', phone: '081344445555', address: 'Jl. Pahlawan No. 3, Semarang' },
            { id: 8, name: 'Rizky Pratama', email: 'rizky.pratama@example.com', role: 'customer', phone: '081355556666', address: 'Jl. Ahmad Yani No. 17, Makassar' },
        ].map((user, index) => Object.assign(user, {
            password: 'password',
            created_at: daysAgo(200 - index * 6).toISOString(),
        }));

        const categories = [
            'Electronics', 'Furniture', 'Books', 'Clothing', 'Toys',
            'Kitchenware', 'Sports', 'Health & Beauty', 'Automotive', 'Groceries',
        ].map((name, index) => ({
            id: index + 1,
            name: name,
            created_at: daysAgo(190).toISOString(),
            updated_at: daysAgo(190).toISOString(),
        }));

        const suppliers = [
            { name: 'PT Sinar Abadi Elektronik', email: 'sales@sinarabadi.co.id', phone: '021-5550101', address: 'Jl. Mangga Dua Raya No. 12, Jakarta' },
            { name: 'CV Cahaya Pustaka', email: 'order@cahayapustaka.co.id', phone: '022-4207788', address: 'Jl. Braga No. 44, Bandung' },
            { name: 'PT Indo Pangan Sejahtera', email: 'cs@indopangan.co.id', phone: '031-7341122', address: 'Jl. Rungkut Industri No. 9, Surabaya' },
            { name: 'CV Rumah Mebel Jepara', email: 'info@mebeljepara.co.id', phone: '0291-591234', address: 'Jl. Raya Tahunan No. 2, Jepara' },
            { name: 'PT Mitra Sandang Nusantara', email: 'sales@mitrasandang.co.id', phone: '021-8890456', address: 'Jl. Industri Selatan No. 7, Bekasi' },
        ].map((supplier, index) => Object.assign(supplier, {
            id: index + 1,
            created_at: daysAgo(185).toISOString(),
        }));

        // [name, category id, supplier id, quantity, price, image]
        const productRows = [
            ['12 Rules For Life', 3, 2, 34, 98000, 'assets/img/products/12-rules-for-life.jpg'],
            ['Deep Work', 3, 2, 21, 89000, 'assets/img/products/deep-work.jpg'],
            ['Blade Runner', 3, 2, 4, 75000, 'assets/img/products/blade-runner.jpg'],
            ['Indomie Goreng', 10, 3, 240, 3500, 'assets/img/products/indomie-goreng.jpg'],
            ['Sunlight Jeruk', 6, 3, 58, 15500, 'assets/img/products/sunlight-jeruk.jpg'],
            ['Wireless Mouse', 1, 1, 27, 85000, null],
            ['USB-C Charger 20W', 1, 1, 3, 99000, null],
            ['Bluetooth Speaker Mini', 1, 1, 12, 95000, null],
            ['Study Desk Oak', 2, 4, 6, 100000, null],
            ['Plastic Chair', 2, 4, 0, 45000, null],
            ['Cotton T-Shirt', 4, 5, 64, 59000, null],
            ['Denim Jacket', 4, 5, 9, 99000, null],
            ['Rubik Cube 3x3', 5, null, 18, 35000, null],
            ['Building Blocks Set', 5, null, 2, 89000, null],
            ['Non-Stick Frying Pan', 6, null, 15, 79000, null],
            ['Ceramic Mug Set', 6, null, 22, 49000, null],
            ['Badminton Racket', 7, null, 11, 92000, null],
            ['Yoga Mat', 7, null, 5, 69000, null],
            ['Facial Wash 100ml', 8, null, 46, 28000, null],
            ['Car Wax Polish', 9, null, 13, 55000, null],
        ];
        const products = productRows.map((row, index) => ({
            id: index + 1,
            name: row[0],
            category_id: row[1],
            supplier_id: row[2],
            quantity: row[3],
            price: row[4],
            image: row[5],
            created_at: daysAgo(180 - index * 4).toISOString(),
        }));

        // sample orders spread over the last 6 months
        const customers = users.filter((user) => user.role === 'customer');
        const stocked = products.filter((product) => product.quantity > 0);
        const rows = [];
        for (let i = 0; i < 30; i++) {
            // the first few orders are from this week so there is always something to handle
            const createdAt = daysAgo(i < 6 ? randInt(0, 6) : randInt(0, 170));
            createdAt.setHours(randInt(8, 20), randInt(0, 59), 0, 0);
            if (createdAt > now) createdAt.setTime(now.getTime() - 3600 * 1000);
            const isOld = createdAt < daysAgo(7);
            let status = isOld
                ? pick(['completed', 'completed', 'completed', 'cancelled'])
                : pick(['pending', 'processing', 'completed']);
            if (i < 2) status = 'pending';
            if (i === 2) status = 'processing';
            const customer = pick(customers);

            let completedAt = null;
            if (status === 'completed') {
                completedAt = new Date(createdAt);
                completedAt.setDate(completedAt.getDate() + randInt(1, 3));
                if (completedAt > now) completedAt = new Date(now);
            }

            const chosen = stocked.slice().sort(() => rand() - 0.5).slice(0, randInt(1, 3));
            const details = chosen.map((product) => {
                const quantity = randInt(1, 3);
                return {
                    product_id: product.id,
                    product_name: product.name,
                    price: product.price,
                    quantity: quantity,
                    subtotal: product.price * quantity,
                };
            });

            rows.push({
                user_id: customer.id,
                status: status,
                total: details.reduce((sum, detail) => sum + detail.subtotal, 0),
                shipping_address: customer.address,
                notes: null,
                created_at: createdAt.toISOString(),
                updated_at: (completedAt || createdAt).toISOString(),
                completed_at: completedAt ? completedAt.toISOString() : null,
                details: details,
            });
        }
        // ids follow the order date, like they would in a real database
        rows.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        const transactions = rows.map((row, index) => {
            row.id = index + 1;
            row.invoice_number = invoiceNumber(row);
            return row;
        });

        return {
            users: users,
            categories: categories,
            suppliers: suppliers,
            products: products,
            carts: [
                { id: 1, user_id: 3, product_id: 2, quantity: 1 },
            ],
            transactions: transactions,
            seq: {
                users: users.length,
                categories: categories.length,
                suppliers: suppliers.length,
                products: products.length,
                carts: 1,
                transactions: transactions.length,
            },
        };
    }

    // ------------------------------------------------------------------
    // storage helpers

    let cache = null;

    function load() {
        if (cache) return cache;
        try {
            const raw = window.localStorage.getItem(DB_KEY);
            if (raw) cache = JSON.parse(raw);
        } catch (e) {
            cache = null;
        }
        if (!cache || !cache.seq) {
            cache = buildSeed();
            save();
        }
        return cache;
    }

    function save() {
        try {
            window.localStorage.setItem(DB_KEY, JSON.stringify(cache));
        } catch (e) {
            // storage full or blocked, keep working with the in-memory copy
            console.warn('Could not save demo data', e);
        }
    }

    function reset() {
        cache = buildSeed();
        save();
    }

    function all(table) {
        return load()[table];
    }

    function find(table, id) {
        id = Number(id);
        return all(table).find((row) => row.id === id) || null;
    }

    function insert(table, data) {
        const db = load();
        db.seq[table] = (db.seq[table] || 0) + 1;
        const row = Object.assign({ id: db.seq[table] }, data);
        db[table].push(row);
        save();
        return row;
    }

    function update(table, id, data) {
        const row = find(table, id);
        if (!row) return null;
        Object.assign(row, data);
        save();
        return row;
    }

    function remove(table, id) {
        const db = load();
        id = Number(id);
        db[table] = db[table].filter((row) => row.id !== id);
        save();
    }

    // ------------------------------------------------------------------
    // session

    function currentUser() {
        let id = null;
        try {
            id = window.localStorage.getItem(SESSION_KEY);
        } catch (e) {
            id = null;
        }
        return id ? find('users', id) : null;
    }

    function login(email, password) {
        email = String(email || '').trim().toLowerCase();
        const user = all('users').find((row) => row.email === email && row.password === password);
        if (!user) return null;
        try {
            window.localStorage.setItem(SESSION_KEY, String(user.id));
        } catch (e) { /* ignore */ }
        return user;
    }

    function logout() {
        try {
            window.localStorage.removeItem(SESSION_KEY);
        } catch (e) { /* ignore */ }
    }

    window.DB = {
        ROLES: ROLES,
        STATUSES: STATUSES,
        STATUS_BADGES: STATUS_BADGES,
        LOW_STOCK_LIMIT: LOW_STOCK_LIMIT,
        load: load,
        save: save,
        reset: reset,
        all: all,
        find: find,
        insert: insert,
        update: update,
        remove: remove,
        invoiceNumber: invoiceNumber,
        currentUser: currentUser,
        login: login,
        logout: logout,
    };
})(window);
