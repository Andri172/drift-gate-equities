# Sandbox entrypoint: copy PREDICTED.json to /output (scored artifact only)
import shutil, os
os.makedirs('/output', exist_ok=True)
shutil.copy('/bot/PREDICTED.json', '/output/PREDICTED.json')
