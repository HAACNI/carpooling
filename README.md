A full-stack web application designed to connect drivers with empty seats to passengers traveling in the same direction. It offers a secure, user-friendly platform for finding rides, offering rides, and building a trusted community.

## 🌟 Features

- **User Authentication:** Secure registration and login system with token-based authentication.
- **Role-Based Access:** 
  - **Users:** Can act as both Drivers (offering rides) and Passengers (booking rides).
  - **Admins:** Have access to a dedicated dashboard to manage users, rides, and bookings.
- **Ride Management:** Drivers can easily post new rides specifying source, destination, date, seats available, and cost.
- **Smart Search & Booking:** Passengers can search for available rides based on their travel criteria and instantly book seats.
- **Women-Only Rides Feature:** Specialized preference settings to allow for women-only rides to enhance security and comfort.
- **In-App Messaging:** Real-time chat system tied to specific rides allowing drivers and passengers to communicate easily.
- **Comprehensive Dashboards:** Users have a personalized dashboard to track their offered and booked rides.

## 🛠️ Technology Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Backend:** Node.js, Express.js
- **Database:** MySQL
- **Other:** RESTful APIs, LocalStorage for session management

## 🚀 Getting Started

To get a local copy up and running, follow these simple steps.

### Prerequisites

- [Node.js](https://nodejs.org/) installed on your machine
- [MySQL](https://www.mysql.com/) installed and running locally

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Haacni/carpooling.git
   cd carpooling
   ```

2. **Install NPM packages**
   ```bash
   npm install
   ```

3. **Database Setup**
   - Open MySQL and create a database (e.g., `carpooling_db`).
   - Run the SQL schema (located in your db configuration) to create the `users`, `rides`, `bookings`, and `messages` tables.
   - Update your `db.js` file with your local MySQL credentials:
     ```javascript
     const db = mysql.createConnection({
         host: "localhost",
         user: "root",
         password: "your_password",
         database: "carpooling_db"
     });
     ```

4. **Start the server**
   ```bash
   npm start
   # or node server.js
   ```

5. **Open the Application**
   - Navigate to `http://localhost:3000` (or whichever port your server is running on) in your web browser.

📸 Project Structure
- `/` - HTML files (Dashboard, Search, Admin, Chat pages)
- `api.js` - Client-side API request definitions
- `server.js` - Node.js backend server and API route handlers
- `db.js` - Database connection and configuration files

 📝 License
This project is open-source and available under the [MIT License](LICENSE).
