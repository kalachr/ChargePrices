Add-Type -AssemblyName System.IO.Compression.FileSystem
$apkPath = "tmp\Tesla.apk"
$zip = [System.IO.Compression.ZipFile]::OpenRead($apkPath)
$entry = $zip.Entries | Where-Object { $_.FullName -eq "assets/index.android.bundle" }
if ($entry) {
    $stream = $entry.Open()
    $buf = New-Object byte[] 16
    $read = $stream.Read($buf, 0, 16)
    $hex = [BitConverter]::ToString($buf)
    Write-Output "First 16 bytes: $hex"
    $ascii = [System.Text.Encoding]::ASCII.GetString($buf)
    Write-Output "ASCII: $ascii"
    $stream.Dispose()
}
$zip.Dispose()
