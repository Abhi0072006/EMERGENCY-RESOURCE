# Emergency Resource Allocation System

This is a full-stack web application built specifically for the `emergencyresourceallocation` database. It utilizes **React.js (Vite)** on the frontend and **Node.js with Express & raw MySQL queries** on the backend.

## 📂 Folder Structure
```text
emergency_allocation/
├── README.md                 <- This documentation file
├── server/                   <- Backend application
│   ├── package.json          <- Backend dependencies
│   ├── server.js             <- Express app, dynamic API routers & Generic CRUD controllers
│   └── config/
│       └── db.js             <- MySQL connection pool setup
└── client/                   <- Frontend application
    ├── package.json          <- Frontend dependencies
    ├── index.html            <- App root HTML template
    ├── vite.config.js        <- Vite configuration builder
    └── src/
        ├── main.jsx          <- React bootstrap
        ├── App.jsx           <- Main router defining schemas for UI injection
        ├── index.css         <- Global glassmorphism aesthetic styling
        ├── services/
        │   └── api.js        <- Axios logic connecting to backend APIs
        └── components/
            ├── Navbar.jsx    <- Sidebar Navigation structure
            └── GenericDashboard.jsx <- Dynamic Table & CRUD Form engine
```

## 🚀 How to Run

### Backend
1. Open terminal and navigate to `server/` folder
2. Run `npm install`
3. Make sure your local MySQL instance is running and your `emergencyresourceallocation` DB is accessible by `root` with no password (or update `server/config/db.js` if a password is required).
4. Run `npm start`
5. The backend will run on `http://localhost:5000`

### Frontend
1. Open terminal and navigate to `client/` folder
2. Run `npm install`
3. Run `npm run dev`
4. Access the beautiful web UI via the browser port displayed (typically `http://localhost:5173`)

## 🛠 Application Features
- **MVC Backend**: Structured generic dynamic routing and models abstracting raw generic queries over `mysql2` connection pools.
- **REST APIs**: Automated mapping of all required CRUD endpoints for specified tables, ensuring raw exact matching to actual schema elements (no ORMs assumed schema).
- **Responsive Premium Frontend**: Clean generic React table and forms with comprehensive validation, responsive grids, built purely with advanced Vanilla CSS featuring dynamic glass and layout animations.
- **Entity Agnosticism**: Both the generic controller in Node and the dashboard component in React scale infinitely simply by listing schemas in the array. 

## 🌐 API Endpoints Documentation

The backend exposes fully generic CRUD endpoints based on entity path names.
Available Entity Paths: `emergencies`, `fire-forces`, `police`, `ambulances`, `hospitals`, `responders`

* Base URL: `http://localhost:5000/api`

### Core CRUD Routes (`/:entity`)
| Method | Endpoint | Description | Payload |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/:entity` | Fetch all records for specific table | N/A |
| `GET` | `/api/:entity/:id` | Fetch specific record by PK | N/A |
| `POST` | `/api/:entity` | Create new record | JSON omitting Auto-inc PK |
| `PUT` | `/api/:entity/:id` | Edit entire specific record | JSON omitting PK |
| `DELETE` | `/api/:entity/:id` | Delete specific record | N/A |

### Junction / Relationship Routes
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/emergencies/:id/relationships` | Fetch all junction records assigned to specific Emergency |
| `POST` | `/api/relationships/:table` | Append a junction assignment mapping record |
| `DELETE` | `/api/relationships/:table?FK1=val&FK2=val` | Delete a specific junction linkage record |
