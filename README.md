# 🎮 Sistema de Chat Roleplay

Um sistema completo de chat para servidores de roleplay com interface estilo gaming, comandos de chat global/local e sistema de cargos.

## 📋 Características

- ✅ **Interface Gaming**: Design overlay estilo servidor de roleplay
- ✅ **Comandos de Chat**: `/g` para global, `/t` para mensagens locais (raio 50m)
- ✅ **Sistema de Cargos**: DEV, CEO, MANAGER, PLAYER com cores distintas
- ✅ **Console Interativo**: Abre com tecla "T", fecha com ESC
- ✅ **Tempo Real**: WebSocket para mensagens instantâneas
- ✅ **Posicionamento**: Sistema de coordenadas para mensagens locais
- ✅ **Multi-plataforma**: Versões web e FiveM/RedM

## 🚀 Versões Disponíveis

### 1. **Versão Web** (FastAPI + React)
- **Frontend**: React com design responsivo
- **Backend**: FastAPI com WebSocket e MongoDB
- **URL**: https://rp-comms.preview.emergentagent.com

### 2. **Versão Standalone** (HTML/CSS/JS)
- **Arquivos**: `/ui/index.html`, `/ui/styles.css`, `/ui/main.js`
- **Uso**: Abra `index.html` no navegador

### 3. **Versão FiveM/RedM**
- **Arquivos**: `fxmanifest.lua`, `/client/main.lua`, `/server/main.lua`
- **Integração**: Para servidores de GTA V ou Red Dead Redemption 2

## 🎯 Como Usar

### Controles
- **T**: Abre o console de chat
- **ESC**: Fecha o console
- **Enter**: Envia mensagem

### Comandos
```bash
/g <mensagem>  # Mensagem global (todos os jogadores)
/t <mensagem>  # Mensagem local (jogadores em 50m de raio)
```

### Cargos e Cores
- 🔴 **DEV**: Desenvolvedores (vermelho)
- 🟢 **CEO**: Chief Executive Officer (teal)
- 🔵 **MANAGER**: Gerentes (azul)
- 🟣 **PLAYER**: Jogadores normais (roxo)

## 🛠️ Instalação

### Para Web (FastAPI + React)
```bash
# Backend
cd backend
pip install -r requirements.txt
python server.py

# Frontend
cd frontend
yarn install
yarn start
```

### Para FiveM/RedM
1. Copie a pasta do resource para `resources/`
2. Adicione `ensure nome-do-resource` no `server.cfg`
3. Reinicie o servidor

### Para Standalone HTML
1. Abra `/ui/index.html` no navegador
2. Pressione T para começar a usar

## 🎨 Design

Interface com tema dark futurístico:
- **Cores**: Gradientes neon com acentos verdes
- **Fontes**: Orbitron (títulos) + Rajdhani (texto)
- **Animações**: Transições suaves e efeitos hover
- **Layout**: Overlay transparente estilo gaming

## 🔧 Configuração

### Cargos (FiveM)
```lua
-- Console do servidor
setrole <player_id> <role>  # Define cargo do jogador
```

### Comandos Admin
```bash
/myrole      # Ver seu cargo atual
/players     # Listar jogadores online (dev/manager)
/setrole     # Alterar cargo de jogador (dev/manager)
```

## 📱 Funcionalidades Técnicas

- **WebSocket**: Mensagens em tempo real
- **MongoDB**: Persistência de dados
- **Sistema de Distância**: Cálculo automático para mensagens locais
- **Auto-scroll**: Mensagens sempre visíveis
- **Responsive**: Funciona em desktop e mobile
- **Performance**: Otimizado para muitos usuários simultâneos

## 🐛 Troubleshooting

### WebSocket não conecta
- Verifique configuração de proxy/firewall
- Sistema funciona via HTTP mesmo sem WebSocket

### Console não abre
- Verifique se está focado na página
- Tente pressionar T novamente

### Mensagens não aparecem
- Verifique conexão com servidor
- Abra console do navegador para logs

## 🎭 Status do Projeto

- ✅ **Interface**: 100% funcional
- ✅ **Comandos**: /g e /t implementados
- ✅ **Cargos**: Sistema completo
- ✅ **Design**: Gaming UI profissional
- ⚠️ **WebSocket**: Funciona com limitações de proxy

## 📞 Suporte

Sistema desenvolvido para servidores de roleplay. Perfeito para:
- Servidores GTA V RP
- Servidores Red Dead RP
- Aplicações web de roleplay
- Sistemas de chat customizados

---

**Desenvolvido com ❤️ para a comunidade de roleplay**
