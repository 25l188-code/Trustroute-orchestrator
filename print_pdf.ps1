$chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe"
if (-not (Test-Path $chrome)) {
    $chrome = "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
}
if (Test-Path $chrome) {
    $outputPath = "C:\Users\HP\.gemini\antigravity\scratch\trustroute\TrustRoute_Hackathon_Submission.pdf"
    $inputPath = "C:\Users\HP\.gemini\antigravity\scratch\trustroute\presentation.html"
    
    Remove-Item $outputPath -ErrorAction SilentlyContinue
    
    # Run Chrome headless and block until complete
    Start-Process -FilePath $chrome -ArgumentList "--headless=new", "--disable-gpu", "--print-to-pdf=$outputPath", "--no-pdf-header-footer", "$inputPath" -Wait -NoNewWindow
    
    if (Test-Path $outputPath) {
        Write-Output "PDF generated and verified successfully!"
    } else {
        Write-Error "Chrome finished executing, but the PDF file was not created."
    }
} else {
    Write-Error "Google Chrome was not found on this system."
}
