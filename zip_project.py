import os
import zipfile

def zip_project():
    workspace = r"C:\Users\HP\.gemini\antigravity\scratch\trustroute"
    zip_path = os.path.join(workspace, "trustroute_update.zip")
    
    exclude_dirs = {"venv", "node_modules", "__pycache__", "db", "dist", ".git", ".vite", ".agents", ".system_generated"}
    exclude_files = {"trustroute_update.zip", "zip_project.py"}
    
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(workspace):
            # Modify dirs in-place to skip excluded directories
            dirs[:] = [d for d in dirs if d not in exclude_dirs]
            
            for file in files:
                if file in exclude_files:
                    continue
                file_path = os.path.join(root, file)
                arcname = os.path.relpath(file_path, workspace)
                zipf.write(file_path, arcname)
                
    print(f"Zip package created successfully at: {zip_path}")
    print(f"Size: {os.path.getsize(zip_path) / 1024:.2f} KB")

if __name__ == "__main__":
    zip_project()
