fx_version 'cerulean'
game 'gta5'

author 'Roleplay Chat System'
description 'Sistema de chat para servidor de roleplay com comandos /g e /t'
version '1.0.0'

-- Client Scripts
client_scripts {
    'client/main.lua'
}

-- Server Scripts
server_scripts {
    'server/main.lua'
}

-- UI Files
ui_page 'ui/index.html'

files {
    'ui/index.html',
    'ui/styles.css',
    'ui/main.js'
}

-- Dependencies
dependencies {
    'es_extended' -- Se usar ESX framework
}