// LNG配送管理系统 - 数据层 v2
const LNG_DB = {
    KEYS: {
        CLIENTS: 'lng_clients',
        PENDING_CLIENTS: 'lng_pending_clients',  // 待审核客户
        DRIVERS: 'lng_drivers',
        ORDERS: 'lng_orders',
        PRICES: 'lng_prices',
        SETTINGS: 'lng_settings'
    },

    init() {
        if (!localStorage.getItem(this.KEYS.CLIENTS)) {
            localStorage.setItem(this.KEYS.CLIENTS, JSON.stringify([]));
        }
        if (!localStorage.getItem(this.KEYS.PENDING_CLIENTS)) {
            localStorage.setItem(this.KEYS.PENDING_CLIENTS, JSON.stringify([]));
        }
        if (!localStorage.getItem(this.KEYS.DRIVERS)) {
            localStorage.setItem(this.KEYS.DRIVERS, JSON.stringify([
                { id: 'D001', name: '张师傅', phone: '13800138001', password: '123456', status: '正常' }
            ]));
        }
        if (!localStorage.getItem(this.KEYS.ORDERS)) {
            localStorage.setItem(this.KEYS.ORDERS, JSON.stringify([]));
        }
        if (!localStorage.getItem(this.KEYS.PRICES)) {
            localStorage.setItem(this.KEYS.PRICES, JSON.stringify({}));
        }
        if (!localStorage.getItem(this.KEYS.SETTINGS)) {
            localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify({
                companyName: '成都市鑫腾飞气体有限公司',
                defaultPrice: 8.5
            }));
        }
    },

    // 获取数据
    getClients() { return JSON.parse(localStorage.getItem(this.KEYS.CLIENTS) || '[]'); },
    getPendingClients() { return JSON.parse(localStorage.getItem(this.KEYS.PENDING_CLIENTS) || '[]'); },
    getDrivers() { return JSON.parse(localStorage.getItem(this.KEYS.DRIVERS) || '[]'); },
    getOrders() { return JSON.parse(localStorage.getItem(this.KEYS.ORDERS) || '[]'); },
    getPrices() { return JSON.parse(localStorage.getItem(this.KEYS.PRICES) || '{}'); },
    getSettings() { return JSON.parse(localStorage.getItem(this.KEYS.SETTINGS) || '{}'); },

    // 保存数据
    saveClients(data) { localStorage.setItem(this.KEYS.CLIENTS, JSON.stringify(data)); },
    savePendingClients(data) { localStorage.setItem(this.KEYS.PENDING_CLIENTS, JSON.stringify(data)); },
    saveDrivers(data) { localStorage.setItem(this.KEYS.DRIVERS, JSON.stringify(data)); },
    saveOrders(data) { localStorage.setItem(this.KEYS.ORDERS, JSON.stringify(data)); },
    savePrices(data) { localStorage.setItem(this.KEYS.PRICES, JSON.stringify(data)); },
    saveSettings(data) { localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(data)); },

    // ==================== 客户注册申请 ====================
    // 客户提交注册申请
    submitClientApplication(data) {
        const pending = this.getPendingClients();
        
        // 检查是否已申请
        if (pending.find(c => c.phone === data.phone)) {
            return { success: false, msg: '该手机号已提交申请，请等待审核' };
        }
        
        // 检查是否已注册
        const existing = this.getClients().find(c => c.phone === data.phone);
        if (existing) {
            return { success: false, msg: '该手机号已注册' };
        }
        
        // 添加到待审核
        const application = {
            id: 'P' + Date.now(),
            name: data.name,
            phone: data.phone,
            address: data.address,
            contact: data.contact,
            contactPhone: data.contactPhone,
            remark: data.remark || '',  // 备注
            status: '待审核',
            createdAt: new Date().toISOString()
        };
        
        pending.push(application);
        this.savePendingClients(pending);
        
        return { success: true, msg: '申请已提交，请等待审核' };
    },
    
    // 获取待审核客户
    getPendingClientsList() {
        return this.getPendingClients().filter(c => c.status === '待审核');
    },
    
    // 审核通过 - 创建正式客户
    approveClient(pendingId) {
        const pending = this.getPendingClients();
        const idx = pending.findIndex(c => c.id === pendingId);
        if (idx < 0) return { success: false, msg: '申请不存在' };
        
        const application = pending[idx];
        
        // 创建正式客户
        const clients = this.getClients();
        const newClient = {
            id: 'C' + Date.now(),
            name: application.name,
            phone: application.phone,
            address: application.address,
            contact: application.contact,
            contactPhone: application.contactPhone,
            remark: application.remark,
            status: '正常',
            createdAt: new Date().toISOString()
        };
        clients.push(newClient);
        this.saveClients(clients);
        
        // 初始化价格
        const prices = this.getPrices();
        prices[newClient.id] = this.getSettings().defaultPrice;
        this.savePrices(prices);
        
        // 从待审核移除
        pending.splice(idx, 1);
        this.savePendingClients(pending);
        
        return { success: true, msg: '审核通过', client: newClient };
    },
    
    // 审核拒绝
    rejectClient(pendingId, reason) {
        const pending = this.getPendingClients();
        const idx = pending.findIndex(c => c.id === pendingId);
        if (idx < 0) return { success: false, msg: '申请不存在' };
        
        pending[idx].status = '已拒绝';
        pending[idx].rejectReason = reason;
        pending[idx].handledAt = new Date().toISOString();
        this.savePendingClients(pending);
        
        return { success: true, msg: '已拒绝' };
    },

    // ==================== 正式客户操作 ====================
    getClientByPhone(phone) {
        return this.getClients().find(c => c.phone === phone);
    },

    getClientById(id) {
        return this.getClients().find(c => c.id === id);
    },

    updateClient(id, data) {
        const clients = this.getClients();
        const idx = clients.findIndex(c => c.id === id);
        if (idx >= 0) {
            clients[idx] = { ...clients[idx], ...data };
            this.saveClients(clients);
        }
    },

    // ==================== 司机操作 ====================
    getDriverByPhone(phone) {
        return this.getDrivers().find(d => d.phone === phone);
    },

    getDriverById(id) {
        return this.getDrivers().find(d => d.id === id);
    },

    // ==================== 订单操作 ====================
    createOrder(order) {
        const orders = this.getOrders();
        order.id = 'O' + Date.now();
        order.status = '待确认';
        order.createdAt = new Date().toISOString();
        orders.push(order);
        this.saveOrders(orders);
        return order;
    },

    updateOrder(id, data) {
        const orders = this.getOrders();
        const idx = orders.findIndex(o => o.id === id);
        if (idx >= 0) {
            orders[idx] = { ...orders[idx], ...data };
            this.saveOrders(orders);
            return orders[idx];
        }
        return null;
    },

    getOrdersByClient(clientId) {
        return this.getOrders().filter(o => o.clientId === clientId);
    },

    getOrdersByDriver(driverId) {
        return this.getOrders().filter(o => o.driverId === driverId);
    },

    getPendingOrders() {
        return this.getOrders().filter(o => o.status === '待确认' || o.status === '配送中');
    },

    // ==================== 价格操作 ====================
    getClientPrice(clientId) {
        const prices = this.getPrices();
        return prices[clientId] || this.getSettings().defaultPrice;
    },

    setClientPrice(clientId, price) {
        const prices = this.getPrices();
        prices[clientId] = price;
        this.savePrices(prices);
    },

    calculateOrderAmount(order) {
        if (!order.actualAmount) return 0;
        const price = this.getClientPrice(order.clientId);
        return order.actualAmount * price;
    },

    // ==================== 财务统计 ====================
    getFinancialReport(startDate, endDate) {
        const orders = this.getOrders().filter(o => {
            if (o.status !== '已完成') return false;
            const d = new Date(o.completedAt || o.createdAt);
            return d >= new Date(startDate) && d <= new Date(endDate);
        });

        const report = {
            totalOrders: orders.length,
            totalAmount: 0,
            totalVolume: 0,
            byClient: {}
        };

        orders.forEach(o => {
            const amount = this.calculateOrderAmount(o);
            report.totalAmount += amount;
            report.totalVolume += o.actualAmount || 0;
            
            if (!report.byClient[o.clientId]) {
                const client = this.getClientById(o.clientId);
                report.byClient[o.clientId] = {
                    name: client?.name || '未知',
                    phone: client?.phone || '',
                    orders: 0,
                    volume: 0,
                    amount: 0
                };
            }
            report.byClient[o.clientId].orders++;
            report.byClient[o.clientId].volume += o.actualAmount || 0;
            report.byClient[o.clientId].amount += amount;
        });

        return report;
    },

    // ==================== 清空数据 ====================
    clearAll() {
        Object.values(this.KEYS).forEach(key => localStorage.removeItem(key));
        this.init();
    }
};

LNG_DB.init();
