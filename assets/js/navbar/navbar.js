/**
 * NAVBAR COMPONENT SCRIPT
 * Reusable untuk semua halaman
 * 
 * Dependencies: Firebase Auth
 * Usage: Panggil initNavbar(config) setelah load
 */

// Navbar configuration interface
let navbarConfig = {
    currentPage: '',
    basePath: '',
    logoPath: '',
    auth: null,
    db: null,
    onLogout: null
};

/**
 * Initialize navbar dengan konfigurasi
 * @param {Object} config - Configuration object
 * @param {string} config.currentPage - Current page identifier ('beranda', 'kepatuhan', etc)
 * @param {string} config.basePath - Base path untuk navigation (e.g., '../' untuk subfolder)
 * @param {string} config.logoPath - Path ke logo image
 * @param {Object} config.auth - Firebase auth instance
 * @param {Object} config.db - Firestore instance
 * @param {Function} config.onLogout - Callback function untuk logout
 */
function initNavbar(config) {
    navbarConfig = { ...navbarConfig, ...config };
    
    // Set paths
    setupNavigationPaths();
    
    // Set active menu
    setActiveMenu();
    
    // Setup hamburger menu
    setupMobileMenu();
    
    // Setup scroll effect
    setupScrollEffect();
    
    // Setup logout if auth is provided
    if (navbarConfig.auth) {
        setupLogout();
    }
    
    console.log('✅ Navbar initialized for:', navbarConfig.currentPage);
}

/**
 * Setup navigation paths based on basePath
 */
function setupNavigationPaths() {
    const base = navbarConfig.basePath;
    
    // Set logo
    const logo = document.getElementById('navLogo');
    if (logo) {
        logo.src = navbarConfig.logoPath || `${base}assets/images/logo/Logo.png`;
    }
    
    // Set main navigation links
    const links = {
        'navBeranda': `${base}app.html`,
        'navBerandaMobile': `${base}app.html`,
        'navKepatuhan': `${base}kepatuhan/kepatuhan.html`,
        'navManajemenRisiko': `${base}pages/manajemen-risiko.html`,
        'navApuPpt': `${base}pages/apu-ppt.html`,
        'logoutBtn': `${base}index.html`,
        'logoutBtnMobile': `${base}index.html`
    };
    
    Object.keys(links).forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.href = links[id];
        }
    });
}

/**
 * Set active menu based on current page
 */
function setActiveMenu() {
    const page = navbarConfig.currentPage.toLowerCase();
    
    // Map of page to menu ID
    const menuMap = {
        'beranda': 'navBeranda',
        'kepatuhan': 'navKepatuhan',
        'manajemen-risiko': 'navManajemenRisiko',
        'apu-ppt': 'navApuPpt'
    };
    
    const activeMenuId = menuMap[page];
    if (activeMenuId) {
        const activeMenu = document.getElementById(activeMenuId);
        if (activeMenu) {
            activeMenu.style.color = 'var(--primary)';
        }
    }
}

/**
 * Setup mobile menu functionality
 */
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

    // Close menu when clicking non-dropdown links
    document.querySelectorAll('.mobile-menu-content a').forEach(link => {
        link.addEventListener('click', function(e) {
            if (!this.parentElement.classList.contains('mobile-dropdown')) {
                closeMobileMenu();
            }
        });
    });
}

/**
 * Toggle mobile dropdown
 * @param {HTMLElement} element - The clicked element
 */
window.toggleMobileDropdown = function(element) {
    const parent = element.parentElement;
    parent.classList.toggle('active');
    
    // Close other dropdowns at the same level
    const siblings = parent.parentElement.children;
    for (let sibling of siblings) {
        if (sibling !== parent && sibling.classList.contains('mobile-dropdown')) {
            sibling.classList.remove('active');
        }
    }
};

/**
 * Setup navbar scroll effect
 */
function setupScrollEffect() {
    window.addEventListener('scroll', () => {
        const navbar = document.querySelector('.navbar');
        if (!navbar) return;
        
        const currentScroll = window.pageYOffset;

        if (currentScroll <= 0) {
            navbar.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.05)';
        } else {
            navbar.style.boxShadow = '0 2px 20px rgba(0, 0, 0, 0.1)';
        }
    });
}

/**
 * Setup logout functionality
 */
function setupLogout() {
    const logoutBtn = document.getElementById('logoutBtn');
    const logoutBtnMobile = document.getElementById('logoutBtnMobile');
    
    async function handleLogout(e) {
        e.preventDefault();
        
        if (confirm('Yakin ingin keluar?')) {
            try {
                // Call custom logout callback if provided
                if (navbarConfig.onLogout) {
                    await navbarConfig.onLogout();
                }
                
                // Sign out from Firebase
                if (navbarConfig.auth && navbarConfig.auth.signOut) {
                    await navbarConfig.auth.signOut();
                }
                
                console.log('✅ Logout successful');
                window.location.href = `${navbarConfig.basePath}index.html`;
            } catch (error) {
                console.error('❌ Logout error:', error);
                alert('Gagal logout. Silakan coba lagi.');
            }
        }
    }
    
    logoutBtn?.addEventListener('click', handleLogout);
    logoutBtnMobile?.addEventListener('click', handleLogout);
}

/**
 * Update user info in navbar
 * @param {Object} userData - User data object
 * @param {string} userData.name - User's display name
 * @param {string} userData.role - User's role/jabatan
 * @param {string} userData.email - User's email (fallback)
 */
function updateUserInfo(userData) {
    const userName = document.getElementById('userName');
    const userRole = document.getElementById('userRole');
    const userAvatar = document.getElementById('userAvatar');
    
    if (userName) {
        userName.textContent = userData.name || userData.email?.split('@')[0] || 'User';
    }
    
    if (userRole) {
        userRole.textContent = userData.role || userData.jabatan || 'User';
    }
    
    if (userAvatar) {
        const name = userData.name || userData.email || 'U';
        userAvatar.textContent = name.charAt(0).toUpperCase();
    }
}

/**
 * Load navbar from external HTML file
 * @param {string} navbarPath - Path to navbar HTML file
 * @param {Object} config - Navbar configuration
 * @returns {Promise}
 */
async function loadNavbar(navbarPath, config) {
    try {
        const response = await fetch(navbarPath);
        const html = await response.text();
        
        // Insert navbar HTML at the beginning of body
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = html;
        
        // Insert all navbar elements
        while (tempDiv.firstChild) {
            document.body.insertBefore(tempDiv.firstChild, document.body.firstChild);
        }
        
        // Initialize navbar after insertion
        initNavbar(config);
        
        console.log('✅ Navbar loaded from:', navbarPath);
        return true;
    } catch (error) {
        console.error('❌ Error loading navbar:', error);
        return false;
    }
}

// Export functions for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        initNavbar,
        updateUserInfo,
        loadNavbar
    };
}

// Make functions globally available
window.initNavbar = initNavbar;
window.updateUserInfo = updateUserInfo;
window.loadNavbar = loadNavbar;