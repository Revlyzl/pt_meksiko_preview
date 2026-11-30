// login and register pages (authController in the laravel app)

// formats the name and email while typing (port of customConfandVal.js)
function realTimeVal(form) {
    form.addEventListener('input', (event) => {
        const input = event.target;
        if (input.id === 'userInputName') {
            input.value = input.value.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
        }
        if (input.id === 'exampleInputEmail') {
            const parts = input.value.split('@');
            parts[0] = parts[0].toLowerCase();
            input.value = parts.join('@');
        }
    });
}

function setFieldErrors(form, errors) {
    form.querySelectorAll('[data-error]').forEach((box) => {
        const message = errors[box.dataset.error];
        box.textContent = message || '';
        box.classList.toggle('d-none', !message);
    });
}

function initLogin() {
    if (!App.guest()) return;

    const form = document.getElementById('login-form');
    realTimeVal(form);

    const message = App.takeFlash();
    if (message) {
        document.getElementById('alerts').innerHTML =
            '<div class="alert alert-' + (message.type === 'error' ? 'danger' : message.type) + '">' + App.escape(message.message) + '</div>';
    }

    // demo shortcut buttons fill in the form
    document.querySelectorAll('.demo-accounts [data-email]').forEach((button) => {
        button.addEventListener('click', () => {
            form.email.value = button.dataset.email;
            form.password.value = 'password';
            form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit', { cancelable: true }));
        });
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const errors = {};
        const email = form.email.value.trim().toLowerCase();
        const password = form.password.value;

        if (!email) errors.email = 'The email field is required.';
        else if (!App.isValidEmail(email)) errors.email = 'The email field must be a valid email address.';
        if (!password) errors.password = 'The password field is required.';

        if (!errors.email && !errors.password && !DB.login(email, password)) {
            errors.email = 'The provided credentials do not match our records.';
        }

        setFieldErrors(form, errors);
        if (Object.keys(errors).length === 0) {
            window.location.href = 'dashboard.html';
        }
    });
}

function initRegister() {
    if (!App.guest()) return;

    const form = document.getElementById('register-form');
    realTimeVal(form);

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const errors = {};
        const name = App.titleCase(form.elements['name'].value);
        const email = form.email.value.trim().toLowerCase();
        const phone = form.phone.value.trim();
        const address = form.address.value.trim();
        const password = form.password.value;
        const confirmation = form.password_confirmation.value;

        if (!name) errors.name = 'The name field is required.';
        else if (name.length < 3 || name.length > 40) errors.name = 'The name field must be between 3 and 40 characters.';

        if (!email) errors.email = 'The email field is required.';
        else if (!App.isValidEmail(email)) errors.email = 'The email field must be a valid email address.';
        else if (DB.all('users').some((user) => user.email === email)) errors.email = 'The email has already been taken.';

        if (phone.length > 20) errors.phone = 'The phone field must not be greater than 20 characters.';
        if (address.length > 255) errors.address = 'The address field must not be greater than 255 characters.';

        if (!password) errors.password = 'The password field is required.';
        else if (password.length < 6 || password.length > 12) errors.password = 'The password field must be between 6 and 12 characters.';
        else if (password !== confirmation) errors.password = 'The password field confirmation does not match.';

        setFieldErrors(form, errors);
        if (Object.keys(errors).length > 0) return;

        // everyone who registers is a customer, staff accounts are made by an admin
        DB.insert('users', {
            name: name,
            email: email,
            phone: phone || null,
            address: address || null,
            password: password,
            role: 'customer',
            created_at: new Date().toISOString(),
        });

        App.redirect('login.html', 'success', 'Registration successful, please login');
    });
}
