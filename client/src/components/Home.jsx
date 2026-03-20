import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiAlertTriangle, FiShield, FiHeart, FiActivity, FiTruck, FiMapPin, FiUsers } from 'react-icons/fi';
import { fetchAll } from '../services/api';

const Home = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    activeEmergencies: 0,
    fireUnits: 0,
    policeUnits: 0,
    hospitalBeds: 0
  });

  useEffect(() => {
    let isMounted = true;
    const loadStats = async () => {
      try {
        const [emergencies, fireForces, police, hospitals] = await Promise.all([
          fetchAll('emergencies'),
          fetchAll('fire-forces'),
          fetchAll('police'),
          fetchAll('hospitals')
        ]);

        if (isMounted) {
          // Count active emergencies (assuming 'Rejected' means it's closed/invalid)
          const activeEmerge = emergencies.filter(e => e.status !== 'Rejected' && String(e.status).toLowerCase() !== 'resolved').length;
          // Sum up resources
          const fire = fireForces.reduce((sum, f) => sum + (Number(f.available_trucks) || 0), 0);
          const pol = police.reduce((sum, p) => sum + (Number(p.available_units) || 0), 0);
          const beds = hospitals.reduce((sum, h) => sum + (Number(h.available_beds) || 0), 0);

          setStats({
            activeEmergencies: activeEmerge,
            fireUnits: fire,
            policeUnits: pol,
            hospitalBeds: beds
          });
        }
      } catch (err) {
        console.error('Failed to load dashboard statistics', err);
      }
    };
    
    loadStats();
    return () => { isMounted = false; };
  }, []);

  return (
    <div className="home-container fade-in-up">
      {/* Hero Section */}
      <section className="hero-section glass">
        <div className="hero-bg"></div>
        <div className="hero-content">
          <h1><span>Emergency Resource Allocation</span></h1>
          <p>
            Fast Response. Smart Allocation. Saving Lives.<br/>
            The central platform for coordinating emergency services in real-time.
          </p>
          <button className="btn-primary" onClick={() => navigate('/emergencies')} style={{ fontSize: '16px', padding: '14px 28px' }}>
            Go to Dashboard <FiActivity style={{ marginLeft: '4px' }}/>
          </button>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="stats-grid">
        <div className="stat-card glass">
          <div className="stat-icon red"><FiAlertTriangle /></div>
          <div className="stat-info">
            <h3>{stats.activeEmergencies}</h3>
            <p>Active Emergencies</p>
          </div>
        </div>
        <div className="stat-card glass">
          <div className="stat-icon yellow"><FiTruck /></div>
          <div className="stat-info">
            <h3>{stats.fireUnits}</h3>
            <p>Fire Units Available</p>
          </div>
        </div>
        <div className="stat-card glass">
          <div className="stat-icon blue"><FiShield /></div>
          <div className="stat-info">
            <h3>{stats.policeUnits}</h3>
            <p>Police Units Active</p>
          </div>
        </div>
        <div className="stat-card glass">
          <div className="stat-icon green"><FiHeart /></div>
          <div className="stat-info">
            <h3>{stats.hospitalBeds}</h3>
            <p>Hospital Beds Ready</p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features-grid">
        <div className="feature-card glass">
          <h3><FiMapPin color="var(--primary)" size={24}/> Real-time Tracking</h3>
          <p>Instantly pinpoint emergencies on the map and route the closest appropriate units to minimize response times and save critical moments.</p>
        </div>
        <div className="feature-card glass">
          <h3><FiTruck color="var(--warning)" size={24}/> Resource Allocation</h3>
          <p>Smart dispatching of Fire, Police, and Medical units based on availability, capacity, and the specific requirements of each crisis.</p>
        </div>
        <div className="feature-card glass">
          <h3><FiUsers color="var(--secondary)" size={24}/> Responder Management</h3>
          <p>Seamlessly coordinate between field agents, dispatchers, and hospital staff with a unified communication and status tracking system.</p>
        </div>
      </section>
    </div>
  );
};

export default Home;
