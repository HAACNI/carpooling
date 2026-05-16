const express = require('express');
const cors = require('cors');
const { pool, initDB } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // Serve HTML/CSS/JS frontend files directly


// Run DB Initialization
initDB().then(() => {
    console.log('Database initialized successfully.');
    const PORT = 3000;
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
    });
}).catch((err) => {
    console.error('Failed to initialize database.', err);
});

// Utility middleware for mock authentication
// In a real app we would use JWT. Here we decode base64 same as the frontend.
const authenticateUser = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    const token = authHeader.split(' ')[1];
    try {
        const decoded = JSON.parse(Buffer.from(token, 'base64').toString('utf8'));
        req.user = decoded; // { id, email, role }
        next();
    } catch (e) {
        return res.status(401).json({ error: 'Invalid token' });
    }
};

const authenticateAdmin = (req, res, next) => {
    authenticateUser(req, res, () => {
        if (req.user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
        next();
    });
};

/* ================== API ROUTES ================== */

// Register
app.post('/api/register', async (req, res) => {
    const { fullName, email, password, gender, role, womensOnlyPreference } = req.body;
    try {
        const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
        if (existing.length > 0) return res.status(400).json({ error: 'Email already registered' });

        const [result] = await pool.query(
            `INSERT INTO users (full_name, email, password, gender, role, is_women_only_preference) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [fullName, email, password, gender, role, womensOnlyPreference || false]
        );
        const newUser = {
            id: result.insertId, email, role, full_name: fullName, gender, is_women_only_preference: womensOnlyPreference
        };
        const token = Buffer.from(JSON.stringify({ id: newUser.id, email, role })).toString('base64');
        res.json({ token, user: newUser });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Login
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const [users] = await pool.query('SELECT * FROM users WHERE email = ? AND password = ?', [email, password]);
        if (users.length === 0) return res.status(401).json({ error: 'Invalid email or password' });
        
        const user = users[0];
        const token = Buffer.from(JSON.stringify({ id: user.id, email: user.email, role: user.role })).toString('base64');
        res.json({ token, user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get User Profile
app.get('/api/user/profile', authenticateUser, async (req, res) => {
    try {
        const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
        if (users.length === 0) return res.status(404).json({ error: 'User not found' });
        
        const user = users[0];
        delete user.password;

        const [driverRides] = await pool.query('SELECT COUNT(*) as count FROM rides WHERE driver_id = ?', [req.user.id]);
        const [passengerRides] = await pool.query('SELECT COUNT(*) as count FROM bookings WHERE passenger_id = ?', [req.user.id]);
        
        user.total_driver_rides = driverRides[0].count;
        user.total_passenger_rides = passengerRides[0].count;
        
        res.json({ user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Update User Profile
app.put('/api/user/profile', authenticateUser, async (req, res) => {
    const { fullName, gender, womensOnlyPref } = req.body;
    try {
        await pool.query(
            'UPDATE users SET full_name = ?, gender = ?, is_women_only_preference = ? WHERE id = ?',
            [fullName, gender, womensOnlyPref, req.user.id]
        );
        res.json({ message: 'Profile updated' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Create Ride
app.post('/api/rides', authenticateUser, async (req, res) => {
    const { source, destination, departureTime, availableSeats, costPerSeat, isWomensOnly, rideType, description } = req.body;
    try {
        const [users] = await pool.query('SELECT full_name, rating FROM users WHERE id = ?', [req.user.id]);
        const driver = users[0];
        
        const [result] = await pool.query(
            `INSERT INTO rides (driver_id, driver_name, source, destination, departure_time, available_seats, 
             original_seats, cost_per_seat, is_women_only, ride_type, description, rating) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [req.user.id, driver.full_name, source, destination, new Date(departureTime), availableSeats,
             availableSeats, costPerSeat, isWomensOnly, rideType, description, driver.rating]
        );
        res.json({ message: 'Ride created', ride: { id: result.insertId } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get My Rides (as Driver)
app.get('/api/rides/me', authenticateUser, async (req, res) => {
    try {
        const [rides] = await pool.query('SELECT * FROM rides WHERE driver_id = ? ORDER BY departure_time DESC', [req.user.id]);
        res.json({ rides });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Search Rides
app.get('/api/rides/search', authenticateUser, async (req, res) => {
    const { source, destination, departureDate, womensOnlyOnly, sortBy } = req.query;
    try {
        const [users] = await pool.query('SELECT gender FROM users WHERE id = ?', [req.user.id]);
        const currentUserGender = users[0].gender;

        let query = 'SELECT * FROM rides WHERE status = "Open" AND available_seats > 0';
        let params = [];
        
        if (source) { query += ' AND LOWER(source) LIKE ?'; params.push(`%${source.toLowerCase()}%`); }
        if (destination) { query += ' AND LOWER(destination) LIKE ?'; params.push(`%${destination.toLowerCase()}%`); }
        if (womensOnlyOnly === 'true') { query += ' AND is_women_only = TRUE'; }
        if (departureDate) { query += ' AND DATE(departure_time) = DATE(?)'; params.push(departureDate); }
        if (currentUserGender !== 'female') { query += ' AND is_women_only = FALSE'; }

        if (sortBy === 'price') { query += ' ORDER BY cost_per_seat ASC'; }
        else if (sortBy === 'rating') { query += ' ORDER BY rating DESC'; }
        else { query += ' ORDER BY departure_time ASC'; }

        const [rides] = await pool.query(query, params);
        
        const [bookings] = await pool.query('SELECT ride_id FROM bookings WHERE passenger_id = ?', [req.user.id]);
        const bookedRideIds = bookings.map(b => b.ride_id);

        const mappedRides = rides.map(r => ({
            ...r,
            available_seats_now: r.available_seats,
            has_booked_cur_user: bookedRideIds.includes(r.id)
        }));
        
        res.json({ rides: mappedRides });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Book a Ride
app.post('/api/rides/:id/book', authenticateUser, async (req, res) => {
    const rideId = req.params.id;
    const { seats } = req.body;
    try {
        const [users] = await pool.query('SELECT gender FROM users WHERE id = ?', [req.user.id]);
        const userGender = users[0].gender;

        const [rides] = await pool.query('SELECT * FROM rides WHERE id = ?', [rideId]);
        if (rides.length === 0) return res.status(404).json({ error: 'Ride not found' });
        const ride = rides[0];

        if (ride.available_seats < seats) return res.status(400).json({ error: 'Not enough seats' });
        if (ride.is_women_only && userGender !== 'female') return res.status(400).json({ error: 'Women only' });

        const newAvail = ride.available_seats - seats;
        const newConf = ride.confirmed_seats + seats;
        const newTotalPass = ride.total_passengers + seats;
        const status = newAvail === 0 ? 'Full' : ride.status;

        await pool.query(
            'UPDATE rides SET available_seats=?, confirmed_seats=?, total_passengers=?, status=? WHERE id=?',
            [newAvail, newConf, newTotalPass, status, rideId]
        );

        const [bookingRes] = await pool.query(
            'INSERT INTO bookings (ride_id, passenger_id, seats, total_cost) VALUES (?, ?, ?, ?)',
            [rideId, req.user.id, seats, ride.cost_per_seat * seats]
        );

        res.json({ booking: { id: bookingRes.insertId, total_cost: ride.cost_per_seat * seats } });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Get User Rides Overview
app.get('/api/user/rides-overview', authenticateUser, async (req, res) => {
    try {
        const [drivingRides] = await pool.query('SELECT * FROM rides WHERE driver_id = ?', [req.user.id]);
        const [bookedRides] = await pool.query(
            'SELECT r.* FROM rides r JOIN bookings b ON r.id = b.ride_id WHERE b.passenger_id = ?', 
            [req.user.id]
        );
        res.json({ drivingRides, bookedRides });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Send Message
app.post('/api/rides/:id/messages', authenticateUser, async (req, res) => {
    const { message } = req.body;
    try {
        const [users] = await pool.query('SELECT full_name FROM users WHERE id = ?', [req.user.id]);
        const [result] = await pool.query(
            'INSERT INTO messages (ride_id, sender_id, sender_name, message) VALUES (?, ?, ?, ?)',
            [req.params.id, req.user.id, users[0].full_name, message]
        );
        res.json({ message: { id: result.insertId } });
    } catch (err) {
         res.status(500).json({ error: err.message });
    }
});

// Get Messages
app.get('/api/rides/:id/messages', authenticateUser, async (req, res) => {
    try {
        const [messages] = await pool.query('SELECT * FROM messages WHERE ride_id = ? ORDER BY timestamp ASC', [req.params.id]);
        res.json({ messages });
    } catch (err) {
         res.status(500).json({ error: err.message });
    }
});

// Admin Routes
app.get('/api/admin/users', authenticateAdmin, async (req, res) => {
    try {
        const [users] = await pool.query('SELECT id, full_name, email, gender, role, rating, total_ratings, is_verified FROM users');
        res.json({ users });
    } catch (err) { res.status(500).json({ error: err.message });}
});
app.delete('/api/admin/users/:id', authenticateAdmin, async (req, res) => {
    try {
        await pool.query('DELETE FROM users WHERE id = ?', [req.params.id]);
        res.json({ message: 'User deleted' });
    } catch (err) { res.status(500).json({ error: err.message });}
});
app.get('/api/admin/rides', authenticateAdmin, async (req, res) => {
    try {
        const [rides] = await pool.query('SELECT * FROM rides');
        res.json({ rides });
    } catch (err) { res.status(500).json({ error: err.message });}
});
app.delete('/api/admin/rides/:id', authenticateAdmin, async (req, res) => {
    try {
        await pool.query('DELETE FROM rides WHERE id = ?', [req.params.id]);
        res.json({ message: 'Ride deleted' });
    } catch (err) { res.status(500).json({ error: err.message });}
});
app.get('/api/admin/bookings', authenticateAdmin, async (req, res) => {
    try {
        const [bookings] = await pool.query('SELECT * FROM bookings');
        res.json({ bookings });
    } catch (err) { res.status(500).json({ error: err.message });}
});

// End of file
