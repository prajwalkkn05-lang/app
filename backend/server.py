from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
JWT_SECRET = os.environ['JWT_SECRET']
JWT_ALGORITHM = "HS256"

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    role: str = "user"  # user or admin
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: str
    role: Optional[str] = "user"

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

class TicketType(BaseModel):
    name: str
    price: float
    available: int

class Event(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    date: datetime
    location: str
    category: str
    image_url: Optional[str] = None
    ticket_types: List[TicketType]
    total_capacity: int
    available_capacity: int
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EventCreate(BaseModel):
    title: str
    description: str
    date: datetime
    location: str
    category: str
    image_url: Optional[str] = None
    ticket_types: List[TicketType]
    total_capacity: int

class Booking(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    event_id: str
    user_id: str
    ticket_type: str
    quantity: int
    total_amount: float
    payment_status: str = "pending"  # pending, completed, failed
    payment_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class BookingCreate(BaseModel):
    event_id: str
    ticket_type: str
    quantity: int

class Payment(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    booking_id: str
    amount: float
    status: str = "completed"  # Mock payment always succeeds
    payment_method: str = "mock"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AISearchRequest(BaseModel):
    query: str

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_token(user_id: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid token")

async def require_admin(user: User = Depends(get_current_user)):
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# Auth endpoints
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data.email})
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    user = User(
        email=user_data.email,
        name=user_data.name,
        role=user_data.role
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    user_dict['password'] = hash_password(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    token = create_token(user.id, user.role)
    return TokenResponse(access_token=token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user_doc['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if isinstance(user_doc['created_at'], str):
        user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
    
    user = User(**{k: v for k, v in user_doc.items() if k != 'password'})
    token = create_token(user.id, user.role)
    
    return TokenResponse(access_token=token, user=user)

@api_router.get("/auth/me", response_model=User)
async def get_me(user: User = Depends(get_current_user)):
    return user

# Event endpoints
@api_router.post("/events", response_model=Event)
async def create_event(event_data: EventCreate, user: User = Depends(require_admin)):
    event = Event(
        **event_data.model_dump(),
        available_capacity=event_data.total_capacity,
        created_by=user.id
    )
    
    event_dict = event.model_dump()
    event_dict['date'] = event_dict['date'].isoformat()
    event_dict['created_at'] = event_dict['created_at'].isoformat()
    
    await db.events.insert_one(event_dict)
    return event

@api_router.get("/events", response_model=List[Event])
async def get_events(category: Optional[str] = None, search: Optional[str] = None):
    query = {}
    if category:
        query['category'] = category
    if search:
        query['$or'] = [
            {"title": {"$regex": search, "$options": "i"}},
            {"description": {"$regex": search, "$options": "i"}}
        ]
    
    events = await db.events.find(query, {"_id": 0}).to_list(1000)
    
    for event in events:
        if isinstance(event['date'], str):
            event['date'] = datetime.fromisoformat(event['date'])
        if isinstance(event['created_at'], str):
            event['created_at'] = datetime.fromisoformat(event['created_at'])
    
    return events

@api_router.get("/events/{event_id}", response_model=Event)
async def get_event(event_id: str):
    event = await db.events.find_one({"id": event_id}, {"_id": 0})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    if isinstance(event['date'], str):
        event['date'] = datetime.fromisoformat(event['date'])
    if isinstance(event['created_at'], str):
        event['created_at'] = datetime.fromisoformat(event['created_at'])
    
    return Event(**event)

@api_router.put("/events/{event_id}", response_model=Event)
async def update_event(event_id: str, event_data: EventCreate, user: User = Depends(require_admin)):
    existing = await db.events.find_one({"id": event_id})
    if not existing:
        raise HTTPException(status_code=404, detail="Event not found")
    
    update_data = event_data.model_dump()
    update_data['date'] = update_data['date'].isoformat()
    
    await db.events.update_one({"id": event_id}, {"$set": update_data})
    
    updated = await db.events.find_one({"id": event_id}, {"_id": 0})
    if isinstance(updated['date'], str):
        updated['date'] = datetime.fromisoformat(updated['date'])
    if isinstance(updated['created_at'], str):
        updated['created_at'] = datetime.fromisoformat(updated['created_at'])
    
    return Event(**updated)

@api_router.delete("/events/{event_id}")
async def delete_event(event_id: str, user: User = Depends(require_admin)):
    result = await db.events.delete_one({"id": event_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Event not found")
    return {"message": "Event deleted successfully"}

# AI Search endpoint
@api_router.post("/events/search/ai")
async def ai_search_events(search_data: AISearchRequest):
    try:
        # Get all events
        events = await db.events.find({}, {"_id": 0}).to_list(1000)
        
        # Format events for AI
        events_context = "\n\n".join([
            f"Event {i+1}:\nTitle: {e['title']}\nCategory: {e['category']}\nDescription: {e['description']}\nLocation: {e['location']}\nDate: {e['date']}"
            for i, e in enumerate(events)
        ])
        
        # Use OpenAI GPT-5 for intelligent search
        chat = LlmChat(
            api_key=os.environ['EMERGENT_LLM_KEY'],
            session_id=str(uuid.uuid4()),
            system_message="You are an event recommendation assistant. Based on user queries, recommend relevant events from the provided list. Return only the event titles that match, separated by '|||'."
        ).with_model("openai", "gpt-5")
        
        message = UserMessage(
            text=f"User query: {search_data.query}\n\nAvailable events:\n{events_context}\n\nProvide matching event titles separated by '|||'. If no matches, return 'NO_MATCHES'."
        )
        
        response = await chat.send_message(message)
        
        if response == "NO_MATCHES" or not response:
            return {"events": [], "ai_response": "No matching events found."}
        
        # Parse AI response and find matching events
        suggested_titles = [t.strip() for t in response.split("|||")]
        matching_events = []
        
        for event in events:
            if any(title.lower() in event['title'].lower() or event['title'].lower() in title.lower() for title in suggested_titles):
                if isinstance(event['date'], str):
                    event['date'] = datetime.fromisoformat(event['date'])
                if isinstance(event['created_at'], str):
                    event['created_at'] = datetime.fromisoformat(event['created_at'])
                matching_events.append(Event(**event))
        
        return {"events": matching_events, "ai_response": response}
    except Exception as e:
        # Fallback to regular search
        events = await db.events.find({
            "$or": [
                {"title": {"$regex": search_data.query, "$options": "i"}},
                {"description": {"$regex": search_data.query, "$options": "i"}},
                {"category": {"$regex": search_data.query, "$options": "i"}}
            ]
        }, {"_id": 0}).to_list(1000)
        
        for event in events:
            if isinstance(event['date'], str):
                event['date'] = datetime.fromisoformat(event['date'])
            if isinstance(event['created_at'], str):
                event['created_at'] = datetime.fromisoformat(event['created_at'])
        
        return {"events": [Event(**e) for e in events], "ai_response": f"Found {len(events)} matching events."}

# Booking endpoints
@api_router.post("/bookings", response_model=Booking)
async def create_booking(booking_data: BookingCreate, user: User = Depends(get_current_user)):
    # Get event
    event = await db.events.find_one({"id": booking_data.event_id})
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    # Find ticket type and calculate total
    ticket_type = next((t for t in event['ticket_types'] if t['name'] == booking_data.ticket_type), None)
    if not ticket_type:
        raise HTTPException(status_code=400, detail="Invalid ticket type")
    
    if ticket_type['available'] < booking_data.quantity:
        raise HTTPException(status_code=400, detail="Not enough tickets available")
    
    total_amount = ticket_type['price'] * booking_data.quantity
    
    # Create booking
    booking = Booking(
        event_id=booking_data.event_id,
        user_id=user.id,
        ticket_type=booking_data.ticket_type,
        quantity=booking_data.quantity,
        total_amount=total_amount,
        payment_status="pending"
    )
    
    booking_dict = booking.model_dump()
    booking_dict['created_at'] = booking_dict['created_at'].isoformat()
    
    await db.bookings.insert_one(booking_dict)
    
    return booking

@api_router.get("/bookings", response_model=List[Booking])
async def get_user_bookings(user: User = Depends(get_current_user)):
    bookings = await db.bookings.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    
    for booking in bookings:
        if isinstance(booking['created_at'], str):
            booking['created_at'] = datetime.fromisoformat(booking['created_at'])
    
    return bookings

@api_router.get("/bookings/{booking_id}", response_model=Booking)
async def get_booking(booking_id: str, user: User = Depends(get_current_user)):
    booking = await db.bookings.find_one({"id": booking_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if booking['user_id'] != user.id and user.role != "admin":
        raise HTTPException(status_code=403, detail="Access denied")
    
    if isinstance(booking['created_at'], str):
        booking['created_at'] = datetime.fromisoformat(booking['created_at'])
    
    return Booking(**booking)

# Mock Payment endpoint
@api_router.post("/payments/process")
async def process_payment(booking_id: str, user: User = Depends(get_current_user)):
    # Get booking
    booking = await db.bookings.find_one({"id": booking_id})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if booking['user_id'] != user.id:
        raise HTTPException(status_code=403, detail="Access denied")
    
    if booking['payment_status'] == "completed":
        raise HTTPException(status_code=400, detail="Payment already completed")
    
    # Create mock payment
    payment = Payment(
        booking_id=booking_id,
        amount=booking['total_amount']
    )
    
    payment_dict = payment.model_dump()
    payment_dict['created_at'] = payment_dict['created_at'].isoformat()
    
    await db.payments.insert_one(payment_dict)
    
    # Update booking status
    await db.bookings.update_one(
        {"id": booking_id},
        {"$set": {"payment_status": "completed", "payment_id": payment.id}}
    )
    
    # Update event capacity
    event = await db.events.find_one({"id": booking['event_id']})
    ticket_type_name = booking['ticket_type']
    quantity = booking['quantity']
    
    # Update ticket availability
    updated_ticket_types = []
    for ticket in event['ticket_types']:
        if ticket['name'] == ticket_type_name:
            ticket['available'] -= quantity
        updated_ticket_types.append(ticket)
    
    new_available = event['available_capacity'] - quantity
    
    await db.events.update_one(
        {"id": booking['event_id']},
        {"$set": {
            "ticket_types": updated_ticket_types,
            "available_capacity": new_available
        }}
    )
    
    return {
        "message": "Payment successful",
        "payment_id": payment.id,
        "status": "completed"
    }

# Stats for admin
@api_router.get("/admin/stats")
async def get_admin_stats(user: User = Depends(require_admin)):
    total_events = await db.events.count_documents({})
    total_bookings = await db.bookings.count_documents({})
    total_revenue = 0
    
    bookings = await db.bookings.find({"payment_status": "completed"}, {"_id": 0}).to_list(10000)
    for booking in bookings:
        total_revenue += booking['total_amount']
    
    return {
        "total_events": total_events,
        "total_bookings": total_bookings,
        "total_revenue": total_revenue
    }

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()