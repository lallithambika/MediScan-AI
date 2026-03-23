import os
import logging
from gradio_client import Client, handle_file

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def test_hf_ocr():
    try:
        space = "prithivMLmods/Multimodal-OCR3"
        logger.info(f"Testing space: {space}")
        client = Client(space)
        
        # Write info to a file
        with open("hf_api_info.txt", "w", encoding="utf-8") as f:
            f.write(client.view_api(all_endpoints=True, return_format="str"))
        
        logger.info("API info saved to hf_api_info.txt")
        
    except Exception as e:
        logger.error(f"Failed to fetch API info: {e}")

if __name__ == "__main__":
    test_hf_ocr()
