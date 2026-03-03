// dashboard.js - Refactored & Optimized Version
import { auth, db } from '../js/firebase-config.js';
import { onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import { doc, getDoc, collection, getDocs } from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js';
import { initTracking, trackPageView, trackNavigation } from '../js/utils/tracking.js';

// ============================================
// GLOBAL STATE
// ============================================
let currentUser = null;
let currentUserData = null;

// ============================================
// INITIALIZE TRACKING
// ============================================
initTracking(db);
console.log('✅ Tracking system initialized');

// ============================================
// LAZY LOADING IMAGES
// ============================================
function initLazyLoading() {
    const images = document.querySelectorAll('img[data-src]');
    
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                const src = img.getAttribute('data-src');
                
                img.src = src;
                img.classList.remove('image-loading');
                
                img.addEventListener('load', () => {
                    img.classList.add('loaded');
                    img.removeAttribute('data-src');
                });
                
                observer.unobserve(img);
            }
        });
    }, {
        root: null,
        rootMargin: '50px',
        threshold: 0.01
    });
    
    images.forEach(img => imageObserver.observe(img));
}

// ============================================
// AUTH STATE OBSERVER - Main Entry Point
// ============================================
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    console.log('✅ User logged in:', user.email);

    try {
        // Get user data from Firestore
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        
        if (!userDoc.exists()) {
            console.error('❌ User document not found');
            return;
        }

        const userData = userDoc.data();
        
        // Store in global state
        currentUser = user;
        currentUserData = userData;
        
        // Initialize UI
        updateUserProfile(userData, user);
        checkAdminAccess(userData.role);
        await loadDashboardStats();
        
        // Track page view
        await trackPageView(
            user.uid,
            userData.name || user.email,
            user.email,
            {
                pageName: 'Dashboard',
                category: 'navigation',
                pageUrl: window.location.href
            }
        );
        console.log('✅ Dashboard page view tracked');
        
        // Setup navigation tracking
        setupNavigationTracking();
        
        console.log('✅ Dashboard loaded successfully');
        
    } catch (error) {
        console.error('❌ Error loading dashboard:', error);
        alert('Terjadi kesalahan saat memuat dashboard. Silakan refresh halaman.');
    }
});

// ============================================
// UPDATE USER PROFILE
// ============================================
function updateUserProfile(userData, user) {
    const userNameEl = document.getElementById('userName');
    const userRoleEl = document.getElementById('userRole');
    const userAvatarEl = document.getElementById('userAvatar');
    
    if (userNameEl) {
        userNameEl.textContent = userData.name || user.email.split('@')[0];
    }
    
    if (userRoleEl) {
        const role = userData.jabatan || 'User';
        const roleText = role.charAt(0).toUpperCase() + role.slice(1);
        userRoleEl.textContent = roleText;
        
        // Visual indicator for admin
        if (role === 'admin' || role === 'superadmin') {
            userRoleEl.style.color = 'var(--accent)';
            userRoleEl.style.fontWeight = '700';
        }
    }
    
    if (userAvatarEl) {
        userAvatarEl.textContent = (userData.name || user.email).charAt(0).toUpperCase();
    }
}

// ============================================
// CHECK ADMIN ACCESS
// ============================================
function checkAdminAccess(userRole) {
    const adminMenu = document.getElementById('adminMenu');
    const adminMenuMobile = document.getElementById('adminMenuMobile');
    
    const isAdmin = userRole === 'admin' || userRole === 'superadmin';
    
    if (adminMenu) {
        adminMenu.style.display = isAdmin ? 'block' : 'none';
        console.log(isAdmin ? '✅ Admin menu enabled' : 'ℹ️ Admin menu hidden');
    }
    
    if (adminMenuMobile) {
        adminMenuMobile.style.display = isAdmin ? 'block' : 'none';
    }
}

// ============================================
// LOAD DASHBOARD STATISTICS
// ============================================
async function loadDashboardStats() {
    try {
        const collections = ['regulasi', 'materi', 'opini', 'tatakelola', 'apu'];
        
        // Parallel fetch for better performance
        const collectionPromises = collections.map(collectionName => 
            getDocs(collection(db, collectionName))
        );
        
        const snapshots = await Promise.all(collectionPromises);
        const totalDocs = snapshots.reduce((sum, snapshot) => sum + snapshot.size, 0);
        
        // Update documents stat
        const statDokumenEl = document.getElementById('statDokumen');
        if (statDokumenEl && totalDocs > 0) {
            statDokumenEl.textContent = totalDocs + '+';
        }
        
        // Count total users
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const statUsersEl = document.getElementById('statUsers');
        if (statUsersEl) {
            statUsersEl.textContent = usersSnapshot.size + '+';
        }
        
        console.log('✅ Stats loaded:', { 
            documents: totalDocs, 
            users: usersSnapshot.size 
        });
        
    } catch (error) {
        console.error('❌ Error loading stats:', error);
    }
}

// ============================================
// SETUP NAVIGATION TRACKING
// ============================================
function setupNavigationTracking() {
    document.querySelectorAll('a[href]').forEach(link => {
        const href = link.getAttribute('href');
        
        // Skip anchor links and javascript: links
        if (!href || href.startsWith('#') || href.startsWith('javascript:')) {
            return;
        }
        
        link.addEventListener('click', async function(e) {
            const targetText = this.textContent.trim();
            const targetUrl = href;
            
            // Determine category based on href
            const category = determineCategory(href);
            
            try {
                await trackNavigation(
                    currentUser.uid,
                    currentUserData.name || currentUser.email,
                    currentUser.email,
                    {
                        category: category,
                        fromPage: 'Dashboard',
                        targetPage: targetText,
                        targetUrl: targetUrl
                    }
                );
                console.log('✅ Navigation tracked:', targetText);
            } catch (error) {
                console.error('❌ Error tracking navigation:', error);
            }
        });
    });
    
    console.log('✅ Navigation tracking setup complete');
}

// Helper: Determine category from URL
function determineCategory(href) {
    const categoryMap = {
        'regulasi': 'regulasi',
        'materi': 'materi',
        'apu': 'apu',
        'opini': 'opini',
        'tatakelola': 'tatakelola',
        'admin': 'admin'
    };
    
    for (const [key, value] of Object.entries(categoryMap)) {
        if (href.includes(key)) return value;
    }
    
    return 'navigation';
}

// ============================================
// LOGOUT HANDLERS
// ============================================
function setupLogoutButtons() {
    const logoutBtn = document.getElementById('logoutBtn');
    const logoutBtnMobile = document.getElementById('logoutBtnMobile');
    
    const handleLogout = async (e) => {
        e.preventDefault();
        
        if (!confirm('Yakin ingin keluar?')) {
            return;
        }
        
        try {
            // Track logout action
            if (currentUser && currentUserData) {
                await trackNavigation(
                    currentUser.uid,
                    currentUserData.name || currentUser.email,
                    currentUser.email,
                    {
                        category: 'authentication',
                        fromPage: 'Dashboard',
                        targetPage: 'Logout',
                        targetUrl: 'index.html'
                    }
                );
                console.log('✅ Logout tracked');
            }
            
            await signOut(auth);
            console.log('✅ Logout successful');
            window.location.href = 'index.html';
            
        } catch (error) {
            console.error('❌ Logout error:', error);
            alert('Gagal logout. Silakan coba lagi.');
        }
    };
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
    
    if (logoutBtnMobile) {
        logoutBtnMobile.addEventListener('click', handleLogout);
    }
}

// ============================================
// MOBILE MENU HANDLER
// ============================================
function setupMobileMenu() {
    const hamburger = document.getElementById('hamburger');
    const mobileMenu = document.getElementById('mobileMenu');
    const mobileMenuOverlay = document.getElementById('mobileMenuOverlay');
    const mobileMenuClose = document.getElementById('mobileMenuClose');
    
    function openMobileMenu() {
        mobileMenu?.classList.add('active');
        mobileMenuOverlay?.classList.add('active');
        hamburger?.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
    
    function closeMobileMenu() {
        mobileMenu?.classList.remove('active');
        mobileMenuOverlay?.classList.remove('active');
        hamburger?.classList.remove('active');
        document.body.style.overflow = '';
    }
    
    hamburger?.addEventListener('click', openMobileMenu);
    mobileMenuClose?.addEventListener('click', closeMobileMenu);
    mobileMenuOverlay?.addEventListener('click', closeMobileMenu);
    
    // Close mobile menu when clicking a link
    document.querySelectorAll('.mobile-menu-content a').forEach(link => {
        link.addEventListener('click', function() {
            // Don't close if it's a dropdown toggle
            if (!this.onclick) {
                closeMobileMenu();
            }
        });
    });
}

// ============================================
// MOBILE DROPDOWN TOGGLE
// ============================================
window.toggleMobileDropdown = function(element) {
    event.preventDefault();
    const parent = element.parentElement;
    parent?.classList.toggle('active');
};

// ============================================
// SMOOTH SCROLL
// ============================================
function setupSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            
            if (href !== '#' && href.length > 1) {
                const target = document.querySelector(href);
                if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ 
                        behavior: 'smooth', 
                        block: 'start' 
                    });
                }
            }
        });
    });
}

// ============================================
// NAVBAR SCROLL EFFECT
// ============================================
function setupNavbarScroll() {
    const navbar = document.querySelector('.navbar');
    
    if (!navbar) return;
    
    window.addEventListener('scroll', () => {
        if (window.pageYOffset > 0) {
            navbar.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
        } else {
            navbar.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)';
        }
    });
}

// ============================================
// CAROUSEL AUTO-ROTATE
// ============================================
function setupCarousels() {
    const carousels = document.querySelectorAll('.card-carousel');
    
    carousels.forEach(carousel => {
        const dots = carousel.querySelectorAll('.carousel-dot');
        if (dots.length === 0) return;
        
        let currentIndex = 0;
        
        // Auto-rotate every 5 seconds
        const intervalId = setInterval(() => {
            dots[currentIndex]?.classList.remove('active');
            currentIndex = (currentIndex + 1) % dots.length;
            dots[currentIndex]?.classList.add('active');
        }, 5000);
        
        // Manual dot click
        dots.forEach((dot, index) => {
            dot.addEventListener('click', () => {
                dots[currentIndex]?.classList.remove('active');
                currentIndex = index;
                dots[currentIndex]?.classList.add('active');
            });
        });
        
        // Cleanup on page unload
        window.addEventListener('beforeunload', () => {
            clearInterval(intervalId);
        });
    });
}

// ============================================
// INITIALIZE ON DOM LOAD
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 Initializing SIPUMA Dashboard...');
    
    // Initialize all UI components
    initLazyLoading();
    setupLogoutButtons();
    setupMobileMenu();
    setupSmoothScroll();
    setupNavbarScroll();
    setupCarousels();
    
    console.log('✅ Dashboard UI initialized');
});

// ============================================
// DEBUG UTILITIES (Development Only)
// ============================================
if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    window.dashboardDebug = {
        auth,
        db,
        checkAdminAccess,
        loadDashboardStats,
        getCurrentUser: () => currentUser,
        getCurrentUserData: () => currentUserData,
        reloadStats: loadDashboardStats
    };
    console.log('🔧 Debug utilities available at window.dashboardDebug');
}