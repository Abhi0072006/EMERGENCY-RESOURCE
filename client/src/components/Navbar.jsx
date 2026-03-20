import React from 'react';
import { NavLink } from 'react-router-dom';
import { FiHome, FiAlertCircle, FiShield, FiHeart, FiActivity, FiUsers, FiTruck } from 'react-icons/fi';

const Navbar = () => {
  const links = [
    { name: 'Dashboard', path: '/', icon: <FiHome /> },
    { name: 'Emergencies', path: '/emergencies', icon: <FiAlertCircle /> },
    { name: 'Fire Forces', path: '/fire-forces', icon: <FiTruck /> },
    { name: 'Police', path: '/police', icon: <FiShield /> },
    { name: 'Ambulances', path: '/ambulances', icon: <FiHeart /> },
    { name: 'Hospitals', path: '/hospitals', icon: <FiActivity /> },
    { name: 'Responders', path: '/responders', icon: <FiUsers /> },
  ];

  return (
    <nav className="sidebar glass">
      <div className="brand">
        <h2>ERAS</h2>
        <span>Emergency Allocation</span>
      </div>
      <ul className="nav-links">
        {links.map((link) => (
          <li key={link.path}>
            <NavLink to={link.path} className={({ isActive }) => (isActive ? 'active' : '')}>
              <span style={{ fontSize: '18px', display: 'flex' }}>{link.icon}</span>
              {link.name}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
};

export default Navbar;
