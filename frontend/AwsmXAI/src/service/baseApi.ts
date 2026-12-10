import axios from 'axios';

const base_url = "http://localhost:8080"

const apiClient = axios.create({
  baseURL: base_url,
  withCredentials: true, 
  timeout: 10000,       
  headers: {
    'Content-Type': 'application/json',
  },
});

export default apiClient