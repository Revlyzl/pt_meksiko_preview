// edit own data and change password (profileController)

App.page({
    page: 'profile',
    title: 'Profile',
    render: (container, user) => {
        container.innerHTML =
            '<div class="d-sm-flex align-items-center justify-content-between mb-4"><h1 class="h3 mb-0 text-gray-800">Profile</h1></div>' +
            '<div class="row"><div class="col-lg-6"><div class="card shadow mb-4">' +
            '<div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Account Information</h6></div><div class="card-body">' +
            '<form id="profile-form">' +
            '<div class="form-group"><label class="small font-weight-bold">Email</label><input type="email" class="form-control" value="' + App.escape(user.email) + '" disabled></div>' +
            '<div class="form-group"><label class="small font-weight-bold">Role</label><input type="text" class="form-control text-capitalize" value="' + App.escape(user.role) + '" disabled></div>' +
            '<div class="form-group"><label for="name" class="small font-weight-bold">Name</label><input type="text" id="name" name="name" class="form-control" value="' + App.escape(user.name) + '" required></div>' +
            '<div class="form-group"><label for="phone" class="small font-weight-bold">Phone</label><input type="text" id="phone" name="phone" class="form-control" value="' + App.escape(user.phone || '') + '"></div>' +
            '<div class="form-group"><label for="address" class="small font-weight-bold">Address</label>' +
            '<textarea id="address" name="address" rows="3" class="form-control">' + App.escape(user.address || '') + '</textarea>' +
            '<small class="text-gray-600">Used as the default shipping address on checkout.</small></div>' +
            '<button type="submit" class="btn btn-primary">Save</button></form>' +
            '</div></div></div>' +
            '<div class="col-lg-6"><div class="card shadow mb-4">' +
            '<div class="card-header py-3"><h6 class="m-0 font-weight-bold text-primary">Change Password</h6></div><div class="card-body">' +
            '<form id="password-form">' +
            '<div class="form-group"><label for="current_password" class="small font-weight-bold">Current Password</label><input type="password" id="current_password" name="current_password" class="form-control" required></div>' +
            '<div class="form-group"><label for="password" class="small font-weight-bold">New Password</label><input type="password" id="password" name="password" class="form-control" minlength="6" maxlength="12" required></div>' +
            '<div class="form-group"><label for="password_confirmation" class="small font-weight-bold">Repeat New Password</label><input type="password" id="password_confirmation" name="password_confirmation" class="form-control" minlength="6" maxlength="12" required></div>' +
            '<button type="submit" class="btn btn-warning">Change Password</button></form>' +
            '</div></div></div></div>';

        document.getElementById('profile-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const form = event.target;
            const name = App.titleCase(form.elements['name'].value);
            const phone = form.elements['phone'].value.trim();
            const address = form.elements['address'].value.trim();
            const errors = [];
            if (name.length < 3 || name.length > 40) errors.push('The name field must be between 3 and 40 characters.');
            if (phone.length > 20) errors.push('The phone field must not be greater than 20 characters.');
            if (address.length > 255) errors.push('The address field must not be greater than 255 characters.');
            if (errors.length) return App.showErrors(errors);
            DB.update('users', user.id, { name: name, phone: phone || null, address: address || null });
            App.back('success', 'Profile updated');
        });

        document.getElementById('password-form').addEventListener('submit', (event) => {
            event.preventDefault();
            const form = event.target;
            const current = form.elements['current_password'].value;
            const password = form.elements['password'].value;
            const errors = [];
            if (current !== user.password) errors.push('The password is incorrect.');
            if (password.length < 6 || password.length > 12) errors.push('The password field must be between 6 and 12 characters.');
            else if (password !== form.elements['password_confirmation'].value) errors.push('The password field confirmation does not match.');
            if (errors.length) return App.showErrors(errors);
            DB.update('users', user.id, { password: password });
            App.back('success', 'Password changed');
        });
    },
});
