Add-Type -AssemblyName System.IO.Compression.FileSystem
$apkPath = "tmp\Tesla.apk"
$zip = [System.IO.Compression.ZipFile]::OpenRead($apkPath)

$bundles = $zip.Entries | Where-Object { $_.FullName -like "*bundle*" -or $_.FullName -like "*.json" }
Write-Output "Matching bundle/json entries:"
$bundles | ForEach-Object { "$($_.FullName) ($($_.Length) bytes)" }

$zip.Dispose()
