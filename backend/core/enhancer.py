import cv2
import numpy as np

# Disable OpenCV multi-threading to prevent deadlocks in spawned/detached processes
cv2.setNumThreads(0)

def detect_skew_angle(gray):
    """
    Detects the skew angle of text lines in a grayscale image.
    """
    try:
        # Threshold the image
        _, thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
        
        # Get coordinates of all text pixels
        coords = np.column_stack(np.where(thresh > 0))
        if len(coords) == 0:
            return 0.0
            
        # Get minimum bounding rectangle around all text pixels
        angle = cv2.minAreaRect(coords)[-1]
        
        # Normalize the angle
        if angle < -45:
            angle = -(90 + angle)
        else:
            angle = -angle
        return angle
    except Exception as e:
        print(f"Error detecting skew: {e}")
        return 0.0

def deskew(image):
    """
    Deskew the image if the rotation is between 0.5 and 15 degrees.
    """
    try:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
        angle = detect_skew_angle(gray)
        
        # Only rotate if skew is significant
        if 0.5 < abs(angle) < 15:
            h, w = image.shape[:2]
            center = (w // 2, h // 2)
            M = cv2.getRotationMatrix2D(center, angle, 1.0)
            rotated = cv2.warpAffine(image, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
            return rotated
    except Exception as e:
        print(f"Error in deskew: {e}")
    return image

def denoise(image):
    """
    Step 2: Denoise first. Uses a fast bilateral filter to remove noise while keeping edges sharp.
    """
    try:
        # Bilateral filter is excellent for text as it preserves sharp character boundaries
        return cv2.bilateralFilter(image, d=5, sigmaColor=25, sigmaSpace=25)
    except Exception as e:
        print(f"Error in denoise: {e}")
    return image

def clean_background_and_enhance(image):
    """
    Step 3 & 4: Background Cleanup & Contrast Enhancement in LAB color space.
    Enhances only the L (Lightness) channel to preserve original colors, 
    neutralizes background color cast to make paper white, and applies adaptive contrast.
    """
    try:
        # If grayscale, convert to BGR first to run uniform pipeline
        if len(image.shape) == 2:
            image = cv2.cvtColor(image, cv2.COLOR_GRAY2BGR)
            
        # Convert to LAB space to isolate lightness from color channels
        lab = cv2.cvtColor(image, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        
        # 1. Estimate background illumination map using morphology (dilation + blur) on L channel
        # Downscale for 98% memory reduction and 100x performance increase on high-res images
        scale_factor = 8
        h, w = l.shape[:2]
        small_w = max(1, w // scale_factor)
        small_h = max(1, h // scale_factor)
        small_l = cv2.resize(l, (small_w, small_h), interpolation=cv2.INTER_AREA)
        
        # Perform dilation and blur on the low-resolution thumbnail
        kernel_size = max(3, 31 // scale_factor)
        if kernel_size % 2 == 0:
            kernel_size += 1
        kernel = np.ones((kernel_size, kernel_size), np.uint8)
        dilated_small = cv2.dilate(small_l, kernel)
        bg_small = cv2.medianBlur(dilated_small, kernel_size)
        
        # Upscale background map back to original size
        bg_l = cv2.resize(bg_small, (w, h), interpolation=cv2.INTER_LINEAR)
        bg_l[bg_l == 0] = 1  # Prevent division by zero
        
        # 2. Divide L channel by background map to normalize paper background to 255 (white)
        norm_l = cv2.divide(l, bg_l, scale=255)
        
        # 3. Neutralize color noise/cast in white background areas
        # Create a mask where the background is near-white (normalized L > 240)
        _, bg_mask = cv2.threshold(norm_l, 240, 255, cv2.THRESH_BINARY)
        bg_mask_blur = cv2.GaussianBlur(bg_mask, (5, 5), 0)
        mask_factor = bg_mask_blur.astype(float) / 255.0
        
        # In LAB space, neutral gray/white is represented by a=128, b=128
        # We fade the color channels (a, b) towards 128 in background areas
        a_float = a.astype(float)
        b_float = b.astype(float)
        
        a_cleaned = (a_float * (1.0 - mask_factor) + 128.0 * mask_factor).astype(np.uint8)
        b_cleaned = (b_float * (1.0 - mask_factor) + 128.0 * mask_factor).astype(np.uint8)
        
        # 4. Apply light Adaptive Contrast (CLAHE) on the normalized L channel
        # Use a low clip limit (1.3) to prevent crushing text details or creating halos
        clahe = cv2.createCLAHE(clipLimit=1.3, tileGridSize=(8, 8))
        enhanced_l = clahe.apply(norm_l)
        
        # Merge channels back and convert to BGR
        enhanced_lab = cv2.merge((enhanced_l, a_cleaned, b_cleaned))
        return cv2.cvtColor(enhanced_lab, cv2.COLOR_LAB2BGR)
        
    except Exception as e:
        print(f"Error in background cleanup and contrast: {e}")
    return image

def is_blurry(gray, threshold=120):
    """
    Measures blurriness using variance of the Laplacian.
    """
    try:
        variance = cv2.Laplacian(gray, cv2.CV_64F).var()
        return variance < threshold
    except Exception:
        return False

def light_sharpen(image):
    """
    Step 5: Apply light unsharp masking once, only if the page is blurry.
    """
    try:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if len(image.shape) == 3 else image
        
        # Conduce conditional sharpening: only sharpen if Laplacian variance shows blur
        if is_blurry(gray, threshold=120):
            # Create a light Gaussian blur
            blurred = cv2.GaussianBlur(image, (3, 3), 0.7)
            # Apply unsharp mask with low weight (0.25) to avoid thick lines and halos
            sharpened = cv2.addWeighted(image, 1.25, blurred, -0.25, 0)
            return sharpened
    except Exception as e:
        print(f"Error in light sharpen: {e}")
    return image

def enhance_page(cv_image):
    """
    The optimized, high-fidelity PDF page enhancement pipeline:
    1. Deskew (Straighten)
    2. Remove Noise (Denoise)
    3. Background Cleanup & Color Normalization (LAB Space)
    4. Adaptive Contrast Correction
    5. Conditional Light Sharpening (once, at the end)
    """
    # Step 1: Align/Deskew page rotation
    img = deskew(cv_image)
    
    # Step 2: Denoise first to prevent sharpening scan noise
    img = denoise(img)
    
    # Steps 3 & 4: Normalize background to pure white & apply adaptive contrast
    img = clean_background_and_enhance(img)
    
    # Step 5: Apply conditional light sharpening once
    img = light_sharpen(img)
    
    return img
