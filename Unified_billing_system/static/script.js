console.log("JavaScript connected successfully");

function changeColor() {
    document.getElementById("heading").style.color = "yellow";
}
function showUsername() {
    let username = document.getElementById("username").value;
    document.getElementById("result").innerText = "Welcome " + username;
}
function checkPassword() {
    let password = document.getElementById("password").value;
    let message = document.getElementById("passwordMessage");
    if (password.length < 8) {
        message.innerText = "Password must contain at least 8 characters";
        message.style.color = "red";
    } else {
        message.innerText = "Password length is valid";
        message.style.color = "green";
    }
}
function showPassword() {
    let password = document.getElementById("password");
    if (password.type === "password") {
        password.type = "text";
    } else {
        password.type = "password";
    }
}
function login() {
    checkPassword();
    // Only the administrator can log in.
    if (document.getElementById("username").value.trim() !== "admin" ||
        document.getElementById("password").value !== "admin123") {
        alert("Invalid admin username or password");
        return false;
    }
    alert("login form submitted successfully");
    return true;
}
let photoUrl;
function previewPhoto() {
    let photo = document.getElementById("photo").files[0];
    if (photo) {
        if (photoUrl) URL.revokeObjectURL(photoUrl);
        photoUrl = URL.createObjectURL(photo);
        document.getElementById("profilePreview").src = photoUrl;
    }
}
function validateUser() {
    if (document.getElementById("password").value !== document.getElementById("confirm-password").value) {
        alert("Passwords do not match");
        return false;
    }
    return true;
}
