Add-Type -AssemblyName System.IO.Compression.FileSystem
$apkPath = "tmp\Tesla.apk"
$zip = [System.IO.Compression.ZipFile]::OpenRead($apkPath)
$entry = $zip.Entries | Where-Object { $_.FullName -eq "assets/index.android.bundle" }
if ($entry) {
    Write-Output "Extracting index.android.bundle (92MB)..."
    $outStream = [System.IO.File]::Create("tmp\index.android.bundle")
    $inStream = $entry.Open()
    $inStream.CopyTo($outStream)
    $inStream.Dispose()
    $outStream.Dispose()
    Write-Output "Extracted index.android.bundle successfully"
}
$zip.Dispose()
