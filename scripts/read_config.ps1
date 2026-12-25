Add-Type -AssemblyName System.IO.Compression.FileSystem
$apkPath = "tmp\Tesla.apk"
$zip = [System.IO.Compression.ZipFile]::OpenRead($apkPath)
$entry = $zip.Entries | Where-Object { $_.FullName -eq "assets/app.config" }
if ($entry) {
    $sr = New-Object System.IO.StreamReader($entry.Open())
    Write-Output $sr.ReadToEnd()
    $sr.Dispose()
}
$zip.Dispose()
