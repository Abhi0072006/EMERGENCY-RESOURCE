import React, { useState, useEffect } from 'react';
import { fetchAll, createRecord, updateRecord, deleteRecord, fetchRelationships, returnResource } from '../services/api';

const GenericDashboard = ({ title, entityPath, primaryKey, columns }) => {
  const [data, setData] = useState([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [formData, setFormData] = useState({});
  const [editingId, setEditingId] = useState(null);

  // Resource Allocation State (Specific to Emergencies)
  const [availableResources, setAvailableResources] = useState({ 'fire-forces': [], police: [], ambulances: [] });
  const [allocations, setAllocations] = useState([]);
  
  // Manage Resources Modal State
  const [manageResourcesId, setManageResourcesId] = useState(null);
  const [emergencyRelationships, setEmergencyRelationships] = useState({ fire: [], police: [], ambulance: [] });
  const [relLoading, setRelLoading] = useState(false);

  useEffect(() => {
    loadData();
    document.body.className = `theme-${entityPath}`;
    return () => { document.body.className = ''; };
  }, [entityPath]);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetchAll(entityPath);
      setData(res);
      
      // If emergencies, fetch resources for allocation dropdowns
      if (entityPath === 'emergencies') {
        const fire = await fetchAll('fire-forces');
        const pol = await fetchAll('police');
        const amb = await fetchAll('ambulances');
        setAvailableResources({ 'fire-forces': fire, police: pol, ambulances: amb });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCreateNew = () => {
    const initialData = {};
    columns.forEach(col => {
      if (col.autoNow) {
        const now = new Date();
        initialData[col.key] = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
      }
      if (col.type === 'select' && col.options?.length > 0) {
        initialData[col.key] = col.options[0];
      }
    });
    setFormData(initialData);
    setEditingId(null);
    setAllocations([]);
    setIsModalOpen(true);
  };

  const handleEdit = (record) => {
    const formattedRecord = { ...record };
    columns.forEach(col => {
      if (col.type === 'datetime-local' && formattedRecord[col.key]) {
        try {
          const d = new Date(formattedRecord[col.key]);
          formattedRecord[col.key] = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        } catch(e) {}
      }
    });
    setFormData(formattedRecord);
    setEditingId(record[primaryKey]);
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this record?')) {
      try {
        await deleteRecord(entityPath, id);
        loadData();
      } catch(err) {
         alert('Failed to delete. It might be referenced by a relationship table.');
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateRecord(entityPath, editingId, formData);
      } else {
        const payload = { ...formData };
        if (entityPath === 'emergencies') {
          payload.allocations = allocations;
        }
        await createRecord(entityPath, payload);
      }
      setIsModalOpen(false);
      loadData();
    } catch (err) {
      alert(err.response?.data?.error || 'Operation failed. Please check inputs.');
      console.error(err);
    }
  };

  const addAllocation = (type) => {
    setAllocations([...allocations, { type, units: 1 }]);
  };

  const updateAllocation = (index, field, value) => {
    const updated = [...allocations];
    updated[index][field] = value;
    setAllocations(updated);
  };

  const removeAllocation = (index) => {
    const updated = [...allocations];
    updated.splice(index, 1);
    setAllocations(updated);
  };

  const openManageResources = async (id) => {
    setManageResourcesId(id);
    setRelLoading(true);
    try {
      const rels = await fetchRelationships(id);
      setEmergencyRelationships(rels);
    } catch (err) {
      console.error(err);
    } finally {
      setRelLoading(false);
    }
  };

  const handleReturnResource = async (junction_id, type) => {
    if(!window.confirm('Mark this resource as completed/returned?')) return;
    try {
      await returnResource(junction_id, type);
      // reload relationships
      const rels = await fetchRelationships(manageResourcesId);
      setEmergencyRelationships(rels);
      // optionally reload main data in background
      loadData();
    } catch(err) {
       alert(err.response?.data?.error || 'Failed to return resource');
    }
  };

  // Filter Data
  const filteredData = data.filter((row) => 
    Object.values(row).some(val => 
      String(val).toLowerCase().includes(search.toLowerCase())
    )
  );

  const renderCell = (col, value) => {
    const valStr = String(value).toLowerCase();
    
    if (col.key === 'severity_level' || col.label.toLowerCase() === 'severity') {
      let colorClass = 'badge-default';
      if (valStr === 'high' || valStr === 'critical') colorClass = 'badge-high';
      else if (valStr === 'medium' || valStr === 'moderate') colorClass = 'badge-medium';
      else if (valStr === 'low' || valStr === 'minor') colorClass = 'badge-low';
      return <span className={`badge ${colorClass}`}>{value}</span>;
    }
    
    if (col.key === 'junction_status') {
      let colorClass = 'badge-default';
      const displayVal = valStr === 'assigned' ? 'In Progress' : 'Completed';
      if (displayVal === 'Completed') colorClass = 'badge-success';
      else if (displayVal === 'In Progress') colorClass = 'badge-warning';
      return <span className={`badge ${colorClass}`}>{displayVal}</span>;
    }

    if (col.key.includes('status') || col.label.toLowerCase().includes('status')) {
      let colorClass = 'badge-default';
      if (['accepted', 'active', 'ready', 'available', 'on duty', 'completed'].includes(valStr)) colorClass = 'badge-success';
      else if (['rejected', 'busy', 'in use', 'full'].includes(valStr)) colorClass = 'badge-high';
      else if (['pending', 'assigned'].includes(valStr)) colorClass = 'badge-warning';
      return <span className={`badge ${colorClass}`}>{value}</span>;
    }

    if (col.type === 'number' && typeof value === 'number' && (col.key.includes('available') || col.key.includes('capacity'))) {
       if (value > 0) return <span className="badge badge-success">{value} Avail</span>;
       else return <span className="badge badge-high">Full / Busy</span>;
    }
    
    return value;
  };

  const renderHeaderStats = () => {
    if (!data || data.length === 0) return null;
    let label = ''; let count = 0;
    if (entityPath === 'emergencies') { label = 'Active Cases'; count = data.filter(r => r.status && r.status !== 'Rejected').length; }
    else if (entityPath === 'fire-forces') { label = 'Ready Fire Trucks'; count = data.reduce((s, r) => s + (Number(r.available_trucks)||0), 0); }
    else if (entityPath === 'police') { label = 'Available Police Units'; count = data.reduce((s, r) => s + (Number(r.available_units)||0), 0); }
    else if (entityPath === 'ambulances') { label = 'Ready Ambulances'; count = data.filter(r => String(r.availability_status).toLowerCase() === 'ready').length; }
    else if (entityPath === 'hospitals') { label = 'Available Hospital Beds'; count = data.reduce((s, r) => s + (Number(r.available_beds)||0), 0); }
    else if (entityPath === 'responders') { label = 'Active Personnel'; count = data.length; }
    
    if(!label) return null;
    return <div className="header-stats"><span className="badge badge-medium" style={{fontSize: '14px', padding: '8px 16px', background: 'var(--primary)', color: 'white'}}>{label}: {count}</span></div>;
  };


  return (
    <div className={`dashboard-container theme-${entityPath}`}>
      <div className="header glass">
        <div className="header-info">
          <h1>{title}</h1>
          <p>Manage {title.toLowerCase()}</p>
        </div>
        {renderHeaderStats()}
        <button className="btn-primary custom-shadow" onClick={handleCreateNew}>
          + New Record
        </button>
      </div>

      <div className="table-controls glass">
        <input 
          type="text" 
          placeholder="Search records..." 
          className="search-bar"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="table-wrapper glass customScroll">
        {loading ? (
          <div className="loader">Loading Data...</div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                {columns.map(col => <th key={col.key}>{col.label}</th>)}
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredData.length > 0 ? filteredData.map((row) => (
                <tr key={row[primaryKey]}>
                  {columns.map(col => (
                    <td key={col.key}>
                      {renderCell(col, row[col.key])}
                    </td>
                  ))}
                  <td className="actions-cell">
                    {entityPath === 'emergencies' && (
                       <button className="btn-sm btn-secondary" onClick={() => openManageResources(row[primaryKey])} style={{marginRight: '8px'}}>Resources</button>
                    )}
                    <button className="btn-sm btn-edit" onClick={() => handleEdit(row)}>Edit</button>
                    <button className="btn-sm btn-delete" onClick={() => handleDelete(row[primaryKey])}>Delete</button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={columns.length + 1} className="no-data">No records found</td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal" style={{maxHeight: '90vh', overflowY: 'auto'}}>
            <h2>{editingId ? 'Edit Record' : 'Create New Record'}</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                {columns.map(col => {
                  if (col.key === primaryKey && !editingId) return null; // Don't show PK input on create (assuming auto-increment)
                  return (
                    <div className="form-group" key={col.key}>
                      <label>{col.label}</label>
                      {col.type === 'select' ? (
                        <select
                          name={col.key}
                          value={formData[col.key] || ''}
                          onChange={handleInputChange}
                          required={col.key !== primaryKey}
                          disabled={col.key === primaryKey}
                        >
                          <option value="" disabled>Select {col.label}</option>
                          {col.options?.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      ) : (
                        <input 
                          type={col.type || "text"} 
                          name={col.key}
                          value={formData[col.key] || ''}
                          onChange={handleInputChange}
                          required={col.key !== primaryKey}
                          disabled={col.key === primaryKey}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
              
              {/* Resource Allocations Section (Only for Creating Emergencies) */}
              {entityPath === 'emergencies' && !editingId && (
                <div className="allocations-section" style={{marginTop: '20px', padding: '15px', background: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: '12px'}}>
                  <h3 style={{marginBottom: '15px', color: 'var(--primary)', borderBottom: '1px solid #e5e7eb', paddingBottom: '10px'}}>Required Resources Allocation</h3>
                  {allocations.map((alloc, idx) => (
                    <div key={idx} style={{display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'flex-end'}}>
                      <div className="form-group" style={{flex: 1, marginBottom: 0}}>
                        <label>Resource Type</label>
                        <select value={alloc.type} onChange={(e) => updateAllocation(idx, 'type', e.target.value)} required>
                          <option value="fire-forces">Fire Force</option>
                          <option value="police">Police</option>
                          <option value="ambulances">Ambulance</option>
                        </select>
                      </div>
                      <div className="form-group" style={{flex: 1, marginBottom: 0}}>
                        <label>Total Units Needed</label>
                        <input type="number" min="1" value={alloc.units} onChange={(e) => updateAllocation(idx, 'units', parseInt(e.target.value))} required />
                      </div>
                      <button type="button" className="btn-sm btn-delete" style={{height: '42px'}} onClick={() => removeAllocation(idx)}>X</button>
                    </div>
                  ))}
                  <div style={{display: 'flex', gap: '10px', marginTop: '15px'}}>
                    <button type="button" className="btn-sm btn-secondary" onClick={() => addAllocation('fire-forces')}>+ Fire</button>
                    <button type="button" className="btn-sm btn-secondary" onClick={() => addAllocation('police')}>+ Police</button>
                    <button type="button" className="btn-sm btn-secondary" onClick={() => addAllocation('ambulances')}>+ Ambulance</button>
                  </div>
                </div>
              )}

              <div className="modal-actions" style={{marginTop: '25px'}}>
                <button type="button" className="btn-secondary" onClick={() => setIsModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Save changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {manageResourcesId && (
        <div className="modal-overlay">
          <div className="modal" style={{maxWidth: '700px'}}>
             <h2>Resource Work Status (Emergency ID: {manageResourcesId})</h2>
             {relLoading ? <p>Loading resources...</p> : (
               <div className="resource-status-lists">
                 {['fire', 'police', 'ambulance'].map(typeCategory => {
                    const relList = emergencyRelationships[typeCategory] || [];
                    if(relList.length === 0) return null;
                    const resTypeMap = { fire: 'fire-forces', police: 'police', ambulance: 'ambulances' };
                    return (
                      <div key={typeCategory} style={{marginBottom: '20px'}}>
                        <h4 style={{textTransform: 'capitalize', color: 'var(--primary)'}}>{typeCategory} Units</h4>
                        <table style={{width: '100%', marginTop: '10px', textAlign: 'left', borderCollapse: 'collapse'}}>
                          <thead>
                            <tr style={{borderBottom: '2px solid var(--glass-border)'}}>
                              <th style={{padding: '8px 0'}}>Resource Info</th>
                              <th>Allocated</th>
                              <th>Status</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {relList.map(rel => (
                               <tr key={rel.id} style={{borderBottom: '1px solid var(--glass-border)'}}>
                                 <td style={{padding: '10px 0'}}>{rel.station_name || rel.vehicle_number} <br/><small style={{opacity: 0.7}}>{rel.location||''}</small></td>
                                 <td>{rel.units_allocated}</td>
                                 <td>{renderCell({key: 'junction_status', label: 'Status'}, rel.status)}</td>
                                 <td>
                                   <select
                                     value={rel.status === 'completed' ? 'Completed / Returned' : 'In Progress'}
                                     onChange={(e) => {
                                       if (e.target.value === 'Completed / Returned' && rel.status !== 'completed') {
                                         handleReturnResource(rel.id, resTypeMap[typeCategory]);
                                       }
                                     }}
                                     disabled={rel.status === 'completed'}
                                     style={{
                                       appearance: 'none',
                                       backgroundColor: rel.status === 'completed' ? '#389e0d' : '#faad14',
                                       color: rel.status === 'completed' ? '#ffffff' : '#111827',
                                       border: 'none',
                                       padding: '6px 24px 6px 12px',
                                       borderRadius: '20px',
                                       cursor: rel.status === 'completed' ? 'not-allowed' : 'pointer',
                                       fontWeight: 'bold',
                                       fontSize: '12px',
                                       outline: 'none',
                                       transition: 'all 0.3s ease',
                                     }}
                                   >
                                     <option value="In Progress" style={{background: '#ffffff', color: '#111827'}}>In Progress</option>
                                     <option value="Completed / Returned" style={{background: '#ffffff', color: '#111827'}}>Completed / Returned</option>
                                   </select>
                                 </td>
                               </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )
                 })}
                 {(!emergencyRelationships.fire?.length && !emergencyRelationships.police?.length && !emergencyRelationships.ambulance?.length) && (
                   <p style={{fontStyle: 'italic', opacity: 0.7}}>No resources allocated for this emergency.</p>
                 )}
               </div>
             )}
             <div className="modal-actions" style={{marginTop: '20px'}}>
               <button type="button" className="btn-secondary" onClick={() => setManageResourcesId(null)}>Close</button>
             </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default GenericDashboard;
