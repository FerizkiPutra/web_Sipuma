// js/firebase-config.js
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';

const firebaseConfig = {
    apiKey: "AIzaSyCDParj2BEvcd2K7eGr1_ZfeY4BpG5atcQ",
    authDomain: "visitbpr.firebaseapp.com",
    projectId: "visitbpr",
    storageBucket: "visitbpr.firebasestorage.app",
    messagingSenderId: "50375276690",
    appId: "1:50375276690:web:c3a1a86503b7880c390e4b",
    measurementId: "G-C8MBQLR751"
};

// Initialize Firebase ONCE
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Export untuk digunakan di file lain
export { app, auth, db };