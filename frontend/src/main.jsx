import React from 'react';
import ReactDOM from 'react-dom/client';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import App from './App.jsx';
import './styles/app.css';

dayjs.extend(customParseFormat);

// Che do nhe cho may cau hinh yeu / tiet kiem du lieu: tat hieu ung chuyen dong, bong do, lam mo nen.
const nav = navigator;
const lite = (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4)
  || (nav.deviceMemory && nav.deviceMemory <= 4)
  || nav.connection?.saveData
  || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (lite) document.documentElement.classList.add('lite');
window.__VNPT_LITE__ = !!lite;
dayjs.locale('vi');

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
