$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

$zipPath = (Resolve-Path 'data\vimrhp_fashion\Fashion.zip').Path
$neededListPath = (Resolve-Path 'data\processed\needed_image_paths.txt').Path
$outRoot = Join-Path (Get-Location).Path 'data\images'
New-Item -ItemType Directory -Force -Path $outRoot | Out-Null

$needed = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::OrdinalIgnoreCase)
foreach ($line in Get-Content -Path $neededListPath -Encoding UTF8) {
    $norm = $line.Trim().Replace('\', '/').TrimStart('/')
    if ($norm) { [void]$needed.Add($norm) }
}

Write-Host "Loaded $($needed.Count) unique needed image paths."
Write-Host "Opening zip archive: $zipPath"

$zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
$extracted = 0
$skippedExisting = 0
$emptyFiles = 0
$totalBytes = [int64]0
$foundSet = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::OrdinalIgnoreCase)

try {
    $sampleEntries = @()
    foreach ($entry in $zip.Entries) {
        if (-not $entry.Name) { continue } # skip directories
        $fullNorm = $entry.FullName.Replace('\', '/').TrimStart('/')
        if ($sampleEntries.Count -lt 5) { $sampleEntries += $fullNorm }

        # Match either exact path or suffix after top-level folder (e.g. Fashion/ProductImages/...)
        $relPath = $null
        if ($needed.Contains($fullNorm)) {
            $relPath = $fullNorm
        } elseif ($fullNorm -match '(ProductImages/.*|ReviewImages/.*)$') {
            $candidate = $Matches[1]
            if ($needed.Contains($candidate)) {
                $relPath = $candidate
            }
        }

        if ($null -ne $relPath) {
            [void]$foundSet.Add($relPath)
            $destPath = Join-Path $outRoot ($relPath.Replace('/', '\'))
            $destDir = Split-Path -Parent $destPath
            if (-not (Test-Path $destDir)) {
                New-Item -ItemType Directory -Force -Path $destDir | Out-Null
            }

            if ((Test-Path $destPath) -and ((Get-Item $destPath).Length -gt 0)) {
                $skippedExisting++
                $totalBytes += (Get-Item $destPath).Length
            } else {
                [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $destPath, $true)
                $len = (Get-Item $destPath).Length
                if ($len -eq 0) { $emptyFiles++ }
                $totalBytes += $len
                $extracted++
            }
        }
    }

    $missing = $needed.Count - $foundSet.Count
    Write-Host "`n=== EXTRACTION & VERIFICATION SUMMARY ==="
    Write-Host "Sample zip entry paths: $($sampleEntries -join ' | ')"
    Write-Host "Total needed unique images : $($needed.Count)"
    Write-Host "Found in Fashion.zip       : $($foundSet.Count) ($([math]::Round(($foundSet.Count / [math]::Max(1,$needed.Count))*100, 2))%)"
    Write-Host "Newly extracted            : $extracted"
    Write-Host "Already existed            : $skippedExisting"
    Write-Host "Missing from zip           : $missing"
    Write-Host "Zero-byte (corrupt) files  : $emptyFiles"
    Write-Host "Extracted total size       : $([math]::Round($totalBytes / 1GB, 2)) GB"

    if ($missing -gt 0) {
        $missingPaths = @()
        foreach ($p in $needed) {
            if (-not $foundSet.Contains($p)) { $missingPaths += $p }
        }
        $missingOut = Join-Path (Get-Location).Path 'data\processed\missing_images.txt'
        Set-Content -Path $missingOut -Value $missingPaths -Encoding UTF8
        Write-Host "Saved missing paths list to: $missingOut"
    }
} finally {
    $zip.Dispose()
}
