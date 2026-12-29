$ErrorActionPreference = 'Stop'

function Invoke-Olv6Docker {
    param([string[]]$Arguments)
    & docker @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Docker command failed (exit $LASTEXITCODE): $($Arguments[0])"
    }
}

Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    $compose = @('compose', '-f', 'compose.jenkins.yaml')
    $container = (Invoke-Olv6Docker -Arguments ($compose + @('ps', '-q', 'jenkins')) | Out-String).Trim()
    if (-not $container) { throw 'Jenkins container is not running.' }
    $oldImage = (Invoke-Olv6Docker -Arguments @('inspect', '--format', '{{.Image}}', $container) | Out-String).Trim()
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $backupImage = "olv6-jenkins-backup:$stamp"
    Invoke-Olv6Docker -Arguments @('image', 'tag', $oldImage, $backupImage)

    # Build the replacement before stopping the running controller.
    Invoke-Olv6Docker -Arguments ($compose + @('build', '--pull', 'jenkins'))

    $backup = Join-Path $env:LOCALAPPDATA "OLV6-Jenkins-Backups\$stamp"
    $homeBackup = Join-Path $backup 'home'
    New-Item -ItemType Directory -Path $homeBackup -Force | Out-Null
    Set-Content -LiteralPath (Join-Path $backup 'previous-image.txt') -Value $backupImage
    Invoke-Olv6Docker -Arguments ($compose + @('stop', 'jenkins'))
    try {
        Invoke-Olv6Docker -Arguments @('cp', "${container}:/var/jenkins_home/.", $homeBackup)
    } catch {
        # The old container has not been replaced yet.
        Invoke-Olv6Docker -Arguments ($compose + @('start', 'jenkins'))
        throw
    }
    Write-Host "Backup: $backup"
    Write-Host "Previous image: $backupImage"
    Invoke-Olv6Docker -Arguments ($compose + @('up', '-d', '--no-build', 'jenkins'))

    $ready = $false
    for ($attempt = 0; $attempt -lt 90; $attempt++) {
        try {
            $response = Invoke-WebRequest -Uri 'http://127.0.0.1:8081/login' -UseBasicParsing -TimeoutSec 5
            if ($response.StatusCode -eq 200) { $ready = $true; break }
        } catch { }
        Start-Sleep -Seconds 3
    }
    if (-not $ready) {
        throw "Jenkins did not respond yet. Check compose logs. Backup: $backup"
    }
    Write-Host 'Jenkins is responding at http://127.0.0.1:8081'
    Invoke-Olv6Docker -Arguments ($compose + @('ps', 'jenkins'))
} finally {
    Pop-Location
}
