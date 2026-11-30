// user account management, admin only (userController)

const ROLE_BADGES = { admin: 'danger', operator: 'info', customer: 'secondary' };

function userForm(prefix, title, button, isEdit) {
    const field = (label, input) => '<div class="custom-form-group"><label class="custom-label">' + label + '</label>' + input + '</div>';
    return '<div class="custom-modal" id="' + prefix + '-modal"><div class="custom-modal-content">' +
        '<div class="custom-modal-header"><h6 class="custom-modal-title">' + title + '</h6>' +
        '<button type="button" class="custom-close-button js-close-modal">&times;</button></div>' +
        '<div class="custom-modal-body"><form class="custom-form" id="' + prefix + '-form">' +
        field('Name:', '<input type="text" id="' + prefix + '-name" name="name" class="custom-input-field" required>') +
        field('Email:', '<input type="email" id="' + prefix + '-email" name="email" class="custom-input-field" required>') +
        field('Role:', '<select id="' + prefix + '-role" name="role" class="select-field text-capitalize" required>' +
            DB.ROLES.map((role) => '<option value="' + role + '">' + role + '</option>').join('') + '</select>') +
        field('Phone:', '<input type="text" id="' + prefix + '-phone" name="phone" class="custom-input-field">') +
        field('Address:', '<input type="text" id="' + prefix + '-address" name="address" class="custom-input-field">') +
        field(isEdit ? 'New Password <small>(leave empty to keep the current one)</small>:' : 'Password:',
            '<input type="password" id="' + prefix + '-password" name="password" class="custom-input-field" minlength="6" maxlength="12"' + (isEdit ? '' : ' required') + '>') +
        '<button type="submit" class="submit-button">' + button + '</button></form></div></div></div>';
}

function userData(form, ignoreId) {
    const value = (name) => form.elements[name].value.trim();
    const data = {
        name: App.titleCase(value('name')),
        email: value('email').toLowerCase(),
        role: value('role'),
        phone: value('phone') || null,
        address: value('address') || null,
    };
    const password = form.elements['password'].value;
    const errors = [];
    if (data.name.length < 3 || data.name.length > 40) errors.push('The name field must be between 3 and 40 characters.');
    if (!App.isValidEmail(data.email)) errors.push('The email field must be a valid email address.');
    else if (DB.all('users').some((u) => u.email === data.email && u.id !== ignoreId)) errors.push('The email has already been taken.');
    if (DB.ROLES.indexOf(data.role) === -1) errors.push('The selected role is invalid.');
    if (data.phone && data.phone.length > 20) errors.push('The phone field must not be greater than 20 characters.');
    if (password) {
        if (password.length < 6 || password.length > 12) errors.push('The password field must be between 6 and 12 characters.');
        else data.password = password;
    } else if (!ignoreId) {
        errors.push('The password field is required.');
    }
    return { data: data, errors: errors };
}

App.page({
    page: 'user',
    roles: ['admin'],
    title: 'User',
    render: (container, me) => {
        const selected = DB.ROLES.indexOf(App.query('role')) !== -1 ? App.query('role') : null;
        const users = DB.all('users').filter((u) => !selected || u.role === selected);

        const filters = '<a href="user.html" class="btn btn-sm mb-1 ' + (selected ? 'btn-outline-primary' : 'btn-primary') + '">All</a> ' +
            DB.ROLES.map((role) => '<a href="user.html?role=' + role + '" class="btn btn-sm mb-1 text-capitalize ' + (selected === role ? 'btn-primary' : 'btn-outline-primary') + '">' + role + '</a>').join(' ');

        const rows = users.map((u, index) =>
            '<tr><td>' + (index + 1) + '</td><td>' + App.escape(u.name) + '</td><td>' + App.escape(u.email) + '</td>' +
            '<td><span class="badge badge-' + (ROLE_BADGES[u.role] || 'secondary') + ' text-capitalize">' + App.escape(u.role) + '</span></td>' +
            '<td>' + (u.phone ? App.escape(u.phone) : '-') + '</td>' +
            '<td data-order="' + new Date(u.created_at).getTime() + '">' + App.formatDate(u.created_at) + '</td>' +
            '<td class="text-nowrap">' +
            '<button type="button" class="btn btn-warning btn-icon-split js-open-modal" data-modal="#edit-user-modal" data-id="' + u.id + '"' +
            ' data-fill-edit-user-name="' + App.escape(u.name) + '"' +
            ' data-fill-edit-user-email="' + App.escape(u.email) + '"' +
            ' data-fill-edit-user-role="' + App.escape(u.role) + '"' +
            ' data-fill-edit-user-phone="' + App.escape(u.phone) + '"' +
            ' data-fill-edit-user-address="' + App.escape(u.address) + '"' +
            ' data-fill-edit-user-password="">' +
            '<span class="icon text-white-50"><i class="fas fa-pen"></i></span><span class="text">Edit</span></button> ' +
            (u.id !== me.id
                ? '<button type="button" class="btn btn-danger btn-icon-split js-delete" data-id="' + u.id + '">' +
                '<span class="icon text-white-50"><i class="fas fa-trash"></i></span><span class="text">Delete</span></button>'
                : '') +
            '</td></tr>'
        ).join('');

        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4"><h1 class="h3 mb-0 text-gray-800">User</h1>' +
            '<a href="#" class="btn btn-sm btn-success shadow-sm js-open-modal" data-modal="#add-user-modal"><i class="fas fa-plus fa-sm text-white-50"></i> Add User</a></div>' +
            '<div class="mb-3">' + filters + '</div>' +
            userForm('add-user', 'Add User', 'Submit', false) +
            userForm('edit-user', 'Edit User', 'Update', true) +
            '<div class="card shadow mb-4"><div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">User List</h6></div>' +
            '<div class="card-body"><div class="table-responsive">' +
            (users.length === 0 ? '<strong>There are no data...</strong>'
                : '<table class="table table-bordered" id="dataTable" width="100%" cellspacing="0"><thead><tr>' +
                '<th>No.</th><th>Name</th><th>Email</th><th>Role</th><th>Phone</th><th>Registered</th><th>Action</th></tr></thead>' +
                '<tbody>' + rows + '</tbody></table>') +
            '</div></div></div>';

        App.dataTable('#dataTable');

        document.getElementById('add-user-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const result = userData(event.target);
            if (result.errors.length) {
                App.closeModal('#add-user-modal');
                return App.showErrors(result.errors);
            }
            result.data.created_at = new Date().toISOString();
            DB.insert('users', result.data);
            App.back('success', 'User added successfully');
        });

        document.getElementById('edit-user-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const id = Number(event.target.dataset.id);
            const result = userData(event.target, id);
            // an admin can't remove their own admin role
            if (id === me.id && result.data.role !== 'admin') {
                result.errors.push('You cannot remove your own admin role');
            }
            if (result.errors.length) {
                App.closeModal('#edit-user-modal');
                return App.showErrors(result.errors);
            }
            DB.update('users', id, result.data);
            App.back('success', 'User updated successfully');
        });

        container.addEventListener('click', (event) => {
            const button = event.target.closest('.js-delete');
            if (!button) return;
            const id = Number(button.dataset.id);
            if (id === me.id) return App.showErrors('You cannot delete your own account');
            if (!window.confirm('This action cannot be undone')) return;
            DB.all('carts').filter((c) => c.user_id === id).forEach((c) => DB.remove('carts', c.id));
            DB.remove('users', id);
            App.back('success', 'User deleted successfully');
        });
    },
});
