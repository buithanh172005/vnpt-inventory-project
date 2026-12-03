import axios from 'axios';
const axiosClient = axios.create({baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',headers:{'Content-Type':'application/json'}});
axiosClient.interceptors.request.use(config=>{const token=localStorage.getItem('vnpt_access_token');if(token)config.headers.Authorization=`Bearer ${token}`;return config;});
axiosClient.interceptors.response.use(r=>r,error=>{if(error.response?.status===401){localStorage.removeItem('vnpt_access_token');localStorage.removeItem('vnpt_user');}return Promise.reject(error);});
export default axiosClient;
