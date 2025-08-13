-- Client-side script for FiveM/RedM
local chatOpen = false
local currentUser = nil

-- Initialize NUI
CreateThread(function()
    -- Setup NUI
    SetNuiFocus(false, false)
    
    -- Create random user data
    currentUser = {
        id = "player_" .. GetPlayerServerId(PlayerId()),
        username = GetPlayerName(PlayerId()),
        role = "player" -- Default role, can be changed via server
    }
    
    -- Send initial user data to NUI
    SendNUIMessage({
        type = "initUser",
        user = currentUser
    })
    
    -- Update position periodically
    while true do
        Wait(1000) -- Update every second
        
        local playerPed = PlayerPedId()
        local coords = GetEntityCoords(playerPed)
        
        SendNUIMessage({
            type = "updatePosition",
            position = {
                x = coords.x,
                y = coords.y,
                z = coords.z
            }
        })
    end
end)

-- Handle key presses
CreateThread(function()
    while true do
        Wait(0)
        
        -- Check for T key press (84)
        if IsControlJustPressed(0, 84) and not chatOpen then
            openChat()
        end
        
        -- Check for ESC key press (322)
        if IsControlJustPressed(0, 322) and chatOpen then
            closeChat()
        end
    end
end)

function openChat()
    chatOpen = true
    SetNuiFocus(true, true)
    
    SendNUIMessage({
        type = "openChat"
    })
end

function closeChat()
    chatOpen = false
    SetNuiFocus(false, false)
    
    SendNUIMessage({
        type = "closeChat"
    })
end

-- Handle NUI callbacks
RegisterNUICallback('sendMessage', function(data, cb)
    -- Send message to server
    TriggerServerEvent('chat:sendMessage', data.content, data.messageType)
    
    closeChat()
    cb('ok')
end)

RegisterNUICallback('closeChat', function(data, cb)
    closeChat()
    cb('ok')
end)

-- Receive messages from server
RegisterNetEvent('chat:receiveMessage')
AddEventHandler('chat:receiveMessage', function(messageData)
    SendNUIMessage({
        type = "receiveMessage",
        message = messageData
    })
end)

-- Update user role
RegisterNetEvent('chat:updateRole')
AddEventHandler('chat:updateRole', function(newRole)
    currentUser.role = newRole
    
    SendNUIMessage({
        type = "updateRole",
        role = newRole
    })
end)