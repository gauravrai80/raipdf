import os
import sys
import shutil
import uuid
import json
import traceback

# Add parent directory to Python path to resolve 'backend' imports in production
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI, UploadFile, File, BackgroundTasks, HTTPException, Response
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

PDF_HEADER_SCAN_BYTES = 1024
MAX_ENHANCE_PDF_BYTES = int(os.getenv("UPLOAD_MAX_ENHANCE_PDF_BYTES", str(25 * 1024 * 1024)))
MAX_IMAGE_BYTES = int(os.getenv("UPLOAD_MAX_IMAGE_BYTES", str(25 * 1024 * 1024)))
PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"

# Import CLI processing method (handles actual logic)
from backend.enhance_cli import process_pdf, write_status
from datetime import datetime

def sanitize_status(status_data):
    if status_data.get("status") == "failed" and status_data.get("error"):
        sanitized = dict(status_data)
        sanitized["error"] = "Enhancement failed. Please try again."
        return sanitized
    return status_data

async def read_limited_upload(file, max_bytes):
    contents = await file.read(max_bytes + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="Invalid file upload.")
    if len(contents) > max_bytes:
        raise HTTPException(status_code=413, detail="Uploaded file is too large.")
    return contents

def is_pdf_content(contents):
    return b"%PDF-" in contents[:PDF_HEADER_SCAN_BYTES]

def is_jpeg_content(contents):
    return len(contents) >= 3 and contents[0:3] in (b"\xff\xd8\xff",)

def is_png_content(contents):
    return contents.startswith(PNG_SIGNATURE)

def write_private_file(path, contents):
    with open(path, "wb") as buffer:
        buffer.write(contents)
    try:
        os.chmod(path, 0o600)
    except OSError:
        pass

@app.post("/api/enhance")
async def enhance_pdf(background_tasks: BackgroundTasks, file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    contents = await read_limited_upload(file, MAX_ENHANCE_PDF_BYTES)
    if not is_pdf_content(contents):
        raise HTTPException(status_code=400, detail="Invalid file content.")
        
    job_id = str(uuid.uuid4())
    input_path = os.path.join(JOBS_DIR, f"{job_id}_input.pdf")
    output_path = os.path.join(JOBS_DIR, f"{job_id}_output.pdf")
    
    # Save uploaded file
    try:
        write_private_file(input_path, contents)
    except Exception as e:
        print("Failed to save uploaded enhancement file:", repr(e), file=sys.stderr)
        traceback.print_exc()
        raise HTTPException(status_code=500, detail="Failed to start enhancement. Please try again.")
        
    # Start background task to process PDF
    background_tasks.add_task(process_pdf, job_id, input_path, output_path, JOBS_DIR)
    
    return {"jobId": job_id, "status": "processing"}

@app.post("/api/enhance/image")
async def enhance_image(file: UploadFile = File(...)):
    """
    Directly enhances a single uploaded scanned document page image using OpenCV,
    returning the enhanced JPEG/PNG binary data.
    """
    if not file.filename:
        raise HTTPException(status_code=400, detail="Invalid file upload.")
        
    ext = file.filename.split(".")[-1].lower()
    if ext not in ["jpg", "jpeg", "png"]:
        raise HTTPException(status_code=400, detail="Only JPG, JPEG, and PNG images are supported.")
    if file.content_type not in ["image/jpeg", "image/png"]:
        raise HTTPException(status_code=400, detail="Only JPG, JPEG, and PNG images are supported.")
    contents = await read_limited_upload(file, MAX_IMAGE_BYTES)
    if not (is_jpeg_content(contents) or is_png_content(contents)):
        raise HTTPException(status_code=400, detail="Invalid file content.")
        
    try:
        import cv2
        import numpy as np
        from backend.core.enhancer import enhance_page
        
        # Read file contents into numpy array
        nparr = np.frombuffer(contents, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        if img is None:
            raise HTTPException(status_code=400, detail="Could not decode image.")
            
        # Run enhancement pipeline
        enhanced = enhance_page(img)
        
        # Re-encode as JPEG/PNG
        img_format = f".{ext}" if ext in ["png", "jpg", "jpeg"] else ".jpg"
        mime_type = "image/png" if ext == "png" else "image/jpeg"
        
        _, encoded_img = cv2.imencode(img_format, enhanced)
        return Response(content=encoded_img.tobytes(), media_type=mime_type)
        
    except HTTPException:
        raise
    except Exception as e:
        print("Image enhancement failed:", repr(e), file=sys.stderr)
        traceback.print_exc()
        raise HTTPException(status_code=500, detail="Image enhancement failed. Please try again.")

@app.get("/api/enhance/{job_id}")
async def get_status(job_id: str):
    status_path = os.path.join(JOBS_DIR, f"{job_id}.json")
    if not os.path.exists(status_path):
        raise HTTPException(status_code=404, detail="Job not found")
        
    try:
        with open(status_path, "r", encoding="utf-8") as f:
            status_data = json.load(f)
        return sanitize_status(status_data)
    except Exception as e:
        print("Error reading enhancement job status:", repr(e), file=sys.stderr)
        traceback.print_exc()
        raise HTTPException(status_code=500, detail="Failed to check enhancement status. Please try again.")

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
