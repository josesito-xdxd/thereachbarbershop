/**
 * data.js - Capa de servicios con persistencia híbrida (SQL Server + LocalStorage Fallback)
 */

const API_URL = 'http://localhost:3000/api';

// Datos estáticos de Fallback
const FALLBACK_DATA = {
    services: [
        { id: 's1', name: 'Corte Estándar', price: 25, duration: '30 min', description: 'Corte clásico con acabado perfecto.' },
        { id: 's2', name: 'Corte y Barba', price: 40, duration: '60 min', description: 'Corte y perfilado de barba con toalla caliente.' },
        { id: 's3', name: 'Mantenimiento Premium', price: 60, duration: '90 min', description: 'Corte premium, mascarilla facial y masaje capilar.' }
    ],
    barbers: [
        { id: 'b1', name: 'Alejandro', specialty: 'Especialista en degradados', rating: 4.9, avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Alejandro&backgroundColor=d97725' },
        { id: 'b2', name: 'Carlos', specialty: 'Maestro Barbero', rating: 4.8, avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Carlos&backgroundColor=d97725' },
        { id: 'b3', name: 'Miguel', specialty: 'Precisión técnica', rating: 4.7, avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=Miguel&backgroundColor=d97725' }
    ],
    products: [
        { id: 'p1', name: 'Pomada Premium', price: 15, category: 'Pomadas', image: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?q=80&w=600&auto=format&fit=crop' },
        { id: 'p2', name: 'Aceite para Barba', price: 22, category: 'Aceite', image: 'https://images.unsplash.com/photo-1626285861696-9f0bf5a49c6d?q=80&w=600&auto=format&fit=crop' },
        { id: 'p3', name: 'Shampoo Especial', price: 18, category: 'Shampoo', image: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?q=80&w=600&auto=format&fit=crop' }
    ]
};

// --- HELPERS LOCALSTORAGE ---
const getLocal = (key) => {
    try {
        const val = JSON.parse(localStorage.getItem('reach_' + key));
        return Array.isArray(val) ? val : [];
    } catch(e) { return []; }
};

const saveLocal = (key, item) => {
    const list = getLocal(key);
    const index = list.findIndex(i => (i.id || i.code) === (item.id || item.code));
    if (index > -1) list[index] = item;
    else list.push(item);
    localStorage.setItem('reach_' + key, JSON.stringify(list));
};

// Helper para fetch con timeout
async function fetchWithTimeout(resource, options = {}) {
    const { timeout = 2000 } = options;
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeout);
    try {
        const response = await fetch(resource, { ...options, signal: controller.signal });
        clearTimeout(id);
        return response;
    } catch (error) {
        clearTimeout(id);
        throw error;
    }
}

const mockData = {
    getServices: async () => {
        try {
            const res = await fetchWithTimeout(`${API_URL}/services`);
            if (!res.ok) throw new Error();
            const data = await res.json();
            return Array.isArray(data) ? data : FALLBACK_DATA.services;
        } catch (err) {
            return FALLBACK_DATA.services;
        }
    },

    getBarbers: async () => {
        try {
            const res = await fetchWithTimeout(`${API_URL}/barbers`);
            if (!res.ok) throw new Error();
            const data = await res.json();
            return Array.isArray(data) ? data : FALLBACK_DATA.barbers;
        } catch (err) {
            return FALLBACK_DATA.barbers;
        }
    },

    saveBarber: async (barber) => {
        saveLocal('barbers', barber);
        try {
            const res = await fetchWithTimeout(`${API_URL}/barbers`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(barber)
            });
            if (!res.ok) throw new Error("API error: " + res.status);
            return await res.json();
        } catch (err) { return barber; }
    },

    deleteBarber: async (id) => {
        try { await fetchWithTimeout(`${API_URL}/barbers/${id}`, { method: 'DELETE' }); } catch (err) {}
    },

    getProducts: async () => {
        try {
            const res = await fetchWithTimeout(`${API_URL}/products`);
            if (!res.ok) throw new Error();
            const data = await res.json();
            return Array.isArray(data) ? data : FALLBACK_DATA.products;
        } catch (err) {
            return FALLBACK_DATA.products;
        }
    },

    saveProduct: async (product) => {
        saveLocal('products', product);
        try {
            const res = await fetchWithTimeout(`${API_URL}/products`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(product)
            });
            if (!res.ok) throw new Error("API error: " + res.status);
            return await res.json();
        } catch (err) { return product; }
    },

    getUsers: async () => {
        try {
            const res = await fetchWithTimeout(`${API_URL}/users`);
            if (!res.ok) throw new Error();
            let apiUsers = await res.json();
            if (!Array.isArray(apiUsers)) apiUsers = [];
            const localUsers = getLocal('users');
            const all = [...apiUsers, ...localUsers.filter(lu => !apiUsers.some(au => au.email === lu.email))];
            return all;
        } catch (err) {
            return getLocal('users');
        }
    },

    saveUser: async (user) => {
        saveLocal('users', user);
        try {
            const res = await fetchWithTimeout(`${API_URL}/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(user)
            });
            if (!res.ok) throw new Error("API error: " + res.status);
            return await res.json();
        } catch (err) { return user; }
    },

    getAppointments: async () => {
        try {
            const res = await fetchWithTimeout(`${API_URL}/appointments`);
            if (!res.ok) throw new Error();
            let apiApps = await res.json();
            if (!Array.isArray(apiApps)) apiApps = [];
            const localApps = getLocal('appointments');
            const allApps = [...apiApps, ...localApps.filter(la => !apiApps.some(aa => aa.code === la.code))];
            return allApps.reduce((acc, curr) => { acc[curr.code] = curr; return acc; }, {});
        } catch (err) {
            const localApps = getLocal('appointments');
            return localApps.reduce((acc, curr) => { acc[curr.code] = curr; return acc; }, {});
        }
    },

    saveAppointment: async (appointment) => {
        saveLocal('appointments', appointment);
        try {
            const res = await fetchWithTimeout(`${API_URL}/appointments`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(appointment)
            });
            if (!res.ok) throw new Error("API error: " + res.status);
            return await res.json();
        } catch (err) { return appointment; }
    },

    getOrders: async () => {
        try {
            const res = await fetchWithTimeout(`${API_URL}/orders`);
            if (!res.ok) throw new Error();
            let apiOrders = await res.json();
            if (!Array.isArray(apiOrders)) apiOrders = [];
            const localOrders = getLocal('orders');
            const all = [...apiOrders, ...localOrders.filter(lo => !apiOrders.some(ao => ao.id === lo.id))];
            return all.map(o => {
                let parsedItems = [];
                try {
                    parsedItems = typeof o.items === 'string' ? JSON.parse(o.items) : (Array.isArray(o.items) ? o.items : []);
                } catch (e) {
                    console.warn("Error parseando items de orden", o.id);
                }
                return { ...o, items: parsedItems };
            });
        } catch (err) {
            return getLocal('orders');
        }
    },

    saveOrder: async (order) => {
        saveLocal('orders', order);
        try {
            const res = await fetchWithTimeout(`${API_URL}/orders`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(order)
            });
            if (!res.ok) throw new Error("API error: " + res.status);
            return await res.json();
        } catch (err) { return order; }
    },

    generateTimeSlots: (date) => {
        const slots = [];
        for(let i = 9; i <= 18; i++) {
            slots.push(`${i}:00`);
            if(i !== 18) slots.push(`${i}:30`);
        }
        return slots;
    },

    isTimeSlotOccupied: async (date, time, barberId) => {
        const apps = await mockData.getAppointments();
        return Object.values(apps).some(app => 
            app.date.startsWith(date) && 
            app.time === time && 
            app.barberId === barberId &&
            app.status !== 'cancelled'
        );
    }
};
