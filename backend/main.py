import os
import sys
import shutil
import uuid
import json

# Add parent directory to Python path to resolve 'backend' imports in production
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI, UploadFile, File, BackgroundTasks, HTTPException
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="AI PDF Enhancer API",
    description="Microservice API for enhancing scanned/low-quality PDFs using computer vision."
)

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Use system temp directory or /tmp
JOBS_DIR = os.path.join(os.getenv("TEMP", "/tmp"), "pdf_enhance_jobs")
os.makedirs(JOBS_DIR, exist_ok=True)

# Import CLI processing method (handles actual logic)
from backend.enhance_cli import process_pdf, write_status
from datetime import datetime

@app.post("/api/enhance")
async def enhance_pdf(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
        
    job_id = str(uuid.uuid4())
    input_path = os.path.join(JOBS_DIR, f"{job_id}_input.pdf")
    output_path = os.path.join(JOBS_DIR, f"{job_id}_output.pdf")
    
    # Save uploaded file
    try:
        with open(input_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save uploaded file: {str(e)}")
        
    # Start background task to process PDF
    background_tasks.add_task(process_pdf, job_id, input_path, output_path, JOBS_DIR)
    
    return {"jobId": job_id, "status": "processing"}

@app.get("/api/enhance/{job_id}")
async def get_status(job_id: str):
    status_path = os.path.join(JOBS_DIR, f"{job_id}.json")
    if not os.path.exists(status_path):
        raise HTTPException(status_code=404, detail="Job not found")
        
    try:
        with open(status_path, "r", encoding="utf-8") as f:
            status_data = json.load(f)
        return status_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error reading job status: {str(e)}")

@app.get("/api/enhance/{job_id}/download")
async def download_pdf(job_id: str):
    output_path = os.path.join(JOBS_DIR, f"{job_id}_output.pdf")
    status_path = os.path.join(JOBS_DIR, f"{job_id}.json")
    
    if not os.path.exists(output_path):
        raise HTTPException(status_code=404, detail="Enhanced PDF not found or not ready yet")
        
    filename = "enhanced.pdf"
    if os.path.exists(status_path):
        try:
            with open(status_path, "r", encoding="utf-8") as f:
                status = json.load(f)
                orig_name = status.get("fileName", "document.pdf")
                filename = orig_name.replace(".pdf", "_enhanced.pdf")
        except Exception:
            # Fallback to enhanced.pdf on read errors
            pass
            
    return FileResponse(
        output_path, 
        media_type="application/pdf", 
        filename=filename
    )

if __name__ == "__main__":
    import uvicorn
    # Start server on dynamic port (Render compatibility)
    port = int(os.environ.get("PORT", 8000))
    # Disable reload in production for memory/performance optimization
    reload = os.environ.get("ENV") == "dev"
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=reload)
