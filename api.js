const API_BASE = 'http://localhost:3000/api';

// Authentication Helpers
function setToken(token) {
    localStorage.setItem('token', token);
}

function getToken() {
    return localStorage.getItem('token');
}

function removeToken() {
    localStorage.removeItem('token');
}

function requireAuth() {
    if (!getToken()) {
        window.location.href = 'login.html';
    }
}

// Utility for token decoding (Base64)
function atobJSON(str) {
    try {
        return JSON.parse(atob(str));
    } catch {
        return null;
    }
}

function getCurrentUser() {
    const token = getToken();
    if (!token) throw new Error("Unauthorized");
    const payload = atobJSON(token);
    if (!payload) throw new Error("Invalid token");
    return payload; // { id, email, role }
}

// Interceptor-like fetch wrapper
async function apiCall(endpoint, method = 'GET', body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const config = { method, headers };
    if (body) {
        config.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_BASE}${endpoint}`, config);
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error || 'API Error');
    }
    return data;
}

// Async API Functions
async function register(fullName, email, password, gender, role, womensOnlyPreference) {
    const data = await apiCall('/register', 'POST', { fullName, email, password, gender, role, womensOnlyPreference });
    setToken(data.token);
    return data;
}

async function login(email, password) {
    const data = await apiCall('/login', 'POST', { email, password });
    setToken(data.token);
    return data;
}

async function getUserProfile() {
    return await apiCall('/user/profile');
}

async function updateUserProfile(fullName, gender, womensOnlyPref) {
    return await apiCall('/user/profile', 'PUT', { fullName, gender, womensOnlyPref });
}

async function getMyRides() {
    return await apiCall('/rides/me');
}

async function createRide(source, destination, departureTime, availableSeats, costPerSeat, isWomensOnly, rideType, description) {
    return await apiCall('/rides', 'POST', { source, destination, departureTime, availableSeats, costPerSeat, isWomensOnly, rideType, description });
}

async function searchRides(source, destination, departureDate, womensOnlyOnly, sortBy) {
    const params = new URLSearchParams();
    if (source) params.append('source', source);
    if (destination) params.append('destination', destination);
    if (departureDate) params.append('departureDate', departureDate);
    if (womensOnlyOnly) params.append('womensOnlyOnly', 'true');
    if (sortBy) params.append('sortBy', sortBy);

    return await apiCall(`/rides/search?${params.toString()}`);
}

async function bookRide(rideId, seats) {
    return await apiCall(`/rides/${rideId}/book`, 'POST', { seats });
}

async function getAllUsers() {
    return await apiCall('/admin/users');
}

async function deleteUser(userId) {
    return await apiCall(`/admin/users/${userId}`, 'DELETE');
}

async function getAllSystemRides() {
    return await apiCall('/admin/rides');
}

async function deleteRide(rideId) {
    return await apiCall(`/admin/rides/${rideId}`, 'DELETE');
}

async function getAllSystemBookings() {
    return await apiCall('/admin/bookings');
}

async function getUserRidesOverview() {
    return await apiCall('/user/rides-overview');
}

async function sendRideMessage(rideId, message) {
    return await apiCall(`/rides/${rideId}/messages`, 'POST', { message });
}

async function getRideMessages(rideId) {
    return await apiCall(`/rides/${rideId}/messages`);
}

// UI & Navigation Helpers
function redirectIfLoggedIn() {
    const token = getToken();
    if (token) {
        const payload = atobJSON(token);
        if (payload && payload.role === 'admin') {
            window.location.href = 'admin.html';
        } else {
            window.location.href = 'dashboard.html';
        }
    }
}

function logout() {
    if (confirm('Are you sure you want to logout?')) {
        removeToken();
        window.location.href = 'home.html';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const token = getToken();
    const isLoggedIn = !!token;
    let isAdmin = false;

    if (isLoggedIn) {
        const payload = atobJSON(token);
        if (payload && payload.role === 'admin') {
            isAdmin = true;
        }
    }

    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
        if (isAdmin) {
            sidebar.innerHTML = `
                <h2 class="logo">🚗 Carpool Admin</h2>
                <a href="admin.html">Dashboard</a>
                <a href="javascript:void(0)" onclick="logout()" style="color: #f44336; margin-top: 20px;">Logout</a>
            `;
        } else {
            sidebar.innerHTML = `
                <h2 class="logo">🚗 Carpool</h2>
                <a href="home.html">Home</a>
                ${isLoggedIn ? `
                    <a href="dashboard.html">Dashboard</a>
                    <a href="chats.html">Messages & Chats</a>
                    <a href="passenger.html">Find Ride</a>
                    <a href="driver.html">Offer Ride</a>
                    <a href="javascript:void(0)" onclick="logout()" style="color: #f44336; margin-top: 20px;">Logout</a>
                ` : `
                    <a href="login.html">Login</a>
                    <a href="register.html">Register</a>
                `}
            `;
        }
    }
});
