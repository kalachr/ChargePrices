Add-Type -AssemblyName System.IO.Compression.FileSystem
$apkPath = "tmp\Tesla.apk"
$zip = [System.IO.Compression.ZipFile]::OpenRead($apkPath)
$entry = $zip.Entries | Where-Object { $_.FullName -eq "assets/shared/ownerapi_endpoints.json" }
if ($entry) {
    $outStream = [System.IO.File]::Create("tmp\ownerapi_endpoints.json")
    $inStream = $entry.Open()
    $inStream.CopyTo($outStream)
    $inStream.Dispose()
    $outStream.Dispose()
    Write-Output "Extracted ownerapi_endpoints.json successfully"
} else {
    Write-Output "Entry not found"
}
$zip.Dispose()
