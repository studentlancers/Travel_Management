const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

const app = express();
const PORT = 5000;
const DB_FILE = path.join(__dirname, 'database.json');

app.use(cors());
app.use(express.json());

// Initialize DB if not exists
if (!fs.existsSync(DB_FILE)) {
    const initialData = {
        metrics: {
            todayRevenue: 48500,
            revenueChange: 8,
            todayBookings: 24,
            bookingsChange: 14,
            pendingRequests: 3,
            chartData: [45, 52, 38, 65, 78, 92, 85]
        },
        bookings: [
            { id: 'BK001', customerName: 'Rajesh Kumar', phone: '+91 9876543210', pickup: 'Patna Airport', drop: 'Gaya', cabType: 'Sedan', fare: 2500, status: 'Pending', date: new Date().toISOString() },
            { id: 'BK002', customerName: 'Amit Singh', phone: '+91 8765432109', pickup: 'Patna Junction', drop: 'Muzaffarpur', cabType: 'SUV', fare: 3200, status: 'Confirmed', date: new Date().toISOString() },
            { id: 'BK003', customerName: 'Neha Sharma', phone: '+91 7654321098', pickup: 'Boring Road, Patna', drop: 'Darbhanga', cabType: 'Hatchback', fare: 2800, status: 'Completed', date: new Date().toISOString() }
        ],
        customers: [
            {
                id: "CUST001",
                name: "Ravi Kumar",
                email: "ravi.k@example.com",
                phone: "9876543210",
                city: "Patna",
                totalRides: 12,
                lifetimeSpend: 25500,
                lastRoute: "Patna - Gaya",
                rating: 4.8,
                history: [
                    { date: "2026-08-10", route: "Patna - Gaya", cab: "Sedan", amount: 2500 },
                    { date: "2026-07-22", route: "Patna - Muzaffarpur", cab: "Ertiga", amount: 2000 }
                ]
            },
            {
                id: "CUST002",
                name: "Anita Sharma",
                email: "anita.s@example.com",
                phone: "8765432109",
                city: "Muzaffarpur",
                totalRides: 5,
                lifetimeSpend: 12000,
                lastRoute: "Patna Airport - Muzaffarpur",
                rating: 4.5,
                history: [
                    { date: "2026-08-15", route: "Patna Airport - Muzaffarpur", cab: "Ertiga", amount: 2000 }
                ]
            }
        ],
        drivers: [
            {
                id: "DRV001",
                name: "Ramesh Kumar",
                vehicle: "Maruti Dzire (BR 01 PA 1234)",
                phone: "9988776655",
                location: "Patna Junction",
                status: "Available",
                trips: 412,
                rating: "4.9/5"
            },
            {
                id: "DRV002",
                name: "Ajay Singh",
                vehicle: "Toyota Innova (BR 01 AB 5678)",
                phone: "8877665544",
                location: "En route to Gaya",
                status: "On Trip",
                trips: 834,
                rating: "4.8/5"
            },
            {
                id: "DRV003",
                name: "Iqbal Ansari",
                vehicle: "Ertiga (BR 01 XY 9012)",
                phone: "7766554433",
                location: "Danapur Station",
                status: "Available",
                trips: 256,
                rating: "5.0/5"
            }
        ],
        routes: [
            { id: "RT001", name: "Patna to Gaya", distance: 105, sedanFare: 2500, suvFare: 3200, innovaFare: 3500 },
            { id: "RT002", name: "Patna to Muzaffarpur", distance: 75, sedanFare: 2000, suvFare: 2600, innovaFare: 3000 },
            { id: "RT003", name: "Patna to Darbhanga", distance: 140, sedanFare: 3000, suvFare: 3800, innovaFare: 4200 }
        ],
        settings: {
            agencyName: "Shree Shyam Tours & Travels",
            phone: "+91 70614 20763",
            email: "info@shreeshyamtravels.com",
            gstin: "10IBKPK5574A1ZV",
            address: "Patna, Bihar",
            nightAllowance: 300,
            tollPolicy: "Tolls & state taxes are extra as applicable.",
            whatsappNumber: "+91 70614 20763",
            password: "admin"
        }
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2));
}

const readDB = () => JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
const writeDB = (data) => fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));

// GET /api/admin/metrics
app.get('/api/admin/metrics', (req, res) => {
    try {
        const db = readDB();
        // Recalculate some dynamic ones or return stored ones
        const activeDriversCount = db.drivers.filter(d => d.status === 'Available' || d.status === 'On Trip').length;
        const totalDrivers = db.drivers.length;
        const pendingCount = db.bookings.filter(b => b.status === 'Pending').length;
        const todayBookingsCount = db.bookings.length; // Simplified
        
        // Let's mix dynamic calculation with stored metrics for the chart
        const response = {
            ...db.metrics,
            activeDrivers: activeDriversCount,
            totalDrivers: totalDrivers,
            pendingRequests: pendingCount,
            todayBookings: todayBookingsCount > 20 ? todayBookingsCount : db.metrics.todayBookings
        };
        
        res.json(response);
    } catch (err) {
        res.status(500).json({ error: 'Failed to read database' });
    }
});

// GET /api/bookings
app.get('/api/bookings', (req, res) => {
    try {
        res.json(readDB().bookings);
    } catch (err) {
        res.status(500).json({ error: 'Failed to read database' });
    }
});

// POST /api/bookings
app.post('/api/bookings', (req, res) => {
    try {
        const { customerName, phone, pickup, drop, cabType, fare, date } = req.body;
        
        if (!customerName || !phone || !pickup || !drop || !fare) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const db = readDB();
        
        const newBooking = {
            id: `BKG${Date.now()}`,
            ...req.body,
            status: 'Pending',
            createdAt: new Date().toISOString()
        };
        db.bookings.unshift(newBooking); // Add to top

        // Update metrics
        db.metrics.todayBookings += 1;
        db.metrics.todayRevenue += Number(fare);
        db.metrics.pendingRequests += 1;

        // Update or create customer
        let customer = db.customers.find(c => c.phone === phone);
        const route = `${pickup} - ${drop}`;
        const numFare = Number(fare);

        if (customer) {
            customer.totalRides += 1;
            customer.lifetimeSpend += numFare;
            customer.lastRoute = route;
            customer.history.unshift({
                date: date || new Date().toISOString().split('T')[0],
                route: route,
                cab: cabType,
                amount: numFare
            });
        } else {
            customer = {
                id: `CUST${Date.now()}`,
                name: customerName,
                email: "",
                phone: phone,
                city: pickup,
                totalRides: 1,
                lifetimeSpend: numFare,
                lastRoute: route,
                rating: 5.0,
                history: [{
                    date: date || new Date().toISOString().split('T')[0],
                    route: route,
                    cab: cabType,
                    amount: numFare
                }]
            };
            db.customers.push(customer);
        }

        writeDB(db);
        res.status(201).json({ message: 'Booking created', booking: newBooking, customer });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error' });
    }
});

// PUT /api/bookings/:id/status
app.put('/api/bookings/:id/status', (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        const db = readDB();
        const booking = db.bookings.find(b => b.id === id);
        
        if (!booking) {
            // Upsert if missing
            const newBooking = { id, status, customerName: 'Unknown', phone: 'Unknown', pickup: 'Unknown', drop: 'Unknown', cabType: 'Unknown', fare: 0, date: new Date().toISOString() };
            db.bookings.push(newBooking);
            writeDB(db);
            return res.status(200).json({ message: 'Status updated (upserted)', booking: newBooking });
        }
        
        // Update metrics if transitioning from Pending to Confirmed, etc.
        if (booking.status === 'Pending' && status !== 'Pending') {
            db.metrics.pendingRequests = Math.max(0, db.metrics.pendingRequests - 1);
        }
        
        booking.status = status;
        writeDB(db);
        
        res.json({ message: 'Status updated', booking });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// GET /api/customers
app.get('/api/customers', (req, res) => {
    try {
        res.json(readDB().customers);
    } catch (err) {
        res.status(500).json({ error: 'Failed to read database' });
    }
});

// GET /api/drivers
app.get('/api/drivers', (req, res) => {
    try {
        res.json(readDB().drivers);
    } catch (err) {
        res.status(500).json({ error: 'Failed to read database' });
    }
});

// POST /api/drivers
app.post('/api/drivers', (req, res) => {
    try {
        const { name, phone, vehicle, category, registration, location, dlNumber, status } = req.body;
        
        if (!name || !phone || !location) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const db = readDB();
        
        const newDriver = {
            id: `DRV${Date.now()}`,
            name,
            phone,
            vehicle: category ? `${vehicle} - ${category}` : vehicle,
            registration: registration || 'N/A',
            location,
            dlNumber: dlNumber || 'N/A',
            status: status || 'Available',
            trips: 0,
            rating: "New"
        };
        db.drivers.unshift(newDriver);
        
        writeDB(db);
        res.status(201).json({ message: 'Driver created', driver: newDriver });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// PATCH /api/drivers/:id/status
app.patch('/api/drivers/:id/status', (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;
        
        const db = readDB();
        const driver = db.drivers.find(d => d.id === id);
        
        if (!driver) {
            return res.status(404).json({ error: 'Driver not found' });
        }
        
        driver.status = status;
        writeDB(db);
        
        res.json({ message: 'Status updated', driver });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// GET /api/routes
app.get('/api/routes', (req, res) => {
    try {
        const db = readDB();
        res.json(db.routes || []);
    } catch (err) {
        res.status(500).json({ error: 'Failed to read database' });
    }
});

// POST /api/routes
app.post('/api/routes', (req, res) => {
    try {
        const { name, distance, sedanFare, suvFare, innovaFare } = req.body;
        if (!name || !distance || !sedanFare || !suvFare || !innovaFare) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        const db = readDB();
        if (!db.routes) db.routes = [];
        const newRoute = {
            id: `RT${Date.now()}`,
            name,
            distance: Number(distance),
            sedanFare: Number(sedanFare),
            suvFare: Number(suvFare),
            innovaFare: Number(innovaFare)
        };
        db.routes.push(newRoute);
        writeDB(db);
        res.status(201).json({ message: 'Route created', route: newRoute });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// PUT /api/routes/:id
app.put('/api/routes/:id', (req, res) => {
    try {
        const { id } = req.params;
        const { name, distance, sedanFare, suvFare, innovaFare } = req.body;
        const db = readDB();
        if (!db.routes) db.routes = [];
        const routeIndex = db.routes.findIndex(r => r.id === id);
        if (routeIndex === -1) {
            return res.status(404).json({ error: 'Route not found' });
        }
        db.routes[routeIndex] = {
            ...db.routes[routeIndex],
            name,
            distance: Number(distance),
            sedanFare: Number(sedanFare),
            suvFare: Number(suvFare),
            innovaFare: Number(innovaFare)
        };
        writeDB(db);
        res.json({ message: 'Route updated', route: db.routes[routeIndex] });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// DELETE /api/routes/:id
app.delete('/api/routes/:id', (req, res) => {
    try {
        const { id } = req.params;
        const db = readDB();
        if (!db.routes) db.routes = [];
        const routeIndex = db.routes.findIndex(r => r.id === id);
        if (routeIndex === -1) {
            return res.status(404).json({ error: 'Route not found' });
        }
        db.routes.splice(routeIndex, 1);
        writeDB(db);
        res.json({ message: 'Route deleted' });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// GET /api/settings
app.get('/api/settings', (req, res) => {
    try {
        const db = readDB();
        res.json(db.settings || {});
    } catch (err) {
        res.status(500).json({ error: 'Failed to read database' });
    }
});

// PUT /api/settings
app.put('/api/settings', (req, res) => {
    try {
        const db = readDB();
        db.settings = { ...db.settings, ...req.body };
        writeDB(db);
        res.json({ message: 'Settings updated successfully', settings: db.settings });
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});



// POST /api/admin/login
app.post('/api/admin/login', (req, res) => {
    try {
        const { email, password } = req.body;
        
        const db = readDB();
        const storedPassword = db.settings.password || "admin123";
        const defaultAdminEmail = "ssangitasahoo48@gmail.com";
        const allowedPasswords = ["admin123", "puja@9090", "Puja@9090", storedPassword];
        
        if (email === defaultAdminEmail && allowedPasswords.includes(password)) {
            res.json({ message: 'Login successful', token: 'dummy-jwt-token-for-admin' });
        } else {
            res.status(401).json({ error: 'Invalid email or password. Please try again.' });
        }
    } catch (err) {
        res.status(500).json({ error: 'Server error' });
    }
});

// --- OTP AUTHENTICATION FLOW ---

const otpStore = {}; // In-memory store: { identifier: { otp, expiresAt, verified } }

// Setup NodeMailer Transporter
// NOTE: These are placeholder credentials. For production, use real credentials or an app password.
const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
        user: "placeholder@gmail.com", 
        pass: "placeholder_app_password", 
    },
});

// POST /api/admin/forgot-password
app.post('/api/admin/forgot-password', async (req, res) => {
    try {
        const identifier = req.body.identifier || req.body.email;
        if (!identifier || identifier !== 'ssangitasahoo48@gmail.com') {
            return res.status(400).json({ error: 'Invalid admin email.' });
        }

        // Generate 6-digit numeric OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        
        // Set expiry (5 minutes from now)
        const expiresAt = Date.now() + 5 * 60 * 1000;
        
        // Save in store
        otpStore[identifier] = { otp, expiresAt, verified: false };
        
        console.log(`[PASSWORD RESET OTP]: ${otp}`);
        
        try {
            // Attempt to send real email
            await transporter.sendMail({
                from: '"Shree Shyam Travels" <placeholder@gmail.com>',
                to: identifier,
                subject: "Admin Password Reset OTP",
                text: `Your password reset OTP is: ${otp}. It is valid for 5 minutes.`,
                html: `<b>Your password reset OTP is: ${otp}</b><br/>It is valid for 5 minutes.`,
            });
        } catch(emailErr) {
            console.log("Failed to send real email, likely due to placeholder credentials. Falling back to devOtp only.");
        }
        
        res.json({ success: true, message: "OTP sent successfully", devOtp: otp });
    } catch (err) {
        res.status(500).json({ error: 'Failed to send OTP' });
    }
});

// POST /api/auth/verify-otp
app.post('/api/auth/verify-otp', (req, res) => {
    try {
        const { identifier, otp } = req.body;
        const storedData = otpStore[identifier];
        
        if (!storedData) {
            return res.status(400).json({ error: 'No OTP found for this identifier.' });
        }
        
        if (Date.now() > storedData.expiresAt) {
            delete otpStore[identifier];
            return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
        }
        
        if (storedData.otp !== otp) {
            return res.status(400).json({ error: 'Invalid OTP.' });
        }
        
        // Mark as verified
        otpStore[identifier].verified = true;
        
        res.json({ success: true, message: "OTP verified successfully" });
    } catch (err) {
        res.status(500).json({ error: 'Failed to verify OTP' });
    }
});

// POST /api/admin/reset-password
app.post('/api/admin/reset-password', (req, res) => {
    try {
        const identifier = req.body.identifier || req.body.email;
        const { otp, newPassword } = req.body;
        const storedData = otpStore[identifier];
        
        if (!storedData) {
            return res.status(400).json({ error: 'No OTP found for this identifier.' });
        }
        
        if (Date.now() > storedData.expiresAt) {
            delete otpStore[identifier];
            return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
        }
        
        if (storedData.otp !== otp) {
            return res.status(400).json({ error: 'Invalid OTP.' });
        }
        
        const db = readDB();
        if (!db.settings) db.settings = {};
        db.settings.password = newPassword;
        writeDB(db);
        
        // Clear OTP
        delete otpStore[identifier];
        
        res.json({ success: true, message: "Password reset successfully" });
    } catch (err) {
        res.status(500).json({ error: 'Failed to reset password' });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
