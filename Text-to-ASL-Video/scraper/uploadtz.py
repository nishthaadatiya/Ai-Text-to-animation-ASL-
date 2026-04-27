import os
import boto3
from botocore.client import Config

# ========== CONFIG ==========
R2_ACCESS_KEY_ID = 'ce49c8f7729c03d27cc946e45a69aaeb'
R2_SECRET_ACCESS_KEY = '7c1175c7d7e21413a5cc88ec287661494ff867a17b9b248e9e02bcf7c24270fa'
R2_ENDPOINT = 'https://a4711209d077ae45f303cc9620650e32.r2.cloudflarestorage.com'
R2_BUCKET_NAME = 'signed-videos'
LOCAL_FOLDER = os.path.expanduser('~/Desktop/sign_videos_T-Z')  # Adjust if different

# ========== INIT CLIENT ==========
session = boto3.session.Session()
s3 = session.client(
    service_name='s3',
    region_name='auto',
    endpoint_url=R2_ENDPOINT,
    aws_access_key_id=R2_ACCESS_KEY_ID,
    aws_secret_access_key=R2_SECRET_ACCESS_KEY,
    config=Config(signature_version='s3v4')
)

# ========== UPLOAD LOOP ==========
uploaded = 0
skipped = 0

for root, _, files in os.walk(LOCAL_FOLDER):
    for filename in files:
        if filename.lower().endswith(".mp4"):
            local_path = os.path.join(root, filename)
            s3_key = filename  # Flatten the structure, just the filename

            try:
                print(f"Uploading: {filename}...")
                with open(local_path, 'rb') as f:
                    s3.upload_fileobj(f, R2_BUCKET_NAME, s3_key)
                print(f"  ✅ Uploaded: {filename}")
                uploaded += 1
            except Exception as e:
                print(f"  ❌ Failed to upload {filename}: {e}")
                skipped += 1

print(f"\n✅ Done. Uploaded: {uploaded}, Failed: {skipped}")
