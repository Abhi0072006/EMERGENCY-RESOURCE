import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import GenericDashboard from './components/GenericDashboard';
import Home from './components/Home';

function App() {
  const schemas = {
    emergencies: [
      { key: 'emergency_id', label: 'ID' },
      { key: 'emergency_type', label: 'Type' },
      { key: 'severity_level', label: 'Severity' },
      { key: 'location', label: 'Location' },
      { key: 'reported_time', label: 'Reported Time', type: 'datetime-local', autoNow: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Pending', 'Accepted', 'Rejected'] }
    ],
    fire_forces: [
      { key: 'fireforce_id', label: 'ID' },
      { key: 'station_name', label: 'Station Name' },
      { key: 'location', label: 'Location' },
      { key: 'contact_number', label: 'Contact' },
      { key: 'available_trucks', label: 'Trucks Available', type: 'number' }
    ],
    police: [
      { key: 'police_id', label: 'ID' },
      { key: 'station_name', label: 'Station Name' },
      { key: 'location', label: 'Location' },
      { key: 'contact_number', label: 'Contact' },
      { key: 'available_units', label: 'Units Available', type: 'number' }
    ],
    ambulances: [
      { key: 'ambulance_id', label: 'ID' },
      { key: 'vehicle_number', label: 'Vehicle No.' },
      { key: 'capacity', label: 'Capacity', type: 'number' },
      { key: 'availability_status', label: 'Status' }
    ],
    hospitals: [
      { key: 'hospital_id', label: 'ID' },
      { key: 'hospital_name', label: 'Hospital Name' },
      { key: 'location', label: 'Location' },
      { key: 'contact_number', label: 'Contact' },
      { key: 'available_beds', label: 'Available Beds', type: 'number' }
    ],
    responders: [
      { key: 'responder_id', label: 'ID' },
      { key: 'name', label: 'Name' },
      { key: 'role', label: 'Role' },
      { key: 'contact_number', label: 'Contact' }
    ]
  };

  return (
    <Router>
      <div className="app-layout">
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/emergencies" element={
              <GenericDashboard title="Emergencies Dashboard" entityPath="emergencies" primaryKey="emergency_id" columns={schemas.emergencies} />
            } />
            <Route path="/fire-forces" element={
              <GenericDashboard title="Fire Forces Operations" entityPath="fire-forces" primaryKey="fireforce_id" columns={schemas.fire_forces} />
            } />
            <Route path="/police" element={
              <GenericDashboard title="Police Stations Management" entityPath="police" primaryKey="police_id" columns={schemas.police} />
            } />
            <Route path="/ambulances" element={
              <GenericDashboard title="Ambulance Fleet" entityPath="ambulances" primaryKey="ambulance_id" columns={schemas.ambulances} />
            } />
            <Route path="/hospitals" element={
              <GenericDashboard title="Hospitals Network" entityPath="hospitals" primaryKey="hospital_id" columns={schemas.hospitals} />
            } />
            <Route path="/responders" element={
              <GenericDashboard title="Active Responders" entityPath="responders" primaryKey="responder_id" columns={schemas.responders} />
            } />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
