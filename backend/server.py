from fastapi import FastAPI, APIRouter, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime
import json
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# WebSocket manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self.user_connections: Dict[str, WebSocket] = {}

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections.append(websocket)
        self.user_connections[user_id] = websocket

    def disconnect(self, websocket: WebSocket, user_id: str):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        if user_id in self.user_connections:
            del self.user_connections[user_id]

    async def send_personal_message(self, message: str, websocket: WebSocket):
        await websocket.send_text(message)

    async def broadcast(self, message: str):
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except:
                pass

manager = ConnectionManager()

# Models
class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    role: str = "player"  # player, dev, ceo, manager
    x: float = 0.0
    y: float = 0.0
    z: float = 0.0
    created_at: datetime = Field(default_factory=datetime.utcnow)

class UserCreate(BaseModel):
    username: str
    role: str = "player"

class UserPosition(BaseModel):
    x: float
    y: float
    z: float

class Message(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    username: str
    role: str
    content: str
    message_type: str  # "global" or "local"
    x: float = 0.0
    y: float = 0.0
    z: float = 0.0
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class MessageCreate(BaseModel):
    content: str
    message_type: str
    x: float = 0.0
    y: float = 0.0
    z: float = 0.0

# Utility functions
def calculate_distance(x1: float, y1: float, z1: float, x2: float, y2: float, z2: float) -> float:
    return ((x2 - x1) ** 2 + (y2 - y1) ** 2 + (z2 - z1) ** 2) ** 0.5

# Routes
@api_router.get("/")
async def root():
    return {"message": "Roleplay Chat Server"}

@api_router.post("/users", response_model=User)
async def create_user(user_data: UserCreate):
    # Check if username exists
    existing_user = await db.users.find_one({"username": user_data.username})
    if existing_user:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    user = User(**user_data.dict())
    await db.users.insert_one(user.dict())
    return user

@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return User(**user)

@api_router.put("/users/{user_id}/position")
async def update_user_position(user_id: str, position: UserPosition):
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {"x": position.x, "y": position.y, "z": position.z}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    return {"message": "Position updated"}

@api_router.post("/messages")
async def send_message(user_id: str, message_data: MessageCreate):
    # Get user info
    user = await db.users.find_one({"id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Create message
    message = Message(
        user_id=user_id,
        username=user["username"],
        role=user["role"],
        content=message_data.content,
        message_type=message_data.message_type,
        x=user["x"] if message_data.message_type == "local" else 0.0,
        y=user["y"] if message_data.message_type == "local" else 0.0,
        z=user["z"] if message_data.message_type == "local" else 0.0
    )
    
    # Save to database
    await db.messages.insert_one(message.dict())
    
    # Broadcast message
    message_json = json.dumps(message.dict(), default=str)
    
    if message_data.message_type == "global":
        # Send to all connected users
        await manager.broadcast(message_json)
    else:
        # Send to users within 50m radius
        users_in_range = await db.users.find().to_list(1000)
        for nearby_user in users_in_range:
            distance = calculate_distance(
                user["x"], user["y"], user["z"],
                nearby_user["x"], nearby_user["y"], nearby_user["z"]
            )
            if distance <= 50.0 and nearby_user["id"] in manager.user_connections:
                try:
                    await manager.send_personal_message(
                        message_json, 
                        manager.user_connections[nearby_user["id"]]
                    )
                except:
                    pass
    
    return {"message": "Message sent"}

@api_router.get("/messages", response_model=List[Message])
async def get_messages(message_type: Optional[str] = None, limit: int = 50):
    query = {}
    if message_type:
        query["message_type"] = message_type
    
    messages = await db.messages.find(query).sort("timestamp", -1).limit(limit).to_list(limit)
    return [Message(**msg) for msg in reversed(messages)]

# WebSocket endpoint
@app.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            # Keep connection alive
            await asyncio.sleep(0.1)
    except WebSocketDisconnect:
        manager.disconnect(websocket, user_id)

# Include the router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()