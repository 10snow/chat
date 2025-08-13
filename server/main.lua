-- Server-side script for FiveM/RedM
local userRoles = {} -- Store user roles
local userPositions = {} -- Store user positions

-- Initialize player data
AddEventHandler('playerJoining', function()
    local source = source
    local identifier = GetPlayerIdentifier(source, 0)
    
    -- Set default role
    userRoles[identifier] = "player"
    
    -- Initialize position
    userPositions[identifier] = {x = 0, y = 0, z = 0}
end)

-- Handle player leaving
AddEventHandler('playerDropped', function()
    local source = source
    local identifier = GetPlayerIdentifier(source, 0)
    
    -- Clean up data
    userRoles[identifier] = nil
    userPositions[identifier] = nil
end)

-- Send message event
RegisterServerEvent('chat:sendMessage')
AddEventHandler('chat:sendMessage', function(content, messageType)
    local source = source
    local identifier = GetPlayerIdentifier(source, 0)
    local playerName = GetPlayerName(source)
    local playerRole = userRoles[identifier] or "player"
    
    -- Get player position
    local playerPed = GetPlayerPed(source)
    local coords = GetEntityCoords(playerPed)
    userPositions[identifier] = {x = coords.x, y = coords.y, z = coords.z}
    
    -- Create message data
    local messageData = {
        id = "msg_" .. os.time() .. "_" .. math.random(1000, 9999),
        user_id = identifier,
        username = playerName,
        role = playerRole,
        content = content,
        message_type = messageType,
        x = coords.x,
        y = coords.y,
        z = coords.z,
        timestamp = os.date("!%Y-%m-%dT%H:%M:%SZ")
    }
    
    if messageType == "global" then
        -- Send to all players
        TriggerClientEvent('chat:receiveMessage', -1, messageData)
        
        -- Log global message
        print(string.format("[GLOBAL] %s (%s): %s", playerName, playerRole:upper(), content))
        
    elseif messageType == "local" then
        -- Send to players within 50 units
        local senderCoords = vector3(coords.x, coords.y, coords.z)
        
        for _, playerId in ipairs(GetPlayers()) do
            local targetPed = GetPlayerPed(playerId)
            local targetCoords = GetEntityCoords(targetPed)
            local distance = #(senderCoords - vector3(targetCoords.x, targetCoords.y, targetCoords.z))
            
            if distance <= 50.0 then
                TriggerClientEvent('chat:receiveMessage', playerId, messageData)
            end
        end
        
        -- Log local message
        print(string.format("[LOCAL] %s (%s) at %.1f,%.1f,%.1f: %s", 
            playerName, playerRole:upper(), coords.x, coords.y, coords.z, content))
    end
end)

-- Set player role (admin command)
RegisterCommand('setrole', function(source, args, rawCommand)
    if source == 0 then -- Console command
        if #args >= 2 then
            local targetId = tonumber(args[1])
            local newRole = args[2]:lower()
            
            if targetId and GetPlayerName(targetId) then
                local identifier = GetPlayerIdentifier(targetId, 0)
                userRoles[identifier] = newRole
                
                -- Update client
                TriggerClientEvent('chat:updateRole', targetId, newRole)
                
                print(string.format("Set %s's role to %s", GetPlayerName(targetId), newRole))
            else
                print("Invalid player ID")
            end
        else
            print("Usage: setrole <player_id> <role>")
        end
    else
        -- Only allow certain roles to change roles
        local identifier = GetPlayerIdentifier(source, 0)
        local playerRole = userRoles[identifier] or "player"
        
        if playerRole == "dev" or playerRole == "manager" then
            if #args >= 2 then
                local targetId = tonumber(args[1])
                local newRole = args[2]:lower()
                
                if targetId and GetPlayerName(targetId) then
                    local targetIdentifier = GetPlayerIdentifier(targetId, 0)
                    userRoles[targetIdentifier] = newRole
                    
                    -- Update client
                    TriggerClientEvent('chat:updateRole', targetId, newRole)
                    
                    TriggerClientEvent('chatMessage', source, "", {255, 255, 255}, 
                        string.format("Set %s's role to %s", GetPlayerName(targetId), newRole))
                else
                    TriggerClientEvent('chatMessage', source, "", {255, 0, 0}, "Invalid player ID")
                end
            else
                TriggerClientEvent('chatMessage', source, "", {255, 255, 255}, "Usage: /setrole <player_id> <role>")
            end
        else
            TriggerClientEvent('chatMessage', source, "", {255, 0, 0}, "You don't have permission to use this command")
        end
    end
end, false)

-- Get player role command
RegisterCommand('myrole', function(source, args, rawCommand)
    local identifier = GetPlayerIdentifier(source, 0)
    local role = userRoles[identifier] or "player"
    
    TriggerClientEvent('chatMessage', source, "", {0, 255, 0}, 
        string.format("Your role is: %s", role:upper()))
end, false)

-- List online players with roles (dev/manager only)
RegisterCommand('players', function(source, args, rawCommand)
    local identifier = GetPlayerIdentifier(source, 0)
    local playerRole = userRoles[identifier] or "player"
    
    if playerRole == "dev" or playerRole == "manager" or source == 0 then
        local playerList = {}
        
        for _, playerId in ipairs(GetPlayers()) do
            local playerName = GetPlayerName(playerId)
            local playerIdentifier = GetPlayerIdentifier(playerId, 0)
            local role = userRoles[playerIdentifier] or "player"
            
            table.insert(playerList, string.format("ID: %s | %s (%s)", playerId, playerName, role:upper()))
        end
        
        if source == 0 then
            print("=== ONLINE PLAYERS ===")
            for _, info in ipairs(playerList) do
                print(info)
            end
        else
            TriggerClientEvent('chatMessage', source, "", {0, 255, 255}, "=== ONLINE PLAYERS ===")
            for _, info in ipairs(playerList) do
                TriggerClientEvent('chatMessage', source, "", {255, 255, 255}, info)
            end
        end
    else
        TriggerClientEvent('chatMessage', source, "", {255, 0, 0}, "You don't have permission to use this command")
    end
end, false)