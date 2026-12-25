Add-Type -AssemblyName System.IO.Compression.FileSystem
$apkPath = "tmp\Tesla.apk"
$zip = [System.IO.Compression.ZipFile]::OpenRead($apkPath)
$dexList = $zip.Entries | Where-Object { $_.FullName -like "*.dex" }

foreach ($d in $dexList) {
    $stream = $d.Open()
    $mem = New-Object System.IO.MemoryStream
    $stream.CopyTo($mem)
    $bytes = $mem.ToArray()
    $str = [System.Text.Encoding]::ASCII.GetString($bytes)
    if ($str.Contains("ownerapi_endpoints")) {
        Write-Output "Found in $($d.FullName)"
    }
    if ($str.Contains("owner-api")) {
        Write-Output "owner-api found in $($d.FullName)"
    }
    $matches = [regex]::Matches($str, "https://[a-zA-Z0-9\.\-_/]+")
    $teslaUrls = $matches | ForEach-Object { $_.Value } | Where-Object { $_ -like "*tesla.com*" } | Select-Object -Unique
    if ($teslaUrls) {
        Write-Output "URLs in $($d.FullName):"
        $teslaUrls | ForEach-Object { "  $_" }
    }
    $stream.Dispose()
    $mem.Dispose()
}

$zip.Dispose()
