from fastapi import FastAPI

app = FastAPI(
    title="Lost & Found Detective AI",
    description="AI-powered Lost and Found Management System",
    version="1.0.0"
)

@app.get("/")
def home():
    return {
        "success": True,
        "message": "Lost & Found Detective AI service running"
    }

@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "AI Matching Service"
    }