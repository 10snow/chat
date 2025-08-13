// Roleplay Chat System - Main JavaScript
class RoleplayChatSystem {
    constructor() {
        this.isConsoleOpen = false;
        this.messages = [];
        this.currentUser = null;
        this.position = { x: 0, y: 0, z: 0 };
        this.isConnected = false;
        this.ws = null;
        
        // Role configurations
        this.roleColors = {
            dev: '#ff6b6b',
            ceo: '#4ecdc4',
            manager: '#45b7d1',
            player: '#ffffff'
        };
        
        this.roleLabels = {
            dev: 'DEV',
            ceo: 'CEO',
            manager: 'MANAGER',
            player: 'PLAYER'
        };
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.createUser();
    }
    
    setupEventListeners() {
        // Keyboard events
        document.addEventListener('keydown', (e) => {
            if (e.key.toLowerCase() === 't' && !this.isConsoleOpen && document.activeElement === document.body) {
                e.preventDefault();
                this.openConsole();
            } else if (e.key === 'Escape' && this.isConsoleOpen) {
                this.closeConsole();
            }
        });
        
        // Console form
        const messageForm = document.getElementById('messageForm');
        messageForm.addEventListener('submit', (e) => {
            e.preventDefault();
            this.sendMessage();
        });
    }
    
    async createUser() {
        try {
            const username = `Player${Math.floor(Math.random() * 10000)}`;
            const roles = ['dev', 'ceo', 'manager', 'player'];
            const role = roles[Math.floor(Math.random() * roles.length)];
            
            // For standalone HTML version, simulate user creation
            this.currentUser = {
                id: `user_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
                username: username,
                role: role
            };
            
            this.position = {
                x: Math.random() * 1000,
                y: Math.random() * 1000,
                z: 0
            };
            
            this.updateUserDisplay();
            this.updatePositionDisplay();
            this.simulateConnection();
            
            console.log('User created:', this.currentUser);
        } catch (error) {
            console.error('Error creating user:', error);
        }
    }
    
    simulateConnection() {
        // Simulate connection for standalone version
        setTimeout(() => {
            this.isConnected = true;
            this.updateConnectionStatus();
        }, 1000);
    }
    
    updateUserDisplay() {
        if (!this.currentUser) return;
        
        const usernameEl = document.getElementById('username');
        const roleBadgeEl = document.getElementById('roleBadge');
        
        usernameEl.textContent = this.currentUser.username;
        usernameEl.style.color = this.roleColors[this.currentUser.role];
        
        roleBadgeEl.textContent = this.roleLabels[this.currentUser.role];
        roleBadgeEl.className = `role-badge ${this.currentUser.role}`;
    }
    
    updatePositionDisplay() {
        const positionEl = document.getElementById('position');
        positionEl.textContent = `X: ${this.position.x.toFixed(1)} Y: ${this.position.y.toFixed(1)}`;
    }
    
    updateConnectionStatus() {
        const statusEl = document.getElementById('connectionStatus');
        if (this.isConnected) {
            statusEl.textContent = 'CONECTADO';
            statusEl.className = 'status-indicator connected';
        } else {
            statusEl.textContent = 'DESCONECTADO';
            statusEl.className = 'status-indicator disconnected';
        }
    }
    
    openConsole() {
        this.isConsoleOpen = true;
        const console = document.getElementById('console');
        const instructions = document.getElementById('instructions');
        const messageInput = document.getElementById('messageInput');
        
        console.classList.add('open');
        instructions.style.display = 'none';
        
        setTimeout(() => {
            messageInput.focus();
        }, 400);
    }
    
    closeConsole() {
        this.isConsoleOpen = false;
        const console = document.getElementById('console');
        const instructions = document.getElementById('instructions');
        const messageInput = document.getElementById('messageInput');
        
        console.classList.remove('open');
        instructions.style.display = 'block';
        messageInput.value = '';
    }
    
    async sendMessage() {
        const messageInput = document.getElementById('messageInput');
        const inputValue = messageInput.value.trim();
        
        if (!inputValue || !this.currentUser) return;
        
        let messageType = 'global';
        let content = inputValue;
        
        // Parse commands
        if (inputValue.startsWith('/g ')) {
            messageType = 'global';
            content = inputValue.substring(3);
        } else if (inputValue.startsWith('/t ')) {
            messageType = 'local';
            content = inputValue.substring(3);
        }
        
        if (!content.trim()) return;
        
        // Create message object
        const message = {
            id: `msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            user_id: this.currentUser.id,
            username: this.currentUser.username,
            role: this.currentUser.role,
            content: content,
            message_type: messageType,
            x: messageType === 'local' ? this.position.x : 0,
            y: messageType === 'local' ? this.position.y : 0,
            z: messageType === 'local' ? this.position.z : 0,
            timestamp: new Date().toISOString()
        };
        
        // Add message to local array
        this.messages.push(message);
        this.displayMessage(message);
        
        // Clear input and close console
        messageInput.value = '';
        this.closeConsole();
        
        console.log('Message sent:', message);
    }
    
    displayMessage(message) {
        const messagesList = document.getElementById('messagesList');
        const messageEl = document.createElement('div');
        messageEl.className = `message ${message.message_type}`;
        
        const messageId = `#${Math.floor(Math.random() * 100000)}`;
        const timestamp = this.formatTime(message.timestamp);
        
        messageEl.innerHTML = `
            <div class="message-header">
                <span class="message-id">${messageId}</span>
                <span class="role-badge ${message.role}">
                    ${this.roleLabels[message.role]}
                </span>
                <span class="username" style="color: ${this.roleColors[message.role]}">
                    ${message.username}
                </span>
                <span class="timestamp">${timestamp}</span>
                ${message.message_type === 'local' ? '<span class="local-indicator">[LOCAL]</span>' : ''}
            </div>
            <div class="message-content">
                ${message.content}
            </div>
        `;
        
        messagesList.appendChild(messageEl);
        
        // Scroll to bottom
        messagesList.scrollTop = messagesList.scrollHeight;
        
        // Limit messages to prevent memory issues
        if (this.messages.length > 100) {
            this.messages.shift();
            const firstMessage = messagesList.firstChild;
            if (firstMessage) {
                messagesList.removeChild(firstMessage);
            }
        }
    }
    
    formatTime(timestamp) {
        return new Date(timestamp).toLocaleTimeString('pt-BR', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    
    // Simulate receiving messages for demo purposes
    simulateIncomingMessages() {
        const sampleMessages = [
            { content: "Bem-vindos ao servidor!", type: "global", role: "dev", username: "Admin" },
            { content: "Alguém na prefeitura?", type: "local", role: "player", username: "Jogador123" },
            { content: "Evento começando em 10 minutos!", type: "global", role: "manager", username: "EventManager" },
            { content: "Vendendo carros na concessionária", type: "local", role: "ceo", username: "CarDealer" }
        ];
        
        let messageIndex = 0;
        setInterval(() => {
            if (Math.random() < 0.3) { // 30% chance every 10 seconds
                const sample = sampleMessages[messageIndex % sampleMessages.length];
                const message = {
                    id: `demo_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
                    user_id: `demo_user_${messageIndex}`,
                    username: sample.username,
                    role: sample.role,
                    content: sample.content,
                    message_type: sample.type,
                    x: 0,
                    y: 0,
                    z: 0,
                    timestamp: new Date().toISOString()
                };
                
                this.messages.push(message);
                this.displayMessage(message);
                messageIndex++;
            }
        }, 10000); // Every 10 seconds
    }
}

// Initialize the chat system when the page loads
document.addEventListener('DOMContentLoaded', () => {
    const chatSystem = new RoleplayChatSystem();
    
    // Start demo messages after 5 seconds
    setTimeout(() => {
        chatSystem.simulateIncomingMessages();
    }, 5000);
    
    console.log('Roleplay Chat System initialized!');
    console.log('Press T to open chat, ESC to close');
    console.log('Commands: /g for global messages, /t for local messages');
});