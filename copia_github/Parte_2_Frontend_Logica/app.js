// -----------------------------------------------------------------------------
// STATE & INIT
// -----------------------------------------------------------------------------
let state = {
    view: 'login', // Por defecto inicia en el login si no hay sesión
    currentUser: null,
    cart: [],
    booking: {
        serviceId: null,
        barberId: null,
        date: null,
        time: null,
        code: null
    },
    reschedulingCode: null, // Si tiene valor, estamos reagendando esta cita
    adminMode: false,
    barberMode: false,
    selectedBarberId: null
};

const appContainer = document.getElementById('main-content');
const header = document.getElementById('main-header');
const navProfileBtn = document.getElementById('nav-profile-btn');

async function init() {
    const savedUser = sessionStorage.getItem('reach_session');
    if (savedUser) state.currentUser = JSON.parse(savedUser);
    
    const adminSession = sessionStorage.getItem('reach_admin');
    if (adminSession) state.adminMode = true;

    const barberSession = sessionStorage.getItem('reach_barber');
    if (barberSession) {
        state.barberMode = true;
        state.selectedBarberId = barberSession;
    }

    if (state.currentUser || state.adminMode || state.barberMode) {
        state.view = 'hero';
    }

    await render();
}

// -----------------------------------------------------------------------------
// UI COMPONENTS (TOASTS & MODALS)
// -----------------------------------------------------------------------------
function sendTelegramNotification(message) {
    console.log("[TELEGRAM API CALLED] " + message);
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<i class="ph ph-telegram-logo"></i> <div>${message}</div>`;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease-in reverse forwards';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// Configuración de EmailJS
const EMAILJS_SERVICE_ID = "service_ewjcmwi";
const EMAILJS_TEMPLATE_REG = "template_00bsgef";
const EMAILJS_TEMPLATE_BOOK = "template_00bsgef";

function sendEmailNotification(toName, toEmail, subject, message, extraParams = {}) {
    if (!EMAILJS_SERVICE_ID || EMAILJS_SERVICE_ID.includes("TU_")) {
        console.warn("EmailJS no configurado correctamente. El correo para " + toEmail + " no se envió.");
        return;
    }

    const templateParams = {
        title: subject,
        name: toName,
        email: toEmail,
        to_email: toEmail,
        message: message,
        ...extraParams
    };

    emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_REG, templateParams)
        .then(() => {
            console.log("Email enviado exitosamente a " + toEmail);
        })
        .catch((error) => {
            console.error("Error al enviar email:", error);
        });
}

// Global Custom Modal logic
function openModal(title, contentHtml) {
    const modal = document.getElementById('custom-modal');
    const content = document.getElementById('custom-modal-content');
    content.innerHTML = `
        <div class="modal-title">${title}</div>
        ${contentHtml}
    `;
    modal.style.display = 'flex';
}

function closeModal() {
    document.getElementById('custom-modal').style.display = 'none';
}

function showConfirm(title, message, onConfirm) {
    window._onModalConfirm = () => {
        closeModal();
        if(onConfirm) onConfirm();
    };
    const html = `
        <p style="margin-bottom:2rem;">${message}</p>
        <div class="modal-actions">
            <button class="btn" onclick="closeModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="window._onModalConfirm()">Aceptar</button>
        </div>
    `;
    openModal(title, html);
}

// -----------------------------------------------------------------------------
// RENDER ENGINE
// -----------------------------------------------------------------------------
async function render() {
    // Solo mostramos el loader si la carga tarda más de 300ms
    const loaderTimeout = setTimeout(() => {
        appContainer.innerHTML = '<div class="text-center" style="margin-top:5rem;"><div class="loader"></div><p>Cargando experiencia...</p></div>';
    }, 300);
    
    if (!state.currentUser && !state.adminMode && !state.barberMode) {
        state.view = 'login';
    }

    header.style.display = state.view === 'login' ? 'none' : 'flex';
    navProfileBtn.innerText = state.adminMode ? 'Admin Panel' : (state.barberMode ? 'Barber Panel' : (state.currentUser ? 'Perfil' : 'Ingresar'));

    let html = '';
    try {
        switch(state.view) {
            case 'login': html = await renderLogin(); break;
            case 'hero': html = renderHero(); break;
            case 'profile': html = await renderProfile(); break;
            case 'admin': html = await renderAdmin(); break;
            case 'barber': html = await renderBarberPanel(); break;
            case 'store': html = await renderStore(); break;
            
            // Booking Flow
            case 'booking-service': html = await renderBookingService(); break;
            case 'booking-barber': html = await renderBookingBarber(); break;
            case 'booking-time': html = await renderBookingTime(); break;
            case 'booking-success': html = renderBookingSuccess(); break;
        }
    } catch (err) {
        console.error("Error en render:", err);
        html = '<div class="text-center" style="margin-top:5rem;"><p>Error al cargar la vista. Por favor recarga la página.</p></div>';
    } finally {
        clearTimeout(loaderTimeout);
    }
    
    appContainer.innerHTML = html;
}

async function navigate(view) {
    if (!state.currentUser && !state.adminMode && !state.barberMode) {
        state.view = 'login';
    } else if (view === 'profile' && state.adminMode) {
        state.view = 'admin';
    } else if (view === 'profile' && state.barberMode) {
        state.view = 'barber';
    } else {
        state.view = view;
    }
    await render();
}

// -----------------------------------------------------------------------------
// VIEWS - LOGIN DIRECTO
// -----------------------------------------------------------------------------
let authTab = 'login'; // 'login', 'register'

async function setAuthTab(tab) {
    authTab = tab;
    await render();
}

async function renderLogin() {
    const isLogin = authTab === 'login';
    let barbers = [];
    try {
        barbers = await mockData.getBarbers();
        if (!Array.isArray(barbers)) barbers = [];
    } catch (e) {
        barbers = [];
    }
    
    return `
        <div class="animate-fade-in" style="display:flex; flex-direction:column; align-items:center; margin-top:2rem;">
            <h2 class="gate-title">Acceso a The ReachBarbershop</h2>
            <p class="gate-subtitle">Por favor, identifícate para continuar</p>
            
            <div style="display:flex; gap:2rem; flex-wrap:wrap; justify-content:center; margin-top:2rem;">
                
                <!-- LOGIN / REGISTRO CLIENTE -->
                <div class="login-form" style="flex:1; min-width:300px; margin:0;">
                    <h3 class="step-title" style="border:none; text-align:center; font-size:1.5rem; margin-bottom:1.5rem; color:var(--accent-orange);">Usuario</h3>
                    <p style="color:var(--text-secondary); margin-bottom:1rem; text-align:center;">Acceso para clientes y nuevos registros.</p>
                    <div style="display:flex; margin-bottom:1.5rem;">
                        <button class="btn ${isLogin ? 'btn-primary' : ''}" style="flex:1; border-right:none;" onclick="setAuthTab('login')">Iniciar Sesión</button>
                        <button class="btn ${!isLogin ? 'btn-primary' : ''}" style="flex:1;" onclick="setAuthTab('register')">Registrarse</button>
                    </div>
                    
                    <button class="google-btn" onclick="mockGoogleLogin()">
                        <img src="https://img.icons8.com/color/24/000000/google-logo.png" alt="Google">
                        Continuar con Google
                    </button>
                    
                    <div class="divider">O USA TUS DATOS</div>
                    
                    ${isLogin ? `
                        <div class="input-group">
                            <label>Correo Electrónico</label>
                            <input type="email" id="auth-login-email" placeholder="Ej. juan@correo.com">
                        </div>
                        <div class="input-group">
                            <label>Contraseña</label>
                            <input type="password" id="auth-login-pwd" placeholder="*********">
                        </div>
                        <button class="btn btn-primary" style="width:100%; margin-top: 1rem;" onclick="mockLoginWithEmail()">Acceder</button>
                    ` : `
                        <div class="input-group">
                            <label>Nombre Completo</label>
                            <input type="text" id="auth-reg-name" placeholder="Ej. Juan Pérez">
                        </div>
                        <div class="input-group">
                            <label>Correo Electrónico</label>
                            <input type="email" id="auth-reg-email" placeholder="Ej. juan@correo.com">
                        </div>
                        <div class="input-group">
                            <label>Crear Contraseña</label>
                            <input type="password" id="auth-reg-pwd" placeholder="*********">
                        </div>
                        <button class="btn btn-primary" style="width:100%; margin-top: 1rem;" onclick="mockRegister()">Crear Cuenta</button>
                    `}
                </div>

                <!-- LOGIN BARBERO -->
                <div class="login-form" style="flex:1; min-width:300px; margin:0; border-top-color:var(--accent-orange);">
                    <h3 class="step-title" style="border:none; text-align:center; font-size:1.5rem; margin-bottom:1.5rem; color:var(--accent-orange);">Barbero</h3>
                    
                    <p style="color:var(--text-secondary); margin-bottom:1rem; text-align:center;">Acceso para personal de barbería.</p>
                    
                    <div class="input-group">
                        <label style="color:var(--accent-orange)">Selecciona tu Nombre</label>
                        <select id="barber-select" style="width:100%; padding:0.8rem; background:var(--bg-tertiary); color:white; border:1px solid var(--border-color);">
                            ${barbers.map(b => `<option value="${b.id}">${b.name}</option>`).join('')}
                        </select>
                    </div>

                    <div class="input-group">
                        <label style="color:var(--accent-orange)">Contraseña</label>
                        <input type="password" id="barber-pwd" placeholder="Ingresa tu clave">
                    </div>
                    
                    <button class="btn" style="width:100%; margin-top: 1rem; border-color:var(--accent-orange); color:var(--accent-orange);" onclick="attemptBarberLogin()">Ingresar como Barbero</button>
                </div>

                <!-- LOGIN ADMIN -->
                <div class="login-form" style="flex:1; min-width:300px; margin:0; border-top-color:var(--accent-cyan);">
                    <h3 class="step-title" style="border:none; text-align:center; font-size:1.5rem; margin-bottom:1.5rem; color:var(--accent-cyan);">Administrador</h3>
                    
                    <p style="color:var(--text-secondary); margin-bottom:1rem; text-align:center;">Acceso exclusivo para personal autorizado.</p>
                    
                    <div class="input-group">
                        <label style="color:var(--accent-cyan)">Contraseña de Admin</label>
                        <input type="password" id="admin-pwd" placeholder="Ingresa la contraseña">
                    </div>
                    
                    <button class="btn" style="width:100%; margin-top: 1rem; border-color:var(--accent-cyan); color:var(--accent-cyan);" onclick="attemptAdminLogin()">Ingresar como Admin</button>
                </div>
            </div>
        </div>
    `;
}

function attemptAdminLogin() {
    const pwd = document.getElementById('admin-pwd').value;
    if (pwd === "noble6") {
        state.adminMode = true;
        sessionStorage.setItem('reach_admin', 'true');
        sendTelegramNotification('Administrador en línea.');
        navigate('admin');
    } else {
        showConfirm('Error de Acceso', 'Contraseña incorrecta.');
    }
}

function attemptBarberLogin() {
    const pwd = document.getElementById('barber-pwd').value;
    const barberId = document.getElementById('barber-select').value;
    const barberName = document.getElementById('barber-select').options[document.getElementById('barber-select').selectedIndex].text;

    if (pwd === "barber77") {
        state.barberMode = true;
        state.selectedBarberId = barberId;
        sessionStorage.setItem('reach_barber', barberId);
        sendTelegramNotification(`Barbero ${barberName} en línea.`);
        navigate('barber');
    } else {
        showConfirm('Error de Acceso', 'Contraseña de barbero incorrecta.');
    }
}

function mockGoogleLogin() {
    loginUser({ id: 'g_user', name: 'Usuario Google', email: 'usuario@gmail.com' });
}

async function mockLoginWithEmail() {
    const email = document.getElementById('auth-login-email').value.toLowerCase();
    if(!email) {
        showConfirm('Atención', 'Ingresa un correo');
        return;
    }
    
    const users = await mockData.getUsers();
    let user = users.find(u => u.email === email);
    
    if(!user) {
        showConfirm('Error de Acceso', 'Este correo no está registrado. Por favor, crea una cuenta primero.');
        return;
    }
    
    loginUser(user);
}

async function mockRegister() {
    console.log("Intentando registro...");
    try {
        const name = document.getElementById('auth-reg-name').value;
        const email = document.getElementById('auth-reg-email').value.toLowerCase();
        const pwd = document.getElementById('auth-reg-pwd').value;

        if (!name || !email || !pwd) {
            showConfirm('Atención', 'Por favor, completa todos los campos (nombre, correo y contraseña).');
            return;
        }
        
        const users = await mockData.getUsers();
        if (Array.isArray(users) && users.find(u => u.email === email)) {
            showConfirm('Error de Registro', 'Este correo electrónico ya está registrado.');
            return;
        }
        
        const newUser = { 
            id: 'u_' + Date.now(), 
            name: name, 
            email: email,
            password: pwd // Guardamos la clave aunque el mock no la use estrictamente ahora
        };
        
        const savedUser = await mockData.saveUser(newUser);
        
        if (savedUser && !savedUser.error) {
            console.log("Usuario registrado con éxito:", savedUser);
            sendTelegramNotification('Nuevo usuario: ' + name);
            sendEmailNotification(name, email, "Bienvenido a The ReachBarbershop", "Tu cuenta ha sido creada exitosamente.");
            showConfirm('¡Registro Exitoso!', 'Tu cuenta ha sido creada correctamente. ¡Bienvenido!', () => {
                loginUser(savedUser);
            });
        } else {
            throw new Error("Error al guardar usuario");
        }
    } catch (err) {
        console.error("Error en mockRegister:", err);
        showConfirm('Error', 'No pudimos crear tu cuenta. Por favor intenta de nuevo.');
    }
}

function loginUser(user) {
    state.currentUser = user;
    sessionStorage.setItem('reach_session', JSON.stringify(user));
    navigate('hero');
}

function logout() {
    state.currentUser = null;
    state.adminMode = false;
    state.barberMode = false;
    state.selectedBarberId = null;
    sessionStorage.removeItem('reach_session');
    sessionStorage.removeItem('reach_admin');
    sessionStorage.removeItem('reach_barber');
    navigate('login');
}

// -----------------------------------------------------------------------------
// VIEWS - PROFILE
// -----------------------------------------------------------------------------
async function renderProfile() {
    if (!state.currentUser) return '<div class="text-center">Inicia sesión para ver tu perfil.</div>';
    
    try {
        const apps = await mockData.getAppointments() || {};
        const userApps = Object.values(apps).filter(a => a && a.userId === state.currentUser.id);
        const orders = await mockData.getOrders() || [];
        const userOrders = Array.isArray(orders) ? orders.filter(o => o && o.userId === state.currentUser.id) : [];
        const services = await mockData.getServices() || [];
        const barbers = await mockData.getBarbers() || [];

        const appsHtml = userApps.length === 0 ? '<p style="color:var(--text-secondary)">No hay citas registradas.</p>' : userApps.map(app => {
            const s = services.find(x => x.id === app.serviceId);
            const b = barbers.find(x => x.id === app.barberId);
            
            let statusText = '';
            let actionHtml = '';
            
            const appStatus = app.status || 'active';
            
            if (appStatus === 'active') {
                actionHtml = `
                    <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                        <button class="btn" onclick="rescheduleApp('${app.code}')" style="font-size:0.8rem; padding:0.5rem; border-color:var(--accent-orange); color:var(--accent-orange)">Reagendar</button>
                        <button class="btn" onclick="cancelApp('${app.code}')" style="font-size:0.8rem; padding:0.5rem; border-color:var(--error-color); color:var(--error-color)">Cancelar</button>
                    </div>
                `;
            } else if (appStatus === 'attending') {
                statusText = `<span style="color:var(--accent-orange); font-weight:bold; font-family:var(--font-mono);">EN SILLÓN (ATENDIENDO)</span>`;
            } else if (appStatus === 'completed') {
                statusText = `<span style="color:var(--accent-cyan); font-weight:bold; font-family:var(--font-mono);">ATENDIDO (COMPLETADO)</span>`;
            } else if (appStatus === 'cancelled') {
                statusText = `<span style="color:var(--error-color); font-family:var(--font-mono);">CANCELADA</span>`;
            }
            
            return `
                <div class="history-item">
                    <div style="margin-bottom:1rem;">
                        <strong style="color:var(--accent-cyan); font-size:1.1rem;">${s?s.name:'Servicio'}</strong> con ${b?b.name:'Barbero'}<br>
                        <small>${app.date} a las ${app.time} | Código: ${app.code}</small>
                    </div>
                    ${statusText || actionHtml}
                </div>
            `;
        }).join('');

        const ordersHtml = userOrders.length === 0 ? '<p style="color:var(--text-secondary)">No has comprado productos aún.</p>' : userOrders.map(o => {
            let dateStr = "Fecha desconocida";
            try { dateStr = new Date(o.date).toLocaleDateString('es-ES', {year:'numeric', month:'short', day:'numeric'}); } catch(e) {}
            const itemsList = Array.isArray(o.items) ? o.items.map(i => i.name).join(', ') : 'Productos';
            return `
                <div class="history-item" style="border-left-color:var(--accent-orange);">
                    <div style="margin-bottom:0.5rem;">
                        <strong style="color:var(--accent-orange);">Orden ${o.id}</strong><br>
                        <small>Fecha: ${dateStr}</small><br>
                        <small style="color:var(--text-secondary)">${itemsList}</small>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span style="font-weight:bold; color:var(--accent-cyan)">Total: $${o.total}</span>
                        <span style="background:var(--bg-tertiary); padding:0.2rem 0.5rem; border-radius:4px; font-size:0.8rem; border:1px solid var(--border-color);">${o.status || 'Procesando'}</span>
                    </div>
                </div>
            `;
        }).join('');

        return `
            <div class="profile-container animate-fade-in">
                <div class="profile-sidebar">
                    <div class="profile-avatar">${state.currentUser.name ? state.currentUser.name.charAt(0).toUpperCase() : 'U'}</div>
                    <h3 style="margin-bottom:1rem; font-family:var(--font-mono);">${state.currentUser.name}</h3>
                    <p style="color:var(--text-secondary); margin-bottom:2rem; font-size:0.9rem;">${state.currentUser.email}</p>
                    <button class="btn" style="width:100%; border-color:var(--error-color); color:var(--error-color)" onclick="logout()">Cerrar Sesión</button>
                </div>
                <div class="history-list">
                    <h3 class="step-title" style="border:none; margin-bottom:1rem;">Historial de Citas</h3>
                    <div style="margin-bottom: 3rem;">${appsHtml}</div>
                    <h3 class="step-title" style="border:none; margin-bottom:1rem;">Historial de Compras (Tienda)</h3>
                    <div>${ordersHtml}</div>
                </div>
            </div>
        `;
    } catch (e) {
        console.error("ERROR EN RENDERPROFILE DETALLADO:", e);
        return `<div class="text-center" style="margin-top:2rem;">
            <p>Error al cargar el historial.</p>
            <p style="font-size:0.7rem; color:var(--text-secondary)">Detalle: ${e.message}</p>
        </div>`;
    }
}

async function cancelApp(code) {
    showConfirm('Cancelar Cita', '¿Estás seguro de que deseas cancelar esta cita?', async () => {
        const apps = await mockData.getAppointments();
        const app = apps[code];
        if (app) {
            app.status = 'cancelled';
            await mockData.saveAppointment(app);
            sendTelegramNotification('Cita cancelada: ' + code);
            await render();
        }
    });
}

async function rescheduleApp(code) {
    const apps = await mockData.getAppointments();
    const app = apps[code];
    if(app.status === 'cancelled') return;

    state.reschedulingCode = code;
    state.booking = {
        serviceId: app.serviceId,
        barberId: app.barberId,
        date: app.date,
        time: null, // Force them to pick a new time
        code: code
    };
    await navigate('booking-time');
}

// -----------------------------------------------------------------------------
// VIEWS - STORE
// -----------------------------------------------------------------------------
async function renderStore() {
    const products = await mockData.getProducts();
    const productsHtml = products.map(p => `
        <div class="product-card">
            <img src="${p.image}" class="product-img">
            <div class="product-title">${p.name}</div>
            <div class="product-price">$${p.price}</div>
            <button class="btn btn-primary" onclick="addToCart('${p.id}')">Agregar al Carrito</button>
        </div>
    `).join('');

    const cartHtml = renderCart();

    return `
        <h2 class="step-title">Tienda Online</h2>
        <div class="profile-container animate-fade-in" style="grid-template-columns: 2fr 1fr;">
            <div class="store-grid">
                ${productsHtml}
            </div>
            <div class="cart-drawer">
                ${cartHtml}
            </div>
        </div>
    `;
}

function renderCart() {
    if(state.cart.length === 0) return `<h3 style="font-family:var(--font-mono); color:var(--accent-orange)">Carrito Vacío</h3><p>Añade productos a tu carrito.</p>`;
    
    let total = 0;
    const items = state.cart.map((item, idx) => {
        total += item.price;
        return `
            <div style="display:flex; justify-content:space-between; margin-bottom:10px; border-bottom:1px solid var(--border-color); padding-bottom:5px;">
                <span>${item.name}</span>
                <span>$${item.price} <i class="ph ph-trash" style="cursor:pointer; color:var(--error-color); margin-left:5px;" onclick="removeFromCart(${idx})"></i></span>
            </div>
        `;
    }).join('');

    return `
        <h3 style="font-family:var(--font-mono); color:var(--accent-orange); margin-bottom:1rem;">Tu Carrito</h3>
        ${items}
        <div style="display:flex; justify-content:space-between; margin-top:1rem; font-weight:bold; font-size:1.2rem;">
            <span>TOTAL:</span>
            <span style="color:var(--accent-cyan)">$${total}</span>
        </div>
        <button class="btn btn-primary" style="width:100%; margin-top:1.5rem;" onclick="checkoutCart(${total})">Completar Compra</button>
    `;
}

async function addToCart(id) {
    const products = await mockData.getProducts();
    const p = products.find(x => x.id === id);
    state.cart.push(p);
    await render();
}
async function removeFromCart(idx) {
    state.cart.splice(idx, 1);
    await render();
}
async function checkoutCart(total) {
    if (state.adminMode) {
        showConfirm('Atención', "El administrador no puede realizar compras.");
        return;
    }

    if (!state.currentUser && !state.barberMode) {
        showConfirm('Atención', "Debes iniciar sesión para comprar productos.", () => navigate('login'));
        return;
    }
    
    const userId = state.barberMode ? state.selectedBarberId : state.currentUser.id;
    
    const newOrder = { 
        id: 'ORD_'+Date.now(), 
        userId: userId, 
        total, 
        items: [...state.cart], 
        date: new Date().toISOString(),
        status: 'Procesando'
    };

    const savedOrder = await mockData.saveOrder(newOrder);
    
    if (savedOrder) {
        state.cart = [];
        sendTelegramNotification('Nueva compra de productos por $' + total);
        showConfirm('Éxito', 'Compra exitosa. Tu pedido está Procesando.', async () => {
            await navigate('profile');
        });
    } else {
        showConfirm('Error', 'Hubo un problema al procesar tu compra.');
    }
}

// -----------------------------------------------------------------------------
// VIEWS - BOOKING
// -----------------------------------------------------------------------------
function renderHero() {
    const showBookingBtn = !state.adminMode && !state.barberMode;
    
    return `
        <div class="hero animate-fade-in">
            <h2>Bienvenido a The ReachBarbershop</h2>
            <p>La experiencia definitiva de cuidado personal. Agenda tu cita y descubre la diferencia de un servicio premium.</p>
            ${showBookingBtn ? `
                <div class="gate-actions" style="justify-content:center;">
                    <button class="btn btn-primary" onclick="startBooking()">Agendar Cita</button>
                </div>
            ` : `
                <p style="color:var(--accent-orange); font-family:var(--font-mono); margin-top:2rem;">
                    SISTEMA DE GESTIÓN ACTIVO
                </p>
            `}
        </div>
    `;
}

function startBooking() {
    if (state.adminMode || state.barberMode) {
        showConfirm('Acceso Denegado', 'El personal no puede agendar citas desde esta vista.');
        return;
    }
    if (!state.currentUser) {
        showConfirm('Atención', "Debes iniciar sesión antes de agendar una cita.", () => navigate('login'));
        return;
    }
    state.booking = { serviceId: null, barberId: null, date: null, time: null, code: null };
    state.reschedulingCode = null;
    navigate('booking-service');
}

async function renderBookingService() {
    const services = await mockData.getServices();
    const html = services.map(s => `
        <div class="card ${state.booking.serviceId === s.id ? 'selected' : ''}" onclick="selectService('${s.id}')">
            <div class="card-title">${s.name}</div>
            <div class="card-desc">${s.description}</div>
            <div class="card-price">$${s.price} | ${s.duration}</div>
        </div>
    `).join('');
    return `
        <h2 class="step-title animate-fade-in">1. Seleccionar Servicio</h2>
        <div class="grid">${html}</div>
        <div class="nav-buttons">
            <button class="btn" onclick="navigate('hero')">Cancelar</button>
            <button class="btn btn-primary" onclick="navigate('booking-barber')" ${!state.booking.serviceId ? 'disabled' : ''}>Continuar</button>
        </div>
    `;
}

async function selectService(id) { state.booking.serviceId = id; await render(); }

async function renderBookingBarber() {
    const barbers = await mockData.getBarbers();
    const html = barbers.map(b => `
        <div class="card ${state.booking.barberId === b.id ? 'selected' : ''}" onclick="selectBarber('${b.id}')">
            <img src="${b.avatar}" style="width: 80px; height: 80px; margin-bottom: 1rem;">
            <div class="card-title">${b.name}</div>
            <div class="card-desc">${b.specialty}</div>
            <div style="color:var(--accent-cyan)">Calificación: ${b.rating}/5.0</div>
        </div>
    `).join('');
    return `
        <h2 class="step-title animate-fade-in">2. Seleccionar Barbero</h2>
        <div class="grid">${html}</div>
        <div class="nav-buttons">
            <button class="btn" onclick="navigate('booking-service')">Atrás</button>
            <button class="btn btn-primary" onclick="navigate('booking-time')" ${!state.booking.barberId ? 'disabled' : ''}>Continuar</button>
        </div>
    `;
}

async function selectBarber(id) { state.booking.barberId = id; await render(); }

async function renderBookingTime() {
    if (!state.booking.date) {
        state.booking.date = new Date().toISOString().split('T')[0];
    }
    
    const daysHtml = [];
    for(let i=1; i<=14; i++) {
        let d = new Date();
        d.setDate(d.getDate() + (i-1));
        let dStr = d.toISOString().split('T')[0];
        let dayName = d.toLocaleDateString('es-ES', {weekday: 'short'}).toUpperCase();
        
        let isSelected = state.booking.date === dStr;
        daysHtml.push(`
            <div>
                <div class="calendar-day-name">${dayName}</div>
                <div class="calendar-day ${isSelected ? 'selected' : ''}" onclick="selectDate('${dStr}')">
                    ${d.getDate()}
                </div>
            </div>
        `);
    }

    const timeSlots = mockData.generateTimeSlots(state.booking.date);
    const slotsPromises = timeSlots.map(async t => {
        let occupied = await mockData.isTimeSlotOccupied(state.booking.date, t, state.booking.barberId);
        // Si estamos reagendando y este slot es de nuestra cita original, no lo marcamos como ocupado
        if (occupied && state.reschedulingCode) {
            const apps = await mockData.getAppointments();
            if (apps[state.reschedulingCode] && apps[state.reschedulingCode].date === state.booking.date && apps[state.reschedulingCode].time === t) {
                occupied = false;
            }
        }
        
        if (occupied) return `<div class="time-slot occupied">${t}</div>`;
        return `
            <div class="time-slot ${state.booking.time === t ? 'selected' : ''}" onclick="selectTime('${t}')">
                ${t}
            </div>
        `;
    });

    const slotsHtml = (await Promise.all(slotsPromises)).join('');

    const titleText = state.reschedulingCode ? "Seleccionar Nueva Fecha y Hora" : "3. Seleccionar Fecha y Hora";
    const btnText = state.reschedulingCode ? "Confirmar Cambio" : "Confirmar Reserva";

    return `
        <h2 class="step-title animate-fade-in">${titleText}</h2>
        
        <div class="calendar-container">
            <div class="calendar-wrapper">
                <div class="calendar-header">DÍAS DISPONIBLES</div>
                <div class="calendar-grid">
                    ${daysHtml.join('')}
                </div>
            </div>
            
            <div class="time-slots-wrapper">
                <h3>HORARIOS</h3>
                <div class="time-slots">
                    ${slotsHtml}
                </div>
            </div>
        </div>

        <div class="nav-buttons">
            <button class="btn" onclick="navigate('${state.reschedulingCode ? 'profile' : 'booking-barber'}')">Atrás</button>
            <button class="btn btn-primary" onclick="confirmBooking()" ${!state.booking.time ? 'disabled' : ''}>${btnText}</button>
        </div>
    `;
}

async function selectDate(dateStr) { state.booking.date = dateStr; state.booking.time = null; await render(); }
async function selectTime(timeStr) { state.booking.time = timeStr; await render(); }

async function confirmBooking() {
    const apps = await mockData.getAppointments();
    let finalBooking = null;

    if (state.reschedulingCode) {
        // Update existing
        const app = apps[state.reschedulingCode];
        if (app) {
            app.date = state.booking.date;
            app.time = state.booking.time;
            finalBooking = await mockData.saveAppointment(app);
            state.booking.code = state.reschedulingCode;
            sendTelegramNotification(`Cita reagendada: ${state.currentUser.name} para el ${state.booking.date} a las ${state.booking.time}`);
        }
    } else {
        // Create new
        const code = 'RX-' + Math.random().toString(36).substring(2, 6).toUpperCase();
        state.booking.code = code;
        const newApp = {
            ...state.booking,
            userId: state.currentUser.id,
            status: 'active'
        };
        finalBooking = await mockData.saveAppointment(newApp);
        sendTelegramNotification(`Nueva reserva: ${state.currentUser.name} el ${state.booking.date} a las ${state.booking.time}`);
    }
    
    if (finalBooking) {
        const emailSubject = state.reschedulingCode ? "Cita Reagendada - The ReachBarbershop" : "Confirmación de Cita - The ReachBarbershop";
        const emailMessage = `Tu cita ha sido confirmada. Código de reserva: ${state.booking.code}`;
        const timeVal = `${state.booking.date} a las ${state.booking.time}`;
        sendEmailNotification(state.currentUser.name, state.currentUser.email, emailSubject, emailMessage, { time: timeVal });

        await navigate('booking-success');
    } else {
        showConfirm('Error', 'No se pudo guardar la reserva. Intenta de nuevo.');
    }
}

function renderBookingSuccess() {
    const isReschedule = state.reschedulingCode !== null;
    state.reschedulingCode = null; // clear after showing success
    
    return `
        <div class="text-center animate-fade-in">
            <h2 class="step-title" style="border:none; justify-content:center;">${isReschedule ? '¡Cita Reagendada!' : '¡Reserva Confirmada!'}</h2>
            <div class="booking-summary mt-2 mb-2">
                <h3>Resumen de Reserva</h3>
                <div class="summary-row"><span>Fecha</span><span>${state.booking.date} a las ${state.booking.time}</span></div>
                <div class="summary-row"><span>Estado</span><span style="color:var(--accent-cyan)">CONFIRMADO</span></div>
                <p style="margin-top:2rem; text-align:center; color:var(--text-secondary)">Código de Cita:</p>
                <div class="code-display">${state.booking.code}</div>
            </div>
            <button class="btn btn-primary" onclick="navigate('profile')">Ir a mi Perfil</button>
        </div>
    `;
}

// -----------------------------------------------------------------------------
// VIEWS - ADMIN DASHBOARD
// -----------------------------------------------------------------------------
let adminTab = 'dashboard'; // 'dashboard', 'barbers', 'products', 'services'

function setAdminTab(tab) {
    adminTab = tab;
    render();
}

async function renderAdmin() {
    let content = '';
    if (adminTab === 'dashboard') content = await renderAdminDashboard();
    else if (adminTab === 'barbers') content = await renderAdminBarbers();
    else if (adminTab === 'products') content = await renderAdminProducts();
    else if (adminTab === 'services') content = await renderAdminServices();

    return `
        <div class="animate-fade-in">
            <h2 class="step-title">Panel Administrativo</h2>
            
            <div style="display:flex; gap:1rem; margin-bottom:2rem; flex-wrap:wrap;">
                <button class="btn ${adminTab==='dashboard'?'btn-primary':''}" onclick="setAdminTab('dashboard')">Panel Principal</button>
                <button class="btn ${adminTab==='barbers'?'btn-primary':''}" onclick="setAdminTab('barbers')">Gestionar Barberos</button>
                <button class="btn ${adminTab==='products'?'btn-primary':''}" onclick="setAdminTab('products')">Gestionar Productos</button>
                <button class="btn ${adminTab==='services'?'btn-primary':''}" onclick="setAdminTab('services')">Gestionar Servicios</button>
            </div>

            ${content}

            <button class="btn mt-2" style="border-color:var(--error-color); color:var(--error-color); width:100%;" onclick="logout()">Cerrar Sesión Administrador</button>
        </div>
    `;
}

async function changeAppointmentStatus(code, newStatus) {
    try {
        const apps = await mockData.getAppointments();
        const app = apps[code];
        if (app) {
            app.status = newStatus;
            await mockData.saveAppointment(app);
            
            const barbers = await mockData.getBarbers();
            const barber = barbers.find(b => b.id === app.barberId);
            const barberName = barber ? barber.name : 'Barbero';
            
            let message = '';
            if (newStatus === 'attending') {
                message = `¡Atendiendo cliente! El barbero ${barberName} comenzó a atender la cita ${code}.`;
            } else if (newStatus === 'completed') {
                message = `¡Servicio completado! El barbero ${barberName} finalizó la cita ${code}.`;
            } else if (newStatus === 'cancelled') {
                message = `Cita ${code} cancelada por el barbero ${barberName}.`;
            }
            sendTelegramNotification(message);
            await render();
        }
    } catch (err) {
        console.error("Error al cambiar el estado de la cita:", err);
    }
}

async function renderBarberPanel() {
    const apps = await mockData.getAppointments();
    const users = await mockData.getUsers();
    const services = await mockData.getServices();
    const barbers = await mockData.getBarbers();
    const barber = barbers.find(b => b.id === state.selectedBarberId);
    
    // Filtrar citas para este barbero
    const barberApps = Object.values(apps).filter(a => a && a.barberId === state.selectedBarberId);
    
    const pendingApps = barberApps.filter(a => a.status === 'active' || !a.status);
    const attendingApps = barberApps.filter(a => a.status === 'attending');
    const pastApps = barberApps.filter(a => a.status === 'completed' || a.status === 'cancelled');

    // 1. Sillón de Trabajo (Atendiendo Ahora)
    let attendingHtml = '';
    if (attendingApps.length === 0) {
        attendingHtml = `
            <div class="card text-center" style="border: 1px dashed var(--border-color); padding: 2rem; background: rgba(31, 40, 51, 0.2);">
                <i class="ph ph-chair" style="font-size: 3rem; color: var(--text-secondary); margin-bottom: 1rem; display: block;"></i>
                <p style="color: var(--text-secondary); font-family: var(--font-mono);">Sillón Vacío</p>
                <p style="font-size: 0.9rem; color: var(--text-secondary); margin-top: 0.5rem;">
                    No estás atendiendo a ningún cliente en este momento. Inicia el servicio desde la lista de espera de abajo.
                </p>
            </div>
        `;
    } else {
        attendingHtml = attendingApps.map(a => {
            let u = users.find(x => x.id === a.userId);
            let s = services.find(x => x.id === a.serviceId);
            return `
                <div class="card glow-card" style="padding: 1.5rem; position: relative; margin-bottom: 1rem;">
                    <div style="position: absolute; top: 10px; right: 10px; background: var(--accent-orange); color: var(--bg-color); padding: 0.2rem 0.6rem; font-family: var(--font-mono); font-size: 0.8rem; font-weight: bold; text-transform: uppercase;">
                        En Curso
                    </div>
                    <h4 style="font-family: var(--font-mono); color: var(--text-primary); font-size: 1.3rem; margin-bottom: 0.5rem;">
                        ${u ? u.name : 'Cliente'}
                    </h4>
                    <div style="margin-bottom: 1rem; font-size: 0.95rem;">
                        <span style="color: var(--accent-cyan); font-weight: bold;">${s ? s.name : 'Servicio'}</span><br>
                        <small style="color: var(--text-secondary);">Código: ${a.code} | Hora agendada: ${a.time}</small>
                    </div>
                    <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                        <button class="btn btn-primary" onclick="changeAppointmentStatus('${a.code}', 'completed')" style="flex: 1; font-size: 0.9rem; padding: 0.6rem;">
                            <i class="ph ph-check-circle" style="font-size: 1.2rem; vertical-align: middle; margin-right: 0.3rem;"></i> Finalizar Servicio
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    // 2. Lista de Espera (Clientes Pendientes)
    let pendingHtml = '';
    if (pendingApps.length === 0) {
        pendingHtml = `
            <div class="card text-center" style="border: 1px dashed var(--border-color); padding: 2rem; background: rgba(31, 40, 51, 0.2);">
                <i class="ph ph-users" style="font-size: 2.5rem; color: var(--text-secondary); margin-bottom: 1rem; display: block;"></i>
                <p style="color: var(--text-secondary); font-family: var(--font-mono);">¡Lista de Espera Vacía!</p>
                <p style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 0.5rem;">
                    No hay más citas programadas pendientes de atención para hoy.
                </p>
            </div>
        `;
    } else {
        pendingHtml = pendingApps.map(a => {
            let u = users.find(x => x.id === a.userId);
            let s = services.find(x => x.id === a.serviceId);
            return `
                <div class="card" style="border-left: 4px solid var(--accent-cyan); padding: 1.2rem; margin-bottom: 1rem; background: var(--bg-tertiary);">
                    <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.8rem; flex-wrap: wrap; gap: 0.5rem;">
                        <div>
                            <strong style="font-size: 1.1rem; color: var(--text-primary);">${u ? u.name : 'Cliente'}</strong><br>
                            <span style="color: var(--text-secondary); font-size: 0.9rem;">${s ? s.name : 'Servicio'} | ${s ? s.duration : ''}</span>
                        </div>
                        <div style="text-align: right;">
                            <span style="font-family: var(--font-mono); color: var(--accent-cyan); font-weight: bold; font-size: 1.1rem;">${a.time}</span><br>
                            <small style="color: var(--text-secondary); font-size: 0.8rem;">Cód: ${a.code}</small>
                        </div>
                    </div>
                    <div style="display: flex; gap: 0.5rem; justify-content: flex-end;">
                        <button class="btn btn-primary" onclick="changeAppointmentStatus('${a.code}', 'attending')" style="font-size: 0.85rem; padding: 0.4rem 0.8rem; border-color: var(--accent-cyan); background-color: transparent; color: var(--accent-cyan);">
                            <i class="ph ph-play" style="font-size: 1rem; vertical-align: middle;"></i> Atender
                        </button>
                        <button class="btn" onclick="changeAppointmentStatus('${a.code}', 'cancelled')" style="font-size: 0.85rem; padding: 0.4rem 0.8rem; border-color: var(--error-color); color: var(--error-color);">
                            <i class="ph ph-x" style="font-size: 1rem; vertical-align: middle;"></i> Cancelar
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    // 3. Historial de Citas
    let pastRows = pastApps.map(a => {
        let u = users.find(x => x.id === a.userId);
        let s = services.find(x => x.id === a.serviceId);
        let statusColor = a.status === 'completed' ? 'var(--accent-cyan)' : 'var(--error-color)';
        return `
            <tr style="border-bottom: 1px solid var(--border-color);">
                <td style="padding: 10px; font-family: var(--font-mono); font-size: 0.9rem;">${a.code}</td>
                <td style="padding: 10px;">${u ? u.name : 'Cliente'}</td>
                <td style="padding: 10px;">${s ? s.name : 'Servicio'}</td>
                <td style="padding: 10px; font-size: 0.85rem; color: var(--text-secondary);">${a.date} ${a.time}</td>
                <td style="padding: 10px;"><span style="color: ${statusColor}; font-weight: bold; font-size: 0.85rem; font-family: var(--font-mono);">${a.status.toUpperCase()}</span></td>
            </tr>
        `;
    }).reverse().join('');

    const ordersHtml = await renderBarberOrders();

    return `
        <div class="animate-fade-in">
            <h2 class="step-title">Panel de Barbero: <span style="color:var(--accent-orange)">${barber ? barber.name : 'Desconocido'}</span></h2>
            
            <div class="grid" style="margin-bottom: 2rem;">
                <div class="card" style="text-align:center; border-color:var(--accent-orange);">
                    <h3 style="color:var(--accent-orange); font-size:2rem;">${pendingApps.length}</h3>
                    <p style="font-family:var(--font-mono)">Citas en Espera</p>
                </div>
                <div class="card" style="text-align:center; border-color:var(--accent-cyan);">
                    <h3 style="color:var(--accent-cyan); font-size:2rem;">${attendingApps.length}</h3>
                    <p style="font-family:var(--font-mono)">Atendiendo Ahora</p>
                </div>
                <div class="card" style="text-align:center;">
                    <h3 style="color:var(--text-primary); font-size:2rem;">${barberApps.filter(a => a.status === 'completed').length}</h3>
                    <p style="font-family:var(--font-mono)">Servicios Completados</p>
                </div>
                <div class="card" style="text-align:center;">
                    <h3 style="color:var(--text-secondary); font-size:2rem;">${barberApps.length}</h3>
                    <p style="font-family:var(--font-mono)">Total Histórico</p>
                </div>
            </div>

            <div class="profile-container barber-grid" style="gap: 2rem; margin-bottom: 2rem;">
                <div>
                    <h3 style="font-family:var(--font-mono); color:var(--accent-orange); margin-bottom:1rem; border-left: 4px solid var(--accent-orange); padding-left: 0.5rem;">Atendiendo Ahora</h3>
                    <div style="margin-bottom: 2rem;">
                        ${attendingHtml}
                    </div>

                    <h3 style="font-family:var(--font-mono); color:var(--accent-cyan); margin-bottom:1rem; border-left: 4px solid var(--accent-cyan); padding-left: 0.5rem;">Lista de Espera</h3>
                    <div>
                        ${pendingHtml}
                    </div>
                </div>

                <div>
                    <h3 style="font-family:var(--font-mono); color:var(--text-primary); margin-bottom:1rem; border-left: 4px solid var(--text-primary); padding-left: 0.5rem;">Historial de Citas</h3>
                    <div style="overflow-x:auto; background:var(--bg-secondary); border:1px solid var(--border-color); padding:1rem; margin-bottom: 2rem; max-height: 400px;">
                        <table style="width:100%; text-align:left; border-collapse:collapse;">
                            <tr style="border-bottom:1px solid var(--border-color); color:var(--accent-cyan); font-family:var(--font-mono);">
                                <th style="padding:10px">Código</th>
                                <th style="padding:10px">Cliente</th>
                                <th style="padding:10px">Servicio</th>
                                <th style="padding:10px">Fecha/Hora</th>
                                <th style="padding:10px">Estado</th>
                            </tr>
                            ${pastRows || '<tr><td colspan="5" style="text-align:center; padding:10px;">No hay historial de citas</td></tr>'}
                        </table>
                    </div>

                    <h3 style="font-family:var(--font-mono); color:var(--accent-orange); margin-bottom:1rem; border-left: 4px solid var(--accent-orange); padding-left: 0.5rem;">Mis Compras (Tienda)</h3>
                    <div style="background:var(--bg-secondary); border:1px solid var(--border-color); padding:1.5rem; max-height: 300px; overflow-y: auto;">
                        ${ordersHtml}
                    </div>
                </div>
            </div>

            <button class="btn mt-2" style="border-color:var(--error-color); color:var(--error-color); width:100%;" onclick="logout()">Cerrar Sesión Barbero</button>
        </div>
    `;
}

async function renderBarberOrders() {
    const allOrders = await mockData.getOrders();
    const orders = allOrders.filter(o => o.userId === state.selectedBarberId);
    if (orders.length === 0) return '<p style="color:var(--text-secondary)">No has realizado compras aún.</p>';

    return orders.map(o => {
        const dateStr = new Date(o.date).toLocaleDateString('es-ES', {year:'numeric', month:'short', day:'numeric'});
        const itemsList = Array.isArray(o.items) ? o.items.map(i => i.name).join(', ') : 'Productos';
        return `
            <div class="history-item" style="border-bottom:1px solid var(--border-color); padding:1rem 0; display:flex; justify-content:space-between; align-items:center;">
                <div>
                    <strong style="color:var(--accent-orange);">Orden ${o.id}</strong><br>
                    <small>Fecha: ${dateStr}</small><br>
                    <small style="color:var(--text-secondary)">${itemsList}</small>
                </div>
                <div style="text-align:right;">
                    <span style="font-weight:bold; color:var(--accent-cyan)">$${o.total}</span><br>
                    <span style="background:var(--bg-tertiary); padding:2px 6px; border-radius:4px; font-size:0.7rem; border:1px solid var(--border-color);">${o.status}</span>
                </div>
            </div>
        `;
    }).reverse().join('');
}

async function renderAdminDashboard() {
    const apps = await mockData.getAppointments();
    const orders = await mockData.getOrders();
    const users = await mockData.getUsers();
    
    let totalSales = orders.reduce((acc, o) => acc + o.total, 0);
    let activeApps = Object.values(apps).filter(a => a.status === 'active' || a.status === 'attending').length;

    let appsRows = Object.values(apps).map(a => {
        let u = users.find(x => x.id === a.userId);
        let statusColor = 'var(--text-secondary)';
        if (a.status === 'active') statusColor = 'var(--accent-cyan)';
        else if (a.status === 'attending') statusColor = 'var(--accent-orange)';
        else if (a.status === 'completed') statusColor = 'var(--accent-cyan)';
        else if (a.status === 'cancelled') statusColor = 'var(--error-color)';
        
        return `
            <tr>
                <td>${a.code}</td>
                <td>${u ? u.name : 'Desc'}</td>
                <td>${a.date} ${a.time}</td>
                <td><span style="color:${statusColor}; font-weight:bold; font-family:var(--font-mono);">${a.status.toUpperCase()}</span></td>
            </tr>
        `;
    }).reverse().join('');

    return `
        <div class="grid" style="margin-bottom: 2rem;">
            <div class="card" style="text-align:center;">
                <h3 style="color:var(--accent-orange); font-size:2rem;">${activeApps}</h3>
                <p style="font-family:var(--font-mono)">Citas Activas</p>
            </div>
            <div class="card" style="text-align:center;">
                <h3 style="color:var(--accent-cyan); font-size:2rem;">$${totalSales}</h3>
                <p style="font-family:var(--font-mono)">Ventas Tienda</p>
            </div>
            <div class="card" style="text-align:center;">
                <h3 style="color:var(--text-primary); font-size:2rem;">${users.length}</h3>
                <p style="font-family:var(--font-mono)">Clientes Registrados</p>
            </div>
        </div>

        <h3 style="font-family:var(--font-mono); color:var(--accent-orange); margin-bottom:1rem;">Registro de Citas</h3>
        <div style="overflow-x:auto; background:var(--bg-secondary); border:1px solid var(--border-color); padding:1rem;">
            <table style="width:100%; text-align:left; border-collapse:collapse;">
                <tr style="border-bottom:1px solid var(--border-color); color:var(--accent-cyan); font-family:var(--font-mono);">
                    <th style="padding:10px">Código</th>
                    <th style="padding:10px">Cliente</th>
                    <th style="padding:10px">Fecha/Hora</th>
                    <th style="padding:10px">Estado</th>
                </tr>
                ${appsRows || '<tr><td colspan="4" style="text-align:center; padding:10px;">No hay citas registradas</td></tr>'}
            </table>
        </div>
    `;
}

async function renderAdminBarbers() {
    const barbers = await mockData.getBarbers();
    const rows = barbers.map(b => `
        <tr style="border-bottom:1px solid var(--border-color);">
            <td style="padding:10px;">${b.name}</td>
            <td style="padding:10px;">${b.specialty}</td>
            <td style="padding:10px; display:flex; gap:0.5rem;">
                <button class="btn" style="padding:0.3rem; border-color:var(--accent-cyan); color:var(--accent-cyan);" onclick="editBarber('${b.id}')"><i class="ph ph-pencil"></i></button>
                <button class="btn" style="padding:0.3rem; border-color:var(--error-color); color:var(--error-color);" onclick="deleteBarber('${b.id}')"><i class="ph ph-trash"></i></button>
            </td>
        </tr>
    `).join('');

    return `
        <h3 style="font-family:var(--font-mono); color:var(--accent-cyan); margin-bottom:1rem;">Añadir Nuevo Barbero</h3>
        <div style="display:flex; gap:1rem; margin-bottom:2rem; flex-wrap:wrap;">
            <input type="text" id="new-barber-name" placeholder="Nombre" style="flex:1; padding:0.8rem; background:var(--bg-tertiary); color:white; border:1px solid var(--border-color);">
            <input type="text" id="new-barber-spec" placeholder="Especialidad" style="flex:2; padding:0.8rem; background:var(--bg-tertiary); color:white; border:1px solid var(--border-color);">
            <button class="btn btn-primary" onclick="addBarber()">Guardar</button>
        </div>

        <h3 style="font-family:var(--font-mono); color:var(--accent-orange); margin-bottom:1rem;">Barberos Actuales</h3>
        <table style="width:100%; text-align:left; border-collapse:collapse; background:var(--bg-secondary);">
            ${rows || '<tr><td colspan="3" style="padding:10px;">No hay barberos</td></tr>'}
        </table>
    `;
}

async function addBarber() {
    const name = document.getElementById('new-barber-name').value;
    const spec = document.getElementById('new-barber-spec').value;
    if(!name || !spec) { showConfirm('Error', 'Faltan datos'); return; }
    
    const newB = { id: 'b_' + Date.now(), name, specialty: spec, rating: 5.0, avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed='+name+'&backgroundColor=d97725' };
    
    await mockData.saveBarber(newB);
    await render();
}

async function deleteBarber(id) {
    showConfirm('Eliminar', '¿Estás seguro de que deseas eliminar este barbero?', async () => {
        await mockData.deleteBarber(id);
        await render();
    });
}

async function editBarber(id) {
    const barbers = await mockData.getBarbers();
    const b = barbers.find(x => x.id === id);
    
    window._saveEdit = async () => {
        const newName = document.getElementById('modal-edit-name').value;
        const newSpec = document.getElementById('modal-edit-spec').value;
        if(newName && newSpec) {
            b.name = newName;
            b.specialty = newSpec;
            await mockData.saveBarber(b);
            await render();
            closeModal();
        }
    };

    const html = `
        <div class="input-group">
            <label>Nombre:</label>
            <input type="text" id="modal-edit-name" value="${b.name}">
        </div>
        <div class="input-group">
            <label>Especialidad:</label>
            <input type="text" id="modal-edit-spec" value="${b.specialty}">
        </div>
        <div class="modal-actions">
            <button class="btn" onclick="closeModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="window._saveEdit()">Guardar Cambios</button>
        </div>
    `;
    openModal('Editar Barbero', html);
}

async function renderAdminProducts() {
    const products = await mockData.getProducts();
    const rows = products.map(p => `
        <tr style="border-bottom:1px solid var(--border-color);">
            <td style="padding:10px;">${p.name}</td>
            <td style="padding:10px;">$${p.price}</td>
            <td style="padding:10px; display:flex; gap:0.5rem;">
                <button class="btn" style="padding:0.3rem; border-color:var(--accent-cyan); color:var(--accent-cyan);" onclick="editProduct('${p.id}')"><i class="ph ph-pencil"></i></button>
                <button class="btn" style="padding:0.3rem; border-color:var(--error-color); color:var(--error-color);" onclick="deleteProduct('${p.id}')"><i class="ph ph-trash"></i></button>
            </td>
        </tr>
    `).join('');

    return `
        <h3 style="font-family:var(--font-mono); color:var(--accent-cyan); margin-bottom:1rem;">Añadir Nuevo Producto</h3>
        <div style="display:flex; flex-direction:column; gap:1rem; margin-bottom:2rem; background:var(--bg-secondary); padding:1.5rem; border:1px solid var(--border-color);">
            <div style="display:flex; gap:1rem; flex-wrap:wrap;">
                <input type="text" id="new-prod-name" placeholder="Nombre del Producto" style="flex:2; padding:0.8rem; background:var(--bg-tertiary); color:white; border:1px solid var(--border-color);">
                <input type="number" id="new-prod-price" placeholder="Precio ($)" style="flex:1; padding:0.8rem; background:var(--bg-tertiary); color:white; border:1px solid var(--border-color);">
            </div>
            <div style="display:flex; gap:1rem; flex-wrap:wrap; align-items:center;">
                <input type="text" id="new-prod-img" placeholder="URL de la imagen (Opcional)" style="flex:2; padding:0.8rem; background:var(--bg-tertiary); color:white; border:1px solid var(--border-color);">
                <span style="color:var(--text-secondary)">o</span>
                <input type="file" id="new-prod-file" accept="image/*" style="flex:1; color:var(--text-secondary); font-size:0.8rem;">
            </div>
            <button class="btn btn-primary" onclick="addProduct()">Guardar Producto</button>
        </div>

        <h3 style="font-family:var(--font-mono); color:var(--accent-orange); margin-bottom:1rem;">Productos Actuales</h3>
        <table style="width:100%; text-align:left; border-collapse:collapse; background:var(--bg-secondary);">
            ${rows || '<tr><td colspan="3" style="padding:10px;">No hay productos</td></tr>'}
        </table>
    `;
}

async function addProduct() {
    const name = document.getElementById('new-prod-name').value;
    const price = document.getElementById('new-prod-price').value;
    const imgUrl = document.getElementById('new-prod-img').value;
    const fileInput = document.getElementById('new-prod-file');

    if(!name || !price) { showConfirm('Error', 'Nombre y precio son obligatorios'); return; }

    const save = async (finalImg) => {
        const newP = { 
            id: 'p_' + Date.now(), 
            name, 
            price: parseFloat(price), 
            category: 'General', 
            image: finalImg || 'https://placehold.co/150x150/1f2833/d97725?text=Item' 
        };
        await mockData.saveProduct(newP);
        await render();
    };

    if (fileInput.files && fileInput.files[0]) {
        const reader = new FileReader();
        reader.onload = async (e) => await save(e.target.result);
        reader.readAsDataURL(fileInput.files[0]);
    } else {
        await save(imgUrl);
    }
}

async function deleteProduct(id) {
    showConfirm('Eliminar', '¿Eliminar producto?', async () => {
        await mockData.deleteProduct(id);
        await render();
    });
}

async function editProduct(id) {
    const products = await mockData.getProducts();
    const p = products.find(x => x.id === id);
    
    window._saveEditProd = async () => {
        const newName = document.getElementById('modal-prod-name').value;
        const newPrice = document.getElementById('modal-prod-price').value;
        const newImgUrl = document.getElementById('modal-prod-img').value;
        const newFileInput = document.getElementById('modal-prod-file');

        if(newName && newPrice) {
            const update = async (finalImg) => {
                p.name = newName;
                p.price = parseFloat(newPrice);
                if (finalImg) p.image = finalImg;
                await mockData.saveProduct(p);
                await render();
                closeModal();
            };

            if (newFileInput.files && newFileInput.files[0]) {
                const reader = new FileReader();
                reader.onload = async (e) => await update(e.target.result);
                reader.readAsDataURL(newFileInput.files[0]);
            } else {
                await update(newImgUrl);
            }
        }
    };

    const html = `
        <div class="input-group">
            <label>Nombre:</label>
            <input type="text" id="modal-prod-name" value="${p.name}">
        </div>
        <div class="input-group">
            <label>Precio ($):</label>
            <input type="number" id="modal-prod-price" value="${p.price}">
        </div>
        <div class="input-group">
            <label>URL de Imagen:</label>
            <input type="text" id="modal-prod-img" value="${p.image.startsWith('data:') ? '' : p.image}" placeholder="Pega un enlace aquí">
        </div>
        <div class="input-group">
            <label>O subir archivo:</label>
            <input type="file" id="modal-prod-file" accept="image/*">
        </div>
        <div class="modal-actions">
            <button class="btn" onclick="closeModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="window._saveEditProd()">Guardar Cambios</button>
        </div>
    `;
    openModal('Editar Producto', html);
}

async function renderAdminServices() {
    const services = await mockData.getServices();
    const rows = services.map(s => `
        <tr style="border-bottom:1px solid var(--border-color);">
            <td style="padding:10px;">${s.name}</td>
            <td style="padding:10px;">$${s.price} | ${s.duration}</td>
            <td style="padding:10px;">${s.description}</td>
            <td style="padding:10px; display:flex; gap:0.5rem;">
                <button class="btn" style="padding:0.3rem; border-color:var(--accent-cyan); color:var(--accent-cyan);" onclick="editService('${s.id}')"><i class="ph ph-pencil"></i></button>
                <button class="btn" style="padding:0.3rem; border-color:var(--error-color); color:var(--error-color);" onclick="deleteService('${s.id}')"><i class="ph ph-trash"></i></button>
            </td>
        </tr>
    `).join('');

    return `
        <h3 style="font-family:var(--font-mono); color:var(--accent-cyan); margin-bottom:1rem;">Añadir Nuevo Servicio</h3>
        <div style="display:flex; gap:1rem; margin-bottom:1rem; flex-wrap:wrap;">
            <input type="text" id="new-srv-name" placeholder="Nombre (Ej. Corte Clásico)" style="flex:2; padding:0.8rem; background:var(--bg-tertiary); color:white; border:1px solid var(--border-color);">
            <input type="number" id="new-srv-price" placeholder="Precio ($)" style="flex:1; padding:0.8rem; background:var(--bg-tertiary); color:white; border:1px solid var(--border-color);">
            <input type="text" id="new-srv-dur" placeholder="Duración (Ej. 30 min)" style="flex:1; padding:0.8rem; background:var(--bg-tertiary); color:white; border:1px solid var(--border-color);">
        </div>
        <div style="display:flex; gap:1rem; margin-bottom:2rem; flex-wrap:wrap;">
            <input type="text" id="new-srv-desc" placeholder="Descripción breve" style="flex:4; padding:0.8rem; background:var(--bg-tertiary); color:white; border:1px solid var(--border-color);">
            <button class="btn btn-primary" onclick="addService()" style="flex:1;">Guardar</button>
        </div>

        <h3 style="font-family:var(--font-mono); color:var(--accent-orange); margin-bottom:1rem;">Servicios Actuales</h3>
        <div style="overflow-x:auto;">
            <table style="width:100%; text-align:left; border-collapse:collapse; background:var(--bg-secondary);">
                ${rows || '<tr><td colspan="4" style="padding:10px;">No hay servicios</td></tr>'}
            </table>
        </div>
    `;
}

async function addService() {
    const name = document.getElementById('new-srv-name').value;
    const price = document.getElementById('new-srv-price').value;
    const dur = document.getElementById('new-srv-dur').value;
    const desc = document.getElementById('new-srv-desc').value;
    
    if(!name || !price || !dur) { showConfirm('Error', 'Faltan datos obligatorios'); return; }
    
    const newS = { id: 's_' + Date.now(), name, price: parseFloat(price), duration: dur, description: desc || '' };
    await mockData.saveService(newS);
    await render();
}

async function deleteService(id) {
    showConfirm('Eliminar', '¿Eliminar servicio?', async () => {
        await mockData.deleteService(id);
        await render();
    });
}

async function editService(id) {
    const services = await mockData.getServices();
    const s = services.find(x => x.id === id);
    
    window._saveEditSrv = async () => {
        const newName = document.getElementById('modal-srv-name').value;
        const newPrice = document.getElementById('modal-srv-price').value;
        const newDur = document.getElementById('modal-srv-dur').value;
        const newDesc = document.getElementById('modal-srv-desc').value;
        
        if(newName && newPrice && newDur) {
            s.name = newName;
            s.price = parseFloat(newPrice);
            s.duration = newDur;
            s.description = newDesc || s.description;
            await mockData.saveService(s);
            await render();
            closeModal();
        }
    };

    const html = `
        <div class="input-group">
            <label>Nombre:</label>
            <input type="text" id="modal-srv-name" value="${s.name}">
        </div>
        <div style="display:flex; gap:1rem;">
            <div class="input-group" style="flex:1;">
                <label>Precio ($):</label>
                <input type="number" id="modal-srv-price" value="${s.price}">
            </div>
            <div class="input-group" style="flex:1;">
                <label>Duración:</label>
                <input type="text" id="modal-srv-dur" value="${s.duration}">
            </div>
        </div>
        <div class="input-group">
            <label>Descripción:</label>
            <input type="text" id="modal-srv-desc" value="${s.description}">
        </div>
        <div class="modal-actions">
            <button class="btn" onclick="closeModal()">Cancelar</button>
            <button class="btn btn-primary" onclick="window._saveEditSrv()">Guardar</button>
        </div>
    `;
    openModal('Editar Servicio', html);
}

// Start
window.onload = init;

