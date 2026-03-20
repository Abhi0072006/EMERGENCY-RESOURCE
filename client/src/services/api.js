import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5001/api'
});

export const fetchAll = async (path) => {
  const { data } = await api.get(`/${path}`);
  return data;
};

export const createRecord = async (path, payload) => {
  const { data } = await api.post(`/${path}`, payload);
  return data;
};

export const updateRecord = async (path, id, payload) => {
  const { data } = await api.put(`/${path}/${id}`, payload);
  return data;
};

export const deleteRecord = async (path, id) => {
  const { data } = await api.delete(`/${path}/${id}`);
  return data;
};

export const fetchRelationships = async (id) => {
  const { data } = await api.get(`/emergencies/${id}/relationships`);
  return data;
};

export const returnResource = async (junction_id, type) => {
  const { data } = await api.post('/return_resource', { junction_id, type });
  return data;
};

export default api;
