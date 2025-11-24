# 🌍 Karanix Demo Case

Use case 

---

## 🚀 Features

* Live location tracking vehicle, pax in connected to an operation in real-time
* User permission Access by role
* vehicle heartbeat
*  UI with Tailwind CSS
* Socket.io powered real-time communication

---

## 🧰 Tech Stack

* **Frontend**: React, Tailwind CSS, Socket.io-client, Google maps
* **Backend**: Node.js, Express, Socket.io
* **Database**: MongoDB
* **Key**: Google Map

---

## 📦 Prerequisites

* Node.js
* MongoDB URI (local or Atlas)

---

## 🔧 Installation & Setup

git clone

### 2. Install Backend Dependencies

```bash
cd server
npm install
```

### 3. Install Frontend Dependencies

```bash
cd client
npm install
```

### 4. Environment Variables

Create a `.env` file in the root directory(server):

```env
NODE_ENV=development
PORT=3000
MONGO_URI=YOUR MONGODB
JWT_SECRET=karanix
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_SECRET=karanixantalya
REFRESH_TOKEN_EXPIRES_IN=8d
```

Create a `.env` file in the root directory(client):

```env
VITE_REACT_PUBLIC_API_URL=http://localhost:3000/api
VITE_REACT_PUBLIC_SOCKET_URL=http://localhost:3000
VITE_REACT_PUBLIC_GOOGLE_MAPS_API_KEY=AIzaSyD4WQZRvaU3n0Z56PoNLWdgUOlUcuswCew
```

### 5. Run the Development Servers

In the root directory (server):
*open Terminal and run migration and seed

*Migration

```bash
npm run migrate
```

*Seed

```bash
npm run seed
```


In the root directory (server):

```bash
npm run devstart
```

In the `client/` directory (React app):

```bash
npm run dev
```

### 6. Access the Application

Visit: `http://localhost:5173/`


## 🧪 Testing

*Visit: `http://localhost:5173/`, enter login info and check the dashboard, see live location, available cars and pax
