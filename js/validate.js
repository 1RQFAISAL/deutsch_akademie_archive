/* CS361 Project | FR-230042348 */

function frCheckLogin() {
    var errors = "";
    var email = document.getElementById("email").value.trim();
    var password = document.getElementById("password").value.trim();

    if (email === "") {
        errors += "- Email is required.\n";
    } else if (email.indexOf("@") === -1) {
        errors += "- Please enter a valid email address.\n";
    }

    if (password === "") {
        errors += "- Password is required.\n";
    }

    if (errors !== "") {
        alert("Please fix the following errors:\n" + errors);
        return false;
    }
    return true;
}

function frCheckRegister() {
    var errors = "";
    var name = document.getElementById("name").value.trim();
    var email = document.getElementById("email").value.trim();
    var phone = document.getElementById("phone").value.trim();
    var password = document.getElementById("password").value.trim();

    if (name === "") {
        errors += "- Full name is required.\n";
    }

    if (email === "") {
        errors += "- Email is required.\n";
    } else if (email.indexOf("@") === -1) {
        errors += "- Please enter a valid email address.\n";
    }

    if (phone === "") {
        errors += "- Phone number is required.\n";
    } else if (isNaN(phone)) {
        errors += "- Phone number must contain digits only.\n";
    }

    if (password === "") {
        errors += "- Password is required.\n";
    } else if (password.length < 4) {
        errors += "- Password must be at least 4 characters.\n";
    }

    if (errors !== "") {
        alert("Please fix the following errors:\n" + errors);
        return false;
    }
    return true;
}

function frCheckLesson() {
    var errors = "";
    var title = document.getElementById("title").value.trim();
    var duration = document.getElementById("duration").value.trim();

    if (title === "") {
        errors += "- Lesson title is required.\n";
    }

    if (duration === "") {
        errors += "- Duration (minutes) is required.\n";
    } else if (isNaN(duration) || Number(duration) <= 0) {
        errors += "- Duration must be a positive number.\n";
    }

    if (errors !== "") {
        alert("Please fix the following errors:\n" + errors);
        return false;
    }
    return true;
}

function frCheckPhone(id) {
    var errors = "";
    var phone = document.getElementById("phone" + id).value.trim();

    if (phone === "") {
        errors += "- New phone number is required.\n";
    } else if (isNaN(phone)) {
        errors += "- Phone number must contain digits only.\n";
    }

    if (errors !== "") {
        alert("Please fix the following errors:\n" + errors);
        return false;
    }
    return true;
}
