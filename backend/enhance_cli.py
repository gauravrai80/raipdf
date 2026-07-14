import os
import sys
import json
import argparse
import base64
import time
import traceback
from datetime import datetime

# Add the parent directory to Python path to import core modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import fitz  # PyMuPDF
import cv2
import numpy as np
from PIL import Image

# Disable OpenCV multi-threading to prevent deadlocks in spawned/detached processes
cv2.setNumThreads(0)
from backend.core.enhancer import enhance_page

def write_status(jobs_dir, job_id, status_dict):
    """
    Write status dictionary to status.json.
    """
    status_path = os.path.join(jobs_dir, f"{job_id}.json")
    try:
        with open(status_path, "w", encoding="utf-8") as f:
            json.dump(status_dict, f, indent=2)
    except Exception as e:
        print(f"Error writing status: {e}", file=sys.stderr)

def get_base64_image(cv_img, max_size=800):
    """
    Resizes the OpenCV BGR image and returns a base64 encoded JPEG data URL string.
    """
    try:
        # Resize image for fast web transfer and preview
        h, w = cv_img.shape[:2]
        if max(h, w) > max_size:
            scale = max_size / max(h, w)
            cv_img = cv2.resize(cv_img, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
        
        _, buffer = cv2.imencode(".jpg", cv_img, [int(cv2.IMWRITE_JPEG_QUALITY), 80])
        b64_str = base64.b64encode(buffer).decode("utf-8")
        return f"data:image/jpeg;base64,{b64_str}"
    except Exception as e:
        print(f"Error generating preview image: {e}", file=sys.stderr)
        return ""

def process_pdf(job_id, input_path, output_path, jobs_dir):
    # Initialize status
    status = {
        "jobId": job_id,
        "status": "processing",
        "progress": 0,
        "totalPages": 0,
        "currentPage": 0,
        "originalPreview": "",
        "enhancedPreview": "",
        "createdAt": datetime.utcnow().isoformat() + "Z",
        "error": None
    }
    write_status(jobs_dir, job_id, status)

    temp_files = []
    
    try:
        # Open the PDF file
        try:
            doc = fitz.open(input_path)
        except Exception as e:
            raise ValueError(f"Failed to open PDF file. It might be corrupted or invalid. Details: {str(e)}")
            
        num_pages = len(doc)
        if num_pages == 0:
            raise ValueError("The uploaded PDF does not contain any pages.")
            
        # Check if password protected
        if doc.is_encrypted:
            raise ValueError("The PDF is password protected. Please unlock it before enhancing.")

        status["totalPages"] = num_pages
        write_status(jobs_dir, job_id, status)
        
        enhanced_images = []
        
        # Loop through pages and enhance
        for idx in range(num_pages):
            status["currentPage"] = idx + 1
            # Allocate 90% of progress to page enhancement, 10% to compiling the PDF
            status["progress"] = int((idx / num_pages) * 90)
            write_status(jobs_dir, job_id, status)
            
            # Load page
            page = doc.load_page(idx)
            
            # Render page to high-res image (using 200 DPI for sharp text scanning and memory optimization)
            pix = page.get_pixmap(dpi=200)
            img_data = pix.tobytes("png")
            nparr = np.frombuffer(img_data, np.uint8)
            img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if img is None:
                raise ValueError(f"Could not render page {idx + 1} to an image.")
                
            # If first page, generate and save original preview
            if idx == 0:
                original_preview_b64 = get_base64_image(img)
                status["originalPreview"] = original_preview_b64
                write_status(jobs_dir, job_id, status)
                
            # Process page image
            enhanced_img = enhance_page(img)
            
            # If first page, generate and save enhanced preview
            if idx == 0:
                enhanced_preview_b64 = get_base64_image(enhanced_img)
                status["enhancedPreview"] = enhanced_preview_b64
                write_status(jobs_dir, job_id, status)
                
            # Convert OpenCV BGR to PIL Image RGB
            rgb_img = cv2.cvtColor(enhanced_img, cv2.COLOR_BGR2RGB)
            pil_img = Image.fromarray(rgb_img)
            
            # Save to temporary image file
            tmp_img_path = os.path.join(jobs_dir, f"tmp_{job_id}_page_{idx}.jpg")
            pil_img.save(tmp_img_path, "JPEG", quality=85)
            temp_files.append(tmp_img_path)
            
            # Append path to compile PDF (must load sequentially to save memory)
            enhanced_images.append(tmp_img_path)
            
            # Clean up memory references for the current page
            del page
            del pix
            del nparr
            del img
            del enhanced_img
            del rgb_img
            del pil_img
            import gc
            gc.collect()
            
        # Close the input document to free up PyMuPDF cache memory immediately
        doc.close()
        
        # Rebuilding PDF using PyMuPDF (extremely memory efficient)
        status["progress"] = 92
        write_status(jobs_dir, job_id, status)
        
        out_doc = fitz.open()
        for p_img_path in enhanced_images:
            # Get image dimensions without loading all pixel data into RAM
            with Image.open(p_img_path) as pil_img:
                img_width, img_height = pil_img.size
                
            # Convert dimensions from pixels to PDF points (1 pt = 1/72 inch) at 200 DPI
            width_pts = int(img_width * 72 / 200)
            height_pts = int(img_height * 72 / 200)
            
            # Create page and insert image
            page = out_doc.new_page(width=width_pts, height=height_pts)
            rect = fitz.Rect(0, 0, width_pts, height_pts)
            page.insert_image(rect, filename=p_img_path)
            
        # Save output PDF with garbage collection and compression options
        out_doc.save(output_path, garbage=3, deflate=True)
        out_doc.close()
        
        # Free memory
        import gc
        gc.collect()
            
        status["progress"] = 100
        status["status"] = "completed"
        status["completedAt"] = datetime.utcnow().isoformat() + "Z"
        write_status(jobs_dir, job_id, status)
        
    except Exception as e:
        traceback.print_exc()
        status["status"] = "failed"
        status["error"] = "Enhancement failed. Please try again."
        write_status(jobs_dir, job_id, status)
    finally:
        # Clean up temporary page image files
        for p in temp_files:
            if os.path.exists(p):
                try:
                    os.remove(p)
                except Exception as ce:
                    print(f"Error deleting temp page file {p}: {ce}", file=sys.stderr)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="AI PDF Enhancer background worker CLI")
    parser.add_argument("--job-id", required=False, help="Job identifier (required for PDFs)")
    parser.add_argument("--input", required=True, help="Input PDF or image file path")
    parser.add_argument("--output", required=True, help="Output enhanced PDF or image file path")
    parser.add_argument("--jobs-dir", required=False, help="Directory to store job status files (required for PDFs)")
    parser.add_argument("--image", action="store_true", help="Process input as a single image instead of PDF")
    
    args = parser.parse_args()
    
    if args.image:
        # Process a single image
        img = cv2.imread(args.input)
        if img is None:
            print(f"Error: Could not read image {args.input}", file=sys.stderr)
            sys.exit(1)
            
        enhanced = enhance_page(img)
        cv2.imwrite(args.output, enhanced)
        sys.exit(0)
    else:
        if not args.job_id or not args.jobs_dir:
            print("Error: --job-id and --jobs-dir are required for PDF processing", file=sys.stderr)
            sys.exit(1)
            
        # Ensure jobs directory exists
        os.makedirs(args.jobs_dir, exist_ok=True)
        process_pdf(args.job_id, args.input, args.output, args.jobs_dir)
