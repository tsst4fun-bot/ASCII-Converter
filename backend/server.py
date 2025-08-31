from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Models for ASCII Converter

class Operation(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    input: str
    output: str
    type: str  # 'text-to-ascii' or 'ascii-to-text'
    custom_name: str
    ascii_mode: str  # 'standard' or 'extended'
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class OperationCreate(BaseModel):
    input: str
    output: str
    type: str
    custom_name: str
    ascii_mode: str

class OperationUpdate(BaseModel):
    input: str
    custom_name: Optional[str] = None

class Settings(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ascii_mode: str = 'standard'  # 'standard' or 'extended'
    user_id: str = 'default'
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class SettingsUpdate(BaseModel):
    ascii_mode: str

# Settings endpoints
@api_router.get("/settings")
async def get_settings():
    """Get user settings"""
    settings = await db.settings.find_one({"user_id": "default"}, {"_id": 0})
    if not settings:
        # Create default settings
        default_settings = Settings(user_id="default")
        await db.settings.insert_one(default_settings.dict())
        return default_settings.dict()
    return settings

@api_router.put("/settings")
async def update_settings(settings_update: SettingsUpdate):
    """Update user settings"""
    result = await db.settings.update_one(
        {"user_id": "default"},
        {"$set": {"ascii_mode": settings_update.ascii_mode, "timestamp": datetime.utcnow()}},
        upsert=True
    )
    
    if result.modified_count == 0 and result.upserted_id is None:
        raise HTTPException(status_code=400, detail="Failed to update settings")
    
    return {"message": "Settings updated successfully"}

# Operation endpoints
@api_router.post("/operations", response_model=Operation)
async def create_operation(operation_data: OperationCreate):
    """Save a new operation"""
    operation = Operation(**operation_data.dict())
    result = await db.operations.insert_one(operation.dict())
    
    if not result.inserted_id:
        raise HTTPException(status_code=400, detail="Failed to save operation")
    
    return operation

@api_router.get("/operations", response_model=List[Operation])
async def get_operations(limit: int = 50, skip: int = 0):
    """Get all operations with pagination"""
    cursor = db.operations.find({}, {"_id": 0}).sort("timestamp", -1).skip(skip).limit(limit)
    operations = await cursor.to_list(length=limit)
    return [Operation(**op) for op in operations]

@api_router.get("/operations/{operation_id}", response_model=Operation)
async def get_operation(operation_id: str):
    """Get a specific operation by ID"""
    operation = await db.operations.find_one({"id": operation_id}, {"_id": 0})
    if not operation:
        raise HTTPException(status_code=404, detail="Operation not found")
    return Operation(**operation)

@api_router.put("/operations/{operation_id}", response_model=Operation)
async def update_operation(operation_id: str, operation_update: OperationUpdate):
    """Update an operation (edit input and recalculate output)"""
    # First, get the existing operation
    existing_operation = await db.operations.find_one({"id": operation_id}, {"_id": 0})
    if not existing_operation:
        raise HTTPException(status_code=404, detail="Operation not found")
    
    # Get current settings for ASCII mode
    settings = await get_settings()
    ascii_mode = settings.get('ascii_mode', 'standard')
    max_value = 127 if ascii_mode == 'standard' else 255
    
    # Recalculate output based on new input
    new_input = operation_update.input
    operation_type = existing_operation['type']
    
    try:
        if operation_type == 'text-to-ascii':
            # Convert text to ASCII
            ascii_values = []
            for char in new_input:
                char_code = ord(char)
                if char_code > max_value:
                    raise HTTPException(
                        status_code=400, 
                        detail=f"Character '{char}' (ASCII {char_code}) exceeds {ascii_mode} ASCII range (0-{max_value})"
                    )
                ascii_values.append(str(char_code))
            new_output = ', '.join(ascii_values)
            
        elif operation_type == 'ascii-to-text':
            # Convert ASCII to text
            ascii_values = [val.strip() for val in new_input.split(',') if val.strip()]
            text_chars = []
            for ascii_str in ascii_values:
                try:
                    ascii_value = int(ascii_str)
                    if ascii_value < 0 or ascii_value > max_value:
                        raise HTTPException(
                            status_code=400,
                            detail=f"ASCII value {ascii_value} is outside {ascii_mode} ASCII range (0-{max_value})"
                        )
                    text_chars.append(chr(ascii_value))
                except ValueError:
                    raise HTTPException(status_code=400, detail=f"'{ascii_str}' is not a valid ASCII value")
            new_output = ''.join(text_chars)
        else:
            raise HTTPException(status_code=400, detail="Invalid operation type")
            
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(status_code=400, detail=f"Conversion error: {str(e)}")
    
    # Update the operation
    update_data = {
        "input": new_input,
        "output": new_output,
        "timestamp": datetime.utcnow()
    }
    
    if operation_update.custom_name is not None:
        update_data["custom_name"] = operation_update.custom_name
    
    result = await db.operations.update_one(
        {"id": operation_id},
        {"$set": update_data}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=400, detail="Failed to update operation")
    
    # Return updated operation
    updated_operation = await db.operations.find_one({"id": operation_id}, {"_id": 0})
    return Operation(**updated_operation)

@api_router.delete("/operations/{operation_id}")
async def delete_operation(operation_id: str):
    """Delete a specific operation"""
    result = await db.operations.delete_one({"id": operation_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Operation not found")
    return {"message": "Operation deleted successfully"}

@api_router.delete("/operations")
async def clear_all_operations():
    """Clear all operations"""
    result = await db.operations.delete_many({})
    return {"message": f"Cleared {result.deleted_count} operations"}

@api_router.get("/operations/recent/{count}")
async def get_recent_operations(count: int = 10):
    """Get recent operations for quick access"""
    cursor = db.operations.find({}, {"_id": 0}).sort("timestamp", -1).limit(count)
    operations = await cursor.to_list(length=count)
    return [Operation(**op) for op in operations]

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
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