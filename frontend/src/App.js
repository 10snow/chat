import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;
const WS_URL = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');

const roleColors = {
  dev: '#ff6b6b',
  ceo: '#4ecdc4', 
  manager: '#45b7d1',
  player: '#ffffff'
};

const roleLabels = {
  dev: 'DEV',
  ceo: 'CEO', 
  manager: 'MANAGER',
  player: 'PLAYER'
};

function App() {
  const [isConsoleOpen, setIsConsoleOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [position, setPosition] = useState({ x: 0, y: 0, z: 0 });
  const [isConnected, setIsConnected] = useState(false);
  
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const wsRef = useRef(null);

  // Create user on mount
  useEffect(() => {
    createUser();
  }, []);

  // WebSocket connection
  useEffect(() => {
    if (currentUser) {
      connectWebSocket();
    }
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [currentUser]);

  // Load initial messages
  useEffect(() => {
    if (currentUser) {
      loadMessages();
    }
  }, [currentUser]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Focus input when console opens
  useEffect(() => {
    if (isConsoleOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isConsoleOpen]);

  // Keyboard event listeners
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key.toLowerCase() === 't' && !isConsoleOpen && document.activeElement === document.body) {
        e.preventDefault();
        setIsConsoleOpen(true);
      } else if (e.key === 'Escape' && isConsoleOpen) {
        setIsConsoleOpen(false);
        setInputValue('');
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [isConsoleOpen]);

  const createUser = async () => {
    try {
      const username = `Player${Math.floor(Math.random() * 10000)}`;
      const roles = ['dev', 'ceo', 'manager', 'player'];
      const role = roles[Math.floor(Math.random() * roles.length)];
      
      const response = await axios.post(`${API}/users`, {
        username,
        role
      });
      
      setCurrentUser(response.data);
      
      // Set random position
      const newPos = {
        x: Math.random() * 1000,
        y: Math.random() * 1000,
        z: 0
      };
      setPosition(newPos);
      
      await axios.put(`${API}/users/${response.data.id}/position`, newPos);
    } catch (error) {
      console.error('Error creating user:', error);
    }
  };

  const connectWebSocket = () => {
    if (!currentUser) return;
    
    const ws = new WebSocket(`${WS_URL}/ws/${currentUser.id}`);
    
    ws.onopen = () => {
      setIsConnected(true);
      console.log('WebSocket connected');
    };
    
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      setMessages(prev => [...prev, message]);
    };
    
    ws.onclose = () => {
      setIsConnected(false);
      console.log('WebSocket disconnected');
    };
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };
    
    wsRef.current = ws;
  };

  const loadMessages = async () => {
    try {
      const response = await axios.get(`${API}/messages?limit=50`);
      setMessages(response.data);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendMessage = async () => {
    if (!inputValue.trim() || !currentUser) return;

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

    try {
      await axios.post(`${API}/messages?user_id=${currentUser.id}`, {
        content,
        message_type: messageType,
        x: position.x,
        y: position.y,
        z: position.z
      });
      
      setInputValue('');
      setIsConsoleOpen(false);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getMessageId = (message) => {
    if (message.message_type === 'global') {
      return `#${Math.floor(Math.random() * 100000)}`;
    } else {
      return `#${Math.floor(Math.random() * 100000)}`;
    }
  };

  return (
    <div className="app">
      {/* Background */}
      <div className="background"></div>
      
      {/* Connection Status */}
      <div className="connection-status">
        <div className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`}>
          {isConnected ? 'CONECTADO' : 'DESCONECTADO'}
        </div>
      </div>

      {/* User Info */}
      {currentUser && (
        <div className="user-info">
          <div className="user-card">
            <span className={`role-badge ${currentUser.role}`}>
              {roleLabels[currentUser.role]}
            </span>
            <span className="username">{currentUser.username}</span>
          </div>
          <div className="position">
            X: {position.x.toFixed(1)} Y: {position.y.toFixed(1)}
          </div>
        </div>
      )}

      {/* Messages Display */}
      <div className="messages-container">
        <div className="messages-list">
          {messages.map((message, index) => (
            <div key={index} className={`message ${message.message_type}`}>
              <div className="message-header">
                <span className="message-id">{getMessageId(message)}</span>
                <span className={`role-badge ${message.role}`}>
                  {roleLabels[message.role]}
                </span>
                <span className="username" style={{ color: roleColors[message.role] }}>
                  {message.username}
                </span>
                <span className="timestamp">{formatTime(message.timestamp)}</span>
                {message.message_type === 'local' && (
                  <span className="local-indicator">[LOCAL]</span>
                )}
              </div>
              <div className="message-content">
                {message.content}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Console */}
      <div className={`console ${isConsoleOpen ? 'open' : ''}`}>
        <div className="console-header">
          <span>CONSOLE DE CHAT</span>
          <div className="console-commands">
            <span>/g - Global</span>
            <span>/t - Local (50m)</span>
          </div>
        </div>
        
        <form onSubmit={handleSubmit} className="console-input">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Digite sua mensagem... (/g para global, /t para local)"
            className="input-field"
          />
          <button type="submit" className="send-button">
            ENVIAR
          </button>
        </form>

        <div className="console-help">
          <div>Pressione T para abrir o console</div>
          <div>ESC para fechar</div>
        </div>
      </div>

      {/* Instructions */}
      {!isConsoleOpen && (
        <div className="instructions">
          Pressione <kbd>T</kbd> para abrir o chat
        </div>
      )}
    </div>
  );
}

export default App;