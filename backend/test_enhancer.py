import os
import sys
import numpy as np
import cv2
from PIL import Image, ImageDraw

# Add workspace root to Python path
workspace_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.append(workspace_dir)

# Create a temporary directory for test files
temp_dir = os.path.join(workspace_dir, "backend", "test_runs")
os.makedirs(temp_dir, exist_ok=True)

input_pdf_path = os.path.join(temp_dir, "test_input.pdf")
output_pdf_path = os.path.join(temp_dir, "test_output.pdf")
jobs_dir = os.path.join(temp_dir, "jobs")
os.makedirs(jobs_dir, exist_ok=True)

print("1. Creating a synthetic noisy, rotated image...")
# Create a white image
img = np.ones((800, 600, 3), dtype=np.uint8) * 240 # Light grey background

# Convert to PIL to draw text
pil_img = Image.fromarray(img)
draw = ImageDraw.Draw(pil_img)

# Draw text (use standard text draws)
draw.text((100, 100), "TATA CONSULTANCY SERVICES", fill=(30, 30, 30))
draw.text((100, 150), "Medical Certificate of Fitness", fill=(50, 50, 50))
draw.text((100, 200), "Candidate Name: Gaurav Rai", fill=(60, 60, 60))
draw.text((100, 250), "Status: Approved", fill=(0, 100, 0))

# Convert back to cv2
img = np.array(pil_img)

# Add some rotation skew (e.g., 3 degrees)
h, w = img.shape[:2]
center = (w // 2, h // 2)
M = cv2.getRotationMatrix2D(center, 3.0, 1.0)
img = cv2.warpAffine(img, M, (w, h), borderMode=cv2.BORDER_REPLICATE)

# Add scanning noise (grain)
noise = np.random.normal(0, 12, img.shape).astype(np.int16)
img = np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)

# Add a dark shadow gradient in the bottom right corner
for y in range(h):
    for x in range(w):
        if x + y > 900:
            shadow = int((x + y - 900) * 0.12)
            img[y, x] = np.clip(img[y, x] - shadow, 0, 255)

# Convert BGR to RGB and save as PDF
pil_img_rgb = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
pil_img_rgb.save(input_pdf_path, "PDF", resolution=150)
print(f"   Created sample noisy PDF at: {input_pdf_path}")

print("2. Spawning enhance_cli.py to process PDF...")
from backend.enhance_cli import process_pdf
try:
    process_pdf("test_job_1", input_pdf_path, output_pdf_path, jobs_dir)
    print("   CLI execution finished successfully!")
    
    # Check output
    if os.path.exists(output_pdf_path):
        print(f"   Success! Output PDF generated at: {output_pdf_path}")
        print("   Checking status JSON...")
        status_path = os.path.join(jobs_dir, "test_job_1.json")
        if os.path.exists(status_path):
            with open(status_path, "r") as f:
                import json
                status_data = json.load(f)
                print(f"   Status: {status_data.get('status')}")
                print(f"   Progress: {status_data.get('progress')}%")
                print(f"   Total Pages: {status_data.get('totalPages')}")
                print(f"   Original Preview Base64 length: {len(status_data.get('originalPreview', ''))}")
                print(f"   Enhanced Preview Base64 length: {len(status_data.get('enhancedPreview', ''))}")
        else:
            print("   Error: Status JSON not found!")
    else:
        print("   Error: Output PDF was not created.")
except Exception as e:
    print(f"   Execution failed with error: {e}")
    import traceback
    traceback.print_exc()
